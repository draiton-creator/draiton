'use client';

import { useState } from 'react';
import { type Dispatch, type SetStateAction } from 'react';
import { useDayPicker } from 'react-day-picker';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { type Fichaje, type Employee } from './types';
import type { Holiday } from '@/lib/firebase/user-settings-actions';
import { EmployeeDayClocks } from './employee-day-clocks';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';
import { es } from 'date-fns/locale';

interface EmployeeClocksCalendarProps {
  employee: Employee;
  fichajes: Fichaje[];
  onViewFichaje: Dispatch<SetStateAction<Fichaje | null>>;
  holidays?: Holiday[];
}

const ClockInIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-green-500" />;
const ClockOutIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-red-500" />;
const BreakIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />;
const HolidayIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-pink-500" />;

export function EmployeeClocksCalendar({ employee, fichajes, onViewFichaje, holidays = [] }: EmployeeClocksCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const fichajesByDay = fichajes.reduce((acc, f) => {
    const day = f.timestamp.toDateString();
    if (!acc[day]) {
      acc[day] = [];
    }
    acc[day].push(f);
    return acc;
  }, {} as Record<string, Fichaje[]>);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Calendar
        mode="single"
        selected={selectedDay}
        onSelect={setSelectedDay}
        month={currentMonth}
        onMonthChange={setCurrentMonth}
        className="rounded-md border"
        locale={es}
        components={{
          DayContent: ({ date }) => {
            const dayString = date.toDateString();
            const dayFichajes = fichajesByDay[dayString];

            const hasClockIn = dayFichajes?.some(f => f.type === 'Entrada');
            const hasClockOut = dayFichajes?.some(f => f.type === 'Salida');
            const hasBreak = dayFichajes?.some(f => f.type === 'Inicio Descanso');
            const hasPendingRequest = dayFichajes?.some(f => f.requestStatus === 'pending');

            const holiday = holidays.find(h => {
              const hDate = new Date(h.date);
              return hDate.getDate() === date.getDate() &&
                hDate.getMonth() === date.getMonth() &&
                hDate.getFullYear() === date.getFullYear();
            });

            return (
              <div className="relative w-full h-full flex flex-col items-center justify-center pt-1">
                <span>{date.getDate()}</span>
                {hasPendingRequest && (
                  <AlertCircle className="absolute -top-1 -right-1 h-3 w-3 text-yellow-500 z-10" />
                )}
                {(hasClockIn || hasClockOut || hasBreak || holiday) && (
                  <div className="flex gap-0.5 mt-0.5">
                    {hasClockIn && <ClockInIcon />}
                    {hasClockOut && <ClockOutIcon />}
                    {hasBreak && <BreakIcon />}
                    {holiday && <HolidayIcon />}
                  </div>
                )}
              </div>
            );
          }
        }}
      />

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
  );
}
