// src/lib/tax-alerts-manager.ts

import { TaxAlert } from '@/components/tax-alerts/types';
import { 
  getUserTaxAlertsClient, 
  createTaxAlertClient, 
  updateTaxAlertClient, 
  deleteTaxAlertClient 
} from './firebase/client-tax-alerts-actions';

// Función para obtener todas las alertas fiscales de un usuario
export async function getAllTaxAlerts(userId: string): Promise<TaxAlert[]> {
  try {
    const alerts = await getUserTaxAlertsClient(userId);
    return alerts;
  } catch (error) {
    console.error('Error obteniendo alertas fiscales:', error);
    return [];
  }
}

// Función para crear una nueva alerta fiscal
export async function createTaxAlert(alertData: Omit<TaxAlert, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    const alertId = await createTaxAlertClient(alertData);
    return alertId;
  } catch (error) {
    console.error('Error creando alerta fiscal:', error);
    throw error;
  }
}

// Función para actualizar una alerta fiscal existente
export async function updateTaxAlert(alertId: string, updateData: Partial<Omit<TaxAlert, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>): Promise<void> {
  try {
    await updateTaxAlertClient(alertId, updateData);
  } catch (error) {
    console.error('Error actualizando alerta fiscal:', error);
    throw error;
  }
}

// Función para eliminar una alerta fiscal
export async function deleteTaxAlert(alertId: string): Promise<void> {
  try {
    await deleteTaxAlertClient(alertId);
  } catch (error) {
    console.error('Error eliminando alerta fiscal:', error);
    throw error;
  }
}

// Función para obtener alertas próximas (vencimientos en los próximos días)
export async function getUpcomingTaxAlerts(userId: string, daysAhead: number = 30): Promise<TaxAlert[]> {
  try {
    const allAlerts = await getAllTaxAlerts(userId);
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);
    
    return allAlerts.filter(alert => {
      return alert.dueDate >= today && alert.dueDate <= futureDate;
    }).sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  } catch (error) {
    console.error('Error obteniendo alertas próximas:', error);
    return [];
  }
}

// Función para obtener alertas vencidas
export async function getOverdueTaxAlerts(userId: string): Promise<TaxAlert[]> {
  try {
    const allAlerts = await getAllTaxAlerts(userId);
    const today = new Date();
    
    return allAlerts.filter(alert => {
      return alert.dueDate < today && alert.status !== 'completed';
    }).sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  } catch (error) {
    console.error('Error obteniendo alertas vencidas:', error);
    return [];
  }
}