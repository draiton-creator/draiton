import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { headers } from 'next/headers';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-11-17.clover' as any,
    typescript: true,
});

const EXTRA_SEAT_PRICE_ID = 'price_1SwsX9DaJWPk1oF92ucQWCrA';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const quantity = body.quantity || 1;

        // 1. Auth check
        const authHeader = (await headers()).get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await getAuth().verifyIdToken(token);
        const userId = decodedToken.uid;

        // 2. Get User Data
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.data();

        if (!userData || userData.role !== 'empresa') {
            return NextResponse.json({ error: 'Solo disponible para empresas.' }, { status: 403 });
        }

        const stripeCustomerId = userData.stripeCustomerId;
        if (!stripeCustomerId) {
            return NextResponse.json({ error: 'No se encontró ID de cliente de Stripe.' }, { status: 400 });
        }

        const extraSubId = userData.stripeExtraEmployeesSubscriptionId;
        // 3. Determinar URL base correcta (evitar internal cloud run urls)
        const headerList = await headers();
        const origin = headerList.get('origin');
        const forwardedHost = headerList.get('x-forwarded-host');
        const host = headerList.get('host') || 'localhost:3000';

        // Prioridad: Origin (exacto del navegador) > Forwarded Host (proxies) > Host (directo)
        let baseUrl = origin;
        if (!baseUrl) {
            const protocol = (host.includes('localhost') || host.includes('127.0.0.1')) ? 'http' : 'https';
            baseUrl = `${protocol}://${forwardedHost || host}`;
        }

        const successUrl = `${baseUrl}/dashboard/finanzas?success=extra_seats`;
        const cancelUrl = `${baseUrl}/dashboard/finanzas?canceled=true`;

        // 3. Crear Checkout Session
        // NOTA: Si ya tiene suscripción, lo ideal sería actualizarla, pero Checkout es para NUEVAS suscripciones o pagos unicos.
        // Para "Añadir a suscripción existente" con Checkout, stripe no tiene flujo directo visual fácil sin portal complejo.
        // ESTRATEGIA:
        // A) Si NO tiene suscripción extra: Crear Checkout modo 'subscription'.
        // B) Si YA tiene suscripción extra: No podemos usar Checkout simple para hacer un "upgrade" visual.
        //    Pero podemos crear una sesión de checkout que cree una NUEVA suscripción paralela (Stripe permite N suscripciones).
        //    O, mejor para el usuario: Usar un flujo de "Pago Inmediato de Prorrateo" (Invoice) si queremos cobrar ya.

        // Dado el requerimiento "Tienda Online" y "Pagar Ahora":
        // Vamos a usar Checkout SIEMPRE. Si ya tiene suscripción, Stripe creará otra. 
        // Para evitar múltiples suscripciones, en el webhook unificaremos si es necesario, O simplemente permitimos múltiples items.
        // Para simplificar gestión: Si ya existe, vamos a intentar actualizarla directamente y cobrar la factura.

        if (extraSubId) {
            const subscription = await stripe.subscriptions.retrieve(extraSubId);

            // SI LA SUSCRIPCIÓN ESTÁ INCOMPLETA O IMPAGADA:
            // No podemos actualizarla. Lo mejor es ignorarla y crear una nueva sesión de checkout
            // para que el usuario pague y se cree una nueva suscripción limpia.
            if (['incomplete', 'incomplete_expired', 'past_due', 'unpaid', 'canceled'].includes(subscription.status)) {
                // -> FLUJO A: NUEVA SUSCRIPCION (Ver abajo)
                console.log(`⚠️ Suscripción anterior en estado ${subscription.status}. Creando nueva sesión.`);
            } else {
                // FLUJO B: YA TIENE SUSCRIPCIÓN VALIDA -> Actualizar y cobrar la diferencia AHORA.
                const itemId = subscription.items.data[0].id;
                const currentQty = subscription.items.data[0].quantity || 0;
                const newTotalQty = currentQty + quantity;

                // Actualizamos la suscripción (y forzamos metadatos por si faltaban)
                const updatedSub = await stripe.subscriptions.update(extraSubId, {
                    items: [{
                        id: itemId,
                        quantity: newTotalQty,
                    }],
                    metadata: {
                        type: 'extra_seats_purchase',
                        userId: userId
                    },
                    proration_behavior: 'always_invoice', // Crea factura inmediata por la diferencia
                });

                // Recuperamos la factura generada para ver si está pagada
                const invoiceId = updatedSub.latest_invoice as string;
                const invoice = await stripe.invoices.retrieve(invoiceId);

                if ((invoice as any).paid) {
                    // ACTUALIZACIÓN PROACTIVA EN DB (Sin esperar webhook)
                    await adminDb.collection('users').doc(userId).update({
                        extraSeats: newTotalQty,
                        updatedAt: FieldValue.serverTimestamp(),
                    });
                    console.log(`✅ Instant DB update for user ${userId}: ${newTotalQty} seats`);

                    return NextResponse.json({ success: true, message: 'Updated instantly', updated: true });
                } else {
                    return NextResponse.json({ url: invoice.hosted_invoice_url });
                }
            }
        }

        // FLUJO A: NUEVA SUSCRIPCIÓN (O REEMPLAZO DE LA ROTA) -> CHECKOUT SESSION
        const session = await stripe.checkout.sessions.create({
            customer: stripeCustomerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [{
                price: EXTRA_SEAT_PRICE_ID,
                quantity: quantity,
            }],
            metadata: {
                type: 'extra_seats_purchase',
                userId: userId,
                quantityAdded: quantity
            },
            subscription_data: {
                metadata: {
                    type: 'extra_seats_purchase',
                    userId: userId
                }
            },
            success_url: successUrl,
            cancel_url: cancelUrl,
        });

        return NextResponse.json({ url: session.url });

    } catch (error: any) {
        console.error('Error creating extra checkout:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
