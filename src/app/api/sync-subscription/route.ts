import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { headers } from 'next/headers';
import { auth } from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import Stripe from 'stripe';

/**
 * Este endpoint permite sincronizar manualmente el estado de la suscripción
 * verificando los datos que la extensión de Stripe ha guardado en la colección `customers`.
 * Esto sirve como respaldo por si el webhook falla.
 */
export async function POST(req: Request) {
    try {
        // 1. Verificar autenticación del usuario
        const authHeader = (await headers()).get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await getAuth().verifyIdToken(token);
        const userId = decodedToken.uid;

        if (!userId) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        // 2. Buscar suscripciones activas en la colección customers/{userId}/subscriptions
        // La extensión guarda las suscripciones aquí
        const subscriptionsRef = adminDb
            .collection('customers')
            .doc(userId)
            .collection('subscriptions');

        const snapshot = await subscriptionsRef
            .where('status', 'in', ['active', 'trialing'])
            .limit(1)
            .get();

        if (snapshot.empty) {
            // Fallback: buscar directamente en Stripe API por email del usuario
            console.log(`[SYNC-API] No se encontro suscripcion en Firestore. Buscando en Stripe API...`);
            const userDoc = await adminDb.collection('users').doc(userId).get();
            const userData = userDoc.data();
            const userEmail = userData?.email;

            if (!userEmail) {
                return NextResponse.json(
                    { message: 'no_email', updated: false },
                    { status: 200 }
                );
            }

            const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
                apiVersion: '2025-11-17.clover' as any,
            });

            // Buscar customer por email en Stripe
            const customers = await stripe.customers.list({ email: userEmail, limit: 1 });
            if (customers.data.length === 0) {
                console.log(`[SYNC-API] No se encontro customer en Stripe con email ${userEmail}`);
                return NextResponse.json(
                    { message: 'no_customer_found', updated: false },
                    { status: 200 }
                );
            }

            const stripeCustomerId = customers.data[0].id;
            console.log(`[SYNC-API] Customer encontrado: ${stripeCustomerId}`);

            // Buscar suscripcion activa del customer
            const subscriptions = await stripe.subscriptions.list({
                customer: stripeCustomerId,
                status: 'active',
                limit: 1,
            });

            if (subscriptions.data.length === 0) {
                // Tambien buscar trialing
                const trialingSubs = await stripe.subscriptions.list({
                    customer: stripeCustomerId,
                    status: 'trialing',
                    limit: 1,
                });

                if (trialingSubs.data.length === 0) {
                    if (userData?.stripeCustomerId) {
                        await adminDb.collection('users').doc(userId).update({
                            role: 'free',
                            subscriptionStatus: 'canceled',
                            stripeSubscriptionId: FieldValue.delete(),
                            currentPeriodEnd: FieldValue.delete(),
                            updatedAt: FieldValue.serverTimestamp(),
                        });
                        return NextResponse.json({ success: true, role: 'free', message: 'Suscripcion cancelada.' });
                    }
                    return NextResponse.json({ message: 'no_active_subscription', updated: false }, { status: 200 });
                }
                subscriptions.data = trialingSubs.data;
            }

            const subscription = subscriptions.data[0];
            const priceItem = subscription.items.data[0]?.price;
            const priceId = priceItem?.id;

            const PRICE_ROLE_MAP: Record<string, string> = {
                'price_1SpsmnEt7E3y0JCwCVMzQRw9': 'pro',
                'price_1SpspFEt7E3y0JCw0Ogbax4e': 'pro',
                'price_1SpssTEt7E3y0JCwfNFJFQjd': 'empresa',
                'price_1SpsrDEt7E3y0JCwchVxyBzR': 'empresa',
            };

            const newRole = PRICE_ROLE_MAP[priceId] || 'pro';
            const planPrice = priceItem?.unit_amount ? priceItem.unit_amount / 100 : 0;
            const planInterval = priceItem?.recurring?.interval || 'month';
            const endSeconds = Number((subscription as any).current_period_end) || 0;
            const endDate = endSeconds > 0 ? Timestamp.fromMillis(endSeconds * 1000) : null;

            await adminDb.collection('users').doc(userId).update({
                role: newRole,
                planPending: FieldValue.delete(),
                planPrice: planPrice,
                planInterval: planInterval,
                subscriptionStatus: subscription.status,
                stripeSubscriptionId: subscription.id,
                stripeCustomerId: stripeCustomerId,
                currentPeriodEnd: endDate,
                updatedAt: FieldValue.serverTimestamp(),
                lastSync: FieldValue.serverTimestamp(),
            });

            console.log(`✅ [SYNC-API] Usuario ${userId} sincronizado via Stripe API a rol ${newRole}`);

            return NextResponse.json({
                success: true,
                role: newRole,
                message: 'Rol actualizado correctamente via Stripe API'
            });
        }

        // 3. Obtener datos de la suscripción
        const subscriptionDoc = snapshot.docs[0];
        const subscriptionData = subscriptionDoc.data();
        const priceItem = subscriptionData.items?.[0]?.price;
        const priceId = priceItem?.id;

        // 3.1 Obtener el Customer ID correcto desde la colección padre 'customers'
        const customerDoc = await adminDb.collection('customers').doc(userId).get();
        const stripeCustomerId = customerDoc.data()?.stripeId;

        // Mapa de roles
        const PRICE_ROLE_MAP: Record<string, string> = {
            'price_1SpsmnEt7E3y0JCwCVMzQRw9': 'pro',      // Plan Pro (Autónomo) mensual
            'price_1SpspFEt7E3y0JCw0Ogbax4e': 'pro',      // Plan Pro (Autónomo) anual
            'price_1SpssTEt7E3y0JCwfNFJFQjd': 'empresa',  // Plan Empresa mensual
            'price_1SpsrDEt7E3y0JCwchVxyBzR': 'empresa',  // Plan Empresa anual
        };

        const newRole = PRICE_ROLE_MAP[priceId] || 'pro';

        // Extraer precio e intervalo real para mostrar en el dashboard
        const planPrice = priceItem?.unit_amount ? priceItem.unit_amount / 100 : 0;
        const planInterval = priceItem?.recurring?.interval || 'month';

        // 4. Actualizar el usuario con privilegios de admin
        await adminDb.collection('users').doc(userId).update({
            role: newRole,
            planPending: FieldValue.delete(),
            planPrice: planPrice,        // Guardamos el precio real
            planInterval: planInterval,  // Guardamos el intervalo (month/year)
            subscriptionStatus: subscriptionData.status,
            stripeSubscriptionId: subscriptionDoc.id,
            stripeCustomerId: stripeCustomerId, // CORRECTO: ID sacado de customers/{uid}/stripeId
            updatedAt: FieldValue.serverTimestamp(),
            lastSync: FieldValue.serverTimestamp()
        });

        console.log(`✅ [SYNC-API] Usuario ${userId} sincronizado a rol ${newRole}`);

        return NextResponse.json({
            success: true,
            role: newRole,
            message: 'Rol actualizado correctamente'
        });

    } catch (error) {
        console.error('Error syncing subscription:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
