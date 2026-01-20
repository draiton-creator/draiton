/**
 * @fileOverview Funciones auxiliares para procesar inteligentemente los gastos importados.
 */

import { ProcessCsvExpensesOutput } from '@/ai/flows/process-csv-expenses';
import { ProcessPdfExpensesOutput } from '@/ai/flows/process-pdf-expenses';

/**
 * Convierte importes negativos a positivos en gastos y aplica impuestos por defecto si no se especifican
 * @param expenses Lista de gastos a procesar
 * @returns Lista de gastos con importes corregidos y impuestos por defecto aplicados
 */
export async function normalizeExpenseAmounts<T extends { importe: number; impuestos?: number }>(expenses: T[]): Promise<T[]> {
  return expenses.map(expense => {
    // Convertir importe a valor absoluto
    const correctedImporte = Math.abs(expense.importe);

    // Si no hay impuestos definidos, aplicar el 21% por defecto
    const correctedImpuestos = expense.impuestos !== undefined ? expense.impuestos : correctedImporte * 0.21;

    return {
      ...expense,
      importe: correctedImporte,
      impuestos: correctedImpuestos
    };
  });
}

/**
 * Detecta y corrige formatos de fecha ambiguos
 * @param dateString Fecha en formato de texto
 * @param contextDates Fechas de contexto para ayudar a resolver ambigüedades
 * @returns Fecha en formato ISO
 */
export async function normalizeDateString(dateString: string, contextDates?: Date[]): Promise<string> {
  // Eliminar espacios en blanco
  dateString = dateString.trim();

  // Si la fecha ya está en formato ISO (YYYY-MM-DD), devolverla tal cual
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }

  // Expresiones regulares para diferentes formatos
  const formats = [
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY o MM/DD/YYYY
    /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/, // DD/MM/YY o MM/DD/YY
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/,   // YYYY-MM-DD
    /^(\d{1,2})-(\d{1,2})-(\d{4})$/,   // DD-MM-YYYY
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/   // YYYY/MM/DD
  ];

  for (const formatRegex of formats) {
    const match = dateString.match(formatRegex);
    if (match) {
      let [, part1, part2, part3] = match;

      // Determinar si es DD/MM/YYYY o MM/DD/YYYY basado en el valor numérico
      const num1 = parseInt(part1, 10);
      const num2 = parseInt(part2, 10);

      // Si uno de los números es mayor a 12, entonces es el día
      if (num1 > 12 && num2 <= 12) {
        // Formato es DD/MM/YYYY
        const day = part1.padStart(2, '0');
        const month = part2.padStart(2, '0');
        const year = part3.length === 2 ? `20${part3}` : part3;
        const date = new Date(`${year}-${month}-${day}`);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0]; // YYYY-MM-DD
        }
      } else if (num2 > 12 && num1 <= 12) {
        // Formato es MM/DD/YYYY
        const month = part1.padStart(2, '0');
        const day = part2.padStart(2, '0');
        const year = part3.length === 2 ? `20${part3}` : part3;
        const date = new Date(`${year}-${month}-${day}`);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0]; // YYYY-MM-DD
        }
      } else if (num1 <= 12 && num2 <= 12) {
        // Ambos podrían ser meses o días - usar contexto o asumir DD/MM
        // Por defecto asumimos DD/MM/YYYY si no hay contexto
        const day = part1.padStart(2, '0');
        const month = part2.padStart(2, '0');
        const year = part3.length === 2 ? `20${part3}` : part3;
        const date = new Date(`${year}-${month}-${day}`);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0]; // YYYY-MM-DD
        }
      } else {
        // Ambos > 12, probablemente error - intentar con el primer formato
        const day = part1.padStart(2, '0');
        const month = part2.padStart(2, '0');
        const year = part3.length === 2 ? `20${part3}` : part3;
        const date = new Date(`${year}-${month}-${day}`);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0]; // YYYY-MM-DD
        }
      }
    }
  }

  // Si no coincide con ninguno o la conversión falla, intentar crear una fecha válida
  const fallbackDate = new Date(dateString);
  if (!isNaN(fallbackDate.getTime())) {
    return fallbackDate.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  // Si todo falla, devolver la fecha de hoy como valor por defecto
  const today = new Date();
  return today.toISOString().split('T')[0];
}

/**
 * Procesa inteligentemente los gastos CSV para corregir problemas comunes
 * @param result Resultado del flujo de IA
 * @param existingExpenses Lista de gastos existentes para detectar duplicados
 * @returns Resultado procesado con correcciones aplicadas
 */
export async function processCsvExpensesIntelligently(result: ProcessCsvExpensesOutput, existingExpenses: any[] = []): Promise<ProcessCsvExpensesOutput> {
  // Normalizar importes (convertir negativos a positivos)
  const normalizedExpenses = await normalizeExpenseAmounts(result.expenses);

  // Normalizar fechas
  const processedExpensesWithDates = await Promise.all(normalizedExpenses.map(async (expense) => ({
    ...expense,
    fecha: await normalizeDateString(expense.fecha)
  })));

  // Detectar duplicados
  const { uniqueExpenses, duplicateExpenses, duplicateDetails } = detectDuplicateExpenses(processedExpensesWithDates, existingExpenses);

  // Mostrar advertencia si hay duplicados
  if (duplicateExpenses.length > 0) {
    console.warn(`Se detectaron ${duplicateExpenses.length} gastos duplicados durante la importación de CSV`);
  }

  return {
    expenses: uniqueExpenses
  };
}

/**
 * Procesa inteligentemente los gastos PDF para corregir problemas comunes
 * @param result Resultado del flujo de IA
 * @param existingExpenses Lista de gastos existentes para detectar duplicados
 * @returns Resultado procesado con correcciones aplicadas
 */
export async function processPdfExpensesIntelligently(result: ProcessPdfExpensesOutput, existingExpenses: any[] = []): Promise<ProcessPdfExpensesOutput> {
  // Normalizar importes (convertir negativos a positivos)
  const normalizedExpenses = await normalizeExpenseAmounts(result.expenses);

  // Normalizar fechas
  const processedExpensesWithDates = await Promise.all(normalizedExpenses.map(async (expense) => ({
    ...expense,
    fecha: await normalizeDateString(expense.fecha)
  })));

  // Detectar duplicados
  const { uniqueExpenses, duplicateExpenses, duplicateDetails } = detectDuplicateExpenses(processedExpensesWithDates, existingExpenses);

  // Mostrar advertencia si hay duplicados
  if (duplicateExpenses.length > 0) {
    console.warn(`Se detectaron ${duplicateExpenses.length} gastos duplicados durante la importación de PDF`);
  }

  return {
    expenses: uniqueExpenses
  };
}

/**
 * Detecta gastos duplicados comparando proveedor, importe y fecha (los campos más importantes)
 * @param newExpenses Lista de nuevos gastos a verificar
 * @param existingExpenses Lista de gastos existentes
 * @returns Objetos con gastos únicos y duplicados, incluyendo información detallada
 */
export function detectDuplicateExpenses(newExpenses: any[], existingExpenses: any[]) {
  const uniqueExpenses: any[] = [];
  const duplicateExpenses: any[] = [];
  const duplicateDetails: any[] = []; // Detalles de los duplicados encontrados

  for (const newExpense of newExpenses) {
    const duplicateFound = existingExpenses.find(existingExpense =>
      existingExpense.proveedor.toLowerCase() === newExpense.proveedor.toLowerCase() &&
      Math.abs(existingExpense.importe - newExpense.importe) < 0.01 && // Comparar importes con tolerancia
      new Date(existingExpense.fecha).toDateString() === new Date(newExpense.fecha).toDateString() // Comparar fechas
    );

    if (duplicateFound) {
      duplicateExpenses.push(newExpense);
      // Agregar detalles del duplicado
      duplicateDetails.push({
        nuevo: newExpense,
        existente: duplicateFound
      });
    } else {
      uniqueExpenses.push(newExpense);
    }
  }

  return { uniqueExpenses, duplicateExpenses, duplicateDetails };
}

/**
 * Valida la calidad de los datos de gastos
 * @param expenses Lista de gastos a validar
 * @returns Resultado de validación
 */
export async function validateExpenseData(expenses: any[]): Promise<{ isValid: boolean; errors: string[]; warnings: string[] }> {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < expenses.length; i++) {
    const expense = expenses[i];

    // Validar importe
    if (typeof expense.importe !== 'number' || isNaN(expense.importe)) {
      errors.push(`Gasto en índice ${i}: Importe no es un número válido`);
    } else if (expense.importe < 0) {
      warnings.push(`Gasto en índice ${i}: Importe es negativo (${expense.importe}), se convertirá a positivo`);
    }

    // Validar fecha
    if (!expense.fecha || typeof expense.fecha !== 'string') {
      errors.push(`Gasto en índice ${i}: Fecha no es válida`);
    } else {
      const date = new Date(expense.fecha);
      if (isNaN(date.getTime())) {
        errors.push(`Gasto en índice ${i}: Fecha no es válida (${expense.fecha})`);
      } else {
        const today = new Date();
        const futureDate = new Date(today);
        futureDate.setFullYear(today.getFullYear() + 1); // Permitir hasta un año en el futuro

        if (date > futureDate) {
          warnings.push(`Gasto en índice ${i}: Fecha es futura (${expense.fecha})`);
        }
      }
    }

    // Validar campos requeridos
    if (!expense.proveedor || typeof expense.proveedor !== 'string') {
      errors.push(`Gasto en índice ${i}: Proveedor no es válido`);
    }

    if (!expense.descripcion || typeof expense.descripcion !== 'string') {
      warnings.push(`Gasto en índice ${i}: Descripción no proporcionada`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}