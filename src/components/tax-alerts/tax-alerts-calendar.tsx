'use client';

import { useState } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { TaxAlertsDayDetails } from './tax-alerts-day-details';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TaxAlert } from './types';

interface TaxAlertsCalendarProps {
  alerts: TaxAlert[];
}

export function TaxAlertsCalendar({ alerts }: TaxAlertsCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  // Agrupar alertas por día
  const alertsByDay = alerts.reduce((acc, alert) => {
    const day = alert.dueDate.toDateString();
    if (!acc[day]) {
      acc[day] = [];
    }
    acc[day].push(alert);
    return acc;
  }, {} as Record<string, TaxAlert[]>);

  // Función para formatear el contenido del día en el calendario
  const formatDay = (date: Date) => {
    const dayString = date.toDateString();
    const dayAlerts = alertsByDay[dayString] || [];

    // Determinar qué tipos de alertas hay en el día
    const hasMonthly = dayAlerts.some(alert => alert.frequency === 'monthly');
    const hasQuarterly = dayAlerts.some(alert => alert.frequency === 'quarterly');
    const hasAnnual = dayAlerts.some(alert => alert.frequency === 'annual');
    const hasCensus = dayAlerts.some(alert => alert.frequency === 'census');
    
    // Preparar información para el tooltip
    const tooltipContent = [];

    if (dayAlerts.length > 0) {
      dayAlerts.forEach(alert => {
        tooltipContent.push(`${alert.modelName} vence hoy`);
      });
    }

    if (tooltipContent.length === 0) {
      tooltipContent.push('Sin vencimientos');
    }

    const tooltipText = tooltipContent.join('\n');

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="relative flex flex-col items-center justify-center w-full h-full pb-1">
              <span>{date.getDate()}</span>
              <div className="flex gap-0.5 mt-0.5 h-1.5 absolute bottom-1">
                {hasMonthly && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                {hasQuarterly && <div className="h-1 w-1 rounded-full bg-green-500" />}
                {hasAnnual && <div className="h-1 w-1 rounded-full bg-purple-500" />}
                {hasCensus && <div className="h-1 w-1 rounded-full bg-orange-500" />}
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
          <div className="flex items-center gap-4 text-xs mt-4 justify-center text-muted-foreground">
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-blue-500" /> Mensual</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-green-500" /> Trimestral</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-purple-500" /> Anual</div>
            <div className="flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-orange-500" /> Censal</div>
          </div>
        </div>

        {selectedDay ? (
          <TaxAlertsDayDetails
            date={selectedDay}
            alerts={alertsByDay[selectedDay.toDateString()] || []}
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Detalles del día</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Selecciona un día en el calendario para ver los vencimientos de impuestos.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </TooltipProvider>
  );
}