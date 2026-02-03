import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe'; // Usamos la instancia directa
import { adminDb } from '@/lib/firebase-admin';
import { headers } from 'next/headers';
import { getAuth } from 'firebase-admin/auth';

export async function POST(req: Request) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: 'Falta userId' }, { status: 400 });
    }

    // 1. Verificar el usuario en Firestore para obtener su stripeCustomerId
    const userDoc = await adminDb.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const userData = userDoc.data();
    let stripeCustomerId = userData?.stripeCustomerId;

    // Validación: Si el ID no parece un ID de Stripe (debe empezar por 'cus_'), lo consideramos inválido y buscamos de nuevo.
    // Esto corrige el error donde se guardó 'empresa' como ID.
    const isValidStripeId = stripeCustomerId && typeof stripeCustomerId === 'string' && stripeCustomerId.startsWith('cus_');

    if (!isValidStripeId) {
      console.warn(`[PORTAL-API] ID de Stripe inválido o faltante en usuario (${stripeCustomerId}). Buscando en customers...`);

      // Fallback: Intentar buscar en la colección `customers` doc(userId) -> stripeId
      const customerDoc = await adminDb.collection('customers').doc(userId).get();
      if (customerDoc.exists && customerDoc.data()?.stripeId) {
        stripeCustomerId = customerDoc.data()?.stripeId;

        // Opcional: Auto-reparar el usuario para la próxima vez
        await adminDb.collection('users').doc(userId).update({ stripeCustomerId: stripeCustomerId });
      }
    }

    if (!stripeCustomerId) {
      return NextResponse.json({ error: 'No se encontró un ID de cliente de Stripe asociado. Contacta con soporte.' }, { status: 400 });
    }

    // 2. Crear sesión de portal con Stripe SDK
    const returnUrl = (await headers()).get('referer') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000/dashboard';

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: returnUrl,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error: any) {
    console.error('Error creating portal session:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
}