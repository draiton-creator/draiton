'use client';

import { useMemo, useState, Fragment, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Users,
    Clock,
    Coffee,
    CalendarOff,
    Search,
    Filter,
    ArrowRight,
    TrendingUp,
    AlertCircle,
    Calendar as CalendarIcon,
    CheckCircle2,
    XCircle,
    Timer,
    Download
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { type Employee, type Fichaje, type Absence } from './types';
import type { Holiday } from '@/lib/firebase/user-settings-actions';
import { format, isSameDay, startOfDay, endOfDay, isWithinInterval, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { WeeklyFichajesModal } from './weekly-fichajes-modal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface TimeControlDashboardProps {
    employees: Employee[];
    fichajes: Fichaje[];
    absences: Absence[];
    holidays: Holiday[];
}

type EmployeeStatus = 'working' | 'on_break' | 'absent' | 'out' | 'holiday';

interface EmployeeWithStatus extends Employee {
    currentStatus: EmployeeStatus;
    lastFichaje?: Fichaje;
    workDurationToday?: number; // seconds
    startTime?: Date;
    absenceType?: Absence['type'];
}

export function TimeControlDashboard({ employees, fichajes, absences, holidays }: TimeControlDashboardProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<EmployeeStatus | 'all'>('all');
    const [weeklyModalOpen, setWeeklyModalOpen] = useState(false);
    const [selectedEmployeeForModal, setSelectedEmployeeForModal] = useState<Employee | null>(null);
    const [weeklyModalOpenEmpresa, setWeeklyModalOpenEmpresa] = useState(false);
    const [selectedEmployeeForModalEmpresa, setSelectedEmployeeForModalEmpresa] = useState<Employee | null>(null);

    // Establecer el primer empleado como seleccionado por defecto
    useEffect(() => {
        if (employees.length > 0 && !selectedEmployeeForModalEmpresa) {
            setSelectedEmployeeForModalEmpresa(employees[0]);
        }
    }, [employees, selectedEmployeeForModalEmpresa]);

    // Función para generar el PDF de la hoja de cálculo
    const generatePDF = (employee: Employee, fichajes: Fichaje[], selectedDate: Date = new Date()) => {
        const doc = new jsPDF();

        // Obtener la semana actual basada en la fecha seleccionada
        const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 }); // Lunes
        const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 1 }); // Domingo

        // Obtener todos los días de la semana (lunes a domingo)
        const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

        // Agrupar fichajes por día
        const fichajesByDay = fichajes.reduce((acc, fichaje) => {
            const dayKey = format(fichaje.timestamp, 'yyyy-MM-dd');
            if (!acc[dayKey]) {
                acc[dayKey] = [];
            }
            acc[dayKey].push(fichaje);
            return acc;
        }, {} as Record<string, Fichaje[]>);

        // Calcular horas trabajadas por día
        const calculateDailyHours = (dayFichajes: Fichaje[]) => {
            if (!dayFichajes || dayFichajes.length === 0) return { hours: 0, minutes: 0 };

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
                minutes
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

        // Agregar encabezado con logo y título
        doc.setFontSize(18);
        doc.text('Hoja de Cálculo de Fichajes', 105, 20, { align: 'center' });

        // Datos del empleado
        doc.setFontSize(12);
        doc.text(`Empleado: ${employee.name}`, 20, 35);
        doc.text(`Email: ${employee.email}`, 20, 42);
        doc.text(`Posición: ${employee.position}`, 20, 49);
        doc.text(`Semana: ${format(weekStart, 'dd/MM/yyyy', { locale: es })} - ${format(weekEnd, 'dd/MM/yyyy', { locale: es })}`, 20, 56);

        // Preparar datos para la tabla
        const tableData = weekDays.map(day => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayFichajes = fichajesByDay[dayKey] || [];
            const sortedDayFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

            // Obtener entradas y salidas
            const entries = sortedDayFichajes.filter(f => f.type === 'Entrada');
            const exits = sortedDayFichajes.filter(f => f.type === 'Salida');
            const breaks = sortedDayFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

            // Calcular horas del día
            const dailyHours = calculateDailyHours(dayFichajes);
            const dailyHoursStr = dailyHours.hours > 0 || dailyHours.minutes > 0
                ? `${String(dailyHours.hours).padStart(2, '0')}:${String(dailyHours.minutes).padStart(2, '0')}`
                : '--:--';

            return [
                format(day, 'EEE dd/MM', { locale: es }),
                entries.map(e => format(e.timestamp, 'HH:mm')).join(', ') || '-',
                breaks.filter(b => b.type === 'Inicio Descanso').map(b => format(b.timestamp, 'HH:mm')).join(', ') || '-',
                exits.map(e => format(e.timestamp, 'HH:mm')).join(', ') || '-',
                dailyHoursStr
            ];
        });

        // Agregar tabla con los datos
        autoTable(doc, {
            head: [['Día', 'Entradas', 'Inicio Descanso', 'Salidas', 'Horas Trabajadas']],
            body: tableData,
            startY: 65,
            styles: {
                fontSize: 10,
                cellPadding: 3
            },
            headStyles: {
                fillColor: [66, 133, 244], // Azul Google
                textColor: [255, 255, 255],
                fontSize: 11
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            }
        });

        // Agregar totales
        const finalY = (doc as any).lastAutoTable.finalY || 65;
        doc.setFontSize(12);
        doc.text(`Total Semanal: ${String(weeklyHours).padStart(2, '0')}:${String(weeklyMinutes).padStart(2, '0')}`, 20, finalY + 15);

        // Pie de página
        const totalPagesExp = '{totalPages}';
        doc.setLineWidth(0.5);
        doc.line(20, doc.internal.pageSize.height - 20, doc.internal.pageSize.width - 20, doc.internal.pageSize.height - 20);
        doc.setFontSize(8);
        doc.text(`Generado el: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 20, doc.internal.pageSize.height - 15);
        doc.text('Documento Confidencial', doc.internal.pageSize.width - 60, doc.internal.pageSize.height - 15);

        // Guardar el PDF
        doc.save(`hoja-calculo-${employee.name}-${format(weekStart, 'yyyy-MM-dd')}.pdf`);
    };

    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const employeesWithStatus: EmployeeWithStatus[] = useMemo(() => {
        return employees.map(employee => {
            const employeeFichajes = fichajes
                .filter(f => f.employeeId === employee.id && isSameDay(f.timestamp, now))
                .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

            const employeeAbsence = absences.find(a =>
                a.employeeId === employee.id &&
                a.status === 'Aprobada' &&
                isWithinInterval(now, { start: startOfDay(a.startDate), end: endOfDay(a.endDate) })
            );

            const holiday = holidays.find(h => isSameDay(new Date(h.date), now));

            let currentStatus: EmployeeStatus = 'out';
            let lastFichaje: Fichaje | undefined = employeeFichajes[employeeFichajes.length - 1];
            let startTime: Date | undefined;
            let workDurationToday = 0;

            if (employeeAbsence) {
                currentStatus = 'absent';
            } else if (holiday) {
                currentStatus = 'holiday';
            } else if (lastFichaje) {
                if (lastFichaje.type === 'Entrada') {
                    currentStatus = 'working';
                    startTime = lastFichaje.timestamp;
                } else if (lastFichaje.type === 'Inicio Descanso') {
                    currentStatus = 'on_break';
                } else if (lastFichaje.type === 'Fin Descanso') {
                    currentStatus = 'working';
                    // Find the last entry before this break
                    const lastEntry = [...employeeFichajes].reverse().find(f => f.type === 'Entrada');
                    startTime = lastEntry?.timestamp;
                } else if (lastFichaje.type === 'Salida') {
                    currentStatus = 'out';
                }
            }

            return {
                ...employee,
                currentStatus,
                lastFichaje,
                startTime,
                absenceType: employeeAbsence?.type
            };
        });
    }, [employees, fichajes, absences, holidays, now]);

    const stats = useMemo(() => {
        return {
            total: employees.length,
            working: employeesWithStatus.filter(e => e.currentStatus === 'working').length,
            onBreak: employeesWithStatus.filter(e => e.currentStatus === 'on_break').length,
            absent: employeesWithStatus.filter(e => e.currentStatus === 'absent').length,
            out: employeesWithStatus.filter(e => e.currentStatus === 'out').length,
            lateToday: 0 // Could be calculated if we compare startTime with workSchedule
        };
    }, [employeesWithStatus, employees.length]);

    const filteredEmployees = employeesWithStatus.filter(e => {
        const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            e.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'all' || e.currentStatus === filterStatus;
        return matchesSearch && matchesStatus;
    });

    const getStatusBadge = (status: EmployeeStatus, absenceType?: string) => {
        switch (status) {
            case 'working':
                return <Badge className="bg-emerald-500 hover:bg-emerald-600 animate-pulse-slow">En activo</Badge>;
            case 'on_break':
                return <Badge className="bg-blue-500 hover:bg-blue-600">En descanso</Badge>;
            case 'absent':
                return <Badge variant="outline" className="text-indigo-600 border-indigo-600 bg-indigo-50">{absenceType || 'Ausente'}</Badge>;
            case 'holiday':
                return <Badge variant="outline" className="text-pink-600 border-pink-600 bg-pink-50">Festivo</Badge>;
            case 'out':
                return <Badge variant="secondary">Fuera</Badge>;
        }
    };

    return (
        <Fragment>
        <div className="space-y-6 py-6">
            {/* Resumen de Métricas */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                <SummaryCard
                    title="Total Plantilla"
                    value={stats.total}
                    icon={<Users className="h-5 w-5 text-gray-500" />}
                    color="border-l-4 border-gray-500"
                />
                <SummaryCard
                    title="Trabajando"
                    value={stats.working}
                    icon={<div className="relative"><Clock className="h-5 w-5 text-emerald-500" /><div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-emerald-500 animate-ping" /></div>}
                    color="border-l-4 border-emerald-500"
                />
                <SummaryCard
                    title="En Descanso"
                    value={stats.onBreak}
                    icon={<Coffee className="h-5 w-5 text-blue-500" />}
                    color="border-l-4 border-blue-500"
                />
                <SummaryCard
                    title="Ausencias/Bajas"
                    value={stats.absent}
                    icon={<CalendarOff className="h-5 w-5 text-indigo-500" />}
                    color="border-l-4 border-indigo-500"
                />
                <SummaryCard
                    title="Fuera de Turno"
                    value={stats.out}
                    icon={<ArrowRight className="h-5 w-5 text-gray-400" />}
                    color="border-l-4 border-gray-300"
                    className="hidden lg:flex"
                />
            </div>

            {/* Panel de Control Visual */}
            <Card className="border-none shadow-xl bg-gradient-to-br from-white to-gray-50/50">
                <CardHeader className="pb-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle className="text-xl font-bold flex items-center gap-2">
                                <Timer className="h-6 w-6 text-primary" />
                                Panel de Presencia en Tiempo Real
                            </CardTitle>
                            <CardDescription>Visualiza el estado actual de toda tu plantilla de un vistazo.</CardDescription>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Buscar empleado..."
                                    className="pl-9 w-full sm:w-[250px] bg-white"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
                                <StatusFilterButton active={filterStatus === 'all'} onClick={() => setFilterStatus('all')}>Todos</StatusFilterButton>
                                <StatusFilterButton active={filterStatus === 'working'} onClick={() => setFilterStatus('working')} color="bg-emerald-500">Activos</StatusFilterButton>
                                <StatusFilterButton active={filterStatus === 'on_break'} onClick={() => setFilterStatus('on_break')} color="bg-blue-500">Descanso</StatusFilterButton>
                                <StatusFilterButton active={filterStatus === 'absent'} onClick={() => setFilterStatus('absent')} color="bg-indigo-500">Ausentes</StatusFilterButton>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredEmployees.length > 0 ? filteredEmployees.map(emp => (
                            <EmployeeStatusCard
                                key={emp.id}
                                employee={emp}
                                getStatusBadge={getStatusBadge}
                                onCardClick={() => {
                                    setSelectedEmployeeForModal(emp);
                                    setWeeklyModalOpen(true);
                                }}
                            />
                        )) : (
                            <div className="col-span-full py-12 text-center text-muted-foreground bg-gray-50 rounded-xl border-2 border-dashed">
                                <Users className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                <p>No se han encontrado empleados con los criterios de búsqueda.</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Smart Insights (Opcional para más adelante, pero dejamos el hueco) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="shadow-md border-none bg-amber-50/30">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-amber-700">
                            <AlertCircle className="h-4 w-4" />
                            Alertas de Retraso Críticas
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-amber-600 mb-4 italic">Esta funcionalidad estará disponible en la próxima actualización de inteligencia.</p>
                        <div className="space-y-2 opacity-50 grayscale">
                            <div className="flex items-center justify-between p-2 bg-white rounded border border-amber-100">
                                <span className="text-sm">No hay incidencias detectadas hoy.</span>
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="shadow-md border-none bg-indigo-50/30">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-indigo-700">
                            <CalendarIcon className="h-4 w-4" />
                            Próximas Salidas (Vacaciones)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {absences.filter(a => new Date(a.startDate) > now && a.status === 'Aprobada').length > 0 ? (
                            <div className="space-y-2">
                                {absences
                                    .filter(a => new Date(a.startDate) > now && a.status === 'Aprobada')
                                    .slice(0, 3)
                                    .map(a => (
                                        <div key={a.id} className="flex items-center justify-between p-2 bg-white rounded border border-indigo-100 text-xs">
                                            <span className="font-medium">{employees.find(e => e.id === a.employeeId)?.name}</span>
                                            <span className="text-indigo-600">{format(new Date(a.startDate), 'dd MMM', { locale: es })}</span>
                                        </div>
                                    ))}
                            </div>
                        ) : (
                            <p className="text-xs text-indigo-600 italic">No hay ausencias programadas para los próximos días.</p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Selector de empleado y modal para empresa */}
            <div className="mt-6">
                <Card className="shadow-md border-none bg-blue-50/30">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-blue-700">
                            <Timer className="h-4 w-4" />
                            Hoja de Cálculo de Fichajes por Empleado
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col sm:flex-row gap-4 items-center">
                            <div className="flex-1">
                                <p className="text-sm text-blue-600 mb-2">Selecciona un empleado para ver su hoja de cálculo de fichajes:</p>
                                <select
                                    value={selectedEmployeeForModalEmpresa?.id || ''}
                                    onChange={(e) => {
                                        const emp = employees.find(emp => emp.id === e.target.value);
                                        setSelectedEmployeeForModalEmpresa(emp || null);
                                    }}
                                    className="w-full p-2 border border-blue-200 rounded-lg bg-white text-sm"
                                >
                                    <option value="">Selecciona un empleado...</option>
                                    {employees.map(emp => (
                                        <option key={emp.id} value={emp.id}>
                                            {emp.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="self-end flex gap-2">
                                <Button
                                    variant="default"
                                    onClick={() => {
                                        if (selectedEmployeeForModalEmpresa) {
                                            setWeeklyModalOpenEmpresa(true);
                                        }
                                    }}
                                    disabled={!selectedEmployeeForModalEmpresa}
                                    className="bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                    Ver Hoja de Cálculo
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        if (selectedEmployeeForModalEmpresa) {
                                            generatePDF(
                                                selectedEmployeeForModalEmpresa,
                                                fichajes.filter(f => f.employeeId === selectedEmployeeForModalEmpresa.id)
                                            );
                                        }
                                    }}
                                    disabled={!selectedEmployeeForModalEmpresa}
                                    className="border-blue-600 text-blue-600 hover:bg-blue-50"
                                >
                                    <Download className="h-4 w-4 mr-2" />
                                    Exportar PDF
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>

        {/* Modal para ver fichajes semanales (original) */}
        {weeklyModalOpen && selectedEmployeeForModal && (
            <WeeklyFichajesModal
                isOpen={weeklyModalOpen}
                onClose={() => setWeeklyModalOpen(false)}
                employee={selectedEmployeeForModal}
                fichajes={fichajes.filter(f => f.employeeId === selectedEmployeeForModal.id)}
            />
        )}

        {/* Modal para ver fichajes semanales (nuevo para empresa) */}
        {weeklyModalOpenEmpresa && selectedEmployeeForModalEmpresa && (
            <WeeklyFichajesModal
                isOpen={weeklyModalOpenEmpresa}
                onClose={() => setWeeklyModalOpenEmpresa(false)}
                employee={selectedEmployeeForModalEmpresa}
                fichajes={fichajes.filter(f => f.employeeId === selectedEmployeeForModalEmpresa.id)}
            />
        )}
        </Fragment>
    );
}

function SummaryCard({ title, value, icon, color, className }: { title: string, value: number, icon: React.ReactNode, color: string, className?: string }) {
    return (
        <Card className={cn("overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow", color, className)}>
            <CardContent className="p-4 flex items-center justify-between">
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
                    <p className="text-2xl font-bold mt-1">{value}</p>
                </div>
                <div className="bg-gray-100 p-2 rounded-xl">
                    {icon}
                </div>
            </CardContent>
        </Card>
    );
}

function StatusFilterButton({ children, active, onClick, color = 'bg-primary' }: { children: React.ReactNode, active: boolean, onClick: () => void, color?: string }) {
    return (
        <Button
            variant={active ? 'default' : 'outline'}
            size="sm"
            onClick={onClick}
            className={cn(
                "rounded-full text-xs h-8 whitespace-nowrap",
                active && color
            )}
        >
            {active && <div className="w-1.5 h-1.5 rounded-full bg-white mr-2" />}
            {children}
        </Button>
    );
}

function EmployeeStatusCard({ employee, getStatusBadge, onCardClick }: { employee: EmployeeWithStatus, getStatusBadge: any, onCardClick: () => void }) {
    const [currentTime, setCurrentTime] = useState(new Date());

    // Update counter if working
    useMemo(() => {
        if (employee.currentStatus === 'working') {
            const interval = setInterval(() => setCurrentTime(new Date()), 10000);
            return () => clearInterval(interval);
        }
    }, [employee.currentStatus]);

    const elapsedTime = useMemo(() => {
        if (employee.currentStatus === 'working' && employee.startTime) {
            const diff = Math.floor((currentTime.getTime() - employee.startTime.getTime()) / 1000);
            const hours = Math.floor(diff / 3600);
            const minutes = Math.floor((diff % 3600) / 60);
            return `${hours}h ${minutes}m`;
        }
        return null;
    }, [employee.startTime, employee.currentStatus, currentTime]);

    return (
        <div
            className={cn(
                "group relative p-4 rounded-2xl border bg-white transition-all duration-300 hover:shadow-lg hover:scale-[1.02] cursor-pointer",
                employee.currentStatus === 'working' ? "border-emerald-100 shadow-sm" : "border-gray-100"
            )}
            onClick={onCardClick}
        >
            {/* Indicador de estado flotante */}
            <div className="absolute top-4 right-4">
                {getStatusBadge(employee.currentStatus, employee.absenceType)}
            </div>

            <div className="flex items-center gap-4">
                <div className="relative">
                    <Avatar className="h-12 w-12 border-2 border-white shadow-sm ring-2 ring-gray-50 group-hover:ring-primary/20 transition-all">
                        <AvatarImage src={employee.avatar} />
                        <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                            {employee.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </AvatarFallback>
                    </Avatar>
                    {employee.currentStatus === 'working' && (
                        <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
                            <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0 pr-16">
                    <h4 className="text-sm font-bold truncate group-hover:text-primary transition-colors">{employee.name}</h4>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight truncate">{employee.position}</p>
                </div>
            </div>

            <div className="mt-4 pt-3 border-t border-dashed flex items-end justify-between">
                <div className="space-y-1">
                    {employee.startTime && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Entrada: {format(employee.startTime, 'HH:mm')}
                        </p>
                    )}
                    {employee.lastFichaje && employee.currentStatus !== 'working' && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            Último: {format(employee.lastFichaje.timestamp, 'HH:mm')}
                        </p>
                    )}
                    {!employee.lastFichaje && (
                        <p className="text-[10px] text-muted-foreground italic">Sin actividad hoy</p>
                    )}
                </div>

                {elapsedTime && (
                    <div className="text-right">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">En Turno</p>
                        <p className="text-sm font-black text-emerald-700">{elapsedTime}</p>
                    </div>
                )}
            </div>

            {/* Efecto de brillo sutil en hover si está trabajando */}
            {employee.currentStatus === 'working' && (
                <div className="absolute inset-0 rounded-2xl bg-emerald-500/0 group-hover:bg-emerald-500/[0.02] pointer-events-none transition-colors" />
            )}
        </div>
    );
}
