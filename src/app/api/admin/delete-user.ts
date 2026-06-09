import { NextApiRequest, NextApiResponse } from 'next';
import { getAuth } from 'firebase-admin/auth';
import { db } from '@/lib/firebase/config';
import { doc, deleteDoc, getDoc } from 'firebase/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Método no permitido' });
  }

  try {
    const { userId } = req.body;

    // Validar los datos de entrada
    if (!userId) {
      return res.status(400).json({ message: 'Falta el ID del usuario' });
    }

    // Verificar que el usuario exista en Firestore antes de eliminarlo de Auth
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      return res.status(404).json({ message: 'Usuario no encontrado en Firestore' });
    }

    // Eliminar usuario de Firebase Auth
    await getAuth().deleteUser(userId);

    // Opcional: Eliminar el documento del usuario en Firestore (ya se hace en la función deleteUser)
    // await deleteDoc(userDocRef);

    return res.status(200).json({ message: 'Usuario eliminado exitosamente de autenticación' });
  } catch (error: any) {
    console.error('Error al eliminar usuario de autenticación:', error);
    return res.status(500).json({ 
      message: error.message || 'Error interno al eliminar el usuario de autenticación' 
    });
  }
}

