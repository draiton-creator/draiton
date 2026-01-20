// src/lib/firebase/client-tax-alerts-actions.ts

import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from './config';
import { TaxAlert } from '@/components/tax-alerts/types';

// Función para obtener las alertas de impuestos de un usuario
export async function getUserTaxAlertsClient(userId: string): Promise<TaxAlert[]> {
  if (!db) {
    throw new Error("La base de datos no está inicializada.");
  }
  
  try {
    const alertsRef = collection(db, 'tax_alerts');
    const q = query(alertsRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    
    const alerts: TaxAlert[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      alerts.push({
        id: doc.id,
        userId: data.userId,
        taxModel: data.taxModel,
        modelName: data.modelName,
        dueDate: data.dueDate.toDate ? data.dueDate.toDate() : data.dueDate,
        frequency: data.frequency,
        status: data.status,
        reminderDays: data.reminderDays || [7, 3, 1],
        notificationChannels: data.notificationChannels || {
          email: true,
          push: true,
          dashboard: true
        },
        createdAt: data.createdAt.toDate ? data.createdAt.toDate() : data.createdAt,
        updatedAt: data.updatedAt.toDate ? data.updatedAt.toDate() : data.updatedAt,
      });
    });
    
    return alerts;
  } catch (error) {
    console.error("Error obteniendo alertas de impuestos:", error);
    throw new Error("No se pudieron obtener las alertas de impuestos.");
  }
}

// Función para crear una nueva alerta de impuesto
export async function createTaxAlertClient(alertData: Omit<TaxAlert, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  if (!db) {
    throw new Error("La base de datos no está inicializada.");
  }
  
  try {
    const alertsRef = collection(db, 'tax_alerts');
    const newAlert = {
      ...alertData,
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date()),
    };
    
    const docRef = await addDoc(alertsRef, newAlert);
    return docRef.id;
  } catch (error) {
    console.error("Error creando alerta de impuesto:", error);
    throw new Error("No se pudo crear la alerta de impuesto.");
  }
}

// Función para actualizar una alerta de impuesto
export async function updateTaxAlertClient(alertId: string, updateData: Partial<Omit<TaxAlert, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>): Promise<void> {
  if (!db) {
    throw new Error("La base de datos no está inicializada.");
  }
  
  try {
    const alertRef = doc(db, 'tax_alerts', alertId);
    await updateDoc(alertRef, {
      ...updateData,
      updatedAt: Timestamp.fromDate(new Date()),
    });
  } catch (error) {
    console.error("Error actualizando alerta de impuesto:", error);
    throw new Error("No se pudo actualizar la alerta de impuesto.");
  }
}

// Función para eliminar una alerta de impuesto
export async function deleteTaxAlertClient(alertId: string): Promise<void> {
  if (!db) {
    throw new Error("La base de datos no está inicializada.");
  }
  
  try {
    const alertRef = doc(db, 'tax_alerts', alertId);
    await deleteDoc(alertRef);
  } catch (error) {
    console.error("Error eliminando alerta de impuesto:", error);
    throw new Error("No se pudo eliminar la alerta de impuesto.");
  }
}