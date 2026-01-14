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
import { AlertCircle, CalendarDays, Info } from 'lucide-react';
import { es } from 'date-fns/locale';
import { isSameDay } from 'date-fns';

interface EmployeeClocksCalendarProps {
  employee: Employee;
  fichajes: Fichaje[];
  onViewFichaje: Dispatch<SetStateAction<Fichaje | null>>;
  holidays?: Holiday[];
}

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
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* Columna del Calendario */}
      <div className="xl:col-span-7 flex flex-col gap-4">
        <div className="bg-white rounded-3xl border border-gray-100 p-2 shadow-sm">
          <Calendar
            mode="single"
            selected={selectedDay}
            onSelect={setSelectedDay}
            month={currentMonth}
            onMonthChange={setCurrentMonth}
            className="w-full border-none"
            locale={es}
            components={{
              DayContent: ({ date }) => {
                const dayString = date.toDateString();
                const dayFichajes = fichajesByDay[dayString];

                const hasClockIn = dayFichajes?.some(f => f.type === 'Entrada');
                const hasClockOut = dayFichajes?.some(f => f.type === 'Salida');
                const hasBreak = dayFichajes?.some(f => f.type === 'Inicio Descanso');
                const hasPendingRequest = dayFichajes?.some(f => f.requestStatus === 'pending');

                const holiday = holidays.find(h => isSameDay(new Date(h.date), date));

                return (
                  <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5 group/day">
                    <span className={cn(
                      "z-10 text-xs font-bold transition-transform group-hover/day:scale-110",
                      selectedDay && isSameDay(date, selectedDay) ? "text-primary-foreground" : ""
                    )}>
                      {date.getDate()}
                    </span>

                    {/* Indicadores de Estado */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      {holiday && (
                        <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)] animate-pulse" />
                      )}
                      {hasPendingRequest && (
                        <div className="absolute -top-1 -right-1 z-20">
                          <AlertCircle className="h-3 w-3 text-amber-500 fill-amber-50" />
                        </div>
                      )}
                    </div>

                    {/* Barra de actividad en el pie del día */}
                    {(hasClockIn || hasClockOut || hasBreak) && (
                      <div className="absolute bottom-1.5 flex gap-0.5 px-1 bg-white/40 backdrop-blur-[2px] rounded-full py-0.5">
                        {hasClockIn && <div className="h-1 w-1 rounded-full bg-emerald-500" />}
                        {hasBreak && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                        {hasClockOut && <div className="h-1 w-1 rounded-full bg-slate-400" />}
                      </div>
                    )}

                    {/* Efecto de fondo sutil si hay actividad */}
                    {(hasClockIn || hasClockOut || hasBreak) && !isSameDay(date, selectedDay || new Date(0)) && (
                      <div className="absolute inset-1 rounded-xl bg-primary/[0.03] border border-primary/[0.05] pointer-events-none" />
                    )}
                  </div>
                );
              }
            }}
          />
        </div>

        {/* Leyenda y Notas Rápidas */}
        <div className="flex flex-wrap gap-4 p-4 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
          <LegendItem color="bg-emerald-500" label="Entrada" />
          <LegendItem color="bg-blue-500" label="Descanso" />
          <LegendItem color="bg-slate-400" label="Salida" />
          <LegendItem color="bg-rose-500" label="Festivo" />
          <LegendItem color="bg-amber-500" label="Pendiente" icon />
        </div>
      </div>

      {/* Columna de Detalles del Día */}
      <div className="xl:col-span-5">
        {selectedDay ? (
          <div className="animate-in fade-in slide-in-from-right-4 duration-300">
            <EmployeeDayClocks
              date={selectedDay}
              fichajes={fichajesByDay[selectedDay.toDateString()] || []}
              onViewFichaje={onViewFichaje}
            />
          </div>
        ) : (
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardHeader className="bg-gray-50/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Información del Día
              </CardTitle>
            </CardHeader>
            <CardContent className="py-12 flex flex-col items-center justify-center text-center px-6">
              <div className="bg-gray-100 p-4 rounded-full mb-4">
                <CalendarDays className="h-10 w-10 text-gray-300" />
              </div>
              <p className="text-sm font-medium text-gray-900 mb-1">Día no seleccionado</p>
              <p className="text-xs text-muted-foreground">Toca cualquier fecha del calendario para analizar sus registros específicos.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function LegendItem({ color, label, icon = false }: { color: string, label: string, icon?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {icon ? (
        <AlertCircle className={cn("h-3 w-3", label === "Pendiente" ? "text-amber-500" : "")} />
      ) : (
        <div className={cn("h-2 w-2 rounded-full shadow-sm", color)} />
      )}
      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{label}</span>
    </div>
  );
}
