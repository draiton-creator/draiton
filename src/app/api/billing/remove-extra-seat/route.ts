import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { headers } from 'next/headers';
import { getAuth } from 'firebase-admin/auth';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-11-17.clover' as any,
    typescript: true,
});

export async function POST(req: Request) {
    try {
        const authHeader = (await headers()).get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await getAuth().verifyIdToken(token);
        const userId = decodedToken.uid;

        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.data();
        const extraSubId = userData?.stripeExtraEmployeesSubscriptionId;

        if (!extraSubId) {
            return NextResponse.json({ message: 'No extra subscription to decrease' });
        }

        const existingSub = await stripe.subscriptions.retrieve(extraSubId);
        const itemId = existingSub.items.data[0].id;
        const currentQty = existingSub.items.data[0].quantity || 0;

        if (currentQty <= 1) {
            // Si baja de 1, cancelamos la suscripción extra
            await stripe.subscriptions.cancel(extraSubId);
            await adminDb.collection('users').doc(userId).update({
                stripeExtraEmployeesSubscriptionId: null // Eliminamos referencia
            }); // Deberíamos usar FieldValue.delete() pero null funciona para check
            await adminDb.collection('users').doc(userId).update({
                stripeExtraEmployeesSubscriptionId: null
            });
            console.log('✅ Suscripción de extras cancelada (0 empleados extra)');
        } else {
            // Decrementamos
            await stripe.subscriptions.update(extraSubId, {
                items: [{
                    id: itemId,
                    quantity: currentQty - 1,
                }],
                proration_behavior: 'none', // No devolver dinero, solo ajustar siguiente factura
            });
            console.log(`✅ Asiento extra eliminado. Total restanted: ${currentQty - 1}`);
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('Error removing extra seat:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
