import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { headers } from 'next/headers';
import { getAuth } from 'firebase-admin/auth';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-11-17.clover' as any,
    typescript: true,
});

const EXTRA_SEAT_PRICE_ID = 'price_1SwsX9DaJWPk1oF92ucQWCrA';

export async function POST(req: Request) {
    try {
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

        let subscription;

        if (extraSubId) {
            // A) YA TIENE SUSCRIPCIÓN DE EXTRAS -> ACTUALIZAMOS CANTIDAD (+1)
            const existingSub = await stripe.subscriptions.retrieve(extraSubId);
            const itemId = existingSub.items.data[0].id;
            const currentQty = existingSub.items.data[0].quantity || 0;

            subscription = await stripe.subscriptions.update(extraSubId, {
                items: [{
                    id: itemId,
                    quantity: currentQty + 1,
                }],
                proration_behavior: 'always_invoice', // Facturar diferencia inmediatamente si se desea
            });

            console.log(`✅ Asiento extra añadido (Update). Total: ${currentQty + 1}`);

        } else {
            // B) NO TIENE -> CREAMOS NUEVA SUSCRIPCION
            subscription = await stripe.subscriptions.create({
                customer: stripeCustomerId,
                items: [{
                    price: EXTRA_SEAT_PRICE_ID,
                    quantity: 1,
                }],
                payment_behavior: 'default_incomplete',
                payment_settings: { save_default_payment_method: 'on_subscription' },
                expand: ['latest_invoice.payment_intent'],
            });

            // Guardamos el ID de esta nueva suscripción en el usuario
            await adminDb.collection('users').doc(userId).update({
                stripeExtraEmployeesSubscriptionId: subscription.id
            });

            console.log(`✅ Primera suscripción de extras creada.`);
        }

        return NextResponse.json({
            success: true,
            subscriptionId: subscription.id,
            status: subscription.status
        });

    } catch (error: any) {
        console.error('Error adding extra seat:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
