import { NextResponse } from 'next/server';
import { syncAdminCustomClaims } from '@/lib/firebase/admin-actions';
import { headers } from 'next/headers';
import { admin } from '@/lib/firebase-admin';
import { adminDb } from '@/lib/firebase-admin';

/**
 * Verifica si un token pertenece a un usuario admin.
 * Verifica tanto el custom claim como el rol en Firestore.
 */
async function getIsAdminFromIdToken(idToken: string): Promise<boolean> {
    try {
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        // Verificar tanto el custom claim como el rol en Firestore
        const userDoc = await adminDb.collection('users').doc(decodedToken.uid).get();
        return userDoc.data()?.role === 'admin';
    } catch (error) {
        console.error("Error verifying admin status:", error);
        return false;
    }
}

/**
 * Endpoint para sincronizar custom claims de todos los usuarios admin existentes.
 * Este endpoint solo debe ejecutarse cuando sea necesario, típicamente una vez
 * después de implementar el sistema de custom claims.
 */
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
        const result = await syncAdminCustomClaims();
        return NextResponse.json({
            message: 'Custom claims synchronized successfully.',
            synced: result.synced,
            errors: result.errors,
            timestamp: new Date().toISOString()
        });
    } catch (error: any) {
        console.error('Error syncing admin claims:', error);
        return NextResponse.json({
            error: 'Failed to sync admin claims.',
            details: error.message
        }, { status: 500 });
    }
}
