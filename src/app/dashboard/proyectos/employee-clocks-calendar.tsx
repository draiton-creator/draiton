'use client';

import { useState, useMemo } from 'react';
import { type Dispatch, type SetStateAction } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { type Fichaje, type Employee, type Absence } from '../finanzas/empleados/types';
import { getAbsenceCategory } from '../finanzas/empleados/utils';
import { EmployeeDayClocks } from './employee-day-clocks';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { es } from 'date-fns/locale';
import { eachDayOfInterval } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Holiday } from '@/lib/firebase/user-settings-actions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface EmployeeClocksCalendarProps {
  employee: Employee;
  fichajes: Fichaje[];
  onViewFichaje: Dispatch<SetStateAction<Fichaje | null>>;
  holidays?: Holiday[];
  absences?: Absence[];
}

export function EmployeeClocksCalendar({ employee, fichajes, onViewFichaje, holidays = [], absences = [] }: EmployeeClocksCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const fichajesByDay = useMemo(() => fichajes.reduce((acc, f) => {
    const day = f.timestamp.toDateString();
    if (!acc[day]) {
      acc[day] = [];
    }
    acc[day].push(f);
    return acc;
  }, {} as Record<string, Fichaje[]>), [fichajes]);

  const approvedAbsenceDays = useMemo(() => {
    const days = new Map<string, Absence>();
    if (!absences) return days;
    
    absences
      .filter(a => a.employeeId === employee.id && a.status === 'Aprobada')
      .forEach(absence => {
        const interval = eachDayOfInterval({ start: absence.startDate, end: absence.endDate });
        interval.forEach(day => {
          days.set(day.toDateString(), absence);
        });
      });
    return days;
  }, [absences, employee.id]);

  // Function to format the content of the day cell
  const formatDay = (date: Date) => {
    const dayString = date.toDateString();
    
    const absence = approvedAbsenceDays.get(dayString);
    if (absence) {
      const category = getAbsenceCategory(absence.type);
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="relative w-full h-full flex items-center justify-center">
                <div className={cn(
                  "absolute inset-0.5 rounded-lg",
                  category.color,
                  "opacity-60"
                )} />
                <span className="relative z-10">{date.getDate()}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-center font-bold">{absence.type}</p>
              {absence.comment && <p>{absence.comment}</p>}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    
    const dayFichajes = fichajesByDay[dayString] || [];
    const hasClockIn = dayFichajes.some((f: any) => f.type === 'Entrada');
    const hasClockOut = dayFichajes.some((f: any) => f.type === 'Salida');
    const hasBreak = dayFichajes.some((f: any) => f.type === 'Inicio Descanso');
    const hasPendingRequest = dayFichajes.some((f: any) => f.requestStatus === 'pending');

    const holiday = holidays.find(h => {
      const hDate = new Date(h.date);
      return hDate.getDate() === date.getDate() &&
        hDate.getMonth() === date.getMonth() &&
        hDate.getFullYear() === date.getFullYear();
    });

    const tooltipContent = [];
    if (holiday) tooltipContent.push(`Festivo: ${holiday.name}`);
    if (dayFichajes.length > 0) {
      dayFichajes.forEach(fichaje => {
        tooltipContent.push(`${fichaje.type} a las ${fichaje.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      });
    }
    if (hasPendingRequest) {
      const pendingCount = dayFichajes.filter((f: any) => f.requestStatus === 'pending').length;
      tooltipContent.push(`${pendingCount} solicitud(es) pendiente(s)`);
    }
    if (tooltipContent.length === 0 && !holiday) tooltipContent.push('Sin actividad');

    const tooltipText = tooltipContent.join('\n');

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="relative flex flex-col items-center justify-center w-full h-full pb-1">
              <span>{date.getDate()}</span>
              <div className="flex gap-0.5 mt-0.5 h-1.5 absolute bottom-1">
                {hasClockIn && <div className="h-1 w-1 rounded-full bg-green-500" />}
                {hasBreak && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                {hasClockOut && <div className="h-1 w-1 rounded-full bg-red-500" />}
                {hasPendingRequest && <div className="h-1 w-1 rounded-full bg-orange-500" />}
                {holiday && <div className="h-1 w-1 rounded-full bg-pink-500" />}
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p className="whitespace-pre-line text-center">
              {date.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              {'\n'}{tooltipText}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <TooltipProvider>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border rounded-md p-4">
          <Calendar
            mode="single"
            selected={selectedDay}
            onSelect={setSelectedDay}
            month={currentMonth}
            onMonthChange={setCurrentMonth}
            className="w-full"
            locale={es}
            captionLayout="dropdown-buttons"
            fromYear={1990}
            toYear={new Date().getFullYear() + 1}
            formatters={{
              formatDay
            }}
          />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs mt-4 justify-center text-muted-foreground">
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-green-500" /> Entrada</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-blue-500" /> Descanso</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-red-500" /> Salida</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-orange-500" /> Pendiente</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-pink-500" /> Festivo</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-purple-500 opacity-60" /> Ausencia</div>
          </div>
        </div>

        {selectedDay ? (
          <EmployeeDayClocks
            date={selectedDay}
            fichajes={fichajesByDay[selectedDay.toDateString()] || []}
            onViewFichaje={onViewFichaje}
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Detalles del día</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Selecciona un día en el calendario para ver los detalles de los fichajes.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </TooltipProvider>
  );
}
