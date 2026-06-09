/**
 * @fileoverview Funciones para detectar gastos duplicados
 */

import { Expense } from '@/app/dashboard/gastos/page';
import { Document } from '@/app/dashboard/documentos/page';

/**
 * Comprueba si un gasto es potencialmente duplicado comparando con una lista de gastos existentes
 * @param newExpense El nuevo gasto a comprobar
 * @param existingExpenses Lista de gastos existentes para comparar
 * @returns Array de gastos duplicados encontrados
 */
export function findDuplicateExpenses(newExpense: Partial<Expense>, existingExpenses: Expense[]): Expense[] {
  // Definir tolerancia para comparación de importes (0.01 €)
  const tolerance = 0.01;
  
  return existingExpenses.filter(existingExpense => {
    if (!newExpense.fecha) {
      return false;
    }
    // Comparar proveedor (case insensitive)
    const sameSupplier = existingExpense.proveedor.toLowerCase() === newExpense.proveedor?.toLowerCase();
    
    // Comparar importe con tolerancia
    const amountDiff = Math.abs((existingExpense.importe || 0) - (newExpense.importe || 0));
    const sameAmount = amountDiff < tolerance;
    
    // Comparar fecha (mismo día)
    // Convertir a objeto Date si es necesario
    const existingDate = existingExpense.fecha instanceof Date ? existingExpense.fecha : new Date(existingExpense.fecha);
    const newDate = newExpense.fecha instanceof Date ? newExpense.fecha : new Date(newExpense.fecha);
    const sameDate = existingDate.toDateString() === newDate.toDateString();
    
    // Comparar descripción (case insensitive, si existe)
    const sameDescription = !newExpense.descripcion || 
                           !existingExpense.descripcion || 
                           existingExpense.descripcion.toLowerCase().includes(newExpense.descripcion.toLowerCase()) || 
                           newExpense.descripcion.toLowerCase().includes(existingExpense.descripcion.toLowerCase());
    
    // Considerar como duplicado si coinciden proveedor, importe, fecha y descripción (parcial o completa)
    return sameSupplier && sameAmount && sameDate && sameDescription;
  });
}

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
    
    // Comparar fecha de emisión (mismo día)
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
 * Comprueba si hay duplicados antes de crear un nuevo gasto
 * @param newExpense El nuevo gasto a crear
 * @param allExpenses Lista de todos los gastos existentes
 * @returns Objeto con información sobre duplicados encontrados
 */
export function checkForExpenseDuplicates(newExpense: Partial<Expense>, allExpenses: Expense[]): {
  hasDuplicates: boolean;
  duplicates: Expense[];
  message: string;
} {
  const duplicateExpenses = findDuplicateExpenses(newExpense, allExpenses);
  
  if (duplicateExpenses.length > 0) {
    return {
      hasDuplicates: true,
      duplicates: duplicateExpenses,
      message: `Se han encontrado ${duplicateExpenses.length} gasto(s) similar(es) ya registrado(s). ¿Deseas continuar y añadir este gasto de todas formas?`
    };
  }
  
  return {
    hasDuplicates: false,
    duplicates: [],
    message: ''
  };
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