import { NextApiRequest, NextApiResponse } from 'next';
import { getAuth } from 'firebase-admin/auth';
import { db } from '@/lib/firebase/config';
import { collection, getDocs, addDoc } from 'firebase/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Método no permitido' });
  }

  try {
    const { message } = req.body;

    // Validar los datos de entrada
    if (!message) {
      return res.status(400).json({ message: 'Falta el mensaje del anuncio' });
    }

    // Opción 1: Enviar notificaciones push a todos los usuarios (requiere tokens de dispositivo)
    // Opción 2: Guardar el anuncio en una colección para que los clientes lo lean
    
    // Por ahora, vamos a guardar el anuncio en una colección
    await addDoc(collection(db, 'announcements'), {
      message,
      createdAt: new Date(),
      sentBy: 'admin' // En una implementación real, esto vendría del contexto de autenticación
    });

    // En una implementación completa, aquí se enviarían notificaciones push a todos los usuarios
    // usando Firebase Cloud Messaging
    
    return res.status(200).json({ message: 'Anuncio enviado exitosamente' });
  } catch (error: any) {
    console.error('Error al enviar anuncio:', error);
    return res.status(500).json({ 
      message: error.message || 'Error interno al enviar el anuncio' 
    });
  }
}

