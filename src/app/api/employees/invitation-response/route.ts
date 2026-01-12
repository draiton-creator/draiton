import { NextRequest } from 'next/server';
import { adminDb, admin } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';

export async function POST(request: NextRequest) {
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

    const { invitationId, action } = await request.json(); // action puede ser 'accept' o 'reject'

    if (!invitationId || !action) {
      return Response.json({ error: 'Faltan parámetros: invitationId y action son requeridos' }, { status: 400 });
    }

    if (action !== 'accept' && action !== 'reject') {
      return Response.json({ error: 'La acción debe ser "accept" o "reject"' }, { status: 400 });
    }

    // Obtener la invitación
    const invitationRef = adminDb.collection('invitations').doc(invitationId);
    const invitationSnap = await invitationRef.get();

    if (!invitationSnap.exists) {
      return Response.json({ error: 'Invitación no encontrada' }, { status: 404 });
    }

    const invitationData = invitationSnap.data();

    // Verificar que el usuario que acepta/rechaza es el destinatario de la invitación
    if (invitationData?.employeeId !== decodedToken.uid) {
      return Response.json({ error: 'No tienes permiso para aceptar/rechazar esta invitación' }, { status: 403 });
    }

    // Verificar que la invitación no ha expirado
    const now = new Date();
    const expiresAt = invitationData.expiresAt?.toDate ? invitationData.expiresAt.toDate() : new Date(invitationData.expiresAt);

    if (now > expiresAt) {
      return Response.json({ error: 'La invitación ha expirado' }, { status: 400 });
    }

    // Verificar que la invitación aún está pendiente
    if (invitationData.status !== 'pending') {
      return Response.json({ error: 'Esta invitación ya ha sido procesada' }, { status: 400 });
    }

    // Actualizar el estado de la invitación
    await invitationRef.update({
      status: action,
      respondedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    if (action === 'accept') {
      // Si se acepta, actualizar el rol del usuario y su empresa
      const userRef = adminDb.collection('users').doc(decodedToken.uid);
      await userRef.update({
        role: 'employee',
        companyOwnerId: invitationData.companyId,
        employeeCompanyId: invitationData.companyId // Campo adicional para referencia
      });

      // Actualizar el documento de empleado en la colección employees
      const employeeRef = adminDb.collection('employees').doc(decodedToken.uid);
      const employeeSnap = await employeeRef.get();

      // Obtener los datos del usuario para nombre y correo
      const userSnap = await userRef.get();
      const userData = userSnap.data();

      if (!employeeSnap.exists) {
        // Crear un documento de empleado si no existe
        await employeeRef.set({
          id: decodedToken.uid,
          userId: decodedToken.uid,
          ownerId: invitationData.companyId, // El ID de la empresa que lo invitó
          name: invitationData.employeeName || userData?.displayName || userData?.email?.split('@')[0],
          email: invitationData.employeeEmail || userData?.email,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          status: 'active'
        });
      } else {
        // Actualizar el empleado existente con el nuevo ownerId
        await employeeRef.update({
          ownerId: invitationData.companyId,
          status: 'active'
        });
      }
    }

    return Response.json({
      success: true,
      message: `Invitación ${action === 'accept' ? 'aceptada' : 'rechazada'} correctamente`,
      action: action
    });
  } catch (error: any) {
    console.error('Error en la API de respuesta a invitación de empleado:', error);
    return Response.json({
      error: error.message || 'Error interno del servidor'
    }, { status: 500 });
  }
}