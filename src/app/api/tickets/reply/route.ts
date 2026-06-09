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

    const { ticketId, message, sender, senderId, senderRole } = await request.json();
    
    if (!ticketId || !message || !sender || !senderId) {
      return Response.json({ error: 'Faltan campos requeridos: ticketId, message, sender, senderId' }, { status: 400 });
    }

    // Verificar que el usuario tiene permiso para responder al ticket
    // El usuario debe ser el propietario del ticket o un administrador
    const ticketRef = adminDb.collection('supportTickets').doc(ticketId);
    const ticketSnap = await ticketRef.get();

    if (!ticketSnap.exists) {
      return Response.json({ error: 'Ticket no encontrado' }, { status: 404 });
    }

    const ticketData = ticketSnap.data();
    if (!ticketData) {
      return Response.json({ error: 'Ticket no encontrado' }, { status: 404 });
    }
    const isOwner = ticketData.userId === decodedToken.uid;
    const isAdmin = decodedToken.role === 'admin';

    // Verificar si el usuario actual es el propietario del ticket o es un administrador
    if (!isOwner && !isAdmin) {
      return Response.json({ error: 'No tienes permiso para responder a este ticket.' }, { status: 403 });
    }

    // Crear el objeto de respuesta sin FieldValue.serverTimestamp() para evitar el error
    const newResponse = {
      id: Date.now().toString(),
      message,
      sender,
      senderId,
      senderRole,
      timestamp: new Date() // Usamos un timestamp local temporalmente
    };

    // Añadir la respuesta al array de respuestas usando arrayUnion
    await ticketRef.update({
      responses: admin.firestore.FieldValue.arrayUnion(newResponse),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      status: 'en-progreso' // Cambiar el estado a en-progreso cuando se responde
    });

    return Response.json({
      success: true,
      message: 'Respuesta añadida al ticket exitosamente',
      responseId: newResponse.id
    });
  } catch (error: any) {
    console.error('Error en la API de respuesta a ticket:', error);
    return Response.json({ 
      error: error.message || 'Error interno del servidor' 
    }, { status: 500 });
  }
}