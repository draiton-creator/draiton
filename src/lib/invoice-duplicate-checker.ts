/**
 * @fileoverview Funciones para detectar facturas duplicadas
 */

import type { Document } from '@/app/dashboard/documentos/page';

/**
 * Comprueba si una factura es potencialmente duplicada comparando con una lista de facturas existentes
 * @param newInvoice La nueva factura a comprobar
 * @param existingInvoices Lista de facturas existentes para comparar
 * @returns Array de facturas duplicadas encontradas
 */
export function findDuplicateInvoices(newInvoice: Partial<Document>, existingInvoices: Document[]): Document[] {
  // Definir tolerancia para comparación de importes (0.01 €)
  const tolerance = 0.01;
  
  return existingInvoices.filter(existingInvoice => {
    if (!newInvoice.fechaEmision) {
      return false;
    }
    // Comparar cliente (case insensitive)
    const sameClient = existingInvoice.cliente.toLowerCase() === newInvoice.cliente?.toLowerCase();
    
    // Comparar importe con tolerancia
    const amountDiff = Math.abs((existingInvoice.importe || 0) - (newInvoice.importe || 0));
    const sameAmount = amountDiff < tolerance;
    
    // Comparar fecha (mismo día)
    // Convertir a objeto Date si es necesario
    const existingDate = existingInvoice.fechaEmision instanceof Date ? existingInvoice.fechaEmision : new Date(existingInvoice.fechaEmision);
    const newDate = newInvoice.fechaEmision instanceof Date ? newInvoice.fechaEmision : new Date(newInvoice.fechaEmision);
    const sameDate = existingDate.toDateString() === newDate.toDateString();
    
    // Comparar número de factura (si existe)
    const sameNumber = !newInvoice.numero || 
                       !existingInvoice.numero || 
                       existingInvoice.numero === newInvoice.numero;
    
    // Considerar como duplicado si coinciden cliente, importe, fecha y número (si existe)
    return sameClient && sameAmount && sameDate && sameNumber;
  });
}

/**
 * Comprueba si hay duplicados antes de crear una nueva factura
 * @param newInvoice La nueva factura a crear
 * @param allInvoices Lista de todas las facturas existentes
 * @returns Objeto con información sobre duplicados encontrados
 */
export function checkForInvoiceDuplicates(newInvoice: Partial<Document>, allInvoices: Document[]): {
  hasDuplicates: boolean;
  duplicates: Document[];
  message: string;
} {
  const duplicateInvoices = findDuplicateInvoices(newInvoice, allInvoices);
  
  if (duplicateInvoices.length > 0) {
    return {
      hasDuplicates: true,
      duplicates: duplicateInvoices,
      message: `Se han encontrado ${duplicateInvoices.length} factura(s) similar(es) ya registrada(s). ¿Deseas continuar y añadir esta factura de todas formas?`
    };
  }
  
  return {
    hasDuplicates: false,
    duplicates: [],
    message: ''
  };
}