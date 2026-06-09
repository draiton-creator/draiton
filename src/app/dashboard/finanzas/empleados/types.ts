

/*
 * Aplicación: Draiton
 * Desarrollador: Diego Gómez Marín
 * Año: 2026
 * Descripción: Definición de tipos para la gestión de empleados
 */

'use client';

import type { Timestamp } from 'firebase/firestore';

export type WorkDayType = 'no-laboral' | 'continua' | 'partida';

export type TimeSlot = {
    start: string;
    end: string;
};

export type WorkDay = {
    type: WorkDayType;
    timeSlots: TimeSlot[];
};

export type WorkSchedule = {
    monday: WorkDay;
    tuesday: WorkDay;
    wednesday: WorkDay;
    thursday: WorkDay;
    friday: WorkDay;
    saturday: WorkDay;
    sunday: WorkDay;
};


export type Employee = {
    id: string;
    ownerId?: string;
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
    paymentFrequency?: 'Mensual' | 'Diario' | 'Semanal' | 'Quincenal' | 'Personalizar';
    salaryType?: 'Bruto Anual' | 'Neto Anual' | 'Según Convenio';
    convenio?: 'Personalizado' | 'Según convenio';
    grossAnnualSalary: number;
    weeklyHours?: number;
    annualHours?: number;
    vacationDays?: number;
    proratedExtraPays?: boolean;
    extraPaysConfig?: string;
    hireDate?: Date | Timestamp;
    avatar?: string;
    employeePortalActive?: boolean;
    employeePortalId?: string;
    rgpdTrainingProgress?: number;
    rgpdTrainingCompletedAt?: Timestamp;
    rgpdTrainingSignature?: {
        name: string;
        nif: string;
    };
    workSchedule?: WorkSchedule;
    strictSchedule?: boolean;
    courtesyMargin?: number;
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
};

export type BreakType = 'personal' | 'split_shift' | 'justified';

export type BreakDetails = {
    type: BreakType;
    justificationType?: 'Visita medica' | 'Tratamiento' | 'Gestiones administrativas' | 'Tutoria' | 'Otros';
    moreInfo?: string;
    // Keeping boolean flags for backward compatibility during migration if needed, but 'type' is preferred
    isSplitShift?: boolean;
    isPersonal?: boolean;
    isJustified?: boolean;
}

export type FichajeChangeLogEntry = {
    changedAt: Date;
    changedBy: string;
    changedByName: string;
    reason: string;
    previousValues: {
        timestamp?: Date;
        type?: 'Entrada' | 'Salida' | 'Inicio Descanso' | 'Fin Descanso';
    };
    newValues: {
        timestamp?: Date;
        type?: 'Entrada' | 'Salida' | 'Inicio Descanso' | 'Fin Descanso';
    };
};

export type Fichaje = {
    id: string;
    employeeId: string;
    employeeName: string;
    ownerId?: string;
    type: 'Entrada' | 'Salida' | 'Inicio Descanso' | 'Fin Descanso';
    timestamp: Date;
    requestChangeReason?: string;
    requestedTimestamp?: Date;
    requestStatus?: 'pending' | 'approved' | 'rejected';
    requestedAt?: Date;
    requesterId?: string;
    requesterName?: string;
    breakDetails?: BreakDetails;
    workModality?: 'Presencial' | 'Teletrabajo';
    changeHistory?: FichajeChangeLogEntry[];
}

export type AbsenceType = 'Vacaciones' | 'Baja por enfermedad' | 'Paternidad/Maternidad' | 'Día propio' | 'Festivo' | 'Otro';
export type AbsenceStatus = 'Aprobada' | 'Pendiente' | 'Rechazada';

export interface Absence {
    id: string;
    employeeId: string;
    ownerId?: string;
    type: AbsenceType;
    startDate: Date;
    endDate: Date;
    status: AbsenceStatus;
    notes?: string;
    comment?: string;
    createdAt: Date;
    updatedAt?: Date;
}
