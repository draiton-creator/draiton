
'use client';

import { useState, useContext, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, PlusCircle, CalendarOff, FilterX, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot, deleteDoc, doc, orderBy, Timestamp } from 'firebase/firestore';
import type { Employee, Absence, AbsenceType, AbsenceStatus } from './types';
import type { CompanySettings, Holiday } from '@/lib/firebase/user-settings-actions';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RegisterAbsenceModal } from './register-absence-modal';
import { eachDayOfInterval, isValid } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { EditAbsenceModal } from './edit-absence-modal';

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

const getAbsenceTypeColor = (type: Absence['type']) => {
    switch (type) {
        case 'Vacaciones': return 'bg-blue-500';
        case 'Baja por enfermedad': return 'bg-orange-500';
        case 'Paternidad/Maternidad': return 'bg-purple-500';
        case 'Día propio': return 'bg-green-500';
        case 'Festivo': return 'bg-indigo-500';
        default: return 'bg-gray-500';
    }
};

const getAbsenceBadgeClass = (status: AbsenceStatus) => {
    switch (status) {
        case 'Aprobada': return 'bg-green-100 text-green-800 border-green-200';
        case 'Pendiente': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'Rechazada': return 'bg-red-100 text-red-800 border-red-200';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const absenceTypes: AbsenceType[] = ['Vacaciones', 'Baja por enfermedad', 'Paternidad/Maternidad', 'Día propio', 'Festivo', 'Otro'];
const absenceStatuses: AbsenceStatus[] = ['Aprobada', 'Pendiente', 'Rechazada'];


export function AusenciasTab() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [companyHolidays, setCompanyHolidays] = useState<Holiday[]>([]);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [absenceToDelete, setAbsenceToDelete] = useState<Absence | null>(null);
    const [absenceToEdit, setAbsenceToEdit] = useState<Absence | null>(null);

    // Filtering and pagination for history table
    const [filtroEmpleado, setFiltroEmpleado] = useState('all');
    const [filtroTipo, setFiltroTipo] = useState('all');
    const [filtroEstado, setFiltroEstado] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // Effect for employees and absences
    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }
        setLoading(true);

        const employeesQuery = query(collection(db, 'employees'), where('ownerId', '==', user.uid));
        const unsubscribeEmployees = onSnapshot(employeesQuery, (snapshot) => {
            const fetchedEmployees = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee));
            setEmployees(fetchedEmployees);
            // Set selected employee only if it's not set and there are employees
            if (!selectedEmployee && fetchedEmployees.length > 0) {
                setSelectedEmployee(fetchedEmployees[0]);
            }
            setLoading(false); // We can set loading to false here as the employee list is the primary dependency for the view
        }, (error) => {
            console.error("Error fetching employees:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los empleados.' });
            setLoading(false);
        });

        const absencesQuery = query(collection(db, 'absences'), where('ownerId', '==', user.uid), orderBy('startDate', 'desc'));
        const unsubscribeAbsences = onSnapshot(absencesQuery, (snapshot) => {
            const fetchedAbsences = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    startDate: data.startDate instanceof Timestamp ? data.startDate.toDate() : new Date(data.startDate),
                    endDate: data.endDate instanceof Timestamp ? data.endDate.toDate() : new Date(data.endDate),
                    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
                    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt ? new Date(data.updatedAt) : undefined,
                } as Absence;
            });
            setAbsences(fetchedAbsences);
        }, (error) => {
            console.error("Error fetching absences:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar las ausencias.' });
        });

        return () => {
            unsubscribeEmployees();
            unsubscribeAbsences();
        }
    }, [user, toast]);


    const employeeAbsences = useMemo(() => {
        if (!selectedEmployee) return [];
        return absences.filter(a => a.employeeId === selectedEmployee.id);
    }, [absences, selectedEmployee]);


    const absenceDays = useMemo(() => {
        const days = new Map<string, { type: Absence['type'], status: Absence['status'] }[]>();
        employeeAbsences.forEach(absence => {
            if (!absence.startDate || !absence.endDate || !isValid(absence.startDate) || !isValid(absence.endDate) || absence.startDate > absence.endDate) return;

            const interval = eachDayOfInterval({ start: absence.startDate, end: absence.endDate });
            interval.forEach(day => {
                const dayString = day.toDateString();
                if (!days.has(dayString)) {
                    days.set(dayString, []);
                }
                days.get(dayString)?.push({ type: absence.type, status: absence.status });
            });
        });
        return days;
    }, [employeeAbsences]);

    // Fetch Holidays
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

    const isHoliday = (date: Date) => {
        return companyHolidays.some(h => {
            // Basic comparison (assuming h.date is YYYY-MM-DD)
            const holidayDate = new Date(h.date);
            return holidayDate.getDate() === date.getDate() &&
                holidayDate.getMonth() === date.getMonth() &&
                holidayDate.getFullYear() === date.getFullYear();
        });
    };

    const getHolidayName = (date: Date) => {
        const holiday = companyHolidays.find(h => {
            const holidayDate = new Date(h.date);
            return holidayDate.getDate() === date.getDate() &&
                holidayDate.getMonth() === date.getMonth() &&
                holidayDate.getFullYear() === date.getFullYear();
        });
        return holiday ? holiday.name : null;
    }

    // History Table Logic
    const filteredAbsences = useMemo(() => {
        return absences.filter(absence => {
            const byEmployee = filtroEmpleado === 'all' || absence.employeeId === filtroEmpleado;
            const byType = filtroTipo === 'all' || absence.type === filtroTipo;
            const byStatus = filtroEstado === 'all' || absence.status === filtroEstado;
            return byEmployee && byType && byStatus;
        });
    }, [absences, filtroEmpleado, filtroTipo, filtroEstado]);

    const totalPages = Math.ceil(filteredAbsences.length / itemsPerPage);
    const paginatedAbsences = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredAbsences.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredAbsences, currentPage, itemsPerPage]);

    const resetFilters = () => {
        setFiltroEmpleado('all');
        setFiltroTipo('all');
        setFiltroEstado('all');
        setCurrentPage(1);
    };

    const handleDeleteAbsence = async () => {
        if (!absenceToDelete) return;
        try {
            await deleteDoc(doc(db, 'absences', absenceToDelete.id));
            toast({ title: 'Ausencia Eliminada', description: 'El registro de ausencia ha sido eliminado.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar la ausencia.' });
            console.error("Error deleting absence: ", error);
        } finally {
            setAbsenceToDelete(null);
        }
    }

    if (loading) {
        return <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
    }

    const employeeMap = new Map(employees.map(e => [e.id, e.name]));

    return (
        <>
            <RegisterAbsenceModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                employees={employees}
            />
            {absenceToEdit && (
                <EditAbsenceModal
                    isOpen={!!absenceToEdit}
                    onClose={() => setAbsenceToEdit(null)}
                    absence={absenceToEdit}
                    employees={employees}
                />
            )}
            <AlertDialog open={!!absenceToDelete} onOpenChange={(open) => !open && setAbsenceToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                        <AlertDialogDescription>Esta acción eliminará permanentemente el registro de ausencia. No se puede deshacer.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteAbsence} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <div className="space-y-6">
                <Card>
                    <CardHeader className="flex flex-row justify-between items-start">
                        <div>
                            <CardTitle>Calendario de Ausencias</CardTitle>
                            <CardDescription>Gestiona las vacaciones, bajas y otros días libres de tus empleados.</CardDescription>
                        </div>
                        <Button onClick={() => setIsModalOpen(true)}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Registrar Ausencia
                        </Button>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="md:col-span-1 space-y-2">
                            <h3 className="font-semibold">Empleados</h3>
                            {employees.length > 0 ? employees.map(employee => (
                                <div
                                    key={employee.id}
                                    onClick={() => setSelectedEmployee(employee)}
                                    className={cn(
                                        'flex items-center justify-between gap-3 p-2 rounded-lg cursor-pointer transition-colors',
                                        selectedEmployee?.id === employee.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-9 w-9">
                                            <AvatarImage src={(employee as any).avatar} alt={employee.name} />
                                            <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
                                        </Avatar>
                                        <span className="font-medium">{employee.name}</span>
                                    </div>
                                </div>
                            )) : <p className="text-sm text-muted-foreground">No tienes empleados registrados.</p>}
                        </div>
                        <div className="md:col-span-3">
                            {selectedEmployee ? (
                                <Calendar
                                    mode="single"
                                    className="rounded-md border p-4 w-full"
                                    numberOfMonths={2}
                                    modifiers={{
                                        absence: (date) => absenceDays.has(date.toDateString()),
                                        'vacaciones': (date) => {
                                            const dayAbsences = absenceDays.get(date.toDateString());
                                            return !!dayAbsences?.some(a => a.type === 'Vacaciones');
                                        },
                                        'baja-enfermedad': (date) => {
                                            const dayAbsences = absenceDays.get(date.toDateString());
                                            return !!dayAbsences?.some(a => a.type === 'Baja por enfermedad');
                                        },
                                        'paternidad-maternidad': (date) => {
                                            const dayAbsences = absenceDays.get(date.toDateString());
                                            return !!dayAbsences?.some(a => a.type === 'Paternidad/Maternidad');
                                        },
                                        'dia-propio': (date) => {
                                            const dayAbsences = absenceDays.get(date.toDateString());
                                            return !!dayAbsences?.some(a => a.type === 'Día propio');
                                        },
                                        'festivo': (date) => {
                                            const dayAbsences = absenceDays.get(date.toDateString());
                                            return !!dayAbsences?.some(a => a.type === 'Festivo');
                                        },
                                        'company-holiday': (date) => isHoliday(date),
                                    }}
                                    modifiersClassNames={{
                                        absence: 'bg-blue-100 border border-blue-300',
                                        'vacaciones': 'bg-blue-200 border-blue-400',
                                        'baja-enfermedad': 'bg-orange-200 border-orange-400',
                                        'paternidad-maternidad': 'bg-purple-200 border-purple-400',
                                        'dia-propio': 'bg-green-200 border-green-400',
                                        'festivo': 'bg-indigo-200 border-indigo-400',
                                        'company-holiday': 'bg-pink-100 border-pink-300 font-bold text-pink-700',
                                    }}
                                    // Añadir estilos personalizados para mejorar la presentación
                                    classNames={{
                                        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                                        month: "space-y-4",
                                        caption: "flex justify-between items-center",
                                        caption_label: "text-sm font-medium",
                                        nav: "space-x-1 flex items-center",
                                        nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                                        nav_button_previous: "",
                                        nav_button_next: "",
                                        table: "w-full border-collapse",
                                        head_row: "flex",
                                        head_cell: "w-9 font-normal text-[0.8rem]",
                                        row: "flex w-full mt-2",
                                        cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                                        day: "relative h-9 w-9 p-0 text-sm",
                                        day_range_end: "day-range-end",
                                        day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                                        day_today: "bg-accent text-accent-foreground",
                                        day_outside: "day-outside text-muted-foreground opacity-50",
                                        day_disabled: "text-muted-foreground opacity-50",
                                        day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                                        day_hidden: "invisible",
                                    }}
                                    footer={
                                        <div className="mt-4 text-center text-sm text-muted-foreground">
                                            {selectedEmployee ? (
                                                <div className="flex flex-wrap justify-center gap-2">
                                                    <Badge variant="outline" className="bg-pink-100 border-pink-300 text-pink-700">Festivo Empresa</Badge>
                                                    <Badge variant="outline" className="bg-blue-200 border-blue-400">Vacaciones</Badge>
                                                    <Badge variant="outline" className="bg-orange-200 border-orange-400">Baja</Badge>
                                                </div>
                                            ) : null}
                                        </div>
                                    }
                                    components={{
                                        DayContent: (props) => {
                                            const holidayName = getHolidayName(props.date);
                                            if (holidayName) {
                                                return (
                                                    <div className="relative w-full h-full flex items-center justify-center cursor-help" title={holidayName}>
                                                        {props.date.getDate()}
                                                    </div>
                                                )
                                            }
                                            return <div className="relative w-full h-full flex items-center justify-center">{props.date.getDate()}</div>;
                                        }
                                    }}
                                />
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-muted-foreground border rounded-md p-8 text-center">
                                    <CalendarOff className="h-12 w-12 mb-4" />
                                    <p>Selecciona un empleado para ver su calendario de ausencias.</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Historial de Ausencias</CardTitle>
                        <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <Select value={filtroEmpleado} onValueChange={setFiltroEmpleado}>
                                <SelectTrigger><SelectValue placeholder="Filtrar por empleado..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los empleados</SelectItem>
                                    {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                                <SelectTrigger><SelectValue placeholder="Filtrar por tipo..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los tipos</SelectItem>
                                    {absenceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                                <SelectTrigger><SelectValue placeholder="Filtrar por estado..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los estados</SelectItem>
                                    {absenceStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Button variant="outline" onClick={resetFilters}><FilterX className="mr-2 h-4 w-4" /> Limpiar</Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Empleado</TableHead>
                                    <TableHead>Tipo</TableHead>
                                    <TableHead>Periodo</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedAbsences.length > 0 ? paginatedAbsences.map(absence => (
                                    <TableRow key={absence.id}>
                                        <TableCell className="font-medium">{employeeMap.get(absence.employeeId) || 'Desconocido'}</TableCell>
                                        <TableCell>{absence.type}</TableCell>
                                        <TableCell>{format(new Date(absence.startDate), 'dd/MM/yy')} - {format(new Date(absence.endDate), 'dd/MM/yy')}</TableCell>
                                        <TableCell><Badge variant="outline" className={cn(getAbsenceBadgeClass(absence.status))}>{absence.status}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => setAbsenceToEdit(absence)}>
                                                        <Pencil className="mr-2 h-4 w-4" /> Editar
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setAbsenceToDelete(absence)}>
                                                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center h-24">No hay ausencias para mostrar.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                    <CardFooter className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                            Mostrando {paginatedAbsences.length} de {filteredAbsences.length} ausencias.
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline" size="sm"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
                            </Button>
                            <span className="text-sm text-muted-foreground">Página {currentPage} de {totalPages > 0 ? totalPages : 1}</span>
                            <Button
                                variant="outline" size="sm"
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage >= totalPages}
                            >
                                Siguiente <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>
        </>
    );
}
