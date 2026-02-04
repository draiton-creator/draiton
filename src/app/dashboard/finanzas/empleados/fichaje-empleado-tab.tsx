'use client';

import { useState, useContext, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn, LogOut, Loader2, Power, Coffee, AlertTriangle, AlertCircle, Timer } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot, Timestamp, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { format, isWithinInterval, addMinutes, subMinutes, set, isWithinInterval as isWithinDateInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { FichajeHistory } from './fichaje-history';
import type { Employee, Fichaje, BreakDetails, WorkDay, WorkSchedule, Absence } from './types';
import type { CompanySettings, Holiday } from '@/lib/firebase/user-settings-actions';
import { StartBreakModal } from './start-break-modal';
import { SelectWorkModalityModal } from './select-work-modality-modal';
import { AuthContext } from '@/context/auth-context';
import { TimeProgressCards } from './time-control/progress-cards';
import { WeeklyTimesheet } from './time-control/weekly-timesheet';
import { processFichajes, getDailySeconds, getWeeklySeconds } from '@/lib/time-tracking';
import { RequestChangeModal } from '../../proyectos/request-change-modal'; // Assuming available
import { WeeklyFichajesModal } from './weekly-fichajes-modal';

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
    const [companyHolidays, setCompanyHolidays] = useState<Holiday[]>([]);

    // Stale Session State
    const [isStaleSession, setIsStaleSession] = useState(false);
    const [fichajeToCorrection, setFichajeToCorrection] = useState<Fichaje | null>(null);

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

    // Effect to get company settings (holidays)
    useEffect(() => {
        if (!currentEmployee?.ownerId) return;

        const companyDocRef = doc(db, 'users', currentEmployee.ownerId);
        const unsubscribe = onSnapshot(companyDocRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                if (data.company && data.company.holidays) {
                    setCompanyHolidays(data.company.holidays);
                } else {
                    setCompanyHolidays([]);
                }
            }
        });
        return () => unsubscribe();
    }, [currentEmployee?.ownerId]);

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

    // Use the New Utility for logic
    const { dailyWorkedMinutes, weeklyWorkedMinutes, weeklyWorkedSeconds, isStale } = useMemo(() => {
        const processed = processFichajes(allFichajes, currentTime);

        // Calcular segundos trabajados solo para la semana actual
        const weekStart = startOfWeek(currentTime, { weekStartsOn: 1 });
        const weekEnd = endOfWeek(currentTime, { weekStartsOn: 1 });

        // Generar las claves de días para la semana actual para comparar con processed.dailyStats
        const weekDates = [];
        let current = weekStart;
        while (current <= weekEnd) {
            weekDates.push(startOfDay(current).toISOString());
            current = addDays(current, 1);
        }

        let weeklySeconds = 0;
        weekDates.forEach(dateKey => {
            if (processed.dailyStats[dateKey]) {
                weeklySeconds += processed.dailyStats[dateKey];
            }
        });

        // Calcular segundos trabajados solo para el día actual
        const todayKey = startOfDay(currentTime).toISOString();
        let dailySeconds = processed.dailyStats[todayKey] || 0;

        // Si hoy es día de ausencia (vacaciones, baja) o festivo, añadir las horas correspondientes al horario habitual
        const todayAbsence = absences.find(a => isWithinDateInterval(currentTime, { start: a.startDate, end: a.endDate }));
        const todayIsHoliday = companyHolidays.some(h => isWithinDateInterval(currentTime, {
            start: new Date(h.date),
            end: new Date(new Date(h.date).setHours(23, 59, 59, 999))
        }));

        // Determinar si hoy es un día de ausencia que debe contabilizar horas
        if ((todayAbsence && (todayAbsence.type === 'Vacaciones' || todayAbsence.type === 'Baja por enfermedad')) || todayIsHoliday) {
            // Calcular las horas habituales para hoy según el horario del empleado
            const todayIndex = (currentTime.getDay() + 6) % 7;
            const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            const dayKey = dayKeys[todayIndex] as keyof WorkSchedule;

            if (currentEmployee?.workSchedule?.[dayKey] && currentEmployee.workSchedule[dayKey].type !== 'no-laboral') {
                const daySchedule = currentEmployee.workSchedule[dayKey];
                if (daySchedule.timeSlots) {
                    let dailyScheduledSeconds = 0;
                    daySchedule.timeSlots.forEach(slot => {
                        if (slot.start && slot.end) {
                            const [startHours, startMinutes] = slot.start.split(':').map(Number);
                            const [endHours, endMinutes] = slot.end.split(':').map(Number);

                            const startTotalMinutes = startHours * 60 + startMinutes;
                            const endTotalMinutes = endHours * 60 + endMinutes;

                            dailyScheduledSeconds += (endTotalMinutes - startTotalMinutes) * 60; // Convertir a segundos
                        }
                    });

                    // Ajustar las horas trabajadas para que incluyan las horas del horario habitual
                    dailySeconds = dailyScheduledSeconds;

                    // Asegurar que no excedamos las horas semanales máximas
                    const maxWeeklySeconds = (currentEmployee?.weeklyHours || 40) * 3600;
                    const projectedWeeklySeconds = weeklySeconds + dailyScheduledSeconds;
                    if (projectedWeeklySeconds <= maxWeeklySeconds) {
                        weeklySeconds = weeklySeconds - (processed.dailyStats[todayKey] || 0) + dailyScheduledSeconds;
                    } else {
                        // Si excede las horas semanales máximas, ajustar proporcionalmente
                        const remainingWeeklySeconds = maxWeeklySeconds - weeklySeconds + (processed.dailyStats[todayKey] || 0);
                        dailySeconds = Math.min(dailyScheduledSeconds, remainingWeeklySeconds);
                        weeklySeconds = Math.min(projectedWeeklySeconds, maxWeeklySeconds);
                    }
                }
            }
        }

        return {
            dailyWorkedMinutes: Math.floor(dailySeconds / 60),
            weeklyWorkedMinutes: Math.floor(weeklySeconds / 60),
            weeklyWorkedSeconds: Math.floor(weeklySeconds), // Asegurar que sea un número entero
            isStale: processed.isStale
        };
    }, [allFichajes, currentTime, absences, companyHolidays, currentEmployee]);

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

    // Verificar si hoy es festivo de empresa
    const todayIsHoliday = companyHolidays.some(h => {
        const holidayDate = new Date(h.date);
        const today = new Date();
        // Comparar solo las partes de fecha (día/mes/año), ignorando hora
        return holidayDate.getDate() === today.getDate() &&
               holidayDate.getMonth() === today.getMonth() &&
               holidayDate.getFullYear() === today.getFullYear();
    });

    const isDayOff = !!todayAbsence || todayIsHoliday;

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
        if (isDayOff) {
            clockInDisabled = true;
            if (todayAbsence) {
                clockInWarning = `No puedes fichar. Estás de ${todayAbsence.type.toLowerCase()}.`;
            } else if (todayIsHoliday) {
                clockInWarning = 'No puedes fichar. Hoy es festivo de empresa.';
            }
        } else if (isStrict && !isWithinWorkHours) {
            clockInDisabled = true;
            clockInWarning = 'Estás fuera de tu horario laboral.';
        } else if (hasExceededWeeklyHours) {
            clockInDisabled = true;
            clockInWarning = 'Has alcanzado tus horas semanales contratadas.';
        }
    }

    const clockOutDisabled = !isClockIn || isLoading || isProcessing || isOnBreak || isDayOff;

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
            {fichajeToCorrection && (
                <RequestChangeModal
                    isOpen={!!fichajeToCorrection}
                    onClose={() => setFichajeToCorrection(null)}
                    fichaje={fichajeToCorrection}
                />
            )}

            <div className="space-y-6">
                {/* Botón para abrir el modal de fichajes semanales con cálculos detallados */}
                <div className="w-full max-w-md mx-auto">
                    <Button
                        variant="default"
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-6"
                        onClick={() => setWeeklyModalOpen(true)}
                    >
                        <Timer className="mr-2 h-5 w-5" />
                        Ver Cálculo Detallado de Horas
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-2 font-medium text-blue-600 dark:text-blue-400">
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
                                    className="w-full border-orange-300 hover:bg-orange-100 dark:hover:bg-orange-900 text-orange-700 dark:text-orange-300"
                                    onClick={() => {
                                        if (allFichajes.length > 0) setFichajeToCorrection(allFichajes[0]);
                                    }}
                                >
                                    Corregir hora de salida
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
                        <WeeklyTimesheet
                            fichajes={allFichajes}
                            currentDate={new Date()}
                            employee={currentEmployee!}
                            holidays={companyHolidays}
                        />
                    </div>
                )}

                <FichajeHistory allFichajes={allFichajes} />

                {/* Sección de Festivos de Empresa */}
                {companyHolidays.length > 0 && (
                    <Card className="w-full max-w-md mx-auto">
                        <CardHeader>
                            <CardTitle className="text-lg">Festivos de Empresa</CardTitle>
                            <CardDescription>Próximos días festivos de la empresa</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                {companyHolidays
                                    .map(h => ({...h, date: new Date(h.date) }))
                                    .filter(h => h.date >= new Date()) // Solo festivos futuros
                                    .sort((a, b) => a.date.getTime() - b.date.getTime()) // Ordenar por fecha
                                    .slice(0, 5) // Mostrar solo los próximos 5
                                    .map((holiday, index) => (
                                        <div key={index} className="flex justify-between items-center p-2 rounded-md bg-pink-50 border border-pink-100">
                                            <span className="font-medium text-pink-700">{holiday.name}</span>
                                            <span className="text-sm text-muted-foreground">
                                                {format(holiday.date, 'dd/MM/yyyy')}
                                            </span>
                                        </div>
                                    ))}
                                {companyHolidays.filter(h => new Date(h.date) >= new Date()).length === 0 && (
                                    <p className="text-sm text-muted-foreground text-center py-2">No hay festivos próximos</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Modal de fichajes semanales */}
            <WeeklyFichajesModal
                isOpen={weeklyModalOpen}
                onClose={() => setWeeklyModalOpen(false)}
                employee={currentEmployee!}
                fichajes={allFichajes}
            />
        </>
    );
}
