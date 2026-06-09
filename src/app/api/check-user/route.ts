import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticación
    const token = request.headers.get('authorization')?.split('Bearer ')[1];
    
    if (!token) {
      return Response.json({ error: 'No se proporcionó token de autenticación' }, { status: 401 });
    }

    // Verificar el token con Firebase Admin
    let decodedToken;
    try {
      decodedToken = await getAuth().verifyIdToken(token);
    } catch (error) {
      return Response.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Verificar que el usuario tiene permisos para verificar usuarios
    const userRef = adminDb.collection('users').doc(decodedToken.uid);
    const userSnap = await userRef.get();
    
    if (!userSnap.exists || (userSnap.data()?.role !== 'empresa' && userSnap.data()?.role !== 'admin')) {
      return Response.json({ error: 'Permiso denegado. Solo usuarios empresa o admin pueden verificar usuarios.' }, { status: 403 });
    }

    // Obtener el email de los parámetros de la URL
    const url = new URL(request.url);
    const email = url.searchParams.get('email');

    if (!email) {
      return Response.json({ error: 'Falta el parámetro email' }, { status: 400 });
    }

    // Buscar si existe un usuario con ese email
    const usersCollection = adminDb.collection('users');
    const userQuery = usersCollection.where('email', '==', email);
    const userSnapshot = await userQuery.get();

    const exists = !userSnapshot.empty;
    let userData: ({ id: string } & FirebaseFirestore.DocumentData) | null = null;

    if (exists) {
      const userDoc = userSnapshot.docs[0];
      userData = {
        id: userDoc.id,
        ...userDoc.data()
      };
    }

    return Response.json({ 
      exists: exists,
      user: userData ? {
        id: userData.id,
        role: userData.role,
        displayName: userData.displayName,
        email: userData.email
      } : null
    });
  } catch (error: any) {
    console.error('Error en la API de verificación de usuario:', error);
    return Response.json({ 
      error: error.message || 'Error interno del servidor' 
    }, { status: 500 });
  }
}