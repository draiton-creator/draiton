import { NextResponse } from 'next/server';
import { admin } from '@/lib/firebase-admin';
import { headers } from 'next/headers';

async function getIsAdminFromIdToken(idToken: string): Promise<boolean> {
    try {
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        return decodedToken.admin === true;
    } catch (error) {
        console.error("Error verifying ID token:", error);
        return false;
    }
}

export async function POST(req: Request) {
    const headersList = await headers();
    const authHeader = headersList.get('Authorization');
    const idToken = authHeader?.split('Bearer ')[1];

    if (!idToken) {
        return NextResponse.json({ error: 'Unauthorized. No token provided.' }, { status: 401 });
    }

    const isAdmin = await getIsAdminFromIdToken(idToken);
    if (!isAdmin) {
        return NextResponse.json({ error: 'Forbidden. Only admins can perform this action.' }, { status: 403 });
    }

    try {
        const { userId } = await req.json();
        if (!userId) {
            return NextResponse.json({ error: 'userId to impersonate is required.' }, { status: 400 });
        }

        // Verificar el token del admin para obtener su UID
        const decodedToken = await admin.auth().verifyIdToken(idToken);

        // Validar que el admin no se suplante a sí mismo
        if (decodedToken.uid === userId) {
            return NextResponse.json({ error: 'No puedes suplantarte a ti mismo.' }, { status: 400 });
        }

        // Verificar que el usuario objetivo existe
        let targetUser;
        try {
            targetUser = await admin.auth().getUser(userId);
        } catch (error) {
            return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
        }

        // Generate the custom token for the target user
        const customToken = await admin.auth().createCustomToken(userId);

        // Registrar la suplantación para auditoría
        try {
            const adminDb = admin.firestore();
            await adminDb.collection('admin_impersonations').add({
                adminUid: decodedToken.uid,
                adminEmail: decodedToken.email || 'unknown',
                targetUid: userId,
                targetEmail: targetUser.email || 'unknown',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
            });
        } catch (auditError) {
            console.error('Error logging impersonation to audit:', auditError);
            // No fallar la suplantación si falla el logging, solo registrar el error
        }

        return NextResponse.json({ customToken });

    } catch (error: any) {
        console.error('Error creating custom token for impersonation:', error);
        return NextResponse.json({ error: 'Failed to create custom token.', details: error.message }, { status: 500 });
    }
}