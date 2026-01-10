// src/app/api/admin/extensions/route.ts
import { NextResponse } from 'next/server';
import { admin, adminDb } from '@/lib/firebase-admin';
import { ExtensionSchema } from '@/lib/schemas/extensions';
import { v4 as uuidv4 } from 'uuid';

// TODO: Implementar una función de middleware para verificar si el usuario es administrador.
// Por ahora, asumiremos que esta función existe y se puede llamar.
async function isAdmin(request: Request): Promise<boolean> {
  // Aquí iría la lógica para obtener el token de la cabecera, verificarlo
  // y comprobar si el custom claim 'admin' es true.
  // Ejemplo:
  // const sessionCookie = request.cookies.get('session')?.value || '';
  // try {
  //   const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
  //   return decodedClaims.admin === true;
  // } catch (error) {
  //   return false;
  // }
  console.warn('Saltando la verificación de administrador. Implementar en producción.');
  return true; 
}


export async function POST(request: Request) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const name = formData.get('name') as string;
    const version = formData.get('version') as string;
    const description = formData.get('description') as string;
    const author = formData.get('author') as string;
    const type = formData.get('type') as 'free' | 'paid';
    const price = formData.get('price') as string;
    const priceUnit = formData.get('priceUnit') as string; // Añadido
    const benefitsRaw = formData.get('benefits') as string;
    const compatibilityRaw = formData.get('compatibility') as string;
    const installationInstructions = formData.get('installationInstructions') as string;
    const iconFile = formData.get('icon') as File;
    const packageFile = formData.get('package') as File;

    if (!name || !version || !type || !iconFile || !packageFile) {
      return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 });
    }

    const bucket = admin.storage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    const extensionId = uuidv4();

    // 1. Subir el icono
    const iconFileName = `extensions/${extensionId}/icon${iconFile.name.substring(iconFile.name.lastIndexOf('.'))}`;
    const iconBuffer = Buffer.from(await iconFile.arrayBuffer());
    const iconFileRef = bucket.file(iconFileName);
    await iconFileRef.save(iconBuffer, {
      metadata: { contentType: iconFile.type },
    });
    const [iconUrl] = await iconFileRef.getSignedUrl({
        action: 'read',
        expires: '01-01-2500' // URL "permanente"
    });

    // 2. Subir el paquete .zip
    const packageFileName = `extensions/${extensionId}/package.zip`;
    const packageBuffer = Buffer.from(await packageFile.arrayBuffer());
    const packageFileRef = bucket.file(packageFileName);
    await packageFileRef.save(packageBuffer, {
      metadata: { contentType: packageFile.type },
    });
    const [packageUrl] = await packageFileRef.getSignedUrl({
        action: 'read',
        expires: '01-01-2500'
    });

    // 3. Crear el documento en Firestore
    const newExtensionData: Partial<Extension> = {
      id: extensionId,
      name,
      version,
      description,
      author,
      iconUrl,
      packageUrl,
      active: true,
      type,
      installationInstructions: installationInstructions || '',
      benefits: benefitsRaw ? benefitsRaw.split(',').map(s => s.trim()) : [],
      compatibility: compatibilityRaw ? compatibilityRaw.split(',').map(s => s.trim()) : [],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    
    if (type === 'paid' && price) {
        newExtensionData.price = parseFloat(price);
        if (priceUnit) { // Añadido
            newExtensionData.priceUnit = priceUnit;
        }
    }

    // Validar con Zod antes de guardar
    const validatedData = ExtensionSchema.parse(newExtensionData);

    const docRef = adminDb.collection('extensions_catalog').doc(extensionId);
    await docRef.set(validatedData);

    return NextResponse.json({ 
        message: 'Extensión subida con éxito', 
        extensionId: extensionId,
        data: validatedData
    }, { status: 201 });

  } catch (error) {
    console.error('Error al subir la extensión:', error);
    // Si el error es de Zod, devolvemos un mensaje más específico
    if (error instanceof Error && (error as any).issues) {
      return NextResponse.json({ error: 'Datos de la extensión no válidos', details: (error as any).issues }, { status: 400 });
    }
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function GET(request: Request) {
    if (!(await isAdmin(request))) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    try {
        const snapshot = await adminDb.collection('extensions_catalog').orderBy('createdAt', 'desc').get();
        if (snapshot.empty) {
            return NextResponse.json([], { status: 200 });
        }
        const extensions = snapshot.docs.map(doc => doc.data());
        return NextResponse.json(extensions, { status: 200 });
    } catch (error) {
        console.error('Error al listar las extensiones:', error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    if (!(await isAdmin(request))) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Falta el ID de la extensión' }, { status: 400 });
        }

        const docRef = adminDb.collection('extensions_catalog').doc(id);
        const doc = await docRef.get();

        if (!doc.exists) {
            return NextResponse.json({ error: 'Extensión no encontrada' }, { status: 404 });
        }

        // Eliminar archivos de Firebase Storage
        const bucket = admin.storage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
        const folderPath = `extensions/${id}`;
        
        try {
            await bucket.deleteFiles({ prefix: folderPath });
        } catch (storageError) {
            console.warn(`No se pudieron eliminar los archivos en ${folderPath}. Puede que ya no existan.`, storageError);
        }

        // Eliminar documento de Firestore
        await docRef.delete();

        return NextResponse.json({ message: 'Extensión eliminada con éxito' }, { status: 200 });

    } catch (error) {
        console.error('Error al eliminar la extensión:', error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Falta el ID de la extensión' }, { status: 400 });
    }

    const body = await request.json();
    
    // Preparamos los datos para la actualización
    const dataToUpdate: any = { ...body };
    if (body.benefits && typeof body.benefits === 'string') {
      dataToUpdate.benefits = body.benefits.split(',').map((s:string) => s.trim());
    }
    if (body.compatibility && typeof body.compatibility === 'string') {
      dataToUpdate.compatibility = body.compatibility.split(',').map((s:string) => s.trim());
    }
     if (body.price && typeof body.price === 'string') {
      dataToUpdate.price = parseFloat(body.price);
    }
    dataToUpdate.updatedAt = admin.firestore.FieldValue.serverTimestamp();

    const docRef = adminDb.collection('extensions_catalog').doc(id);
    await docRef.update(dataToUpdate);

    return NextResponse.json({ message: 'Extensión actualizada con éxito' }, { status: 200 });

  } catch (error) {
    console.error('Error al actualizar la extensión:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
