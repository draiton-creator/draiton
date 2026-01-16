'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, isSameDay, eachDayOfInterval, startOfWeek, endOfWeek, isMonday, isFriday } from 'date-fns';
import { es } from 'date-fns/locale';
import { Fichaje, Employee } from './types';
import { Clock, Coffee, LogOut, LogIn, Calendar } from 'lucide-react';
import { useState, useEffect } from 'react';

interface WeeklyFichajesModalProps {
    isOpen: boolean;
    onClose: () => void;
    employee: Employee;
    fichajes: Fichaje[];
    selectedDate?: Date; // Fecha de referencia para la semana
}

export function WeeklyFichajesModal({ 
    isOpen, 
    onClose, 
    employee, 
    fichajes, 
    selectedDate = new Date()
}: WeeklyFichajesModalProps) {
    // Obtener la semana actual basada en la fecha seleccionada
    const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 }); // Lunes
    const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 1 }); // Domingo
    
    // Agrupar fichajes por día
    const fichajesByDay = fichajes.reduce((acc, fichaje) => {
        const dayKey = format(fichaje.timestamp, 'yyyy-MM-dd');
        if (!acc[dayKey]) {
            acc[dayKey] = [];
        }
        acc[dayKey].push(fichaje);
        return acc;
    }, {} as Record<string, Fichaje[]>);

    // Obtener todos los días de la semana (lunes a viernes)
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd }).filter(day => {
        const dayOfWeek = day.getDay();
        return dayOfWeek >= 1 && dayOfWeek <= 5; // Lunes a viernes
    });

    // Calcular horas trabajadas por día
    const calculateDailyHours = (dayFichajes: Fichaje[]) => {
        if (!dayFichajes || dayFichajes.length === 0) return { hours: 0, minutes: 0, entries: [], breaks: [] };

        // Ordenar fichajes por hora
        const sortedFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
        
        const entries = sortedFichajes.filter(f => f.type === 'Entrada');
        const exits = sortedFichajes.filter(f => f.type === 'Salida');
        
        // Separar pausas
        const breaks = sortedFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');
        
        // Calcular horas trabajadas considerando posibles múltiples sesiones
        let totalMinutes = 0;
        
        // Agrupar entradas y salidas en sesiones
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            
            // Encontrar la siguiente salida después de esta entrada
            const nextExits = exits.filter(exit => exit.timestamp >= entry.timestamp);
            if (nextExits.length > 0) {
                const exit = nextExits[0]; // Tomamos la primera salida después de la entrada
                
                // Calcular minutos trabajados en esta sesión
                let sessionMinutes = (exit.timestamp.getTime() - entry.timestamp.getTime()) / (1000 * 60);
                
                // Restar pausas que ocurrieron durante esta sesión
                const sessionBreaks = breaks.filter(breakEvent => 
                    breakEvent.timestamp > entry.timestamp && breakEvent.timestamp < exit.timestamp
                );
                
                // Agrupar pausas por inicio-fin
                for (let j = 0; j < sessionBreaks.length; j++) {
                    if (sessionBreaks[j].type === 'Inicio Descanso') {
                        const nextBreak = sessionBreaks[j + 1];
                        if (nextBreak && nextBreak.type === 'Fin Descanso') {
                            const breakMinutes = (nextBreak.timestamp.getTime() - sessionBreaks[j].timestamp.getTime()) / (1000 * 60);
                            sessionMinutes -= breakMinutes;
                            j++; // Saltar el Fin Descanso ya procesado
                        }
                    }
                }
                
                totalMinutes += Math.max(0, sessionMinutes); // Asegurar que no sea negativo
            }
        }
        
        const hours = Math.floor(totalMinutes / 60);
        const minutes = Math.floor(totalMinutes % 60);
        
        return { 
            hours, 
            minutes, 
            entries: entries.map(e => format(e.timestamp, 'HH:mm')),
            breaks: breaks.map(b => ({
                type: b.type,
                time: format(b.timestamp, 'HH:mm'),
                details: b.breakDetails
            }))
        };
    };

    // Calcular horas totales de la semana
    const weeklyTotal = weekDays.reduce((total, day) => {
        const dayKey = format(day, 'yyyy-MM-dd');
        const dayFichajes = fichajesByDay[dayKey] || [];
        const dailyHours = calculateDailyHours(dayFichajes);
        return total + dailyHours.hours * 60 + dailyHours.minutes;
    }, 0);
    
    const weeklyHours = Math.floor(weeklyTotal / 60);
    const weeklyMinutes = weeklyTotal % 60;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader className="flex-shrink-0">
                    <div className="flex justify-between items-start">
                        <div>
                            <DialogTitle>Detalle Semanal de Fichajes</DialogTitle>
                            <DialogDescription>
                                {employee.name} - Semana del {format(weekStart, 'dd/MM/yyyy', { locale: es })} al {format(weekEnd, 'dd/MM/yyyy', { locale: es })}
                            </DialogDescription>
                        </div>
                        <Button variant="outline" onClick={onClose}>Cerrar</Button>
                    </div>
                </DialogHeader>

                <ScrollArea className="flex-grow max-h-[60vh] overflow-y-auto" style={{ height: '100%' }}>
                    <div className="space-y-6 py-4 pr-4">
                        {/* Tabla de resumen semanal */}
                        <div className="border rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Día</th>
                                        <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Entradas</th>
                                        <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Pausas</th>
                                        <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Salidas</th>
                                        <th className="p-3 text-left text-sm font-semibold text-gray-700">Horas Trabajadas</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {weekDays.map((day, index) => {
                                        const dayKey = format(day, 'yyyy-MM-dd');
                                        const dayFichajes = fichajesByDay[dayKey] || [];
                                        const dailyHours = calculateDailyHours(dayFichajes);

                                        // Obtener salidas para el día
                                        const exits = dayFichajes
                                            .filter(f => f.type === 'Salida')
                                            .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
                                            .map(f => format(f.timestamp, 'HH:mm'));

                                        return (
                                            <tr key={dayKey} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-25'}>
                                                <td className="p-3 border-r border-b">
                                                    <div className="font-medium">{format(day, 'EEEE dd/MM', { locale: es })}</div>
                                                </td>
                                                <td className="p-3 border-r border-b">
                                                    <div className="space-y-1">
                                                        {dailyHours.entries.length > 0 ? (
                                                            dailyHours.entries.map((entry, idx) => (
                                                                <div key={idx} className="flex items-center gap-2">
                                                                    <LogIn className="h-3 w-3 text-green-600" />
                                                                    <span>{entry}</span>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <span className="text-gray-400 text-sm">-</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-3 border-r border-b">
                                                    <div className="space-y-1">
                                                        {dailyHours.breaks.length > 0 ? (
                                                            dailyHours.breaks.map((brk, idx) => (
                                                                <div key={idx} className="flex items-center gap-2">
                                                                    <Coffee className={`h-3 w-3 ${brk.type.includes('Inicio') ? 'text-blue-600' : 'text-blue-800'}`} />
                                                                    <span>{brk.time} {brk.type.includes('Inicio') ? '(inicio)' : '(fin)'}</span>
                                                                    {brk.details && brk.details.type === 'justified' && (
                                                                        <Badge variant="outline" className="ml-1 text-[10px] px-1.5 py-0.5">
                                                                            {brk.details.justificationType || 'Justificada'}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <span className="text-gray-400 text-sm">-</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-3 border-r border-b">
                                                    <div className="space-y-1">
                                                        {exits.length > 0 ? (
                                                            exits.map((exit, idx) => (
                                                                <div key={idx} className="flex items-center gap-2">
                                                                    <LogOut className="h-3 w-3 text-red-600" />
                                                                    <span>{exit}</span>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <span className="text-gray-400 text-sm">-</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-3 border-b">
                                                    <div className="font-bold text-lg">
                                                        {dailyHours.hours > 0 || dailyHours.minutes > 0
                                                            ? `${String(dailyHours.hours).padStart(2, '0')}:${String(dailyHours.minutes).padStart(2, '0')}`
                                                            : '--:--'}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {/* Fila de total semanal */}
                                    <tr className="bg-gray-100 font-bold">
                                        <td className="p-3 border-r border-t">TOTAL SEMANA</td>
                                        <td className="p-3 border-r border-t"></td>
                                        <td className="p-3 border-r border-t"></td>
                                        <td className="p-3 border-r border-t"></td>
                                        <td className="p-3 border-t">
                                            <div className="font-black text-xl text-primary">
                                                {`${String(weeklyHours).padStart(2, '0')}:${String(weeklyMinutes).padStart(2, '0')}`}
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Detalle completo de fichajes con scroll independiente */}
                        <div>
                            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                <Calendar className="h-5 w-5" />
                                Detalle Completo de Fichajes
                            </h3>

                            <div className="max-h-96 overflow-y-auto border rounded-lg p-2">
                                <div className="space-y-4">
                                    {weekDays.map(day => {
                                        const dayKey = format(day, 'yyyy-MM-dd');
                                        const dayFichajes = fichajesByDay[dayKey] || [];
                                        const sortedDayFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

                                        return (
                                            <div key={dayKey} className="border rounded-lg p-4 bg-white">
                                                <h4 className="font-bold text-gray-700 mb-2">
                                                    {format(day, 'EEEE dd/MM/yyyy', { locale: es })}
                                                </h4>

                                                {sortedDayFichajes.length > 0 ? (
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-1">
                                                        {sortedDayFichajes.map((fichaje, idx) => {
                                                            let icon, bgColor, textColor;

                                                            switch (fichaje.type) {
                                                                case 'Entrada':
                                                                    icon = <LogIn className="h-4 w-4" />;
                                                                    bgColor = 'bg-green-50';
                                                                    textColor = 'text-green-700';
                                                                    break;
                                                                case 'Salida':
                                                                    icon = <LogOut className="h-4 w-4" />;
                                                                    bgColor = 'bg-red-50';
                                                                    textColor = 'text-red-700';
                                                                    break;
                                                                case 'Inicio Descanso':
                                                                    icon = <Coffee className="h-4 w-4" />;
                                                                    bgColor = 'bg-blue-50';
                                                                    textColor = 'text-blue-700';
                                                                    break;
                                                                case 'Fin Descanso':
                                                                    icon = <Coffee className="h-4 w-4" />;
                                                                    bgColor = 'bg-blue-100';
                                                                    textColor = 'text-blue-800';
                                                                    break;
                                                                default:
                                                                    icon = <Clock className="h-4 w-4" />;
                                                                    bgColor = 'bg-gray-50';
                                                                    textColor = 'text-gray-700';
                                                            }

                                                            return (
                                                                <div
                                                                    key={`${fichaje.id}-${idx}`}
                                                                    className={`p-2 rounded-md ${bgColor} flex items-center justify-between`}
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={textColor}>{icon}</span>
                                                                        <span className={`font-medium ${textColor}`}>{fichaje.type}</span>
                                                                    </div>
                                                                    <span className="text-sm">{format(fichaje.timestamp, 'HH:mm:ss')}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 italic">No hay fichajes registrados para este día.</p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}