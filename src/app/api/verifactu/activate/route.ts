import { NextRequest, NextResponse } from 'next/server';
import { adminDb, admin } from '@/lib/firebase-admin';
import { nifsClient, VERIFACTU_MODE } from '@/lib/verifacti/nifs-api';
import mandateText from '@/lib/verifacti/mandate-text.json';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, acceptMandate } = body;

    if (!userId) {
      return NextResponse.json({ success: false, message: 'userId es obligatorio' }, { status: 400 });
    }

    if (!acceptMandate) {
      return NextResponse.json({ success: false, message: 'Debes aceptar el mandato para activar Verifactu.' }, { status: 400 });
    }

    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return NextResponse.json({ success: false, message: 'Usuario no encontrado' }, { status: 404 });
    }

    const userData = userDoc.data();

    if (!userData) {
      return NextResponse.json({ success: false, message: 'Datos de usuario no encontrados' }, { status: 404 });
    }

    if (userData.role !== 'pro' && userData.role !== 'empresa') {
      return NextResponse.json({ success: false, message: 'Plan no compatible con Verifactu. Requiere Pro o Empresa.' }, { status: 403 });
    }

    const validSubscriptionStatuses = ['active', 'trialing'];
    if (!validSubscriptionStatuses.includes(userData.subscriptionStatus)) {
      return NextResponse.json({ success: false, message: 'Tu suscripción no está activa.' }, { status: 403 });
    }

    if (userData.verifactiStatus === 'active') {
      return NextResponse.json({ success: false, message: 'Verifactu ya está activado para tu cuenta.' }, { status: 409 });
    }

    const company = userData.company || {};
    const nif = company.cif;
    const nombreRazon = company.name;

    if (!nif) {
      return NextResponse.json({ success: false, message: 'No tienes un NIF/CIF configurado en tu empresa. Configúralo primero en ajustes.' }, { status: 400 });
    }

    if (!nombreRazon) {
      return NextResponse.json({ success: false, message: 'No tienes una razón social configurada. Configúrala primero en ajustes.' }, { status: 400 });
    }

    // 1. Marcar como pending_mandate
    await adminDb.collection('users').doc(userId).update({
      verifactiStatus: 'pending_mandate',
    });

    // 2. Validar NIF en AEAT
    const validacion = await nifsClient.validarNif(nif);
    if (!validacion.success) {
      await adminDb.collection('users').doc(userId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ success: false, message: `NIF no válido: ${validacion.message}` }, { status: 400 });
    }

    // 3. Guardar aceptación del mandato
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const mandateVersion = mandateText.version;

    await adminDb.collection('users').doc(userId).update({
      verifactiMandateAcceptedAt: admin.firestore.FieldValue.serverTimestamp(),
      verifactiMandateAcceptedBy: userId,
      verifactiMandateIp: ip,
      verifactiMandateVersion: mandateVersion,
    });

    // 4. Registrar NIF en Verifacti
    const address = company.address || {};
    const registro = await nifsClient.registrarNif(nif, nombreRazon, {
      direccion: address.addressLine1 ? `${address.addressLine1}${address.addressLine2 ? ', ' + address.addressLine2 : ''}` : undefined,
      poblacion: address.city || undefined,
      cp: address.postalCode || undefined,
      provincia: address.province || undefined,
    });
    if (!registro.success) {
      await adminDb.collection('users').doc(userId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ success: false, message: `Error al registrar NIF en Verifacti: ${registro.message}` }, { status: 500 });
    }

    // 5. Obtener API key del NIF
    const apiKeyResult = await nifsClient.getApiKey(nif);
    if (!apiKeyResult.success) {
      await adminDb.collection('users').doc(userId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ success: false, message: `NIF registrado pero no se pudo obtener API key: ${apiKeyResult.message}` }, { status: 500 });
    }

    const verifactiApiKey = apiKeyResult.data?.api_key || apiKeyResult.data?.key;
    if (!verifactiApiKey) {
      await adminDb.collection('users').doc(userId).update({
        verifactiStatus: 'inactive',
      });
      return NextResponse.json({ success: false, message: 'NIF registrado pero la API key está vacía.' }, { status: 500 });
    }

    // 6. Marcar como active y guardar API key
    await adminDb.collection('users').doc(userId).update({
      verifactiStatus: 'active',
      verifactiNifId: nif,
      verifactiApiKey,
      verifactiActivatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 7. Log de auditoría
    await adminDb.collection('verifacti_logs').add({
      action: 'activate',
      userId,
      nif,
      nombreRazon,
      entorno: VERIFACTU_MODE,
      mandateVersion,
      ip,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Verifactu activado correctamente. Ya puedes emitir facturas con registro Verifactu.',
    });
  } catch (error: any) {
    console.error('Error en activate Verifacti:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error interno' }, { status: 500 });
  }
}
