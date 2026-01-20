// src/lib/tax-reports-generator.ts

import { TaxAlert } from '@/components/tax-alerts/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Función para generar un informe de alertas fiscales
export function generateTaxAlertsReport(alerts: TaxAlert[], reportType: 'summary' | 'detailed' | 'upcoming' = 'summary'): any {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Filtrar alertas según el tipo de informe
  let filteredAlerts = alerts;
  if (reportType === 'upcoming') {
    filteredAlerts = alerts.filter(alert => alert.dueDate >= today);
  }
  
  // Calcular estadísticas
  const totalAlerts = filteredAlerts.length;
  const monthlyAlerts = filteredAlerts.filter(alert => alert.frequency === 'monthly').length;
  const quarterlyAlerts = filteredAlerts.filter(alert => alert.frequency === 'quarterly').length;
  const annualAlerts = filteredAlerts.filter(alert => alert.frequency === 'annual').length;
  const censusAlerts = filteredAlerts.filter(alert => alert.frequency === 'census').length;
  
  const upcomingAlerts = filteredAlerts.filter(alert => alert.dueDate >= today).length;
  const overdueAlerts = filteredAlerts.filter(alert => alert.dueDate < today && alert.status !== 'completed').length;
  
  const reportData = {
    generatedAt: new Date(),
    reportType,
    statistics: {
      totalAlerts,
      monthlyAlerts,
      quarterlyAlerts,
      annualAlerts,
      censusAlerts,
      upcomingAlerts,
      overdueAlerts
    },
    alerts: filteredAlerts.map(alert => ({
      id: alert.id,
      taxModel: alert.taxModel,
      modelName: alert.modelName,
      dueDate: alert.dueDate,
      frequency: alert.frequency,
      status: alert.status,
      daysUntilDue: Math.ceil((alert.dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
      reminderDays: alert.reminderDays,
      notificationChannels: alert.notificationChannels
    }))
  };
  
  return reportData;
}

// Función para exportar alertas en formato CSV
export function exportTaxAlertsToCSV(alerts: TaxAlert[]): string {
  const headers = [
    'ID',
    'Modelo Fiscal',
    'Nombre del Modelo',
    'Fecha de Vencimiento',
    'Frecuencia',
    'Estado',
    'Días hasta Vencimiento',
    'Días de Recordatorio',
    'Canales de Notificación'
  ];
  
  const csvContent = [
    headers.join(','),
    ...alerts.map(alert => {
      const today = new Date();
      const daysUntilDue = Math.ceil((alert.dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      return [
        alert.id,
        alert.taxModel,
        alert.modelName,
        format(alert.dueDate, 'dd/MM/yyyy'),
        alert.frequency,
        alert.status,
        daysUntilDue,
        alert.reminderDays.join('-'),
        `${alert.notificationChannels.email ? 'Email,' : ''}${alert.notificationChannels.push ? 'Push,' : ''}${alert.notificationChannels.dashboard ? 'Panel,' : ''}`.slice(0, -1)
      ].join(',');
    })
  ].join('\n');
  
  return csvContent;
}

// Función para exportar alertas en formato JSON
export function exportTaxAlertsToJSON(alerts: TaxAlert[]): string {
  const reportData = generateTaxAlertsReport(alerts, 'detailed');
  return JSON.stringify(reportData, (key, value) => {
    if (value instanceof Date) {
      return format(value, 'yyyy-MM-dd HH:mm:ss');
    }
    return value;
  }, 2);
}

// Función para exportar alertas en formato Excel (simulado como CSV con formato especial)
export function exportTaxAlertsToExcel(alerts: TaxAlert[]): string {
  // Para simplificar, usamos el mismo formato que CSV pero con encabezados más descriptivos
  const headers = [
    'ID de Alerta',
    'Código Modelo',
    'Nombre Modelo',
    'Fecha Vencimiento',
    'Frecuencia',
    'Estado',
    'Días Restantes',
    'Recordatorios (días)',
    'Canales Notificación'
  ];
  
  const excelContent = [
    'Informe de Alertas Fiscales',
    `Generado el: ${format(new Date(), 'dd/MM/yyyy HH:mm:ss')}`,
    '',
    headers.join('\t'), // Usamos tabuladores para Excel
    ...alerts.map(alert => {
      const today = new Date();
      const daysUntilDue = Math.ceil((alert.dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      return [
        alert.id,
        alert.taxModel,
        `"${alert.modelName}"`, // Entrecomillamos para proteger espacios
        format(alert.dueDate, 'dd/MM/yyyy'),
        alert.frequency,
        alert.status,
        daysUntilDue,
        alert.reminderDays.join('-'),
        `${alert.notificationChannels.email ? 'Email,' : ''}${alert.notificationChannels.push ? 'Push,' : ''}${alert.notificationChannels.dashboard ? 'Panel,' : ''}`.slice(0, -1)
      ].join('\t');
    })
  ].join('\n');
  
  return excelContent;
}