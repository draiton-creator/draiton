import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { headers } from 'next/headers';

export async function POST(req: Request) {
  try {
    // 1. Verificar secreto del cron
    const cronSecret = (await headers()).get('x-cron-secret');

    if (!cronSecret || cronSecret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Buscar usuarios con manualPlan asignado.
    // Firestore no permite consultar por campo que no existe en todos los docs,
    // así que traemos usuarios con role pro/empresa y filtramos en cliente.
    const snapshot = await adminDb
      .collection('users')
      .where('role', 'in', ['pro', 'empresa'])
      .get();

    const now = Timestamp.now();
    let expiredCount = 0;
    const expiredUsers: string[] = [];

    for (const doc of snapshot.docs) {
      const data = doc.data();

      // Solo procesar usuarios con manualPlan y manualPlanExpiry definidos
      if (!data.manualPlan || !data.manualPlanExpiry) continue;

      const expiry = data.manualPlanExpiry as Timestamp;

      if (expiry.toMillis() < now.toMillis()) {
        // El plan manual ha expirado: degradar a free
        await adminDb.collection('users').doc(doc.id).update({
          role: 'free',
          manualPlan: FieldValue.delete(),
          manualPlanReason: FieldValue.delete(),
          manualPlanExpiry: FieldValue.delete(),
          manualPlanAssignedBy: FieldValue.delete(),
          manualPlanAssignedAt: FieldValue.delete(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        // Log de auditoría
        await adminDb.collection('payment_logs').add({
          eventType: 'manual_plan_expired',
          userId: doc.id,
          data: {
            expiredPlan: data.manualPlan,
            expiryDate: data.manualPlanExpiry,
            reason: data.manualPlanReason || null,
          },
          timestamp: FieldValue.serverTimestamp(),
        });

        expiredCount++;
        expiredUsers.push(doc.id);

        console.log(`⏰ [CRON-EXPIRE] Plan manual expirado para usuario ${doc.id} (${data.manualPlan})`);
      }
    }

    console.log(`✅ [CRON-EXPIRE] Proceso completado. ${expiredCount} planes manuales expirados.`);

    return NextResponse.json({
      success: true,
      expiredCount,
      expiredUsers,
    });

  } catch (error: any) {
    console.error('Error en check-manual-expirations:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
