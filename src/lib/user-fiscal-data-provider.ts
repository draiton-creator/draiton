/**
 * @fileoverview Proveedor de datos fiscales del usuario para el asistente IA
 */

import { db } from '@/lib/firebase/config';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import type { Document } from '@/app/dashboard/documentos/page';
import type { Expense } from '@/app/dashboard/gastos/page';

const toDateValue = (value: Date | { toDate: () => Date }) => value instanceof Date ? value : value.toDate();

/**
 * Obtiene todos los datos fiscales relevantes para el asistente IA
 * @param userId ID del usuario
 * @returns Datos fiscales completos del usuario
 */
export async function getUserFiscalData(userId: string) {
  try {
    // Obtener facturas
    const invoicesQuery = query(
      collection(db, 'invoices'),
      where('ownerId', '==', userId)
    );
    const invoicesSnapshot = await getDocs(invoicesQuery);
    const invoices = invoicesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Document)).sort((a, b) => toDateValue(b.fechaEmision).getTime() - toDateValue(a.fechaEmision).getTime()); // Ordenar por fecha descendente después de obtener los datos

    // Obtener gastos
    const expensesQuery = query(
      collection(db, 'expenses'),
      where('ownerId', '==', userId)
    );
    const expensesSnapshot = await getDocs(expensesQuery);
    const expenses = expensesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Expense)).sort((a, b) => toDateValue(b.fecha).getTime() - toDateValue(a.fecha).getTime()); // Ordenar por fecha descendente después de obtener los datos

    // Calcular métricas generales
    const totalInvoices = invoices.length;
    const totalExpenses = expenses.length;
    
    const totalIncome = invoices.reduce((sum, inv) => sum + inv.subtotal, 0);
    const totalExpensesAmount = expenses.reduce((sum, exp) => sum + exp.importe, 0);
    
    const totalIvaDevengado = invoices.reduce((sum, inv) => sum + inv.impuestos, 0);
    const totalIvaSoportado = expenses.reduce((sum, exp) => sum + (exp.impuestos || 0), 0);
    
    const netProfit = totalIncome - totalExpensesAmount;

    // Obtener últimas facturas y gastos para contexto reciente
    const latestInvoices = invoices.slice(0, 5); // Últimas 5 facturas
    const latestExpenses = expenses.slice(0, 5); // Últimos 5 gastos

    return {
      summary: {
        totalInvoices,
        totalExpenses,
        totalIncome,
        totalExpensesAmount,
        totalIvaDevengado,
        totalIvaSoportado,
        netProfit,
      },
      latestInvoices,
      latestExpenses,
      allInvoices: invoices,
      allExpenses: expenses,
    };
  } catch (error) {
    console.error('Error obteniendo datos fiscales del usuario:', error);
    throw new Error('No se pudieron obtener los datos fiscales del usuario');
  }
}

/**
 * Obtiene datos fiscales resumidos para el asistente IA
 * @param userId ID del usuario
 * @returns Datos resumidos para contexto rápido
 */
export async function getUserFiscalSummary(userId: string) {
  try {
    const fiscalData = await getUserFiscalData(userId);
    
    return {
      income: fiscalData.summary.totalIncome,
      expenses: fiscalData.summary.totalExpensesAmount,
      ivaDevengado: fiscalData.summary.totalIvaDevengado,
      ivaSoportado: fiscalData.summary.totalIvaSoportado,
      netProfit: fiscalData.summary.netProfit,
      invoiceCount: fiscalData.summary.totalInvoices,
      expenseCount: fiscalData.summary.totalExpenses,
      incomeTotal: fiscalData.summary.totalIncome,
      expensesTotal: fiscalData.summary.totalExpensesAmount,
      ivaDevengadoTotal: fiscalData.summary.totalIvaDevengado,
      ivaSoportadoTotal: fiscalData.summary.totalIvaSoportado,
      netProfitTotal: fiscalData.summary.netProfit,
      invoiceCountTotal: fiscalData.summary.totalInvoices,
      expenseCountTotal: fiscalData.summary.totalExpenses,
    };
  } catch (error) {
    console.error('Error obteniendo resumen fiscal del usuario:', error);
    return {
      income: 0,
      expenses: 0,
      ivaDevengado: 0,
      ivaSoportado: 0,
      netProfit: 0,
      invoiceCount: 0,
      expenseCount: 0,
      incomeTotal: 0,
      expensesTotal: 0,
      ivaDevengadoTotal: 0,
      ivaSoportadoTotal: 0,
      netProfitTotal: 0,
      invoiceCountTotal: 0,
      expenseCountTotal: 0,
    };
  }
}