import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { deleteDoc, doc, getDoc } from 'firebase/firestore';

export async function DELETE(request: NextRequest) {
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

    // Obtener el ID del empleado a eliminar de los parámetros de la URL
    const url = new URL(request.url);
    const employeeId = url.searchParams.get('id');
    
    if (!employeeId) {
      return Response.json({ error: 'ID de empleado no proporcionado' }, { status: 400 });
    }

    // Verificar que el usuario es de tipo empresa y es el propietario
    const userRef = adminDb.collection('users').doc(decodedToken.uid);
    const userSnap = await userRef.get();
    
    if (!userSnap.exists || (userSnap.data()?.role !== 'empresa' && userSnap.data()?.role !== 'admin')) {
      return Response.json({ error: 'Permiso denegado. Solo los usuarios de tipo "empresa" o "admin" pueden eliminar empleados.' }, { status: 403 });
    }

    // Verificar que el empleado pertenece al usuario actual
    const employeeRef = adminDb.collection('employees').doc(employeeId);
    const employeeSnap = await employeeRef.get();
    
    if (!employeeSnap.exists) {
      return Response.json({ error: 'Empleado no encontrado' }, { status: 404 });
    }

    const employeeData = employeeSnap.data();
    if (employeeData?.ownerId !== decodedToken.uid && userSnap.data()?.role !== 'admin') {
      return Response.json({ error: 'No tienes permiso para eliminar este empleado.' }, { status: 403 });
    }

    // Eliminar el empleado de la colección 'employees'
    await deleteDoc(employeeRef);

    // Eliminar también el usuario de la colección 'users'
    const userDocRef = adminDb.collection('users').doc(employeeId);
    await deleteDoc(userDocRef);

    // Opcional: Eliminar también el usuario de Firebase Authentication
    try {
      await getAuth().deleteUser(employeeId);
    } catch (authError) {
      console.warn(`No se pudo eliminar el usuario de autenticación ${employeeId}:`, authError);
      // Continuar con la operación aunque falle la eliminación de auth
    }

    return Response.json({ success: true, message: 'Empleado eliminado exitosamente' });
  } catch (error: any) {
    console.error('Error en la API de eliminación de empleado:', error);
    return Response.json({ 
      error: error.message || 'Error interno del servidor' 
    }, { status: 500 });
  }
}