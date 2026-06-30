import { NextRequest, NextResponse } from 'next/server';
import { adminDb, admin } from '@/lib/firebase-admin';
import { nifsClient, VERIFACTU_MODE } from '@/lib/verifacti/nifs-api';
import { getAuth } from 'firebase-admin/auth';
import { headers } from 'next/headers';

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

    if (userData.verifactiStatus === 'active') {
      return NextResponse.json({ error: 'Verifactu ya está activado para este usuario' }, { status: 409 });
    }

    const company = userData.company || {};
    const nif = company.cif;
    const nombreRazon = company.name;

    if (!nif) {
      return NextResponse.json({ error: 'El usuario no tiene NIF/CIF configurado' }, { status: 400 });
    }

    if (!nombreRazon) {
      return NextResponse.json({ error: 'El usuario no tiene razón social configurada' }, { status: 400 });
    }

    // Marcar pending
    await adminDb.collection('users').doc(targetUserId).update({
      verifactiStatus: 'pending_mandate',
    });

    // Validar NIF
    const validacion = await nifsClient.validarNif(nif);
    if (!validacion.success) {
      await adminDb.collection('users').doc(targetUserId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ error: `NIF no válido: ${validacion.message}` }, { status: 400 });
    }

    // Registrar NIF
    const address = company.address || {};
    const registro = await nifsClient.registrarNif(nif, nombreRazon, {
      direccion: address.addressLine1 ? `${address.addressLine1}${address.addressLine2 ? ', ' + address.addressLine2 : ''}` : undefined,
      poblacion: address.city || undefined,
      cp: address.postalCode || undefined,
      provincia: address.province || undefined,
    });
    if (!registro.success) {
      await adminDb.collection('users').doc(targetUserId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ error: `Error al registrar NIF: ${registro.message}` }, { status: 500 });
    }

    // Obtener API key
    const apiKeyResult = await nifsClient.getApiKey(nif);
    if (!apiKeyResult.success) {
      await adminDb.collection('users').doc(targetUserId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ error: `Error al obtener API key: ${apiKeyResult.message}` }, { status: 500 });
    }

    const verifactiApiKey = apiKeyResult.data?.api_key || apiKeyResult.data?.key;
    if (!verifactiApiKey) {
      await adminDb.collection('users').doc(targetUserId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ error: 'API key vacía' }, { status: 500 });
    }

    // Activar
    await adminDb.collection('users').doc(targetUserId).update({
      verifactiStatus: 'active',
      verifactiNifId: nif,
      verifactiApiKey,
      verifactiMandateAcceptedAt: admin.firestore.FieldValue.serverTimestamp(),
      verifactiMandateAcceptedBy: `admin:${adminId}`,
      verifactiActivatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Log de auditoría
    await adminDb.collection('verifacti_logs').add({
      action: 'admin_activate',
      userId: targetUserId,
      adminId,
      adminName: adminData.displayName || adminData.email || 'Admin',
      nif,
      nombreRazon,
      entorno: VERIFACTU_MODE,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: `Verifactu activado para ${userData.email || targetUserId}`,
    });
  } catch (error: any) {
    console.error('Error en admin activate-verifacti:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
