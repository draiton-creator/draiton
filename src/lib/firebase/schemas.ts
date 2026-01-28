
import { z } from 'zod';

// Esquema de validación para un slot de tiempo dentro de un horario de trabajo
const timeSlotSchema = z.object({
  start: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Formato de hora de inicio no válido (HH:MM).' }),
  end: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Formato de hora de fin no válido (HH:MM).' }),
});

// Esquema de validación para el horario de un día específico
const dayScheduleSchema = z.object({
  type: z.enum(['continua', 'partida', 'no-laboral'], { message: 'Tipo de jornada no válido.' }),
  timeSlots: z.array(timeSlotSchema).optional(), // Los slots son opcionales si es 'no-laboral'
});

// Esquema de validación para la creación de un empleado
export const createEmployeeSchema = z.object({
  email: z.string().email({ message: 'El formato del email no es válido.' }),
  name: z.string().min(3, { message: 'El nombre debe tener al menos 3 caracteres.' }),
  phone: z.string().optional(),
  ownerId: z.string().min(1, { message: 'Se requiere el ID de la empresa.' }),
  position: z.string().min(2, { message: 'El cargo debe tener al menos 2 caracteres.' }),
  professionalGroup: z.string().min(1, { message: 'Se requiere el grupo profesional.' }),
  nif: z.string().regex(/^[0-9XYZ][0-9]{7}[A-Z]$/, { message: 'El formato del NIF/NIE no es válido.' }),
  socialSecurityNumber: z.string().min(10, { message: 'El número de la seguridad social parece demasiado corto.' }),
  contractType: z.string().min(1, { message: 'Se requiere el tipo de contrato.' }),
  workModality: z.string().min(1, { message: 'Se requiere la modalidad de trabajo.' }),
  weeklyHours: z.number().int().positive({ message: 'Las horas semanales deben ser un número entero positivo.' }),
  annualHours: z.number().int().positive({ message: 'Las horas anuales deben ser un número entero positivo.' }),
  vacationDays: z.number().int().min(0, { message: 'Los días de vacaciones no pueden ser negativos.' }),
  grossAnnualSalary: z.number().positive({ message: 'El salario bruto anual debe ser un número positivo.' }),
  hireDate: z.date().optional(),
  paymentFrequency: z.string().min(1, { message: 'Se requiere la frecuencia de pago.' }),
  proratedExtraPays: z.boolean(),
  extraPaysConfig: z.string().min(1, { message: 'Se requiere la configuración de pagas extras.' }),
  salaryType: z.string().min(1, { message: 'Se requiere el tipo de salario.' }),
  convenio: z.string().min(1, { message: 'Se requiere el convenio.' }),

  // Nuevos campos basados en la estructura de la DB
  courtesyMargin: z.number().int().min(0).optional(),
  presencialPercentage: z.number().int().min(0).max(100).optional(),
  remotePercentage: z.number().int().min(0).max(100).optional(),
  strictSchedule: z.boolean().optional(),
  workSchedule: z.object({
    monday: dayScheduleSchema,
    tuesday: dayScheduleSchema,
    wednesday: dayScheduleSchema,
    thursday: dayScheduleSchema,
    friday: dayScheduleSchema,
    saturday: dayScheduleSchema,
    sunday: dayScheduleSchema,
  }).optional(),

  // Nuevos campos agregados
  birthDate: z.date().optional(),
  nationality: z.string().optional(),
  educationLevel: z.string().optional(),
  addressMunicipality: z.string().optional(),
  addressPostalCode: z.string().optional(),
  addressCountry: z.string().optional(),
  workAddress: z.string().optional(),
});

// Tipo inferido del esquema para usar en el código
export type CreateEmployeeData = z.infer<typeof createEmployeeSchema>;
