'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Fichaje } from './types';
import { format, differenceInMinutes, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { doc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import {
    AlertCircle,
    ArrowRight,
    Eye,
    Clock,
    LogIn,
    LogOut,
    Coffee,
    CircleDot,
    CheckCircle2,
    XCircle,
    Timer,
    CalendarCheck
} from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '@/context/auth-context';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface EmployeeDayClocksProps {
    date: Date;
    fichajes: Fichaje[];
    onViewFichaje: (fichaje: Fichaje) => void;
}

export function EmployeeDayClocks({ date, fichajes, onViewFichaje }: EmployeeDayClocksProps) {
    const { toast } = useToast();
    const { user } = useContext(AuthContext);
    const sortedFichajes = [...fichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    const clockIns = sortedFichajes.filter(f => f.type === 'Entrada');
    const clockOuts = sortedFichajes.filter(f => f.type === 'Salida');

    let totalMinutes = 0;
    const firstIn = clockIns[0]?.timestamp;
    const lastOut = clockOuts[clockOuts.length - 1]?.timestamp;

    if (firstIn && lastOut && isValid(firstIn) && isValid(lastOut) && firstIn < lastOut) {
        // Calcular diferencia en segundos para mayor precisión
        const totalSeconds = Math.floor((lastOut.getTime() - firstIn.getTime()) / 1000);
        let breakSeconds = 0;

        let breakStartTime: Date | null = null;
        for (const fichaje of sortedFichajes) {
            if (fichaje.type === 'Inicio Descanso' && isValid(fichaje.timestamp) && fichaje.timestamp > firstIn && fichaje.timestamp < lastOut) {
                breakStartTime = fichaje.timestamp;
            }
            if (fichaje.type === 'Fin Descanso' && isValid(fichaje.timestamp) && breakStartTime && fichaje.timestamp > breakStartTime) {
                const breakDuration = Math.floor((fichaje.timestamp.getTime() - breakStartTime.getTime()) / 1000);
                breakSeconds += breakDuration;
                breakStartTime = null;
            }
        }

        const netSeconds = totalSeconds - breakSeconds;
        totalMinutes = Math.floor(netSeconds / 60);
    }

    const totalMinutesRounded = Math.floor(totalMinutes); // Asegurar que sea entero
    const hours = Math.floor(totalMinutesRounded / 60);
    const minutes = Math.floor(totalMinutesRounded % 60);

    const handleRequest = async (fichajeId: string, approved: boolean) => {
        const fichajeRef = doc(db, 'fichajes', fichajeId);
        const fichajeToUpdate = fichajes.find(f => f.id === fichajeId);
        if (!fichajeToUpdate || !user) return;

        const updateData: any = { requestStatus: approved ? 'approved' : 'rejected' };
        if (approved && fichajeToUpdate.requestedTimestamp) {
            updateData.timestamp = fichajeToUpdate.requestedTimestamp;
        }

        try {
            await updateDoc(fichajeRef, updateData);
            await addDoc(collection(db, 'notifications'), {
                recipientId: fichajeToUpdate.employeeId,
                senderId: user.uid,
                senderName: user.displayName,
                type: 'FICHAGE_CHANGE_RESPONSE',
                message: `ha ${approved ? 'aprobado' : 'rechazado'} tu solicitud de cambio de fichaje.`,
                link: '/dashboard/proyectos?tab=fichajes',
                isRead: false,
                createdAt: serverTimestamp(),
            });
            toast({ title: 'Solicitud gestionada', description: `La solicitud ha sido ${approved ? 'aprobada' : 'rechazada'} con éxito.` });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar la solicitud.' });
        }
    }

    const getTimelineIcon = (type: Fichaje['type']) => {
        switch (type) {
            case 'Entrada': return <LogIn className="h-4 w-4 text-emerald-600" />;
            case 'Salida': return <LogOut className="h-4 w-4 text-slate-600" />;
            case 'Inicio Descanso': return <Coffee className="h-4 w-4 text-blue-600" />;
            case 'Fin Descanso': return <Timer className="h-4 w-4 text-sky-600" />;
            default: return <CircleDot className="h-4 w-4 text-gray-400" />;
        }
    }

    const getTimelineColor = (type: Fichaje['type']) => {
        switch (type) {
            case 'Entrada': return 'bg-emerald-100 border-emerald-200';
            case 'Salida': return 'bg-slate-100 border-slate-200';
            case 'Inicio Descanso': return 'bg-blue-100 border-blue-200';
            case 'Fin Descanso': return 'bg-sky-100 border-sky-200';
            default: return 'bg-gray-100 border-gray-200';
        }
    }

    return (
        <Card className="border-none shadow-2xl bg-white overflow-hidden">
            <CardHeader className="bg-gradient-to-br from-gray-50/80 to-white pb-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-lg font-black flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary" />
                            Actividad del Día
                        </CardTitle>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest mt-1">
                            {isValid(date) ? format(date, 'EEEE, d MMMM', { locale: es }) : 'Fecha Especial'}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-between p-4 bg-primary/5 rounded-3xl border border-primary/10">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest">Tiempo Efectivo</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black text-primary tabular-nums">{hours.toString().padStart(2, '0')}</span>
                            <span className="text-lg font-bold text-primary/80">h</span>
                            <span className="text-3xl font-black text-primary tabular-nums">{minutes.toString().padStart(2, '0')}</span>
                            <span className="text-lg font-bold text-primary/80">m</span>
                        </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-2xl shadow-sm">
                        <CalendarCheck className="h-6 w-6 text-emerald-500" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-8 pb-8">
                {sortedFichajes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center opacity-40">
                        <CircleDot className="h-10 w-10 mb-2" />
                        <p className="text-sm font-bold">Sin registros</p>
                        <p className="text-xs">No hay actividad registrada para hoy.</p>
                    </div>
                ) : (
                    <div className="relative space-y-6">
                        {/* Línea central del timeline */}
                        <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-gray-100" />

                        <div className="space-y-6">
                            {sortedFichajes.map((fichaje, idx) => {
                                if (!fichaje.timestamp || !isValid(fichaje.timestamp)) return null;

                                return (
                                    <div key={fichaje.id} className="relative pl-12 group">
                                        {/* Bola del timeline */}
                                        <div className={cn(
                                            "absolute left-0 w-10 h-10 rounded-full border-4 border-white shadow-md flex items-center justify-center z-10 transition-transform group-hover:scale-110",
                                            getTimelineColor(fichaje.type)
                                        )}>
                                            {getTimelineIcon(fichaje.type)}
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm font-black text-gray-900 leading-none">{fichaje.type}</p>
                                                    <p className="text-xs font-bold text-muted-foreground mt-1 font-mono tracking-tighter">
                                                        {format(fichaje.timestamp, 'HH:mm:ss')}
                                                    </p>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 rounded-xl hover:bg-primary/10 hover:text-primary opacity-0 group-hover:opacity-100 transition-all"
                                                    onClick={() => onViewFichaje(fichaje)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </div>

                                            {fichaje.requestStatus === 'pending' && (
                                                <div className="mt-2 bg-amber-50 border border-amber-100 rounded-2xl p-4 overflow-hidden relative">
                                                    <div className="absolute top-0 right-0 p-2 opacity-10">
                                                        <AlertCircle className="h-12 w-12 text-amber-500" />
                                                    </div>
                                                    <div className="relative z-10 text-xs">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <div className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                                            <span className="font-black text-amber-700 uppercase tracking-widest">Solicitud de Cambio</span>
                                                        </div>
                                                        <p className="text-amber-800 font-medium italic mb-3">"{fichaje.requestChangeReason}"</p>

                                                        <div className="flex items-center gap-3 py-2 px-3 bg-white/60 rounded-xl border border-amber-200/50 mb-4">
                                                            <span className="font-mono text-amber-600 opacity-60">{format(fichaje.timestamp, 'HH:mm')}</span>
                                                            <ArrowRight className="h-3 w-3 text-amber-400" />
                                                            <span className="font-black text-amber-700 text-sm">
                                                                {fichaje.requestedTimestamp && isValid(fichaje.requestedTimestamp) ? format(fichaje.requestedTimestamp, 'HH:mm') : 'N/A'}
                                                            </span>
                                                        </div>

                                                        <div className="flex gap-2">
                                                            <Button
                                                                size="sm"
                                                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-200 rounded-xl h-8 text-[10px] font-bold"
                                                                onClick={() => handleRequest(fichaje.id, true)}
                                                            >
                                                                <CheckCircle2 className="h-3.5 w-3.5 mr-2" />
                                                                Aprobar
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="flex-1 border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl h-8 text-[10px] font-bold"
                                                                onClick={() => handleRequest(fichaje.id, false)}
                                                            >
                                                                <XCircle className="h-3.5 w-3.5 mr-2" />
                                                                Rechazar
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
