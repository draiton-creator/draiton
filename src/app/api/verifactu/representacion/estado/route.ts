import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { nifsClient } from '@/lib/verifacti/nifs-api';
import { FieldValue } from 'firebase-admin/firestore';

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

    if (userData.verifactiStatus !== 'active') {
      return NextResponse.json({ error: 'Verifactu no está activado' }, { status: 403 });
    }

    const nif = userData.verifactiNifId || userData.company?.cif;
    if (!nif) {
      return NextResponse.json({ error: 'No hay NIF configurado' }, { status: 400 });
    }

    const result = await nifsClient.estadoRepresentacion(nif);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 });
    }

    // Sincronizar estado en Firestore
    const apiStatus = result.data?.estado || result.data?.status || 'unknown';
    let firestoreStatus = userData.verifactiRepresentacionStatus || 'none';

    if (apiStatus === 'firmado' || apiStatus === 'signed' || apiStatus === 'accepted') {
      firestoreStatus = 'signed';
    } else if (apiStatus === 'pendiente' || apiStatus === 'pending') {
      firestoreStatus = 'pending';
    } else if (apiStatus === 'rechazado' || apiStatus === 'rejected') {
      firestoreStatus = 'rejected';
    } else if (apiStatus === 'none' || apiStatus === 'no_registrado') {
      firestoreStatus = 'none';
    }

    if (firestoreStatus !== (userData.verifactiRepresentacionStatus || 'none')) {
      await adminDb.collection('users').doc(userId).update({
        verifactiRepresentacionStatus: firestoreStatus,
      });
    }

    return NextResponse.json({
      success: true,
      status: firestoreStatus,
      apiData: result.data,
    });
  } catch (error: any) {
    console.error('Error obteniendo estado de representación:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
