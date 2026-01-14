'use client';

import { useState, useContext, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    Loader2,
    PlusCircle,
    CalendarOff,
    FilterX,
    ChevronLeft,
    ChevronRight,
    MoreHorizontal,
    Pencil,
    Trash2,
    CalendarDays,
    Info,
    Search,
    User,
    Users,
    Filter,
    ArrowUpDown
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot, deleteDoc, doc, orderBy, Timestamp } from 'firebase/firestore';
import type { Employee, Absence, AbsenceType, AbsenceStatus } from './types';
import type { Holiday } from '@/lib/firebase/user-settings-actions';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { RegisterAbsenceModal } from './register-absence-modal';
import { eachDayOfInterval, isValid, isSameDay } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { EditAbsenceModal } from './edit-absence-modal';

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

const getAbsenceCategory = (type: Absence['type']) => {
    switch (type) {
        case 'Vacaciones': return { color: 'bg-blue-500', text: 'text-blue-500', light: 'bg-blue-50' };
        case 'Baja por enfermedad': return { color: 'bg-orange-500', text: 'text-orange-500', light: 'bg-orange-50' };
        case 'Paternidad/Maternidad': return { color: 'bg-purple-500', text: 'text-purple-500', light: 'bg-purple-50' };
        case 'Día propio': return { color: 'bg-emerald-500', text: 'text-emerald-500', light: 'bg-emerald-50' };
        case 'Festivo': return { color: 'bg-indigo-500', text: 'text-indigo-500', light: 'bg-indigo-50' };
        default: return { color: 'bg-gray-500', text: 'text-gray-500', light: 'bg-gray-50' };
    }
};

const getStatusBadge = (status: AbsenceStatus) => {
    switch (status) {
        case 'Aprobada': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
        case 'Pendiente': return 'bg-amber-50 text-amber-700 border-amber-100';
        case 'Rechazada': return 'bg-rose-50 text-rose-700 border-rose-100';
        default: return 'bg-gray-50 text-gray-700 border-gray-100';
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

    // Filtering and pagination
    const [filtroEmpleado, setFiltroEmpleado] = useState('all');
    const [filtroTipo, setFiltroTipo] = useState('all');
    const [filtroEstado, setFiltroEstado] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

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
            if (!selectedEmployee && fetchedEmployees.length > 0) {
                setSelectedEmployee(fetchedEmployees[0]);
            }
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
                } as Absence;
            });
            setAbsences(fetchedAbsences);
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
                if (!days.has(dayString)) days.set(dayString, []);
                days.get(dayString)?.push({ type: absence.type, status: absence.status });
            });
        });
        return days;
    }, [employeeAbsences]);

    useEffect(() => {
        if (!selectedEmployee?.ownerId) return;
        const companyDocRef = doc(db, 'users', selectedEmployee.ownerId);
        const unsubscribe = onSnapshot(companyDocRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                setCompanyHolidays(data.company?.holidays || []);
            }
        });
        return () => unsubscribe();
    }, [selectedEmployee?.ownerId]);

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
    }, [filteredAbsences, currentPage]);

    const handleDeleteAbsence = async () => {
        if (!absenceToDelete) return;
        try {
            await deleteDoc(doc(db, 'absences', absenceToDelete.id));
            toast({ title: 'Registro eliminado', description: 'La ausencia ha sido eliminada correctamente.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar el registro.' });
        } finally {
            setAbsenceToDelete(null);
        }
    }

    if (loading) {
        return <div className="flex flex-col items-center justify-center py-24 gap-4 opacity-50">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm font-black uppercase tracking-widest">Sincronizando ausencias...</p>
        </div>
    }

    const employeeMap = new Map(employees.map(e => [e.id, e]));

    return (
        <>
            <RegisterAbsenceModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} employees={employees} />
            {absenceToEdit && (
                <EditAbsenceModal isOpen={!!absenceToEdit} onClose={() => setAbsenceToEdit(null)} absence={absenceToEdit} employees={employees} />
            )}
            <AlertDialog open={!!absenceToDelete} onOpenChange={(open) => !open && setAbsenceToDelete(null)}>
                <AlertDialogContent className="rounded-[32px] border-none shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black">¿Eliminar registro de ausencia?</AlertDialogTitle>
                        <AlertDialogDescription>Esta acción no se puede deshacer y borrará permanentemente la ausencia del historial.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2">
                        <AlertDialogCancel className="rounded-xl font-bold">Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteAbsence} className="bg-destructive hover:bg-destructive/90 rounded-xl font-bold">Eliminar registro</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <div className="space-y-8">
                <Card className="border-none shadow-xl bg-white overflow-hidden rounded-[40px]">
                    <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12">
                        {/* Sidebar */}
                        <div className="lg:col-span-3 border-r border-gray-100 bg-gray-50/30 flex flex-col h-[600px] lg:h-auto">
                            <div className="p-8 border-b border-gray-100 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Tu Plantilla</h3>
                                    <Button onClick={() => setIsModalOpen(true)} size="icon" className="h-8 w-8 rounded-full shadow-lg shadow-primary/20">
                                        <PlusCircle className="h-4 w-4" />
                                    </Button>
                                </div>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Buscar empleado..."
                                        className="w-full bg-gray-100/50 border-none rounded-xl py-2 pl-9 pr-4 text-xs font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
                                {employees.map(employee => (
                                    <div
                                        key={employee.id}
                                        onClick={() => setSelectedEmployee(employee)}
                                        className={cn(
                                            'group flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all duration-200',
                                            selectedEmployee?.id === employee.id ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]' : 'hover:bg-white hover:shadow-md'
                                        )}
                                    >
                                        <div className="relative">
                                            <Avatar className={cn("h-10 w-10 border-2", selectedEmployee?.id === employee.id ? "border-white/50" : "border-white shadow-sm")}>
                                                <AvatarImage src={(employee as any).avatar} alt={employee.name} />
                                                <AvatarFallback className={cn(selectedEmployee?.id === employee.id ? "bg-white/20 text-white" : "bg-primary/5 text-primary font-black text-xs")}>
                                                    {getInitials(employee.name)}
                                                </AvatarFallback>
                                            </Avatar>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold truncate">{employee.name}</p>
                                            <p className={cn("text-[10px] font-medium uppercase truncate tracking-tight opacity-70", selectedEmployee?.id === employee.id ? "text-white" : "text-muted-foreground")}>
                                                {employee.position || 'Empleado'}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Main Content */}
                        <div className="lg:col-span-9 flex flex-col min-h-[600px] bg-white">
                            {selectedEmployee ? (
                                <>
                                    <div className="p-8 border-b border-gray-100 bg-gradient-to-r from-white to-gray-50/30 flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="bg-primary/10 p-3 rounded-2xl">
                                                <CalendarDays className="h-6 w-6 text-primary" />
                                            </div>
                                            <div>
                                                <h2 className="text-2xl font-black tracking-tight">{selectedEmployee.name}</h2>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <Badge variant="secondary" className="text-[10px] px-2 py-0 h-4 font-bold uppercase tracking-wider bg-gray-100 text-gray-600">
                                                        Calendario de Ausencias
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                        <Button
                                            onClick={() => setIsModalOpen(true)}
                                            className="rounded-xl font-bold hidden sm:flex gap-2 h-11 px-6 shadow-lg shadow-primary/10"
                                        >
                                            <CalendarOff className="h-4 w-4" />
                                            Nueva Ausencia
                                        </Button>
                                    </div>

                                    <div className="p-8 flex-1 grid grid-cols-1 xl:grid-cols-12 gap-8">
                                        <div className="xl:col-span-7 bg-white rounded-3xl border border-gray-100 p-2 shadow-sm">
                                            <Calendar
                                                mode="single"
                                                numberOfMonths={1}
                                                className="w-full border-none"
                                                locale={es}
                                                modifiers={{
                                                    absence: (date) => absenceDays.has(date.toDateString()),
                                                    holiday: (date) => companyHolidays.some(h => isSameDay(new Date(h.date), date)),
                                                }}
                                                components={{
                                                    DayContent: ({ date }) => {
                                                        const dayAbsences = absenceDays.get(date.toDateString());
                                                        const holiday = companyHolidays.find(h => isSameDay(new Date(h.date), date));
                                                        return (
                                                            <div className="relative w-full h-full flex items-center justify-center p-0.5 group/day">
                                                                <span className="z-10 text-xs font-bold">{date.getDate()}</span>
                                                                {holiday && <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)] animate-pulse" />}
                                                                {dayAbsences && dayAbsences.length > 0 && (
                                                                    <div className={cn(
                                                                        "absolute inset-1 rounded-xl pointer-events-none border opacity-40",
                                                                        getAbsenceCategory(dayAbsences[0].type).color,
                                                                        getAbsenceCategory(dayAbsences[0].type).light
                                                                    )} />
                                                                )}
                                                            </div>
                                                        );
                                                    }
                                                }}
                                            />
                                        </div>
                                        <div className="xl:col-span-5 flex flex-col gap-6">
                                            <div className="bg-gray-50/50 rounded-3xl p-6 border border-gray-100">
                                                <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-4">Leyenda de Estados</h4>
                                                <div className="grid grid-cols-1 gap-3">
                                                    {absenceTypes.map(type => (
                                                        <div key={type} className="flex items-center justify-between bg-white p-3 rounded-2xl shadow-sm border border-gray-100">
                                                            <div className="flex items-center gap-3">
                                                                <div className={cn("h-3 w-3 rounded-full", getAbsenceCategory(type).color)} />
                                                                <span className="text-xs font-bold text-gray-700">{type}</span>
                                                            </div>
                                                            <div className="bg-gray-50 h-5 w-5 rounded-lg flex items-center justify-center text-[10px] font-black">
                                                                {absences.filter(a => a.employeeId === selectedEmployee?.id && a.type === type).length}
                                                            </div>
                                                        </div>
                                                    ))}
                                                    <div className="flex items-center gap-3 bg-rose-50/50 p-3 rounded-2xl border border-rose-100">
                                                        <div className="h-3 w-3 rounded-full bg-rose-500 animate-pulse" />
                                                        <span className="text-xs font-bold text-rose-700">Festivo de Empresa</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-gray-50/30 p-12">
                                    <div className="relative mb-6">
                                        <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                                        <div className="relative bg-white p-6 rounded-3xl shadow-2xl shadow-primary/10 border border-primary/5">
                                            <Users className="h-16 w-16 text-primary/40" />
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-black text-gray-900 mb-2">Selecciona un Empleado</h3>
                                    <p className="text-sm text-center max-w-xs">Elige a un miembro de tu plantilla para visualizar y gestionar sus periodos de ausencia y vacaciones.</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Historial Card */}
                <Card className="border-none shadow-xl bg-white rounded-[40px] overflow-hidden">
                    <CardHeader className="p-8 pb-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                                <CardTitle className="text-2xl font-black">Historial de Ausencias</CardTitle>
                                <p className="text-sm font-medium text-muted-foreground mt-1">Audita y filtra todos los registros de la empresa.</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <Select value={filtroEmpleado} onValueChange={setFiltroEmpleado}>
                                    <SelectTrigger className="w-[180px] rounded-xl border-gray-100 h-10 font-bold text-xs">
                                        <User className="h-3 w-3 mr-2 text-primary" />
                                        <SelectValue placeholder="Empleado" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-2xl border-none shadow-2xl">
                                        <SelectItem value="all">Todos</SelectItem>
                                        {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                                    <SelectTrigger className="w-[150px] rounded-xl border-gray-100 h-10 font-bold text-xs">
                                        <Filter className="h-3 w-3 mr-2 text-primary" />
                                        <SelectValue placeholder="Tipo" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-2xl border-none shadow-2xl">
                                        <SelectItem value="all">Tipos</SelectItem>
                                        {absenceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="rounded-xl border-gray-100 h-10 w-10 text-rose-500 hover:bg-rose-50"
                                    onClick={() => { setFiltroEmpleado('all'); setFiltroTipo('all'); setFiltroEstado('all'); }}
                                >
                                    <FilterX className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-gray-50/50">
                                <TableRow className="border-gray-100">
                                    <TableHead className="pl-8 py-4 font-black text-xs uppercase tracking-widest text-muted-foreground w-[250px]">Empleado</TableHead>
                                    <TableHead className="font-black text-xs uppercase tracking-widest text-muted-foreground">Tipo de Ausencia</TableHead>
                                    <TableHead className="font-black text-xs uppercase tracking-widest text-muted-foreground">Periodo <ArrowUpDown className="inline h-3 w-3 ml-1" /></TableHead>
                                    <TableHead className="font-black text-xs uppercase tracking-widest text-muted-foreground">Estado</TableHead>
                                    <TableHead className="pr-8 text-right font-black text-xs uppercase tracking-widest text-muted-foreground">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedAbsences.length > 0 ? paginatedAbsences.map(absence => {
                                    const emp = employeeMap.get(absence.employeeId);
                                    return (
                                        <TableRow key={absence.id} className="group hover:bg-gray-50/50 border-gray-50 transition-colors">
                                            <TableCell className="pl-8 py-5">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm font-black text-[10px]">
                                                        <AvatarImage src={(emp as any)?.avatar} />
                                                        <AvatarFallback>{getInitials(emp?.name || '?')}</AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <p className="font-black text-gray-900 text-sm">{emp?.name || 'Desconocido'}</p>
                                                        <p className="text-[10px] font-bold text-muted-foreground uppercase">{emp?.position || 'N/A'}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className={cn("h-2 w-2 rounded-full", getAbsenceCategory(absence.type).color)} />
                                                    <span className="font-bold text-sm text-gray-700">{absence.type}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-black text-gray-800">
                                                        {format(new Date(absence.startDate), "d 'de' MMM", { locale: es })} - {format(new Date(absence.endDate), "d 'de' MMM", { locale: es })}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">
                                                        {(new Date(absence.endDate).getTime() - new Date(absence.startDate).getTime()) / (1000 * 60 * 60 * 24) + 1} días totales
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={cn("rounded-lg font-black text-[10px] uppercase px-2 py-0.5", getStatusBadge(absence.status))}>
                                                    {absence.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="pr-8 text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-white hover:shadow-md transition-all">
                                                            <MoreHorizontal className="h-4 w-4 text-gray-400" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-2xl p-2 min-w-[160px]">
                                                        <DropdownMenuItem onClick={() => setAbsenceToEdit(absence)} className="rounded-xl font-bold py-3">
                                                            <Pencil className="mr-2 h-4 w-4 text-amber-500" /> Editar
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator className="bg-gray-50" />
                                                        <DropdownMenuItem onClick={() => setAbsenceToDelete(absence)} className="rounded-xl font-bold py-3 text-rose-500 focus:text-rose-500 focus:bg-rose-50">
                                                            <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    );
                                }) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="py-20 text-center">
                                            <div className="flex flex-col items-center gap-2 opacity-30">
                                                <CalendarOff className="h-10 w-10" />
                                                <p className="text-sm font-black uppercase tracking-widest">No hay registros</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                    <CardFooter className="p-8 bg-gray-50/30 border-t border-gray-100 flex items-center justify-between">
                        <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                            Mostrando <span className="text-gray-900">{paginatedAbsences.length}</span> de <span className="text-gray-900">{filteredAbsences.length}</span> registros
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-xl border-gray-100 font-bold text-xs"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
                            </Button>
                            <div className="px-4 py-2 bg-white rounded-xl border border-gray-100 text-xs font-black">
                                {currentPage} / {totalPages || 1}
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-xl border-gray-100 font-bold text-xs"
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
