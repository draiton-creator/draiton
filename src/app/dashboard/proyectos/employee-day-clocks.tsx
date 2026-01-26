

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Fichaje } from './types';
import { format, differenceInMinutes, parse } from 'date-fns';
import { es } from 'date-fns/locale';

import { Dispatch, SetStateAction } from 'react';

interface EmployeeDayClocksProps {
    date: Date;
    fichajes: Fichaje[];
    onViewFichaje: Dispatch<SetStateAction<Fichaje | null>>;
}

export function EmployeeDayClocks({ date, fichajes, onViewFichaje }: EmployeeDayClocksProps) {
    const sortedFichajes = fichajes.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    // Calcular horas trabajadas considerando posibles múltiples sesiones
    let totalMinutes = 0;

    // Agrupar entradas y salidas en sesiones
    const entries = sortedFichajes.filter(f => f.type === 'Entrada');
    const exits = sortedFichajes.filter(f => f.type === 'Salida');
    const breaks = sortedFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

    // Calcular horas trabajadas por cada sesión (entrada -> salida)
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

    const totalMinutesRounded = Math.floor(totalMinutes); // Asegurar que sea entero
    const hours = Math.floor(totalMinutesRounded / 60);
    const minutes = totalMinutesRounded % 60;

    const renderFichaje = (fichaje: Fichaje) => {
        let bgColor = '';
        let textColor = '';
        switch (fichaje.type) {
            case 'Entrada':
                bgColor = 'bg-green-500/10 hover:bg-green-500/20';
                textColor = 'text-green-700 dark:text-green-400';
                break;
            case 'Salida':
                bgColor = 'bg-red-500/10 hover:bg-red-500/20';
                textColor = 'text-red-700 dark:text-red-400';
                break;
            case 'Inicio Descanso':
                bgColor = 'bg-blue-500/10 hover:bg-blue-500/20';
                textColor = 'text-blue-500 dark:text-blue-400';
                break;
            case 'Fin Descanso':
                bgColor = 'bg-blue-800/10 dark:bg-blue-400/20 hover:bg-blue-800/20';
                textColor = 'text-blue-800 dark:text-blue-300';
                break;
        }
        return (
            <div
                key={fichaje.id}
                className={`flex justify-between items-center text-sm p-2 rounded-md ${bgColor} cursor-pointer transition-colors`}
                onClick={() => onViewFichaje(fichaje)}
            >
                <span className={`font-medium ${textColor}`}>{fichaje.type}</span>
                <span>{format(fichaje.timestamp, 'HH:mm:ss')}</span>
            </div>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Fichajes del {format(date, 'PPP', { locale: es })}</CardTitle>
            </CardHeader>
            <CardContent>
                {sortedFichajes.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No hay fichajes para este día.</p>
                ) : (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            {sortedFichajes.map(renderFichaje)}
                        </div>
                        <div className="pt-4 text-center">
                            <p className="text-sm text-muted-foreground">Total de horas trabajadas</p>
                            <p className="text-2xl font-bold">{`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`}</p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
