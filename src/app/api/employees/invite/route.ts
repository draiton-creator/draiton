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

    const { employeeEmail, message } = await request.json();

    if (!employeeEmail) {
      return Response.json({ error: 'Falta el correo del empleado a invitar' }, { status: 400 });
    }

    // Verificar que el usuario actual es una empresa
    const userDocRef = adminDb.collection('users').doc(decodedToken.uid);
    const userSnap = await userDocRef.get();

    if (!userSnap.exists || userSnap.data()?.role !== 'empresa') {
      return Response.json({ error: 'Solo los usuarios empresa pueden invitar empleados' }, { status: 403 });
    }

    // Buscar al usuario free por email
    const usersCollection = adminDb.collection('users');
    const userQuery = usersCollection.where('email', '==', employeeEmail);
    const userSnapshot = await userQuery.get();

    if (userSnapshot.empty) {
      return Response.json({ error: 'No se encontró un usuario con ese correo electrónico' }, { status: 404 });
    }

    const employeeUserDoc = userSnapshot.docs[0];
    const employeeUserData = employeeUserDoc.data();

    if (employeeUserData.role !== 'free') {
      return Response.json({ error: 'El usuario ya tiene un rol diferente a free' }, { status: 400 });
    }

    // Verificar si ya existe una invitación pendiente para este empleado
    const invitationsCollection = adminDb.collection('invitations');
    const existingInvitationQuery = invitationsCollection
      .where('employeeId', '==', employeeUserDoc.id)
      .where('companyId', '==', decodedToken.uid)
      .where('status', '==', 'pending');
    const existingInvitationSnapshot = await existingInvitationQuery.get();

    if (!existingInvitationSnapshot.empty) {
      return Response.json({ error: 'Ya existe una invitación pendiente para este empleado' }, { status: 400 });
    }

    // Crear una invitación
    const invitationId = Date.now().toString();
    const invitationData = {
      id: invitationId,
      companyId: decodedToken.uid, // El ID del usuario empresa que envía la invitación
      companyName: userSnap.data()?.company?.name || 'Empresa sin nombre',
      employeeId: employeeUserDoc.id, // El ID del usuario free que recibe la invitación
      employeeEmail: employeeEmail,
      message: message || 'Te invitamos a unirte a nuestra empresa como empleado.',
      status: 'pending', // pending, accepted, rejected
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)) // Expira en 7 días
    };

    // Guardar la invitación en la colección de invitaciones
    const invitationRef = adminDb.collection('invitations').doc(invitationId);
    await invitationRef.set(invitationData);

    // Crear una notificación para el usuario free
    const notificationId = Date.now().toString();
    const notificationData = {
      recipientId: employeeUserDoc.id, // El ID del usuario free que recibe la notificación
      senderId: decodedToken.uid, // El ID del usuario empresa que envía la invitación
      senderName: userSnap.data()?.company?.name || userSnap.data()?.displayName || 'Empresa', // Nombre del remitente
      type: 'invitation',
      title: 'Nueva Invitación de Empresa',
      message: `La empresa ${userSnap.data()?.company?.name || 'una empresa'} te ha invitado a unirte como empleado.`,
      data: {
        invitationId: invitationId,
        companyId: decodedToken.uid,
        companyName: userSnap.data()?.company?.name || 'Empresa sin nombre'
      },
      isRead: false,
      createdAt: adminDb.firestore.FieldValue.serverTimestamp()
    };

    const notificationRef = adminDb.collection('notifications').doc(notificationId);
    await notificationRef.set(notificationData);

    return Response.json({ 
      success: true, 
      message: 'Invitación enviada correctamente',
      invitationId: invitationId
    });
  } catch (error: any) {
    console.error('Error en la API de invitación de empleado:', error);
    return Response.json({ 
      error: error.message || 'Error interno del servidor' 
    }, { status: 500 });
  }
}