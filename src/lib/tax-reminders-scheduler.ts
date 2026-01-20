// src/lib/tax-reminders-scheduler.ts

import { TaxAlert } from '@/components/tax-alerts/types';
import { addDays } from 'date-fns';

// Función para calcular las fechas de recordatorio basadas en la configuración del usuario
export function calculateReminderDates(alert: TaxAlert): Date[] {
  const reminderDates: Date[] = [];

  // Verificar que reminderDays exista y sea un array antes de iterar
  if (!alert.reminderDays || !Array.isArray(alert.reminderDays)) {
    // Si no existe o no es un array, usar valores por defecto
    const defaultReminderDays = [7, 3, 1];
    for (const daysBefore of defaultReminderDays) {
      const reminderDate = new Date(alert.dueDate);
      reminderDate.setDate(reminderDate.getDate() - daysBefore);
      reminderDates.push(reminderDate);
    }
  } else {
    // Para cada día configurado en reminderDays, calculamos la fecha de recordatorio
    for (const daysBefore of alert.reminderDays) {
      const reminderDate = new Date(alert.dueDate);
      reminderDate.setDate(reminderDate.getDate() - daysBefore);
      reminderDates.push(reminderDate);
    }
  }

  // Filtrar fechas que ya han pasado
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return reminderDates.filter(date => date >= today);
}

// Función para determinar si una alerta debe ser notificada hoy
export function shouldNotifyToday(alert: TaxAlert): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Verificar si hoy es la fecha de vencimiento
  const dueDate = new Date(alert.dueDate);
  dueDate.setHours(0, 0, 0, 0);
  
  if (dueDate.getTime() === today.getTime()) {
    return true;
  }
  
  // Verificar si hoy coincide con alguna fecha de recordatorio
  const reminderDates = calculateReminderDates(alert);
  return reminderDates.some(reminderDate => {
    const normalizedReminderDate = new Date(reminderDate);
    normalizedReminderDate.setHours(0, 0, 0, 0);
    return normalizedReminderDate.getTime() === today.getTime();
  });
}

// Función para obtener el tipo de notificación (vencimiento o recordatorio)
export function getNotificationType(alert: TaxAlert): 'due_date' | 'reminder' {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Verificar si hoy es la fecha de vencimiento
  const dueDate = new Date(alert.dueDate);
  dueDate.setHours(0, 0, 0, 0);
  
  if (dueDate.getTime() === today.getTime()) {
    return 'due_date';
  }
  
  return 'reminder';
}

// Función para obtener el mensaje de notificación
export function getNotificationMessage(alert: TaxAlert): string {
  const notificationType = getNotificationType(alert);
  
  if (notificationType === 'due_date') {
    return `Hoy es el vencimiento para el ${alert.modelName} (${alert.taxModel}). Recuerda presentarlo antes de la fecha límite.`;
  } else {
    // Calcular cuántos días quedan
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dueDate = new Date(alert.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    const daysRemaining = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    return `Recordatorio: Quedan ${daysRemaining} días para el vencimiento del ${alert.modelName} (${alert.taxModel}). Fecha límite: ${alert.dueDate.toLocaleDateString('es-ES')}.`;
  }
}

// Función para obtener las alertas que deben notificarse hoy
export function getTodaysReminders(alerts: TaxAlert[]): TaxAlert[] {
  return alerts.filter(alert => shouldNotifyToday(alert));
}