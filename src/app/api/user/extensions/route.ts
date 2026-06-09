import { NextResponse } from 'next/server';
import { admin, adminDb } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

// Helper para verificar la autenticación del usuario desde el servidor
async function getUserIdFromSession() {
    try {
        const sessionCookie = (await cookies()).get('__session')?.value || '';
        const decodedToken = await admin.auth().verifySessionCookie(sessionCookie, true);
        return decodedToken.uid;
    } catch (error) {
        return null;
    }
}

// GET: Obtener las extensiones instaladas de un usuario
export async function GET(req: Request) {
    const userId = await getUserIdFromSession();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const installationsRef = adminDb.collection('users').doc(userId).collection('installed_extensions');
        const snapshot = await installationsRef.get();

        if (snapshot.empty) {
            return NextResponse.json([]);
        }

        const installedExtensions = snapshot.docs.map(doc => doc.data());
        return NextResponse.json(installedExtensions);

    } catch (error: any) {
        console.error('Error fetching user installed extensions:', error);
        return NextResponse.json({ error: 'Failed to fetch user extensions', details: error.message }, { status: 500 });
    }
}

// POST: Instalar una nueva extensión para un usuario
export async function POST(req: Request) {
    const userId = await getUserIdFromSession();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { extensionId } = await req.json();
        if (!extensionId) {
            return NextResponse.json({ error: 'extensionId is required' }, { status: 400 });
        }

        const docRef = adminDb.collection('users').doc(userId).collection('installed_extensions').doc(extensionId);
        
        await docRef.set({
            extensionId,
            installedAt: admin.firestore.FieldValue.serverTimestamp(),
            enabled: true,
            settings: {},
        });

        return NextResponse.json({ success: true, message: `Extension ${extensionId} installed.` });

    } catch (error: any) {
        console.error('Error installing extension:', error);
        return NextResponse.json({ error: 'Failed to install extension', details: error.message }, { status: 500 });
    }
}

// PUT: Activar o desactivar una extensión instalada
export async function PUT(req: Request) {
    const userId = await getUserIdFromSession();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { extensionId, enabled } = await req.json();
        if (!extensionId || typeof enabled !== 'boolean') {
            return NextResponse.json({ error: 'extensionId and enabled (boolean) are required' }, { status: 400 });
        }

        const docRef = adminDb.collection('users').doc(userId).collection('installed_extensions').doc(extensionId);

        await docRef.update({
            enabled,
        });

        return NextResponse.json({ success: true, message: `Extension ${extensionId} status updated to ${enabled}.` });
    
    } catch (error: any) {
        console.error('Error updating extension status:', error);
        return NextResponse.json({ error: 'Failed to update extension status', details: error.message }, { status: 500 });
    }
}

// DELETE: Desinstalar una extensión
export async function DELETE(req: Request) {
    const userId = await getUserIdFromSession();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const { searchParams } = new URL(req.url);
    const extensionId = searchParams.get('id');

    if (!extensionId) {
        return NextResponse.json({ error: 'extensionId is required as a query parameter' }, { status: 400 });
    }

    try {
        const docRef = adminDb.collection('users').doc(userId).collection('installed_extensions').doc(extensionId);
        await docRef.delete();

        return NextResponse.json({ success: true, message: `Extension ${extensionId} uninstalled.` });

    } catch (error: any) {
        console.error('Error uninstalling extension:', error);
        return NextResponse.json({ error: 'Failed to uninstall extension', details: error.message }, { status: 500 });
    }
}

