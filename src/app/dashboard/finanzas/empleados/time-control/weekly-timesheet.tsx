'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type Fichaje } from '../types';
import { format, startOfWeek, addDays, isSameDay, differenceInMinutes, endOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';

interface WeeklyTimesheetProps {
    fichajes: Fichaje[];
    currentDate: Date;
}

export function WeeklyTimesheet({ fichajes, currentDate }: WeeklyTimesheetProps) {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday start

    const daysOfWeek = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

    const getDayData = (day: Date) => {
        const dayFichajes = fichajes.filter(f => isSameDay(f.timestamp, day)).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

        let startTime = '-';
        let endTime = '-';
        let breakTime = '-';
        let totalWorked = '-';
        let status = '';

        const entries = dayFichajes.filter(f => f.type === 'Entrada');
        const exits = dayFichajes.filter(f => f.type === 'Salida');
        const breakStarts = dayFichajes.filter(f => f.type === 'Inicio Descanso');
        const breakEnds = dayFichajes.filter(f => f.type === 'Fin Descanso');

        if (entries.length > 0) {
            startTime = format(entries[0].timestamp, 'HH:mm');
        }

        if (exits.length > 0) {
            endTime = format(exits[exits.length - 1].timestamp, 'HH:mm');
        }

        // Calculate worked minutes manually for display
        let totalMinutes = 0;
        let currentEntry: Date | null = null;
        let currentBreak: Date | null = null;

        // Simple linear calculation based on sorted events
        // Note: Real calculation might need to be more robust if events are missing/out of order
        // usage of sorted dayFichajes

        // Let's use a simpler display logic similar to the mockup
        // Mockup shows "Inicio: 08:30 - 08:52" (maybe multiple entries?)
        // Mockup shows "Total: DIA SIN COMPLETAR" if active

        // For this version, let's keep it simple: First Entry - Last Exit
        if (entries.length > 0 && exits.length > 0) {
            // Calculate total from pairs
            // This logic should ideally match the one in the parent component
            // For display purposes, we can show "En curso" if no exit
        }

        if (dayFichajes.length > 0) {
            const hasActiveEntry = entries.length > exits.length;
            if (hasActiveEntry && isSameDay(day, new Date())) {
                status = 'DIA SIN COMPLETAR';
            }
        }

        // Format breaks
        if (breakStarts.length > 0) {
            // If we have breaks, maybe just show "X min" or the times?
            // Mockup has empty "Pausa" column for some, let's leave it simple
            const totalBreakMinutes = 0; // consistent calc needed
            // For now, listing break start times? Or duration?
            // Let's list the first break time if exists
            // breakTime = format(breakStarts[0].timestamp, 'HH:mm');
        }

        return {
            dateLabel: format(day, 'EEE d MMM', { locale: es }),
            startTime: entries.map(e => format(e.timestamp, 'HH:mm')).join(', '), // Allow multiple entries
            breakTime,
            endTime: exits.map(e => format(e.timestamp, 'HH:mm')).join(', '),
            status: status
        };
    };

    return (
        <Card className="w-full max-w-4xl mx-auto mt-6">
            <CardContent className="p-0">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="w-[100px]">*</TableHead>
                            <TableHead>Inicio</TableHead>
                            <TableHead>Pausa</TableHead>
                            <TableHead>Fin</TableHead>
                            <TableHead>Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {daysOfWeek.map(day => {
                            const data = getDayData(day);
                            return (
                                <TableRow key={day.toISOString()} className={isSameDay(day, new Date()) ? 'bg-primary/5' : ''}>
                                    <TableCell className="font-medium capitalize">{data.dateLabel}</TableCell>
                                    <TableCell>{data.startTime || '-'}</TableCell>
                                    <TableCell>{data.breakTime || ''}</TableCell>
                                    <TableCell>{data.endTime || '-'}</TableCell>
                                    <TableCell className="text-muted-foreground text-sm">{data.status}</TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
