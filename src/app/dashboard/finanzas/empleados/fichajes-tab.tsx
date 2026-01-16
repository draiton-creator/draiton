
'use client';

import { useState, useContext, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EmployeeClocksCalendar } from '../../proyectos/employee-clocks-calendar';
import { type Fichaje, type Employee } from './types';
import { collection, query, where, onSnapshot, orderBy, Timestamp, doc } from 'firebase/firestore';
import type { CompanySettings, Holiday } from '@/lib/firebase/user-settings-actions';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import { Loader2, Users, User, Calendar as CalendarIcon, Download } from 'lucide-react';
import { ViewFichajeModal } from '../../proyectos/view-fichaje-modal';
import { useToast } from '@/hooks/use-toast';
import { FichajesHistoryTable } from './fichajes-history-table';
import { TimeControlDashboard } from './time-control-dashboard';
import type { Absence } from './types';
import { PendingApprovalsWidget } from './pending-approvals-widget';
import { PendingRequestsList } from './pending-requests-list';

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}


export function FichajesTab() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [allFichajes, setAllFichajes] = useState<Fichaje[]>([]);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [loading, setLoading] = useState(true);
    const [fichajeToView, setFichajeToView] = useState<Fichaje | null>(null);
    const [companyHolidays, setCompanyHolidays] = useState<Holiday[]>([]);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [filterByPending, setFilterByPending] = useState(false); // New state to trigger pending filter in table

    // Handle deep linking for 'subtab'
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const subtab = params.get('subtab');
            if (subtab === 'ausencias') {
                // Determine where Absences are shown. 
                // Currently, Absences are part of TimeControlDashboard or potentially a future separate view.
                // For now, let's scroll to TimeControlDashboard which has "Ausencias HOY" or similar.
                // OR if the user expects a full absences list, we might need to add that view.
                // Given the user said "la sección de ausencias", we should probably ensure it's visible.
                // Assuming it's in TimeControlDashboard for now, or we can add a specific anchor.
                const element = document.getElementById('time-control-dashboard');
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                    // Maybe highlight it?
                }
            } else if (subtab === 'fichajes') {
                // Scroll to fichajes table
                const element = document.getElementById('history-table');
                if (element) element.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [loading]); // Run when loading finishes or on mount

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        let isMounted = true;
        setLoading(true);

        const employeesQuery = query(collection(db, 'employees'), where('ownerId', '==', user.uid));
        const unsubscribeEmployees = onSnapshot(employeesQuery, (snapshot) => {
            if (!isMounted) return;
            const fetchedEmployees = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee));
            setEmployees(fetchedEmployees);

            if (fetchedEmployees.length > 0 && !selectedEmployee) {
                setSelectedEmployee(fetchedEmployees[0]);
            }
        }, (error) => {
            console.error("Error fetching employees:", error);
            if (isMounted) {
                toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los empleados.' });
            }
        });

        const fichajesQuery = query(collection(db, 'fichajes'), where('ownerId', '==', user.uid));
        const unsubscribeFichajes = onSnapshot(fichajesQuery, (snapshot) => {
            if (!isMounted) return;
            const fetchedFichajes = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    timestamp: (data.timestamp as Timestamp).toDate(),
                } as Fichaje;
            });
            setAllFichajes(fetchedFichajes);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching fichajes:", error);
            if (isMounted) toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los registros de fichajes.' });
        });

        const absencesQuery = query(collection(db, 'absences'), where('ownerId', '==', user.uid));
        const unsubscribeAbsences = onSnapshot(absencesQuery, (snapshot) => {
            if (!isMounted) return;
            const fetchedAbsences = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    startDate: data.startDate instanceof Timestamp ? data.startDate.toDate() : new Date(data.startDate),
                    endDate: data.endDate instanceof Timestamp ? data.endDate.toDate() : new Date(data.endDate),
                } as Absence;
            });
            setAbsences(fetchedAbsences);
        });

        return () => {
            isMounted = false;
            unsubscribeEmployees();
            unsubscribeFichajes();
            unsubscribeAbsences();
        };
    }, [user, toast]);

    // Fetch Holidays for selected employee's company
    useEffect(() => {
        if (!selectedEmployee?.ownerId) return;

        const companyDocRef = doc(db, 'users', selectedEmployee.ownerId);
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
    }, [selectedEmployee?.ownerId]);

    const fichajesForSelectedEmployee = useMemo(() => {
        if (!selectedEmployee) return [];
        return allFichajes.filter(f => f.employeeId === selectedEmployee.id);
    }, [allFichajes, selectedEmployee]);


    if (loading) {
        return <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
    }

    return (
        <>
            {fichajeToView && (
                <ViewFichajeModal
                    isOpen={!!fichajeToView}
                    onClose={() => setFichajeToView(null)}
                    fichaje={fichajeToView}
                />
            )}
            <div className="space-y-6">
                <PendingApprovalsWidget onReviewClick={() => {
                    setFilterByPending(true);
                    // Scroll to table
                    const tableElement = document.getElementById('history-table');
                    if (tableElement) tableElement.scrollIntoView({ behavior: 'smooth' });
                }} />
                <Card className="border-none shadow-xl bg-white overflow-hidden">
                    <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12">
                        {/* Sidebar de Empleados */}
                        <div className="lg:col-span-3 border-r border-gray-100 bg-gray-50/30 flex flex-col h-[600px] lg:h-auto">
                            <div className="p-6 border-b border-gray-100 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                                <h3 className="text-sm font-black uppercase tracking-widest text-muted-foreground mb-1">Tu Plantilla</h3>
                                <p className="text-[10px] text-muted-foreground font-medium">Selecciona un perfil para auditar</p>
                            </div>
                            <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                                {employees.length > 0 ? employees.map(employee => (
                                    <div
                                        key={employee.id}
                                        onClick={() => setSelectedEmployee(employee)}
                                        className={cn(
                                            'group flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all duration-200',
                                            selectedEmployee?.id === employee.id
                                                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]'
                                                : 'hover:bg-white hover:shadow-md'
                                        )}
                                    >
                                        <div className="relative">
                                            <Avatar className={cn(
                                                "h-10 w-10 border-2 transition-all",
                                                selectedEmployee?.id === employee.id ? "border-white/50" : "border-white shadow-sm"
                                            )}>
                                                <AvatarImage src={(employee as any).avatar} alt={employee.name} />
                                                <AvatarFallback className={cn(
                                                    selectedEmployee?.id === employee.id ? "bg-white/20 text-white" : "bg-primary/5 text-primary"
                                                )}>
                                                    {getInitials(employee.name)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className={cn(
                                                "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white shadow-sm",
                                                allFichajes.some(f => f.employeeId === employee.id && f.type === 'Entrada')
                                                    ? "bg-emerald-500"
                                                    : "bg-gray-300"
                                            )} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold truncate">{employee.name}</p>
                                            <p className={cn(
                                                "text-[10px] font-medium uppercase truncate tracking-tight opacity-70",
                                                selectedEmployee?.id === employee.id ? "text-white" : "text-muted-foreground"
                                            )}>
                                                {employee.position || 'Sin cargo'}
                                            </p>
                                        </div>
                                        {selectedEmployee?.id === employee.id && (
                                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                        )}
                                    </div>
                                )) : (
                                    <div className="py-10 text-center opacity-40">
                                        <Users className="h-8 w-8 mx-auto mb-2" />
                                        <p className="text-xs">No hay empleados</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Contenido Principal (Calendario) */}
                        <div className="lg:col-span-9 flex flex-col min-h-[600px]">
                            {selectedEmployee ? (
                                <>
                                    {/* Header de Perfil Seleccionado */}
                                    <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-white to-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="bg-primary/10 p-3 rounded-2xl">
                                                <CalendarIcon className="h-6 w-6 text-primary" />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-black tracking-tight">{selectedEmployee.name}</h2>
                                                <div className="text-sm text-muted-foreground flex items-center gap-2">
                                                    <Badge variant="secondary" className="text-[10px] px-2 py-0 h-4 font-bold uppercase tracking-wider">
                                                        {selectedEmployee.position || 'Cargo no asignado'}
                                                    </Badge>
                                                    <span className="text-xs opacity-60">•</span>
                                                    <span className="text-xs font-medium cursor-default hover:text-primary transition-colors">
                                                        Control de Presencia Mensual
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="text-right hidden sm:block">
                                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Registros Totales</p>
                                                <p className="text-lg font-black">{fichajesForSelectedEmployee.length}</p>
                                            </div>
                                            <div className="w-px h-8 bg-gray-200 mx-2 hidden sm:block" />
                                            <Button variant="outline" size="sm" className="rounded-xl border-gray-200 hover:bg-gray-50 gap-2 font-bold text-xs" onClick={() => window.print()}>
                                                <Download className="h-3.5 w-3.5" />
                                                Informe
                                            </Button>
                                        </div>
                                    </div>

                                    {/* El Calendario en sí */}
                                    <div className="p-6 flex-1 bg-white">
                                        <EmployeeClocksCalendar
                                            employee={selectedEmployee}
                                            fichajes={fichajesForSelectedEmployee}
                                            onViewFichaje={setFichajeToView}
                                            holidays={companyHolidays}
                                        />
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-gray-50/30 p-12">
                                    <div className="relative mb-6">
                                        <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                                        <div className="relative bg-white p-6 rounded-3xl shadow-2xl shadow-primary/10 border border-primary/5">
                                            <User className="h-16 w-16 text-primary/40" />
                                        </div>
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-900 mb-2">Selecciona un Empleado</h3>
                                    <p className="text-sm text-center max-w-xs mb-8">
                                        Elige a un miembro de tu plantilla en el panel de la izquierda para auditar sus registros de presencia y gestionar sus solicitudes.
                                    </p>
                                    <div className="flex gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="text-[10px] font-bold uppercase tracking-widest">En Turno</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-gray-300" />
                                            <span className="text-[10px] font-bold uppercase tracking-widest">Fuera</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div id="time-control-dashboard">
                    <TimeControlDashboard
                        employees={employees}
                        fichajes={allFichajes}
                        absences={absences}
                        holidays={companyHolidays}
                    />
                </div>

                <div id="history-table">
                    <FichajesHistoryTable
                        allFichajes={allFichajes}
                        employees={employees}
                        initialStatusFilter={filterByPending ? 'pending' : undefined}
                    />
                </div>
            </div>
        </>
    );
}
