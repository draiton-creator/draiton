/**
 * Utilidades para manejar valores numéricos de forma segura
 * para evitar problemas con NaN, null, undefined u otros valores no válidos
 */

/**
 * Verifica si un valor es un número válido
 */
export function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && !isNaN(value) && isFinite(value);
}

/**
 * Convierte un valor a número, retornando un valor por defecto si no es válido
 */
export function toSafeNumber(value: unknown, defaultValue: number = 0): number {
  if (isValidNumber(value)) {
    return value;
  }
  return defaultValue;
}

/**
 * Formatea un número de forma segura, manejando posibles valores no válidos
 */
export function safeToFixed(value: unknown, decimals: number = 2, defaultValue: string = '0.00'): string {
  const numValue = toSafeNumber(value);
  return numValue.toFixed(decimals);
}

/**
 * Realiza una operación matemática de forma segura
 */
export function safeOperation(
  a: unknown, 
  b: unknown, 
  operation: (a: number, b: number) => number, 
  defaultValue: number = 0
): number {
  const safeA = toSafeNumber(a);
  const safeB = toSafeNumber(b);
  try {
    const result = operation(safeA, safeB);
    return isValidNumber(result) ? result : defaultValue;
  } catch {
    return defaultValue;
  }
}

/**
 * Calcula el porcentaje de forma segura
 */
export function safePercentage(part: unknown, whole: unknown, defaultValue: number = 0): number {
  return safeOperation(part, whole, (a, b) => b !== 0 ? (a / b) * 100 : 0, defaultValue);
}

/**
 * Suma de forma segura
 */
export function safeAdd(...values: unknown[]): number {
  return values.reduce((sum, value) => {
    const numValue = toSafeNumber(value);
    return isValidNumber(sum) ? sum + numValue : numValue;
  }, 0) as number;
}

/**
 * Multiplica de forma segura
 */
export function safeMultiply(a: unknown, b: unknown, defaultValue: number = 0): number {
  return safeOperation(a, b, (x, y) => x * y, defaultValue);
}