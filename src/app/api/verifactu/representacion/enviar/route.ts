import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { nifsClient } from '@/lib/verifacti/nifs-api';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const userId = formData.get('userId') as string;
    const file = formData.get('file') as File;

    if (!userId) {
      return NextResponse.json({ error: 'userId es obligatorio' }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ error: 'Archivo PDF firmado es obligatorio' }, { status: 400 });
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'El archivo debe ser un PDF' }, { status: 400 });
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

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await nifsClient.enviarModeloRepresentacion(nif, buffer);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 });
    }

    // Marcar como signed en Firestore
    await adminDb.collection('users').doc(userId).update({
      verifactiRepresentacionStatus: 'signed',
    });

    // Log
    await adminDb.collection('verifacti_logs').add({
      action: 'representacion_signed',
      userId,
      nif,
      timestamp: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Modelo de representación firmado enviado correctamente.',
    });
  } catch (error: any) {
    console.error('Error enviando modelo de representación firmado:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
