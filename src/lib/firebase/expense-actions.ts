
'use server';

import { doc, deleteDoc } from 'firebase/firestore';
import { db } from './config';
import { processCsvExpenses, type ProcessCsvExpensesOutput } from '@/ai/flows/process-csv-expenses';
import { processPdfExpenses, type ProcessPdfExpensesOutput } from '@/ai/flows/process-pdf-expenses';

// Importar funciones de procesamiento inteligente
import {
  processCsvExpensesIntelligently,
  processPdfExpensesIntelligently,
  validateExpenseData
} from '@/lib/smart-expense-processor';

export async function processCsvExpensesAction(csvContent: string): Promise<{ data: ProcessCsvExpensesOutput | null; error: string | null }> {
  if (!csvContent) {
    return { data: null, error: 'El contenido del CSV está vacío.' };
  }

  try {
    const result = await processCsvExpenses({ csvContent });

    // Procesar inteligentemente el resultado
    const processedResult = await processCsvExpensesIntelligently(result, []);

    // Validar los datos procesados
    const validation = await validateExpenseData(processedResult.expenses);

    if (!validation.isValid) {
      console.warn('Advertencias en los datos de gastos CSV:', validation.warnings);
      // Continuar con los datos procesados aún si hay advertencias
    }

    return { data: processedResult, error: null };
  } catch (e: any) {
    console.error('Error processing CSV with AI:', e);
    return { data: null, error: 'La IA no pudo procesar el archivo CSV. Revisa el formato y vuelve a intentarlo.' };
  }
}

export async function processPdfExpensesAction(pdfDataUri: string): Promise<{ data: ProcessPdfExpensesOutput | null; error: string | null }> {
  if (!pdfDataUri) {
    return { data: null, error: 'No se ha proporcionado el archivo PDF.' };
  }

  try {
    const result = await processPdfExpenses({ pdfDataUri });

    // Procesar inteligentemente el resultado
    const processedResult = await processPdfExpensesIntelligently(result, []);

    // Validar los datos procesados
    const validation = await validateExpenseData(processedResult.expenses);

    if (!validation.isValid) {
      console.warn('Advertencias en los datos de gastos PDF:', validation.warnings);
      // Continuar con los datos procesados aún si hay advertencias
    }

    return { data: processedResult, error: null };
  } catch (e: any) {
    console.error('Error processing PDF with AI:', e);
    return { data: null, error: 'La IA no pudo procesar el archivo PDF. Revisa el archivo y vuelve a intentarlo.' };
  }
}
