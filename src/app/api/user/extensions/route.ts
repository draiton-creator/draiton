import { NextResponse } from 'next/server';
import { admin, adminDb } from '@/lib/firebase-admin';
import { UserExtensionInstallationSchema } from '@/lib/schemas/extensions';
import { v4 as uuidv4 } from 'uuid';

// TODO: Mover a un middleware o helper de autenticación
async function getUserIdFromRequest(request: Request): Promise<string | null> {
  // Esta es una simulación. Reemplazar con tu lógica de sesión real.
  const sessionHeader = request.headers.get('Authorization');
  if (sessionHeader?.startsWith('Bearer ')) {
    const idToken = sessionHeader.substring(7);
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      return decodedToken.uid;
    } catch (error) {
      console.error("Error al verificar el token:", error);
      return null;
    }
  }
  console.warn("Simulando ID de usuario. Implementar autenticación real.");
  // Simulación para desarrollo si no hay token. ¡ELIMINAR EN PRODUCCIÓN!
  return process.env.NODE_ENV === 'development' ? 'dev_user_id' : null;
}

export async function GET(request: Request) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const snapshot = await adminDb
      .collection('users')
      .doc(userId)
      .collection('installed_extensions')
      .get();
      
    if (snapshot.empty) {
      return NextResponse.json([], { status: 200 });
    }
    
    const installedExtensions = snapshot.docs.map(doc => doc.data());
    return NextResponse.json(installedExtensions, { status: 200 });

  } catch (error) {
    console.error(`Error al listar las extensiones para el usuario ${userId}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { extensionId } = await request.json();
    if (!extensionId) {
      return NextResponse.json({ error: 'Falta el ID de la extensión' }, { status: 400 });
    }

    // Verificar que la extensión exista en el catálogo
    const extensionDoc = await adminDb.collection('extensions_catalog').doc(extensionId).get();
    if (!extensionDoc.exists) {
      return NextResponse.json({ error: 'La extensión no existe' }, { status: 404 });
    }

    // Verificar si ya está instalada
    const installationRef = adminDb.collection('users').doc(userId).collection('installed_extensions').doc(extensionId);
    const currentInstallation = await installationRef.get();
    if (currentInstallation.exists) {
      return NextResponse.json({ error: 'La extensión ya está instalada' }, { status: 409 });
    }

    const newInstallation = {
      installationId: uuidv4(),
      extensionId,
      userId,
      installedAt: admin.firestore.FieldValue.serverTimestamp(),
      enabled: true,
      settings: {}, // Ajustes por defecto
    };

    const validatedData = UserExtensionInstallationSchema.parse(newInstallation);
    await installationRef.set(validatedData);

    return NextResponse.json({ message: 'Extensión instalada con éxito', data: validatedData }, { status: 201 });

  } catch (error) {
    console.error(`Error al instalar la extensión para el usuario ${userId}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const extensionId = searchParams.get('id');
    if (!extensionId) {
      return NextResponse.json({ error: 'Falta el ID de la extensión' }, { status: 400 });
    }

    const docRef = adminDb.collection('users').doc(userId).collection('installed_extensions').doc(extensionId);
    if (!(await docRef.get()).exists) {
      return NextResponse.json({ error: 'La extensión no está instalada' }, { status: 404 });
    }

    await docRef.delete();
    return NextResponse.json({ message: 'Extensión desinstalada con éxito' }, { status: 200 });

  } catch (error) {
    console.error(`Error al desinstalar la extensión para el usuario ${userId}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    try {
        const { extensionId, enabled } = await request.json();
        if (!extensionId || typeof enabled !== 'boolean') {
            return NextResponse.json({ error: 'Faltan parámetros requeridos (extensionId, enabled)' }, { status: 400 });
        }

        const docRef = adminDb.collection('users').doc(userId).collection('installed_extensions').doc(extensionId);
        if (!(await docRef.get()).exists) {
            return NextResponse.json({ error: 'La extensión no está instalada' }, { status: 404 });
        }

        await docRef.update({ enabled });
        return NextResponse.json({ message: `Extensión ${enabled ? 'activada' : 'desactivada'} con éxito` }, { status: 200 });

    } catch (error) {
        console.error(`Error al actualizar la extensión para el usuario ${userId}:`, error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}
