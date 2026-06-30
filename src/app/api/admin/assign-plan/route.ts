import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { headers } from 'next/headers';
import { getAuth } from 'firebase-admin/auth';

export async function POST(req: Request) {
  try {
    // 1. Verificar autenticación del admin
    const authHeader = (await headers()).get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await getAuth().verifyIdToken(token);
    const adminId = decodedToken.uid;

    // 2. Verificar que el solicitante es admin
    const adminDoc = await adminDb.collection('users').doc(adminId).get();
    const adminData = adminDoc.data();

    if (!adminData || adminData.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: se requiere rol admin' }, { status: 403 });
    }

    // 3. Parsear body
    const body = await req.json();
    const { targetUserId, plan, reason, expiryDate } = body;

    if (!targetUserId || !plan) {
      return NextResponse.json({ error: 'Faltan parámetros: targetUserId y plan son obligatorios' }, { status: 400 });
    }

    if (!['free', 'pro', 'empresa'].includes(plan)) {
      return NextResponse.json({ error: 'Plan inválido. Debe ser: free, pro o empresa' }, { status: 400 });
    }

    // 4. Verificar que el usuario destino existe
    const targetDoc = await adminDb.collection('users').doc(targetUserId).get();
    if (!targetDoc.exists) {
      return NextResponse.json({ error: 'Usuario destino no encontrado' }, { status: 404 });
    }

    // 5. Aplicar cambios
    if (plan === 'free') {
      // Revocar plan manual: limpiar todos los campos manualPlan*
      await adminDb.collection('users').doc(targetUserId).update({
        role: 'free',
        subscriptionStatus: FieldValue.delete(),
        manualPlan: FieldValue.delete(),
        manualPlanReason: FieldValue.delete(),
        manualPlanExpiry: FieldValue.delete(),
        manualPlanAssignedBy: FieldValue.delete(),
        manualPlanAssignedAt: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      // Asignar plan manual (pro o empresa)
      const expiryTimestamp = expiryDate ? Timestamp.fromDate(new Date(expiryDate)) : null;

      await adminDb.collection('users').doc(targetUserId).update({
        role: plan,
        subscriptionStatus: 'active',
        manualPlan: plan,
        manualPlanReason: reason || null,
        manualPlanExpiry: expiryTimestamp,
        manualPlanAssignedBy: adminId,
        manualPlanAssignedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    // 6. Log de auditoría
    await adminDb.collection('payment_logs').add({
      eventType: 'manual_plan_assignment',
      userId: targetUserId,
      data: {
        plan,
        reason: reason || null,
        expiryDate: expiryDate || null,
        assignedBy: adminId,
        assignedByName: adminData.displayName || adminData.email || 'Admin',
      },
      timestamp: FieldValue.serverTimestamp(),
    });

    console.log(`✅ [ASSIGN-PLAN] Admin ${adminId} asignó plan ${plan} a usuario ${targetUserId}`);

    return NextResponse.json({
      success: true,
      message: plan === 'free'
        ? `Plan manual revocado. Usuario ${targetUserId} ahora es free.`
        : `Plan ${plan} asignado manualmente a usuario ${targetUserId}.`,
    });

  } catch (error: any) {
    console.error('Error en assign-plan:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
