import { db } from '@/lib/firebase/config';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy, limit } from 'firebase/firestore';

export interface AuditLog {
  id?: string;
  action: string;
  userId: string;
  userName: string;
  targetUserId?: string;
  targetUserName?: string;
  details?: Record<string, any>;
  timestamp: any; // serverTimestamp
  ipAddress?: string;
  userAgent?: string;
}

export interface LogQueryOptions {
  limit?: number;
  action?: string;
  userId?: string;
  targetUserId?: string;
  startDate?: Date;
  endDate?: Date;
}

export class AuditLogger {
  private static collectionName = 'audit-logs';

  static async logEvent(logData: Omit<AuditLog, 'timestamp' | 'id'>): Promise<void> {
    try {
      await addDoc(collection(db, this.collectionName), {
        ...logData,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error al registrar evento de auditoría:', error);
      // No lanzamos el error para que no afecte la funcionalidad principal
    }
  }

  static async getLogs(options: LogQueryOptions = {}): Promise<AuditLog[]> {
    try {
      let logsQuery = query(collection(db, this.collectionName));

      // Aplicar filtros según las opciones
      if (options.action) {
        logsQuery = query(logsQuery, where('action', '==', options.action));
      }

      if (options.userId) {
        logsQuery = query(logsQuery, where('userId', '==', options.userId));
      }

      if (options.targetUserId) {
        logsQuery = query(logsQuery, where('targetUserId', '==', options.targetUserId));
      }

      if (options.startDate) {
        logsQuery = query(logsQuery, where('timestamp', '>=', options.startDate));
      }

      if (options.endDate) {
        logsQuery = query(logsQuery, where('timestamp', '<=', options.endDate));
      }

      // Ordenar por timestamp descendente (más recientes primero)
      logsQuery = query(logsQuery, orderBy('timestamp', 'desc'));

      // Aplicar límite si se especifica
      if (options.limit) {
        logsQuery = query(logsQuery, limit(options.limit));
      }

      const snapshot = await getDocs(logsQuery);

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as AuditLog));
    } catch (error) {
      console.error('Error al obtener logs de auditoría:', error);
      return [];
    }
  }

  // Método para registrar eventos comunes
  static async logUserAction(
    action: string,
    userId: string,
    userName: string,
    targetUserId?: string,
    targetUserName?: string,
    details?: Record<string, any>
  ): Promise<void> {
    await this.logEvent({
      action,
      userId,
      userName,
      targetUserId,
      targetUserName,
      details
    });
  }
}

// Exportar función para compatibilidad con implementaciones anteriores
export const logAuditEvent = async (logData: Omit<AuditLog, 'timestamp' | 'id'>) => {
  await AuditLogger.logEvent(logData);
};
