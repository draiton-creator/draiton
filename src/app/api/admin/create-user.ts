import { NextApiRequest, NextApiResponse } from 'next';
import { getAuth } from 'firebase-admin/auth';
import { db } from '@/lib/firebase/config';
import { collection, addDoc } from 'firebase/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Método no permitido' });
    }

    try {
        const { name, email, password, role } = req.body;

        // Validar los datos de entrada
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: 'Faltan campos requeridos' });
        }

        // Crear usuario en Firebase Auth
        const userRecord = await getAuth().createUser({
            email,
            password,
            displayName: name,
        });

        // Guardar información adicional en Firestore
        await addDoc(collection(db, 'users'), {
            uid: userRecord.uid,
            email,
            displayName: name,
            role,
            createdAt: new Date(),
            providerData: [{ providerId: 'password' }],
        });

        return res.status(200).json({ message: 'Usuario creado exitosamente', userId: userRecord.uid });
    } catch (error: any) {
        console.error('Error al crear usuario:', error);
        return res.status(500).json({
            message: error.message || 'Error interno al crear el usuario'
        });
    }
}
