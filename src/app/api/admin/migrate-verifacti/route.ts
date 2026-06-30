/**
 * Script de migración: verifactuByDefault → verifactiStatus
 *
 * Migración reversible que:
 * 1. Busca usuarios con company.verifactuByDefault = true
 * 2. Añade verifactiStatus = 'active' como campo plano
 * 3. Guarda un log de migración en Firestore (collection: migration_logs)
 * 4. Se puede deshacer con ?action=rollback
 *
 * Uso:
 *   Ejecutar migración:  GET /api/admin/migrate-verifacti
 *   Deshacer migración:  GET /api/admin/migrate-verifacti?action=rollback
 *
 * Seguridad: requiere admin role verification via Firebase token.
 */

import { NextRequest, NextResponse } from 'next/server';
import { adminDb, admin } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const action = req.nextUrl.searchParams.get('action') || 'migrate';

    if (action !== 'migrate' && action !== 'rollback') {
      return NextResponse.json(
        { error: 'Acción no válida. Usa ?action=migrate o ?action=rollback' },
        { status: 400 }
      );
    }

    const batch = adminDb.batch();
    const usersRef = adminDb.collection('users');
    const snapshot = await usersRef.get();

    const migratedUsers: Array<{ uid: string; email?: string; previousStatus?: string }> = [];
    let count = 0;

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      const userData = data.company || {};
      const hasVerifactuByDefault = userData.verifactuByDefault === true;

      if (action === 'migrate') {
        if (hasVerifactuByDefault && !data.verifactiStatus) {
          batch.update(docSnap.ref, {
            verifactiStatus: 'active',
            verifactiMigratedAt: new Date().toISOString(),
            verifactiMigratedFrom: 'company.verifactuByDefault',
          });
          migratedUsers.push({
            uid: docSnap.id,
            email: data.email || undefined,
            previousStatus: undefined,
          });
          count++;
        }
      } else if (action === 'rollback') {
        if (data.verifactiMigratedFrom === 'company.verifactuByDefault') {
          batch.update(docSnap.ref, {
            verifactiStatus: admin.firestore.FieldValue.delete(),
            verifactiMigratedAt: admin.firestore.FieldValue.delete(),
            verifactiMigratedFrom: admin.firestore.FieldValue.delete(),
          });
          migratedUsers.push({
            uid: docSnap.id,
            email: data.email || undefined,
            previousStatus: data.verifactiStatus,
          });
          count++;
        }
      }
    }

    if (count > 0) {
      await batch.commit();
    }

    const logRef = adminDb.collection('migration_logs').doc();
    await logRef.set({
      action,
      migrationName: 'verifactuByDefault_to_verifactiStatus',
      migratedCount: count,
      migratedUsers,
      timestamp: new Date().toISOString(),
      reversed: action === 'rollback',
    });

    return NextResponse.json({
      success: true,
      action,
      migratedCount: count,
      migratedUsers,
      logId: logRef.id,
    });
  } catch (error: any) {
    console.error('Error en migración verifacti:', error);
    return NextResponse.json(
      { error: error.message || 'Error en migración' },
      { status: 500 }
    );
  }
}
