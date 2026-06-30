import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { nifsClient, VERIFACTU_MODE } from '@/lib/verifacti/nifs-api';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId es obligatorio' }, { status: 400 });
    }

    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const userData = userDoc.data();
    if (!userData) {
      return NextResponse.json({ error: 'Datos de usuario no encontrados' }, { status: 404 });
    }

    const nif = userData.verifactiNifId || userData.company?.cif;
    if (!nif) {
      return NextResponse.json({ error: 'No hay NIF configurado para este usuario' }, { status: 400 });
    }

    // Consultar estado del NIF en Verifacti
    const nifInfo = await nifsClient.obtenerInfoNif(nif);

    // Consultar estado de representación si aplica
    let representacionInfo = null;
    if (userData.verifactiStatus === 'active') {
      representacionInfo = await nifsClient.estadoRepresentacion(nif);
    }

    return NextResponse.json({
      success: true,
      userId,
      nif,
      verifactiStatus: userData.verifactiStatus || 'inactive',
      verifactiApiKey: userData.verifactiApiKey ? '***configurada***' : null,
      verifactiNifId: userData.verifactiNifId || null,
      verifactiMandateAcceptedAt: userData.verifactiMandateAcceptedAt || null,
      verifactiMandateAcceptedBy: userData.verifactiMandateAcceptedBy || null,
      verifactiRepresentacionStatus: userData.verifactiRepresentacionStatus || 'none',
      verifactiSuspendedReason: userData.verifactiSuspendedReason || null,
      entorno: VERIFACTU_MODE,
      nifEnVerifacti: nifInfo.success ? nifInfo.data : null,
      nifError: nifInfo.success ? null : nifInfo.message,
      representacion: representacionInfo?.success ? representacionInfo.data : null,
      representacionError: representacionInfo && !representacionInfo.success ? representacionInfo.message : null,
    });
  } catch (error: any) {
    console.error('Error verificando NIF:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
