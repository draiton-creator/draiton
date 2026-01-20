// src/lib/tax-deadlines-calculator.ts

import { TaxAlert } from '@/components/tax-alerts/types';

// Función para calcular las fechas de vencimiento de impuestos
export function calculateTaxDeadline(model: string, referenceDate: Date = new Date()): Date {
  const year = referenceDate.getFullYear();
  
  switch (model) {
    case '303': // IVA Trimestral
      // Vence el 20 del mes siguiente al trimestre
      const currentMonth = referenceDate.getMonth();
      let targetMonth, targetYear = year;
      
      if (currentMonth < 3) { // Enero-Marzo (Q1)
        targetMonth = 4; // Abril
        targetYear = year;
      } else if (currentMonth < 6) { // Abril-Junio (Q2)
        targetMonth = 7; // Julio
        targetYear = year;
      } else if (currentMonth < 9) { // Julio-Septiembre (Q3)
        targetMonth = 10; // Octubre
        targetYear = year;
      } else { // Octubre-Diciembre (Q4)
        targetMonth = 1; // Enero del año siguiente
        targetYear = year + 1;
      }
      
      return new Date(targetYear, targetMonth, 20);
    
    case '130': // IRPF Estimación Directa Trimestral
      // Similar al modelo 303, vence el 20 del mes siguiente al trimestre
      const month130 = referenceDate.getMonth();
      let targetMonth130, targetYear130 = year;
      
      if (month130 < 3) { // Ene-Mar
        targetMonth130 = 4; // Abril
        targetYear130 = year;
      } else if (month130 < 6) { // Abr-Jun
        targetMonth130 = 7; // Julio
        targetYear130 = year;
      } else if (month130 < 9) { // Jul-Sep
        targetMonth130 = 10; // Octubre
        targetYear130 = year;
      } else { // Oct-Dic
        targetMonth130 = 1; // Enero del año siguiente
        targetYear130 = year + 1;
      }
      
      return new Date(targetYear130, targetMonth130, 20);
    
    case '347': // Operaciones con terceros
      // Vence el 30 de enero del año siguiente
      return new Date(year + 1, 0, 30); // Enero 30 del año siguiente
    
    case '390': // Resumen anual IVA
      // Vence el 30 de enero del año siguiente
      return new Date(year + 1, 0, 30); // Enero 30 del año siguiente
    
    case '111': // Retenciones e ingresos a cuenta
      // Vence el 20 del mes siguiente al trimestre
      const currentMonth111 = referenceDate.getMonth();
      let targetMonth111, targetYear111 = year;
      
      if (currentMonth111 < 3) { // Ene-Mar
        targetMonth111 = 4; // Abril
        targetYear111 = year;
      } else if (currentMonth111 < 6) { // Abr-Jun
        targetMonth111 = 7; // Julio
        targetYear111 = year;
      } else if (currentMonth111 < 9) { // Jul-Sep
        targetMonth111 = 10; // Octubre
        targetYear111 = year;
      } else { // Oct-Dic
        targetMonth111 = 1; // Enero del año siguiente
        targetYear111 = year + 1;
      }
      
      return new Date(targetYear111, targetMonth111, 20);
    
    case '190': // Resumen anual retenciones e ingresos a cuenta
      // Vence el 30 de enero del año siguiente
      return new Date(year + 1, 0, 30); // Enero 30 del año siguiente
    
    case '036': // Altas/Cambios/Bajas censales
      // Fecha variable según circunstancias
      return new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 10); // 10 del próximo mes como ejemplo
    
    default:
      // Para otros modelos, devolver una fecha simulada
      const nextMonth = new Date(referenceDate);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 20);
  }
}

// Función para obtener los próximos vencimientos de impuestos para todo el año fiscal
export function getNextTaxDeadlines(models: string[], year: number = new Date().getFullYear()): Array<{
  model: string;
  modelName: string;
  deadline: Date;
  frequency: 'monthly' | 'quarterly' | 'annual' | 'census';
}> {
  const today = new Date();
  const deadlines: Array<{
    model: string;
    modelName: string;
    deadline: Date;
    frequency: 'monthly' | 'quarterly' | 'annual' | 'census';
  }> = [];

  for (const model of models) {
    let modelName = '';
    let frequency: 'monthly' | 'quarterly' | 'annual' | 'census' = 'quarterly';

    switch (model) {
      case '303':
        modelName = 'Modelo 303 (IVA)';
        frequency = 'quarterly';
        break;
      case '130':
        modelName = 'Modelo 130 (IRPF)';
        frequency = 'quarterly';
        break;
      case '111':
        modelName = 'Modelo 111 (Retenciones)';
        frequency = 'quarterly';
        break;
      case '347':
        modelName = 'Modelo 347 (Operaciones con Terceros)';
        frequency = 'annual';
        break;
      case '390':
        modelName = 'Modelo 390 (Resumen Anual IVA)';
        frequency = 'annual';
        break;
      case '190':
        modelName = 'Modelo 190 (Resumen Anual IRPF)';
        frequency = 'annual';
        break;
      case '036':
        modelName = 'Modelo 036 (Altas/Cambios/Bajas Censales)';
        frequency = 'census';
        break;
      default:
        modelName = `Modelo ${model}`;
        frequency = 'quarterly';
    }

    // Calcular todos los vencimientos para el año fiscal
    const yearlyDeadlines = calculateYearlyTaxDeadlines(model, year);

    // Filtrar solo vencimientos futuros
    for (const deadline of yearlyDeadlines) {
      if (deadline >= today) {
        deadlines.push({
          model,
          modelName,
          deadline,
          frequency
        });
      }
    }
  }

  return deadlines;
}

// Función para calcular todos los vencimientos de un modelo para un año completo
export function calculateYearlyTaxDeadlines(model: string, year: number): Date[] {
  const deadlines: Date[] = [];

  switch (model) {
    case '303': // IVA Trimestral
      // Vence el 20 del mes siguiente a cada trimestre
      deadlines.push(new Date(year, 4, 20)); // Mayo 20 (Q1 - vence después de marzo)
      deadlines.push(new Date(year, 7, 20)); // Agosto 20 (Q2 - vence después de junio)
      deadlines.push(new Date(year, 10, 20)); // Noviembre 20 (Q3 - vence después de septiembre)
      deadlines.push(new Date(year + 1, 1, 20)); // Febrero 20 (Q4 - vence después de diciembre)
      break;

    case '130': // IRPF Estimación Directa Trimestral
      // Similar al modelo 303, vence el 20 del mes siguiente al trimestre
      deadlines.push(new Date(year, 4, 20)); // Mayo 20 (Q1 - vence después de marzo)
      deadlines.push(new Date(year, 7, 20)); // Agosto 20 (Q2 - vence después de junio)
      deadlines.push(new Date(year, 10, 20)); // Noviembre 20 (Q3 - vence después de septiembre)
      deadlines.push(new Date(year + 1, 1, 20)); // Febrero 20 (Q4 - vence después de diciembre)
      break;

    case '111': // Retenciones e ingresos a cuenta (trimestral)
      // Vence el 20 del mes siguiente a cada trimestre
      deadlines.push(new Date(year, 4, 20)); // Mayo 20 (Q1 - vence después de marzo)
      deadlines.push(new Date(year, 7, 20)); // Agosto 20 (Q2 - vence después de junio)
      deadlines.push(new Date(year, 10, 20)); // Noviembre 20 (Q3 - vence después de septiembre)
      deadlines.push(new Date(year + 1, 1, 20)); // Febrero 20 (Q4 - vence después de diciembre)
      break;

    case '347': // Operaciones con terceros
      // Vence el 30 de enero del año siguiente
      deadlines.push(new Date(year + 1, 0, 30)); // Enero 30 del año siguiente
      break;

    case '390': // Resumen anual IVA
      // Vence el 30 de enero del año siguiente
      deadlines.push(new Date(year + 1, 0, 30)); // Enero 30 del año siguiente
      break;

    case '190': // Resumen anual retenciones e ingresos a cuenta
      // Vence el 30 de enero del año siguiente
      deadlines.push(new Date(year + 1, 0, 30)); // Enero 30 del año siguiente
      break;

    case '036': // Altas/Cambios/Bajas censales
      // Fecha variable según circunstancias
      // No tiene fechas fijas, se ignora para este cálculo
      break;

    default:
      // Para otros modelos, usar cálculo estándar
      deadlines.push(calculateTaxDeadline(model, new Date(year, 0, 1))); // Enero
  }

  return deadlines;
}

// Función para calcular la próxima fecha de vencimiento para un modelo específico
export function getNextTaxDeadline(model: string): {
  model: string;
  modelName: string;
  deadline: Date;
  frequency: 'monthly' | 'quarterly' | 'annual' | 'census';
} {
  const today = new Date();
  let modelName = '';
  let frequency: 'monthly' | 'quarterly' | 'annual' | 'census' = 'quarterly';
  
  switch (model) {
    case '303':
      modelName = 'Modelo 303 (IVA)';
      frequency = 'quarterly';
      break;
    case '130':
      modelName = 'Modelo 130 (IRPF)';
      frequency = 'quarterly';
      break;
    case '111':
      modelName = 'Modelo 111 (Retenciones)';
      frequency = 'quarterly';
      break;
    case '347':
      modelName = 'Modelo 347 (Operaciones con Terceros)';
      frequency = 'annual';
      break;
    case '390':
      modelName = 'Modelo 390 (Resumen Anual IVA)';
      frequency = 'annual';
      break;
    case '190':
      modelName = 'Modelo 190 (Resumen Anual IRPF)';
      frequency = 'annual';
      break;
    case '036':
      modelName = 'Modelo 036 (Altas/Cambios/Bajas Censales)';
      frequency = 'census';
      break;
    default:
      modelName = `Modelo ${model}`;
      frequency = 'quarterly';
  }
  
  const deadline = calculateTaxDeadline(model, new Date());
  
  return {
    model,
    modelName,
    deadline,
    frequency
  };
}