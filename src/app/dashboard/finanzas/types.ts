import { Timestamp } from 'firebase/firestore';

export type UserRole = 'free' | 'pro' | 'admin' | 'empresa' | 'employee';

export type WorkDayType = 'no-laboral' | 'continua' | 'partida';

export interface TimeSlot {
  start: string;
  end: string;
}

export interface WorkDay {
  type: WorkDayType;
  timeSlots: TimeSlot[];
}

export interface WorkSchedule {
  monday: WorkDay;
  tuesday: WorkDay;
  wednesday: WorkDay;
  thursday: WorkDay;
  friday: WorkDay;
  saturday: WorkDay;
  sunday: WorkDay;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone?: string;
  position: string;
  professionalGroup?: string;
  nif: string;
  socialSecurityNumber: string;
  contractType: 'Indefinido' | 'Temporal' | 'Formación' | 'Prácticas';
  workModality?: 'Presencial' | 'Mixto' | 'Teletrabajo';
  presencialPercentage?: number;
  remotePercentage?: number;
  weeklyHours?: number;
  annualHours?: number;
  vacationDays?: number;
  paymentFrequency?: 'Mensual' | 'Diario' | 'Semanal' | 'Quincenal' | 'Personalizar';
  salaryType?: 'Bruto Anual' | 'Neto Anual' | 'Según Convenio';
  convenio?: 'Personalizado' | 'Según convenio';
  grossAnnualSalary: number;
  proratedExtraPays?: boolean;
  extraPaysConfig?: '2 Pagas (Julio y Diciembre)' | '3 Pagas (Julio, Diciembre y Beneficios)';
  hireDate?: Date | Timestamp;
  workSchedule?: WorkSchedule;
  strictSchedule?: boolean;
  courtesyMargin?: number;
  ownerId?: string;
  employeePortalActive?: boolean;
  employeePortalId?: string;
  rgpdTrainingProgress?: number;
  rgpdTrainingCompletedAt?: Timestamp;
  // Nuevos campos agregados
  birthDate?: Date;
  nationality?: string;
  educationLevel?: string;
  addressMunicipality?: string;
  addressPostalCode?: string;
  addressCountry?: string;
  workAddress?: string;
  gender?: 'hombre' | 'mujer' | 'no_definido';
  workAddressPostalCode?: string;
  maritalStatus?: 'soltero' | 'casado' | 'divorciado' | 'viudo';
  numberOfChildren?: number;
}

export interface Fichaje {
  id: string;
  timestamp: Timestamp;
  type: 'Entrada' | 'Salida' | 'Inicio Descanso' | 'Fin Descanso';
  employeeId: string;
  ownerId: string;
  employeeName: string;
  breakDetails?: BreakDetails;
  workModality?: 'Presencial' | 'Teletrabajo';
  requestStatus?: 'pending' | 'approved' | 'rejected';
  requestedTimestamp?: Timestamp;
  requestedAt?: Timestamp;
  requestChangeReason?: string;
}

export interface BreakDetails {
  type: 'paid' | 'unpaid';
  name: string;
  isSplitShift?: boolean;
  isPersonal?: boolean;
  isJustified?: boolean;
  justificationType?: string;
}

export type AbsenceType = 'Vacaciones' | 'Baja por enfermedad' | 'Paternidad/Maternidad' | 'Día propio' | 'Festivo' | 'Otro';
export type AbsenceStatus = 'Aprobada' | 'Pendiente' | 'Rechazada';

export interface Absence {
    id: string;
    employeeId: string;
    ownerId: string;
    type: AbsenceType;
    status: AbsenceStatus;
    startDate: Date;
    endDate: Date;
    notes?: string;
    createdAt: Timestamp;
}
