'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type Fichaje, type Employee, type WorkSchedule } from '../types';
import type { Holiday } from '@/lib/firebase/user-settings-actions';
import { format, startOfWeek, addDays, isSameDay, differenceInMinutes, endOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';

interface WeeklyTimesheetProps {
    fichajes: Fichaje[];
    currentDate: Date;
    employee: Employee;
    holidays?: Holiday[];
}

export function WeeklyTimesheet({ fichajes, currentDate, employee, holidays = [] }: WeeklyTimesheetProps) {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday start

    const daysOfWeek = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

    const getScheduledTimes = (day: Date): { start: string | null, end: string | null, isHoliday?: boolean, holidayName?: string } => {
        // Check for holidays first
        const holiday = holidays.find(h => isSameDay(new Date(h.date), day));
        if (holiday) {
            return { start: null, end: null, isHoliday: true, holidayName: holiday.name };
        }

        if (!employee.workSchedule) return { start: null, end: null };

        const dayName = format(day, 'EEEE', { locale: es }).toLowerCase();
        // Map Spanish/Locale date-fns output to WorkSchedule keys (english) if needed, 
        // or ensure types match. 
        // Employee types uses: monday, tuesday, wednesday...
        // date-fns 'EEEE' in English returns 'Monday', 'Tuesday'...
        // In Spanish 'lunes', 'martes'...
        // We need a mapper.

        const dayMap: Record<string, keyof WorkSchedule> = {
            '0': 'sunday',
            '1': 'monday',
            '2': 'tuesday',
            '3': 'wednesday',
            '4': 'thursday',
            '5': 'friday',
            '6': 'saturday'
        };

        const dayIndex = day.getDay().toString(); // 0-6 (Sun-Sat)
        const scheduleKey = dayMap[dayIndex];
        const workDay = employee.workSchedule[scheduleKey];

        if (!workDay || workDay.type === 'no-laboral' || !workDay.timeSlots || workDay.timeSlots.length === 0) {
            return { start: null, end: null };
        }

        // Assuming first slot start and last slot end for simplicity
        const firstSlot = workDay.timeSlots[0];
        const lastSlot = workDay.timeSlots[workDay.timeSlots.length - 1];

        return {
            start: firstSlot.start,
            end: lastSlot.end
        };
    };

    const getDayData = (day: Date) => {
        const dayFichajes = fichajes.filter(f => isSameDay(f.timestamp, day)).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

        let startTime = '-';
        let endTime = '-';
        let status = '';

        const entries = dayFichajes.filter(f => f.type === 'Entrada');
        const exits = dayFichajes.filter(f => f.type === 'Salida');
        const breaks = dayFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

        // Logic from WeeklyFichajesModal for robust calculation
        let totalMinutes = 0;
        let totalBreakMinutes = 0;

        // Calculate Work Minutes (Robust)
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const nextExits = exits.filter(exit => exit.timestamp >= entry.timestamp);

            if (nextExits.length > 0) {
                const exit = nextExits[0];
                let sessionMinutes = (exit.timestamp.getTime() - entry.timestamp.getTime()) / (1000 * 60);

                // Subtract breaks within this session
                const sessionBreaks = breaks.filter(breakEvent =>
                    breakEvent.timestamp > entry.timestamp && breakEvent.timestamp < exit.timestamp
                );

                for (let j = 0; j < sessionBreaks.length; j++) {
                    if (sessionBreaks[j].type === 'Inicio Descanso') {
                        const nextBreak = sessionBreaks[j + 1];
                        if (nextBreak && nextBreak.type === 'Fin Descanso') {
                            const breakMinutes = (nextBreak.timestamp.getTime() - sessionBreaks[j].timestamp.getTime()) / (1000 * 60);
                            sessionMinutes -= breakMinutes;
                            j++;
                        }
                    }
                }
                totalMinutes += Math.max(0, sessionMinutes);
            }
        }

        // Calculate Total Break Minutes (for display)
        // Independent of sessions to show all breaks (even if outside work hours, though that's edge case)
        // Or strictly within sessions? Let's simply sum paired breaks for display.
        let lastBreakStart: Date | null = null;
        breaks.forEach(f => {
            if (f.type === 'Inicio Descanso') {
                lastBreakStart = f.timestamp;
            } else if (f.type === 'Fin Descanso' && lastBreakStart) {
                // Use float precision then floor/round later if needed, matching modal logic style
                const bMin = (f.timestamp.getTime() - lastBreakStart.getTime()) / (1000 * 60);
                totalBreakMinutes += bMin;
                lastBreakStart = null;
            }
        });


        if (entries.length > 0) {
            startTime = format(entries[0].timestamp, 'HH:mm');
        }

        if (exits.length > 0) {
            endTime = format(exits[exits.length - 1].timestamp, 'HH:mm');
        }

        if (dayFichajes.length > 0) {
            const hasActiveEntry = entries.length > exits.length;
            if (hasActiveEntry && isSameDay(day, new Date())) {
                status = 'En curso';
            } else if (hasActiveEntry && !isSameDay(day, new Date())) {
                status = 'Sin cerrar';
            }
        }

        const scheduled = getScheduledTimes(day);

        // Ensure non-negative and integer
        totalMinutes = Math.floor(Math.max(0, totalMinutes));
        totalBreakMinutes = Math.floor(totalBreakMinutes);

        const totalHoursStr = totalMinutes > 0 ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m` : '-';

        let displayStatus = status !== '' ? status : totalHoursStr;
        if (scheduled.isHoliday) {
            displayStatus = scheduled.holidayName || 'Festivo';
        }

        // Formatear texto de pausa
        let breakText = '-';
        if (totalBreakMinutes > 0) {
            const bh = Math.floor(totalBreakMinutes / 60);
            const bm = totalBreakMinutes % 60;
            breakText = bh > 0 ? `${bh}h ${bm}m` : `${bm}m`;
        } else if (lastBreakStart && isSameDay(day, new Date())) {
            // Si está en pausa actualmente (lastBreakStart was leftover)
            breakText = 'En pausa...';
        }

        return {
            dateLabel: format(day, 'EEE d MMM', { locale: es }),
            actualStart: startTime !== '-' ? startTime : null,
            actualEnd: endTime !== '-' ? endTime : null,
            scheduledStart: scheduled.isHoliday ? 'Festivo' : scheduled.start,
            scheduledEnd: scheduled.isHoliday ? 'Festivo' : scheduled.end,
            breakTime: breakText,
            status: displayStatus,
            isHoliday: scheduled.isHoliday
        };
    };

    return (
        <Card className="w-full max-w-4xl mx-auto mt-6">
            <CardContent className="p-0">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="w-[120px]">Día</TableHead>
                            <TableHead>Inicio (Horario / Real)</TableHead>
                            <TableHead>Pausa</TableHead>
                            <TableHead>Fin (Horario / Real)</TableHead>
                            <TableHead>Total / Estado</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {daysOfWeek.map(day => {
                            const data = getDayData(day);
                            return (
                                <TableRow key={day.toISOString()} className={isSameDay(day, new Date()) ? 'bg-primary/5' : ''}>
                                    <TableCell className="font-medium capitalize">{data.dateLabel}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className={`text-xs ${data.isHoliday ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{data.scheduledStart || '-'}</span>
                                            <span className={`font-medium ${data.actualStart ? '' : 'text-muted-foreground/50'}`}>
                                                {data.actualStart || '-'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{data.breakTime}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className={`text-xs ${data.isHoliday ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{data.scheduledEnd || '-'}</span>
                                            <span className={`font-medium ${data.actualEnd ? '' : 'text-muted-foreground/50'}`}>
                                                {data.actualEnd || '-'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {/* Simple status badge or text */}
                                        <span className={data.status === 'Sin cerrar' ? 'text-red-500 font-bold' : ''}>{data.status}</span>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
