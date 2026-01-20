// src/lib/tax-calendar-generator.ts

import { TaxAlert } from '@/components/tax-alerts/types';
import { calculateTaxDeadline, getNextTaxDeadlines } from './tax-deadlines-calculator';

// Función para generar alertas fiscales basadas en el calendario oficial de impuestos
export function generateOfficialTaxAlerts(userId: string, models: string[] = ['303', '130', '111', '347']): TaxAlert[] {
  const deadlines = getNextTaxDeadlines(models);
  
  return deadlines.map((deadline, index) => ({
    id: `official-${deadline.model}-${Date.now()}-${index}`, // Generar ID único
    userId,
    taxModel: deadline.model,
    modelName: deadline.modelName,
    dueDate: deadline.deadline,
    frequency: deadline.frequency,
    status: 'pending',
    reminderDays: [7, 3, 1], // Días típicos de recordatorio
    notificationChannels: {
      email: true,
      push: true,
      dashboard: true
    },
    createdAt: new Date(),
    updatedAt: new Date()
  }));
}

// Función para verificar si una alerta ya existe en una lista
export function alertExists(alerts: TaxAlert[], newAlert: TaxAlert): boolean {
  return alerts.some(alert => 
    alert.taxModel === newAlert.taxModel && 
    alert.dueDate.getTime() === newAlert.dueDate.getTime()
  );
}

// Función para filtrar alertas duplicadas
export function filterDuplicateAlerts(existingAlerts: TaxAlert[], newAlerts: TaxAlert[]): TaxAlert[] {
  return newAlerts.filter(newAlert => !alertExists(existingAlerts, newAlert));
}

// Función para actualizar las fechas de vencimiento de alertas existentes si han cambiado
export function updateExistingAlerts(existingAlerts: TaxAlert[], officialAlerts: TaxAlert[]): TaxAlert[] {
  return existingAlerts.map(existingAlert => {
    const officialAlert = officialAlerts.find(official => 
      official.taxModel === existingAlert.taxModel
    );
    
    if (officialAlert && officialAlert.dueDate.getTime() !== existingAlert.dueDate.getTime()) {
      // Actualizar la fecha de vencimiento si ha cambiado
      return {
        ...existingAlert,
        dueDate: officialAlert.dueDate,
        updatedAt: new Date()
      };
    }
    
    return existingAlert;
  });
}