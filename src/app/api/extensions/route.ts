import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic'; // Asegura que la ruta no sea cacheada

export async function GET() {
  try {
    const extensionsRef = adminDb.collection('extensions_catalog');
    const snapshot = await extensionsRef.get();

    if (snapshot.empty) {
      return NextResponse.json([]);
    }

    const extensions = snapshot.docs.map(doc => {
        const data = doc.data();
        // Asegurarse de que los campos de array se devuelven como arrays
        return {
            ...data,
            benefits: data.benefits || [],
            compatibility: data.compatibility || [],
        };
    });

    return NextResponse.json(extensions);

  } catch (error: any) {
    console.error('Error fetching extensions catalog:', error);
    return NextResponse.json({ error: 'Failed to fetch extensions catalog', details: error.message }, { status: 500 });
  }
}