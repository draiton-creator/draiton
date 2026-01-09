// src/app/api/extensions/route.ts
// Este endpoint será público y devolverá el catálogo de extensiones activas.

import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(request: Request) {
  try {
    const snapshot = await adminDb
      .collection('extensions_catalog')
      .orderBy('createdAt', 'desc')
      .get();
      
    if (snapshot.empty) {
      return NextResponse.json([], { status: 200 });
    }
    
    // Filtramos en el servidor para evitar la necesidad de un índice compuesto
    const extensions = snapshot.docs
      .map(doc => doc.data())
      .filter(ext => ext.active === true);
      
    return NextResponse.json(extensions, { status: 200 });

  } catch (error) {
    console.error('Error al listar las extensiones públicas:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
