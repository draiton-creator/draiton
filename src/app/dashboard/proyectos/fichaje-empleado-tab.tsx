'use client';

import { useState, useContext, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn, LogOut, Loader2, Power, Coffee, AlertTriangle, AlertCircle, Timer } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot, Timestamp, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { format, isWithinInterval, addMinutes, subMinutes, set, isWithinInterval as isWithinDateInterval, startOfWeek, endOfWeek, eachDayOfInterval, differenceInHours } from 'date-fns';
import { es } from 'date-fns/locale';
import { FichajeHistory } from './fichaje-history';
import type { Employee, Fichaje, BreakDetails, WorkDay, WorkSchedule, Absence } from './types';
import { StartBreakModal } from './start-break-modal';
import { SelectWorkModalityModal } from './select-work-modality-modal';
import { AuthContext } from '@/context/auth-context';
import { TimeProgressCards } from '@/app/dashboard/finanzas/empleados/time-control/progress-cards';
import { DetailedWeeklyTimesheet } from './components/detailed-weekly-timesheet';
import { processFichajes, getDailySeconds, getWeeklySeconds } from '@/lib/time-tracking'; // Importing new utility
import { RequestChangeModal } from './request-change-modal'; // Local import for Proyectos
import { WeeklyFichajesModal } from '@/app/dashboard/finanzas/empleados/weekly-fichajes-modal';

type FichajeStatus = 'out' | 'in';
type BreakStatus = 'working' | 'on_break';
type PostModalityAction = 'Entrada' | 'Fin Descanso';

const isWithinScheduleWithMargin = (workDay?: WorkDay, margin: number = 0): boolean => {
    if (!workDay || workDay.type === 'no-laboral' || !workDay.timeSlots || workDay.timeSlots.length === 0) {
        return false;
    }
    const now = new Date();

    return workDay.timeSlots.some(slot => {
        if (!slot.start || !slot.end) return false;
        try {
            const [startHours, startMinutes] = slot.start.split(':').map(Number);
            const [endHours, endMinutes] = slot.end.split(':').map(Number);

            const baseStartTime = set(now, { hours: startHours, minutes: startMinutes, seconds: 0, milliseconds: 0 });
            const baseEndTime = set(now, { hours: endHours, minutes: endMinutes, seconds: 0, milliseconds: 0 });

            const startTimeWithMargin = subMinutes(baseStartTime, margin);
            const endTimeWithMargin = addMinutes(baseEndTime, margin);

            return isWithinInterval(now, { start: startTimeWithMargin, end: endTimeWithMargin });
        } catch (e) {
            console.error("Error parsing time slot for schedule check", e);
            return false;
        }
    });
};


export function FichajeEmpleadoTab() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [status, setStatus] = useState<FichajeStatus | 'loading'>('loading');
    const [breakStatus, setBreakStatus] = useState<BreakStatus>('working');
    const [lastFichajeTime, setLastFichajeTime] = useState<string | null>(null);
    const [allFichajes, setAllFichajes] = useState<Fichaje[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isBreakModalOpen, setIsBreakModalOpen] = useState(false);
    const [isWorkModalityModalOpen, setIsWorkModalityModalOpen] = useState(false);
    const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
    const [postModalityAction, setPostModalityAction] = useState<PostModalityAction | null>(null);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [currentTime, setCurrentTime] = useState(new Date());

    // Correction/Addition State
    const [isStaleSession, setIsStaleSession] = useState(false);
    const [fichajeToCorrection, setFichajeToCorrection] = useState<Fichaje | null>(null);
    const [isAddingForgotten, setIsAddingForgotten] = useState(false);
    const [forgottenInitialType, setForgottenInitialType] = useState<Fichaje['type'] | undefined>();

    // Weekly Modal State
    const [weeklyModalOpen, setWeeklyModalOpen] = useState(false);

    // Effect to update current time every second
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Effect to get current employee profile
    useEffect(() => {
        if (!user) return;
        const employeeDocRef = doc(db, 'employees', user.uid);
        const unsubscribe = onSnapshot(employeeDocRef, (doc) => {
            if (doc.exists()) {
                setCurrentEmployee({ id: doc.id, ...doc.data() } as Employee);
            }
        });
        return () => unsubscribe();
    }, [user]);

    useEffect(() => {
        if (!user) return;
        const q = query(collection(db, 'absences'), where('employeeId', '==', user.uid), where('status', '==', 'Aprobada'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const userAbsences = snapshot.docs.map(doc => ({
                ...doc.data(),
                id: doc.id,
                startDate: doc.data().startDate ? doc.data().startDate.toDate() : new Date(),
                endDate: doc.data().endDate ? doc.data().endDate.toDate() : new Date()
            } as Absence));
            setAbsences(userAbsences);
        });
        return () => unsubscribe();
    }, [user]);

    useEffect(() => {
        if (!user?.uid) {
            setStatus('out');
            setBreakStatus('working');
            setIsInitialLoading(false);
            return;
        }

        const q = query(
            collection(db, 'fichajes'),
            where('employeeId', '==', user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fichajesList: Fichaje[] = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    timestamp: data.timestamp ? (data.timestamp as Timestamp).toDate() : new Date(),
                    requestedTimestamp: data.requestedTimestamp ? (data.requestedTimestamp as Timestamp).toDate() : undefined,
                    requestedAt: data.requestedAt ? (data.requestedAt as Timestamp).toDate() : undefined,
                } as Fichaje;
            });

            fichajesList.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
            setAllFichajes(fichajesList);

            if (fichajesList.length > 0) {
                const lastFichaje = fichajesList[0];
                setLastFichajeTime(format(lastFichaje.timestamp, "dd MMM, yyyy 'a las' HH:mm", { locale: es }));

                if (lastFichaje.type === 'Entrada') {
                    setStatus('in');
                    setBreakStatus('working');
                } else if (lastFichaje.type === 'Salida') {
                    setStatus('out');
                    setBreakStatus('working');
                } else if (lastFichaje.type === 'Inicio Descanso') {
                    setStatus('in');
                    setBreakStatus('on_break');
                } else if (lastFichaje.type === 'Fin Descanso') {
                    setStatus('in');
                    setBreakStatus('working');
                }
            } else {
                setStatus('out');
                setBreakStatus('working');
                setLastFichajeTime(null);
            }
            setIsInitialLoading(false);
        }, (error) => {
            console.error("Error al obtener el estado de fichaje:", error);
            setStatus('out');
            setIsInitialLoading(false);
        });

        return () => unsubscribe();
    }, [user?.uid]);

    // Use the New Utility for logic - Updated to match modal calculation
    const { dailyWorkedMinutes, weeklyWorkedMinutes, weeklyWorkedSeconds, isStale } = useMemo(() => {
        // Agrupar fichajes por día
        const fichajesByDay = allFichajes.reduce((acc, fichaje) => {
            const dayKey = format(fichaje.timestamp, 'yyyy-MM-dd');
            if (!acc[dayKey]) {
                acc[dayKey] = [];
            }
            acc[dayKey].push(fichaje);
            return acc;
        }, {} as Record<string, Fichaje[]>);

        // Calcular horas trabajadas para el día actual
        const todayKey = format(currentTime, 'yyyy-MM-dd');
        const todayFichajes = fichajesByDay[todayKey] || [];

        // Calcular horas trabajadas para la semana actual
        const weekStart = startOfWeek(currentTime, { weekStartsOn: 1 }); // Lunes
        const weekEnd = endOfWeek(currentTime, { weekStartsOn: 1 }); // Domingo

        const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
        let weeklyTotal = 0;

        // Calcular horas trabajadas por día
        const calculateDailyHours = (dayFichajes: Fichaje[]) => {
            if (!dayFichajes || dayFichajes.length === 0) return { hours: 0, minutes: 0, seconds: 0 };

            // Ordenar fichajes por hora
            const sortedFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

            const entries = sortedFichajes.filter(f => f.type === 'Entrada');
            const exits = sortedFichajes.filter(f => f.type === 'Salida');

            // Separar pausas
            const breaks = sortedFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

            // Calcular horas trabajadas considerando posibles múltiples sesiones
            let totalMinutes = 0;

            // Crear una lista combinada y ordenada cronológicamente
            const allEvents = [
                ...entries.map(e => ({ ...e, eventType: 'entry' })),
                ...exits.map(e => ({ ...e, eventType: 'exit' })),
                ...breaks.map(b => ({ ...b, eventType: b.type === 'Inicio Descanso' ? 'break_start' : 'break_end' }))
            ].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

            // Procesar eventos secuencialmente para emparejar entradas y salidas correctamente
            let currentSessionStart: Fichaje | null = null;
            let currentBreakStart: Fichaje | null = null;
            let sessionBreakTotal = 0;

            for (const event of allEvents) {
                if (event.eventType === 'entry') {
                    // Si ya hay una sesión en curso, terminarla antes de iniciar una nueva
                    if (currentSessionStart) {
                        const sessionDuration = (event.timestamp.getTime() - currentSessionStart.timestamp.getTime()) / (1000 * 60);
                        // En este caso, solo tomamos el tiempo hasta el nuevo evento de entrada
                        const netSessionDuration = Math.max(0, sessionDuration - sessionBreakTotal);
                        totalMinutes += netSessionDuration;

                        // Reiniciar variables para nueva sesión
                        currentSessionStart = null;
                        currentBreakStart = null;
                        sessionBreakTotal = 0;
                    }

                    // Iniciar nueva sesión
                    currentSessionStart = event;
                    sessionBreakTotal = 0; // Reiniciar contador de pausas para esta sesión
                } else if (event.eventType === 'exit' && currentSessionStart) {
                    // Finalizar sesión actual
                    const sessionDuration = (event.timestamp.getTime() - currentSessionStart.timestamp.getTime()) / (1000 * 60);
                    const netSessionDuration = Math.max(0, sessionDuration - sessionBreakTotal);
                    totalMinutes += netSessionDuration;

                    // Reiniciar variables para próxima sesión
                    currentSessionStart = null;
                    currentBreakStart = null;
                    sessionBreakTotal = 0;
                } else if (event.eventType === 'break_start' && currentSessionStart && !currentBreakStart) {
                    // Iniciar pausa dentro de una sesión activa
                    currentBreakStart = event;
                } else if (event.eventType === 'break_end' && currentSessionStart && currentBreakStart) {
                    // Finalizar pausa y sumar al total de pausas de la sesión actual
                    const breakDuration = (event.timestamp.getTime() - currentBreakStart.timestamp.getTime()) / (1000 * 60);
                    sessionBreakTotal += breakDuration;

                    // Reiniciar pausa actual
                    currentBreakStart = null;
                }
            }

            // Si hay una sesión en curso al finalizar la lista de eventos, no se contabiliza
            // ya que no tiene salida correspondiente

            const hours = Math.floor(totalMinutes / 60);
            const minutes = Math.floor(totalMinutes % 60);
            const seconds = Math.floor((totalMinutes % 1) * 60);

            return {
                hours,
                minutes,
                seconds
            };
        };

        // Calcular horas para el día actual
        const dailyHours = calculateDailyHours(todayFichajes);
        const dailyWorkedMinutes = dailyHours.hours * 60 + dailyHours.minutes;

        // Calcular horas totales de la semana
        weekDays.forEach(day => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayFichajes = fichajesByDay[dayKey] || [];
            const dailyHours = calculateDailyHours(dayFichajes);
            weeklyTotal += dailyHours.hours * 60 + dailyHours.minutes;
        });

        // Determinar si hay sesión obsoleta (stale)
        const lastFichaje = allFichajes.length > 0 ? allFichajes[0] : null;
        const isStale = lastFichaje &&
                       lastFichaje.type === 'Entrada' &&
                       differenceInHours(currentTime, lastFichaje.timestamp) > 16;

        return {
            dailyWorkedMinutes: dailyWorkedMinutes,
            weeklyWorkedMinutes: weeklyTotal,
            weeklyWorkedSeconds: weeklyTotal * 60,
            isStale: isStale
        };
    }, [allFichajes, currentTime, status, breakStatus]);

    // Update local stale state based on calculation
    useEffect(() => {
        setIsStaleSession(isStale);
    }, [isStale]);


    const handleClockIn = () => {
        if (!currentEmployee) return;
        if (currentEmployee.workModality === 'Mixto') {
            setPostModalityAction('Entrada');
            setIsWorkModalityModalOpen(true);
        } else {
            handleFichaje('Entrada', undefined, currentEmployee.workModality);
        }
    };

    const handleEndBreak = () => {
        if (!currentEmployee) return;
        if (currentEmployee.workModality === 'Mixto') {
            setPostModalityAction('Fin Descanso');
            setIsWorkModalityModalOpen(true);
        } else {
            handleFichaje('Fin Descanso');
        }
    };

    const handleWorkModalitySelected = (modality: 'Presencial' | 'Teletrabajo') => {
        if (postModalityAction) {
            handleFichaje(postModalityAction, undefined, modality);
        }
        setIsWorkModalityModalOpen(false);
        setPostModalityAction(null);
    };

    const handleFichaje = async (type: Fichaje['type'], details?: BreakDetails, workModality?: 'Presencial' | 'Teletrabajo') => {
        if (!user || !user.uid || !currentEmployee || status === 'loading' || isProcessing) {
            toast({ variant: 'destructive', title: 'Acción no válida', description: 'Por favor, espera a que finalice la operación actual o recarga la página.' });
            return;
        }

        const companyOwnerId = currentEmployee.ownerId;
        if (!companyOwnerId) {
            toast({ variant: 'destructive', title: 'Error de Configuración', description: 'Tu usuario no está vinculado a ninguna empresa.' });
            return;
        }

        setIsProcessing(true);

        const fichajeData: any = {
            employeeId: user.uid,
            ownerId: companyOwnerId,
            employeeName: user.displayName,
            type: type,
            timestamp: serverTimestamp(),
        };

        if (details) {
            fichajeData.breakDetails = details;
        }
        if (workModality) {
            fichajeData.workModality = workModality;
        }

        try {
            await addDoc(collection(db, 'fichajes'), fichajeData);

            toast({
                title: `Fichaje de ${type} registrado`,
                description: `Has registrado tu ${type.toLowerCase()} a las ${format(new Date(), 'HH:mm')}.`,
            });
        } catch (error) {
            console.error("Error al registrar fichaje:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo registrar el fichaje. Revisa las reglas de seguridad.' });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleStartBreak = async (details: BreakDetails) => {
        await handleFichaje('Inicio Descanso', details);
        setIsBreakModalOpen(false);
    };

    const isClockIn = status === 'in';
    const isOnBreak = breakStatus === 'on_break';
    const isLoading = isInitialLoading || isProcessing;

    // Get current day's schedule
    const todayIndex = (new Date().getDay() + 6) % 7;
    const dayKey = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'][todayIndex] as keyof WorkSchedule;
    const todaySchedule = currentEmployee?.workSchedule?.[dayKey];
    const isStrict = currentEmployee?.strictSchedule ?? false;
    const margin = currentEmployee?.courtesyMargin ?? 0;

    const isWithinWorkHours = isWithinScheduleWithMargin(todaySchedule, margin);
    const todayAbsence = absences.find(a => isWithinDateInterval(new Date(), { start: a.startDate, end: a.endDate }));


    const contractedHours = currentEmployee?.weeklyHours || 40;
    const maxWeeklySeconds = contractedHours * 3600;
    const hasExceededWeeklyHours = weeklyWorkedSeconds >= maxWeeklySeconds;

    const remainingTotalSeconds = Math.max(0, maxWeeklySeconds - weeklyWorkedSeconds);
    const remainingHours = Math.floor(remainingTotalSeconds / 3600);
    const remainingMinutes = Math.floor((remainingTotalSeconds % 3600) / 60);
    const remainingSeconds = Math.floor(remainingTotalSeconds % 60);

    let clockInDisabled = isClockIn || isLoading || isProcessing || isOnBreak;
    let clockInWarning = '';

    if (!isClockIn) {
        if (todayAbsence) {
            clockInDisabled = true;
            clockInWarning = `No puedes fichar. Estás de ${todayAbsence.type.toLowerCase()}.`;
        } else if (isStrict && !isWithinWorkHours) {
            clockInDisabled = true;
            clockInWarning = 'Estás fuera de tu horario laboral.';
        } else if (hasExceededWeeklyHours) {
            clockInDisabled = true;
            clockInWarning = 'Has alcanzado tus horas semanales contratadas.';
        }
    }

    const clockOutDisabled = !isClockIn || isLoading || isProcessing || isOnBreak;

    const weeklyTargetMinutes = (currentEmployee?.weeklyHours || 40) * 60;
    let dailyTargetMinutes = 0;
    if (todaySchedule && todaySchedule.type !== 'no-laboral' && todaySchedule.timeSlots) {
        todaySchedule.timeSlots.forEach(slot => {
            if (slot.start && slot.end) {
                const [h1, m1] = slot.start.split(':').map(Number);
                const [h2, m2] = slot.end.split(':').map(Number);
                dailyTargetMinutes += (h2 * 60 + m2) - (h1 * 60 + m1);
            }
        });
    }
    if (dailyTargetMinutes === 0) dailyTargetMinutes = 8 * 60;

    return (
        <>
            <StartBreakModal
                isOpen={isBreakModalOpen}
                onClose={() => setIsBreakModalOpen(false)}
                onSubmit={handleStartBreak}
                isSubmitting={isProcessing}
                allowSplitShift={currentEmployee?.workModality === 'Mixto' || Object.values(currentEmployee?.workSchedule || {}).some(day => day.type === 'partida')}
            />
            <SelectWorkModalityModal
                isOpen={isWorkModalityModalOpen}
                onClose={() => setIsWorkModalityModalOpen(false)}
                onSelect={handleWorkModalitySelected}
            />
            {(fichajeToCorrection || isAddingForgotten) && (
                <RequestChangeModal
                    isOpen={!!fichajeToCorrection || isAddingForgotten}
                    onClose={() => {
                        setFichajeToCorrection(null);
                        setIsAddingForgotten(false);
                    }}
                    fichaje={fichajeToCorrection || undefined}
                    mode={isAddingForgotten ? 'add' : 'edit'}
                    initialType={forgottenInitialType}
                />
            )}

            <div className="space-y-6">
                {/* Botón para abrir el modal de fichajes semanales con cálculos detallados */}
                <div className="w-full max-w-md mx-auto">
                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                            if (currentEmployee) {
                                setWeeklyModalOpen(true);
                            } else {
                                toast({
                                    variant: 'destructive',
                                    title: 'Error',
                                    description: 'No se ha cargado la información del empleado.'
                                });
                            }
                        }}
                        disabled={!currentEmployee}
                    >
                        <Timer className="mr-2 h-4 w-4" />
                        Ver Cálculo Detallado de Horas
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-2">
                        Consulta aquí tus horas trabajadas con cálculo preciso de entradas, salidas y descansos
                    </p>
                </div>

                <Card className="w-full max-w-md mx-auto">
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl">Control de Jornada</CardTitle>
                        <CardDescription>Registra tu entrada, salida y descansos.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center gap-6">

                        {/* STALE SESSION WARNING */}
                        {isStaleSession && isClockIn ? (
                            <div className="w-full bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg p-4 flex flex-col items-center gap-3">
                                <div className="p-3 bg-orange-100 dark:bg-orange-900/50 rounded-full">
                                    <AlertCircle className="h-8 w-8 text-orange-600 dark:text-orange-400" />
                                </div>
                                <div className="text-center">
                                    <h3 className="font-semibold text-orange-900 dark:text-orange-100">¿Olvidaste fichar la salida?</h3>
                                    <p className="text-sm text-orange-800 dark:text-orange-200 mt-1">
                                        Tu sesión lleva activa más de 16 horas. Es probable que sea un error.
                                    </p>
                                </div>
                                <Button
                                    variant="outline"
                                    className="w-full border-orange-300 hover:bg-orange-100 dark:hover:bg-orange-900 text-orange-700 dark:text-orange-300 font-bold"
                                    onClick={() => {
                                        setIsAddingForgotten(true);
                                        setForgottenInitialType('Salida');
                                    }}
                                >
                                    Solicitar añadir salida olvidada
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className={`p-6 rounded-full ${isClockIn ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                                    <div className={`p-4 rounded-full ${isClockIn ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                                        {isLoading ? <Loader2 className="h-16 w-16 animate-spin text-muted-foreground" /> : <Power className={`h-16 w-16 ${isClockIn ? 'text-green-500' : 'text-red-500'}`} />}
                                    </div>
                                </div>
                                <div className="text-center">
                                    <p className="font-semibold text-xl">
                                        {isLoading ? 'Cargando estado...' : (isClockIn ? (isOnBreak ? 'EN DESCANSO' : 'Actualmente DENTRO') : 'Actualmente FUERA')}
                                    </p>

                                    <div className="mt-2 text-center">
                                        <p className="text-sm text-muted-foreground">Horas restantes esta semana</p>
                                        <p className="font-bold text-2xl text-primary font-mono tabular-nums">
                                            {String(remainingHours).padStart(2, '0')}:{String(remainingMinutes).padStart(2, '0')}:{String(remainingSeconds).padStart(2, '0')}
                                        </p>
                                    </div>

                                    {lastFichajeTime && !isLoading && (
                                        <p className="text-sm text-muted-foreground mt-2">
                                            Último fichaje: {lastFichajeTime}
                                        </p>
                                    )}
                                    {clockInWarning && (
                                        <div className="mt-2 text-xs font-semibold text-yellow-600 dark:text-yellow-400 flex items-center justify-center gap-1">
                                            <AlertTriangle className="h-3 w-3" />
                                            {clockInWarning}
                                        </div>
                                    )}
                                </div>

                                <div className="w-full space-y-2">
                                    <Button
                                        size="lg"
                                        className={`w-full ${isClockIn ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
                                        onClick={() => (isClockIn ? handleFichaje('Salida') : handleClockIn())}
                                        disabled={isClockIn ? clockOutDisabled : clockInDisabled}
                                    >
                                        {isProcessing ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (isClockIn ? <LogOut className="mr-2 h-5 w-5" /> : <LogIn className="mr-2 h-5 w-5" />)}
                                        {isProcessing ? 'Registrando...' : (isClockIn ? 'Fichar Salida' : 'Fichar Entrada')}
                                    </Button>
                                    <Button
                                        size="lg"
                                        variant="outline"
                                        className="w-full"
                                        onClick={() => isOnBreak ? handleEndBreak() : setIsBreakModalOpen(true)}
                                        disabled={isLoading || isProcessing || !isClockIn}
                                    >
                                        {isProcessing ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Coffee className="mr-2 h-5 w-5" />}
                                        {isOnBreak ? 'Finalizar Descanso' : 'Iniciar Descanso'}
                                    </Button>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {isClockIn && !isStaleSession && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                        <TimeProgressCards
                            dailyWorkedMinutes={dailyWorkedMinutes}
                            weeklyWorkedMinutes={weeklyWorkedMinutes}
                            dailyTargetMinutes={dailyTargetMinutes}
                            weeklyTargetMinutes={weeklyTargetMinutes}
                        />
                        <DetailedWeeklyTimesheet
                            fichajes={allFichajes}
                            currentDate={new Date()}
                            employee={currentEmployee!}
                        />
                    </div>
                )}

                <div className="flex justify-center pt-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-all gap-2"
                        onClick={() => setIsAddingForgotten(true)}
                    >
                        <AlertCircle className="h-3 w-3" />
                        ¿Olvidaste algún fichaje? Solicítalo aquí
                    </Button>
                </div>

                <FichajeHistory allFichajes={allFichajes} />
            </div>

            {/* Modal para ver fichajes semanales */}
            {currentEmployee && (
                <WeeklyFichajesModal
                    isOpen={weeklyModalOpen}
                    onClose={() => setWeeklyModalOpen(false)}
                    employee={currentEmployee}
                    fichajes={allFichajes}
                />
            )}
        </>
    );
}
