import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { headers } from 'next/headers';
import { auth } from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';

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
            // No hay suscripción activa ni trialing.
            // Comprobar si el usuario tiene stripeCustomerId antes de degradar.
            // Si no tiene stripeCustomerId, podría ser un usuario con plan manual
            // asignado por admin, o un usuario legacy sin pasar por Stripe.
            const userDoc = await adminDb.collection('users').doc(userId).get();
            const userData = userDoc.data();

            if (userData?.stripeCustomerId) {
                // El usuario pasó por Stripe pero ya no tiene suscripción activa: degradar.
                await adminDb.collection('users').doc(userId).update({
                    role: 'free',
                    subscriptionStatus: 'canceled',
                    stripeSubscriptionId: FieldValue.delete(),
                    currentPeriodEnd: FieldValue.delete(),
                    updatedAt: FieldValue.serverTimestamp(),
                });

                console.log(`⚠️ [SYNC-API] Usuario ${userId} degradado a free (sin suscripción activa en Stripe)`);

                return NextResponse.json({
                    success: true,
                    role: 'free',
                    message: 'Suscripción cancelada. Usuario degradado a free.'
                });
            }

            // Sin stripeCustomerId: probablemente usuario manual o legacy. No tocar.
            return NextResponse.json(
                { message: 'manual_user', updated: false },
                { status: 200 }
            );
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
            'price_1SdamoDaJWPk1oF9vTeHa0g4': 'pro',      // Plan Pro (Autónomo) mes a mes
            'price_1Sdam5DaJWPk1oF9IQyia1Ui': 'pro',      // Plan Pro (Autónomo) anual
            'price_1SdanqDaJWPk1oF94oQKfJ4c': 'empresa',  // Plan empresa mes a mes
            'price_1Sdan8DaJWPk1oF9fRGdppbU': 'empresa',  // Plan empresa anual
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
