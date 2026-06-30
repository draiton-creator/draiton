import { NextRequest, NextResponse } from 'next/server';
import { adminDb, admin } from '@/lib/firebase-admin';
import { nifsClient } from '@/lib/verifacti/nifs-api';
import { getAuth } from 'firebase-admin/auth';
import { headers } from 'next/headers';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const authHeader = (await headers()).get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await getAuth().verifyIdToken(token);
    const adminId = decodedToken.uid;

    const adminDoc = await adminDb.collection('users').doc(adminId).get();
    const adminData = adminDoc.data();

    if (!adminData || adminData.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: se requiere rol admin' }, { status: 403 });
    }

    const body = await req.json();
    const { targetUserId } = body;

    if (!targetUserId) {
      return NextResponse.json({ error: 'targetUserId es obligatorio' }, { status: 400 });
    }

    const userDoc = await adminDb.collection('users').doc(targetUserId).get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const userData = userDoc.data();
    if (!userData) {
      return NextResponse.json({ error: 'Datos de usuario no encontrados' }, { status: 404 });
    }

    if (userData.verifactiStatus !== 'active' && userData.verifactiStatus !== 'suspended') {
      return NextResponse.json({ error: 'Verifactu no está activado para este usuario' }, { status: 409 });
    }

    const nif = userData.verifactiNifId || userData.company?.cif;
    if (!nif) {
      return NextResponse.json({ error: 'No hay NIF configurado' }, { status: 400 });
    }

    // Desactivar NIF en Verifacti
    const result = await nifsClient.desactivarNif(nif);
    if (!result.success) {
      console.error(`Error desactivando NIF ${nif}:`, result.message);
    }

    // Actualizar Firestore
    await adminDb.collection('users').doc(targetUserId).update({
      verifactiStatus: 'inactive',
      verifactiApiKey: FieldValue.delete(),
      verifactiNifId: FieldValue.delete(),
      verifactiDeactivatedAt: FieldValue.serverTimestamp(),
      verifactiDeactivatedBy: `admin:${adminId}`,
      verifactiSuspendedAt: FieldValue.delete(),
      verifactiSuspendedReason: FieldValue.delete(),
    });

    // Log de auditoría
    await adminDb.collection('verifacti_logs').add({
      action: 'admin_deactivate',
      userId: targetUserId,
      adminId,
      adminName: adminData.displayName || adminData.email || 'Admin',
      nif,
      timestamp: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: `Verifactu desactivado para ${userData.email || targetUserId}`,
    });
  } catch (error: any) {
    console.error('Error en admin desactivar-verifacti:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
