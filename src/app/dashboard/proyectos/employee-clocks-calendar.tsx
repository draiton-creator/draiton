
'use client';

import { useState } from 'react';
import { type Dispatch, type SetStateAction } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { type Fichaje, type Employee } from './types';
import { EmployeeDayClocks } from './employee-day-clocks';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';
import { es } from 'date-fns/locale';

interface EmployeeClocksCalendarProps {
  employee: Employee;
  fichajes: Fichaje[];
  onViewFichaje: Dispatch<SetStateAction<Fichaje | null>>;
}

export function EmployeeClocksCalendar({ employee, fichajes, onViewFichaje }: EmployeeClocksCalendarProps) {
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

  const ClockInIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-green-500" />;
  const ClockOutIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-red-500" />;
  const BreakIcon = () => <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />;

  // Función para determinar modificadores del día
  const getDayModifiers = (date: Date) => {
    const dayString = date.toDateString();
    const dayFichajes = fichajesByDay[dayString] || [];

    const hasClockIn = dayFichajes.some(f => f.type === 'Entrada');
    const hasClockOut = dayFichajes.some(f => f.type === 'Salida');
    const hasBreak = dayFichajes.some(f => f.type === 'Inicio Descanso');
    const hasPendingRequest = dayFichajes.some(f => f.requestStatus === 'pending');

    return { hasClockIn, hasClockOut, hasBreak, hasPendingRequest };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Calendar
        mode="single"
        selected={selectedDay}
        onSelect={setSelectedDay}
        month={currentMonth}
        onMonthChange={setCurrentMonth}
        className="rounded-md border p-4 w-full"
        locale={es}
        // Añadir estilos personalizados para mostrar los indicadores
        classNames={{
          months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
          month: "space-y-4",
          caption: "flex justify-between items-center",
          caption_label: "text-sm font-medium",
          nav: "space-x-1 flex items-center",
          nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
          nav_button_previous: "",
          nav_button_next: "",
          table: "w-full border-collapse",
          head_row: "flex",
          head_cell: "w-9 font-normal text-[0.8rem]",
          row: "flex w-full mt-2",
          cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
          day: ({ date }) => {
            const modifiers = getDayModifiers(date);
            return [
              "relative h-9 w-9 p-0 text-sm",
              modifiers.hasPendingRequest ? "bg-yellow-100" : "",
              modifiers.hasClockIn ? "ring-2 ring-green-500" : "",
              modifiers.hasClockOut ? "ring-2 ring-red-500" : "",
              modifiers.hasBreak ? "ring-2 ring-blue-500" : ""
            ].filter(Boolean).join(" ");
          },
          day_range_end: "day-range-end",
          day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
          day_today: "bg-accent text-accent-foreground",
          day_outside: "day-outside text-muted-foreground opacity-50",
          day_disabled: "text-muted-foreground opacity-50",
          day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
          day_hidden: "invisible",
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
