import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-11-17.clover' as any,
  typescript: true,
});

// Mapa de IDs de precios de Stripe a roles - TEST MODE
const PRICE_ROLE_MAP: Record<string, string> = {
  'price_1SdamoDaJWPk1oF9vTeHa0g4': 'pro',      // Plan Pro (Autónomo) mes a mes - TEST
  'price_1Sdam5DaJWPk1oF9IQyia1Ui': 'pro',      // Plan Pro (Autónomo) anual - TEST
  'price_1SdanqDaJWPk1oF94oQKfJ4c': 'empresa',  // Plan empresa mes a mes - TEST
  'price_1Sdan8DaJWPk1oF9fRGdppbU': 'empresa',  // Plan empresa anual - TEST
};

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Helper: Validar que userId existe y es válido
async function validateUserId(userId: string): Promise<boolean> {
  if (!userId || typeof userId !== 'string' || userId.length === 0) {
    return false;
  }
  try {
    const userDoc = await adminDb.collection('users').doc(userId).get();
    return userDoc.exists;
  } catch (error) {
    console.error('Error validating userId:', userId, error);
    return false;
  }
}

// Helper: Registrar evento de pago para auditoría
async function logPaymentEvent(
  eventType: string,
  userId: string,
  data: Record<string, any>
) {
  try {
    await adminDb.collection('payment_logs').add({
      eventType,
      userId,
      data,
      timestamp: FieldValue.serverTimestamp(),
      ip: (await headers()).get('x-forwarded-for') || 'unknown',
    });
  } catch (error) {
    console.error('Error logging payment event:', error);
  }
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get('stripe-signature');

  // ================================================================
  // VALIDACIÓN 1: Verificar que tenemos firma y secret
  // ================================================================
  if (!signature) {
    console.error('❌ WEBHOOK ERROR: Missing stripe-signature header');
    return NextResponse.json(
      { error: 'Missing signature' },
      { status: 400 }
    );
  }

  if (!webhookSecret) {
    console.error('❌ WEBHOOK ERROR: STRIPE_WEBHOOK_SECRET not configured');
    return NextResponse.json(
      { error: 'Server misconfiguration' },
      { status: 500 }
    );
  }

  // ================================================================
  // VALIDACIÓN 2: Construir y validar evento
  // ================================================================
  let event: any;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: any) {
    console.error('❌ WEBHOOK SIGNATURE ERROR:', {
      message: err.message,
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json(
      { error: 'Invalid signature' },
      { status: 401 }
    );
  }

  // ================================================================
  // PROCESAR EVENTOS
  // ================================================================
  try {
    // EVENTO 1: Checkout completado
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      const userId = session.metadata?.userId;

      // --- NUEVO: Manejo de compra de "Asientos Extra" ---
      console.log('🔍 Webhook Check:', {
        type: session.metadata?.type,
        metadata: session.metadata,
        subscription: session.subscription
      });

      if (session.metadata?.type === 'extra_seats_purchase') {
        console.log(`✅ Detectada compra de extra seats para user=${userId}`);

        if (userId && session.subscription) {
          // Obtenemos la suscripción para saber la cantidad total
          const sub = await stripe.subscriptions.retrieve(session.subscription as string);
          const qty = sub.items.data[0].quantity || 0;

          await adminDb.collection('users').doc(userId).update({
            stripeExtraEmployeesSubscriptionId: session.subscription,
            extraSeats: qty, // Guardamos el total de asientos comprados
            updatedAt: FieldValue.serverTimestamp(),
          });
          console.log(`✅ User ${userId} updated with ${qty} extra seats.`);
        }
        // Retornamos aquí, no procesamos como "compra de plan principal"
        return NextResponse.json({ received: true }, { status: 200 });
      }
      // ---------------------------------------------------

      // Validar userId (Lógica original de planes principales)
      if (!userId || !(await validateUserId(userId))) {
        console.error('❌ Invalid userId from checkout session:', userId);
        await logPaymentEvent('checkout.failed', userId || 'unknown', {
          reason: 'invalid_user_id',
          session_id: session.id,
        });
        return NextResponse.json(
          { error: 'Invalid user' },
          { status: 400 }
        );
      }

      try {
        // Obtener el ID de suscripción de la sesión
        const subscriptionId = session.subscription;

        // Si no hay ID de suscripción, puede ser un pago único
        if (!subscriptionId) {
          // Para pagos únicos, simplemente actualizamos el rol basado en el precio
          const priceId = session.line_items?.data[0]?.price?.id;

          if (priceId && PRICE_ROLE_MAP[priceId]) {
            const newRole = PRICE_ROLE_MAP[priceId];

            // Actualizar usuario con el nuevo rol
            await adminDb.collection('users').doc(userId).update({
              role: newRole,
              planPending: FieldValue.delete(), // Eliminar el plan pendiente
              updatedAt: FieldValue.serverTimestamp(),
            });

            console.log(
              `✅ Checkout completed (one-time): user=${userId}, role=${newRole}`
            );
          }
        } else {
          // Para suscripciones, obtenemos los detalles completos
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);

          const priceItem = subscription.items.data[0]?.price;
          if (!priceItem) {
            throw new Error('No price item found in subscription');
          }

          const priceId = priceItem.id;
          const amount = priceItem.unit_amount ? priceItem.unit_amount / 100 : 0;
          const interval = priceItem.recurring?.interval || 'month';
          const newRole = PRICE_ROLE_MAP[priceId] || 'pro';

          // Stripe envía current_period_end en segundos UNIX
          const rawEnd = (subscription as any).current_period_end;
          const endSeconds = Number(rawEnd) || 0;
          const endDate = Timestamp.fromMillis(endSeconds * 1000);

          // Actualizar usuario
          await adminDb.collection('users').doc(userId).update({
            role: newRole,
            planPending: FieldValue.delete(), // Eliminar el plan pendiente
            planPrice: amount,
            planInterval: interval,
            currentPeriodEnd: endDate,
            subscriptionStatus: subscription.status,
            stripeSubscriptionId: subscription.id,
            stripeCustomerId: subscription.customer as string,
            updatedAt: FieldValue.serverTimestamp(),
          });

          // Registrar evento
          await logPaymentEvent('checkout.success', userId, {
            session_id: session.id,
            subscription_id: subscription.id,
            amount,
            role: newRole,
          });

          console.log(
            `✅ Checkout completed: user=${userId}, role=${newRole}, amount=${amount}€`
          );
        }
      } catch (error) {
        console.error('❌ Error processing checkout:', error);
        await logPaymentEvent('checkout.processing_error', userId, {
          error: String(error),
          session_id: session.id,
        });
        throw error;
      }
    }

    // EVENTO 2: Suscripción actualizada
    if (event.type === 'customer.subscription.updated') {
      const subscription = event.data.object as any;

      try {
        // ----------------------------------------------------------------
        // CASO A: Suscripción PRINCIPAL (Plan Mensual/Anual)
        // ----------------------------------------------------------------
        let snapshot = await adminDb
          .collection('users')
          .where('stripeSubscriptionId', '==', subscription.id)
          .limit(1)
          .get();

        if (!snapshot.empty) {
          const userId = snapshot.docs[0].id;
          const priceItem = subscription.items.data[0]?.price;

          if (priceItem) {
            const priceId = priceItem.id;
            const amount = priceItem.unit_amount
              ? priceItem.unit_amount / 100
              : 0;
            const interval = priceItem.recurring?.interval || 'month';
            const newRole = PRICE_ROLE_MAP[priceId] || 'pro';

            const rawEnd = (subscription as any).current_period_end;
            const endSeconds = Number(rawEnd) || 0;
            const endDate = Timestamp.fromMillis(endSeconds * 1000);

            await adminDb.collection('users').doc(userId).update({
              role: newRole,
              planPrice: amount,
              planInterval: interval,
              currentPeriodEnd: endDate,
              subscriptionStatus: subscription.status,
              updatedAt: FieldValue.serverTimestamp(),
            });

            await logPaymentEvent('subscription.updated', userId, {
              subscription_id: subscription.id,
              amount,
              role: newRole,
              status: subscription.status,
            });

            console.log(
              `✅ Main Subscription updated: user=${userId}, role=${newRole}`
            );
          }
        }

        // ----------------------------------------------------------------
        // CASO B: Suscripción de EXTRAS (Asientos)
        // ----------------------------------------------------------------
        // Buscamos si esta subscripción tiene metadatos de "extra_seats"
        const isExtraSeatsSub = subscription.metadata?.type === 'extra_seats_purchase';

        if (isExtraSeatsSub) {
          const userId = subscription.metadata?.userId;
          if (userId) {
            const qty = subscription.items.data[0].quantity || 0;

            await adminDb.collection('users').doc(userId).update({
              extraSeats: qty,
              stripeExtraEmployeesSubscriptionId: subscription.id, // Aseguramos que se guarde el ID también aquí
              updatedAt: FieldValue.serverTimestamp(),
            });

            console.log(`✅ Extra Seats Subscription updated (via metadata): user=${userId}, new_qty=${qty}`);
          } else {
            console.error('❌ Extra Seats Subscription missing userId in metadata');
          }
        }
        // Si no tiene metadata, intentamos fallback por ID (por compatibilidad con antiguas)
        else {
          const extraSnapshot = await adminDb
            .collection('users')
            .where('stripeExtraEmployeesSubscriptionId', '==', subscription.id)
            .limit(1)
            .get();

          if (!extraSnapshot.empty) {
            const userId = extraSnapshot.docs[0].id;
            const qty = subscription.items.data[0].quantity || 0;

            await adminDb.collection('users').doc(userId).update({
              extraSeats: qty,
              updatedAt: FieldValue.serverTimestamp(),
            });

            console.log(`✅ Extra Seats Subscription updated (via ID lookup): user=${userId}, new_qty=${qty}`);
          }
        }

      } catch (error) {
        console.error('❌ Error processing subscription update:', error);
        await logPaymentEvent('subscription.update_error', 'unknown', {
          error: String(error),
          subscription_id: subscription.id,
        });
        throw error;
      }
    }

    // EVENTO 3: Suscripción cancelada
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as any;

      try {
        const snapshot = await adminDb
          .collection('users')
          .where('stripeSubscriptionId', '==', subscription.id)
          .limit(1)
          .get();

        if (!snapshot.empty) {
          const userId = snapshot.docs[0].id;

          await snapshot.docs[0].ref.update({
            role: 'free',
            subscriptionStatus: 'canceled',
            planPrice: 0,
            currentPeriodEnd: null,
            stripeSubscriptionId: FieldValue.delete(),
            stripeCustomerId: FieldValue.delete(),
            updatedAt: FieldValue.serverTimestamp(),
          });

          await logPaymentEvent('subscription.canceled', userId, {
            subscription_id: subscription.id,
            reason: subscription.cancellation_details?.reason || 'unknown',
          });

          console.log(`⚠️ Subscription canceled: user=${userId}`);
        }
      } catch (error) {
        console.error('❌ Error processing subscription cancellation:', error);
        await logPaymentEvent(
          'subscription.cancellation_error',
          'unknown',
          {
            error: String(error),
            subscription_id: subscription.id,
          }
        );
        throw error;
      }
    }

    // EVENTO 4: Error de pago
    if (event.type === 'charge.failed') {
      const charge = event.data.object as any;
      console.error('❌ Payment failed:', {
        charge_id: charge.id,
        failure_code: charge.failure_code,
        failure_message: charge.failure_message,
      });

      await logPaymentEvent(
        'charge.failed',
        charge.metadata?.userId || 'unknown',
        {
          charge_id: charge.id,
          failure_code: charge.failure_code,
          failure_message: charge.failure_message,
        }
      );
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('❌ WEBHOOK PROCESSING ERROR:', {
      error: String(error),
      eventType: event?.type,
      timestamp: new Date().toISOString(),
    });

    // Log el error pero devolver 200 para que Stripe no reintente infinitamente
    await logPaymentEvent('webhook.error', 'unknown', {
      error: String(error),
      event_type: event?.type,
    });

    return NextResponse.json(
      { received: true, processed: false },
      { status: 200 }
    );
  }
}
