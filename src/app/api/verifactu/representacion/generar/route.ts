import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { nifsClient } from '@/lib/verifacti/nifs-api';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId } = body;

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

    const company = userData.company || {};
    const address = company.address || {};

    // Determinar tipo de entidad: si el NIF empieza por letra, es jurídica
    const isFirstCharLetter = /^[A-HJ-NP-SVW]/i.test(nif);
    const tipoEntidad = isFirstCharLetter ? 'juridica' : 'fisica';

    const entityData: any = { tipo_entidad: tipoEntidad };

    if (tipoEntidad === 'fisica') {
      entityData.nombre = company.name || '';
      entityData.municipio = address.city || '';
      entityData.calle = address.addressLine1 || '';
      entityData.numero = address.addressLine2 || '';
    } else {
      entityData.nombre_entidad = company.name || '';
      entityData.municipio_entidad = address.city || '';
      entityData.calle_entidad = address.addressLine1 || '';
      entityData.numero_entidad = address.addressLine2 || '';
      // Representante legal — usar datos del usuario si disponibles
      entityData.nombre_representante = userData.displayName || '';
      entityData.nif_representante = nif;
      entityData.municipio_representante = address.city || '';
      entityData.calle_representante = address.addressLine1 || '';
      entityData.numero_representante = address.addressLine2 || '';
    }

    const result = await nifsClient.generarModeloRepresentacion(nif, entityData);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 });
    }

    // Marcar como pending en Firestore
    await adminDb.collection('users').doc(userId).update({
      verifactiRepresentacionStatus: 'pending',
    });

    // Devolver el PDF como respuesta binaria
    const pdfBuffer = new Uint8Array(result.data as Buffer);
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="modelo-representacion-${nif}.pdf"`,
      },
    });
  } catch (error: any) {
    console.error('Error generando modelo de representación:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
