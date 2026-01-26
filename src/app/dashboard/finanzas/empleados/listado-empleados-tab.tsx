'use client';

import { useState, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MoreVertical, User, Pencil, Trash2, FileSignature, History, Briefcase, Wallet, Trophy, LayoutGrid, List as ListIcon, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GeneratePayrollModal } from '../../finanzas/nominas/generate-payroll-modal';
import type { Employee } from '../empleados/types';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import { getAuth } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface ListadoEmpleadosTabProps {
    employees: Employee[];
    loading: boolean;
}

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

export function ListadoEmpleadosTab({ employees, loading }: ListadoEmpleadosTabProps) {
    const [employeeToGeneratePayroll, setEmployeeToGeneratePayroll] = useState<Employee | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);
    const router = useRouter();
    const { toast } = useToast();
    const { user } = useContext(AuthContext);

    const handleDeleteEmployee = async () => {
        if (!employeeToDelete || !user) return;
        try {
            const auth = getAuth();
            const token = await auth.currentUser?.getIdToken();

            if (!token) {
                throw new Error('No se pudo obtener el token de autenticación. Por favor, inicia sesión de nuevo.');
            }

            const response = await fetch(`/api/employees/delete?id=${employeeToDelete.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const result = await response.json();

            if (response.ok) {
                toast({ title: 'Empleado Eliminado', description: `${employeeToDelete.name} ha sido eliminado de la lista.` });
            } else {
                throw new Error(result.error || 'No se pudo eliminar el empleado.');
            }
        } catch (error: any) {
            console.error("Error al eliminar empleado:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'No se pudo eliminar el empleado.'
            });
        } finally {
            setEmployeeToDelete(null);
        }
    };

    const handleViewHistory = (employee: Employee) => {
        const employeeForStorage = {
            ...employee,
            ownerId: employee.ownerId,
            hireDate: employee.hireDate instanceof Date ? employee.hireDate :
                employee.hireDate && typeof employee.hireDate === 'object' && 'toDate' in employee.hireDate ?
                    (employee.hireDate as any).toDate() :
                    employee.hireDate,
            rgpdTrainingCompletedAt: employee.rgpdTrainingCompletedAt instanceof Date ? employee.rgpdTrainingCompletedAt :
                employee.rgpdTrainingCompletedAt && typeof employee.rgpdTrainingCompletedAt === 'object' && 'toDate' in employee.rgpdTrainingCompletedAt ?
                    (employee.rgpdTrainingCompletedAt as any).toDate() :
                    employee.rgpdTrainingCompletedAt
        };

        sessionStorage.setItem('selectedEmployee', JSON.stringify(employeeForStorage));
        router.push(`/dashboard/finanzas/nominas/${employee.id}`);
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-4 opacity-50">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-sm font-black uppercase tracking-widest">Cargando tu plantilla...</p>
            </div>
        );
    }

    return (
        <>
            {employeeToGeneratePayroll && (
                <GeneratePayrollModal
                    isOpen={!!employeeToGeneratePayroll}
                    onClose={() => setEmployeeToGeneratePayroll(null)}
                    employee={employeeToGeneratePayroll}
                />
            )}
            <AlertDialog open={!!employeeToDelete} onOpenChange={(open) => !open && setEmployeeToDelete(null)}>
                <AlertDialogContent className="rounded-[32px] border-none shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black">¿Eliminar miembro de la plantilla?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción eliminará a <strong>{employeeToDelete?.name}</strong> de forma permanente, incluyendo su acceso al portal del empleado.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2">
                        <AlertDialogCancel className="rounded-xl font-bold border-gray-100">Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteEmployee} className="bg-destructive hover:bg-destructive/90 rounded-xl font-bold">Eliminar permanentemente</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <div className="flex items-center justify-between mb-8 px-2">
                <div>
                    <h3 className="text-xl font-black text-gray-900">Listado de Plantilla</h3>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest mt-0.5">Gestión de datos salariales y contratos</p>
                </div>
                <div className="flex items-center gap-1 bg-gray-100/50 p-1.5 rounded-2xl border border-gray-100 shadow-sm">
                    <Button
                        variant={viewMode === 'grid' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                        className={cn(
                            "rounded-xl h-9 w-9 p-0",
                            viewMode === 'grid' ? "shadow-lg shadow-primary/20" : "text-muted-foreground hover:bg-white"
                        )}
                    >
                        <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'list' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                        className={cn(
                            "rounded-xl h-9 w-9 p-0",
                            viewMode === 'list' ? "shadow-lg shadow-primary/20" : "text-muted-foreground hover:bg-white"
                        )}
                    >
                        <ListIcon className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {employees.length > 0 ? (
                viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {employees.map((employee) => (
                            <Card key={employee.id} className="group relative border-none bg-white rounded-[32px] shadow-lg shadow-gray-200/40 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 overflow-hidden">
                                {/* Decorative line on top */}
                                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

                                <CardContent className="p-8">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="relative">
                                            <Avatar className="h-20 w-20 border-4 border-white shadow-xl transition-transform group-hover:scale-105 duration-300">
                                                <AvatarImage src={(employee as any).avatar} alt={employee.name} />
                                                <AvatarFallback className="bg-primary/5 text-primary text-xl font-black">
                                                    {getInitials(employee.name)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="absolute -bottom-1 -right-1 bg-emerald-500 border-4 border-white h-7 w-7 rounded-full shadow-md flex items-center justify-center">
                                                <Trophy className="h-3 w-3 text-white" />
                                            </div>
                                        </div>

                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="rounded-xl hover:bg-gray-100 -mr-2">
                                                    <MoreVertical className="h-5 w-5 text-gray-400" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-2xl p-2 min-w-[200px]">
                                                <DropdownMenuItem onClick={() => setEmployeeToGeneratePayroll(employee)} className="rounded-xl font-bold gap-2 py-3">
                                                    <FileSignature className="h-4 w-4 text-primary" />
                                                    Generar Nómina
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleViewHistory(employee)} className="rounded-xl font-bold gap-2 py-3">
                                                    <History className="h-4 w-4 text-blue-500" />
                                                    Ver Historial
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="bg-gray-50 my-1" />
                                                <DropdownMenuItem onClick={() => router.push(`/dashboard/finanzas/empleados/${employee.id}`)} className="rounded-xl font-bold gap-2 py-3">
                                                    <Pencil className="h-4 w-4 text-amber-500" />
                                                    Editar Perfil
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setEmployeeToDelete(employee)} className="rounded-xl font-bold gap-2 py-3 text-rose-500 focus:text-rose-500 focus:bg-rose-50">
                                                    <Trash2 className="h-4 w-4" />
                                                    Eliminar
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>

                                    <div className="mb-6">
                                        <h3 className="text-xl font-black text-gray-900 line-clamp-1">{employee.name}</h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <div className="bg-primary/10 p-1 rounded-md">
                                                <Briefcase className="h-3 w-3 text-primary" />
                                            </div>
                                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{employee.position || 'Puesto no asignado'}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-6 border-t border-gray-50">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                                <Wallet className="h-3 w-3" />
                                                Salario Bruto
                                            </span>
                                            <p className="text-sm font-black text-gray-800 tabular-nums">
                                                {employee.salaryType === 'Según Convenio'
                                                    ? 'Convenio'
                                                    : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(employee.grossAnnualSalary)
                                                }
                                            </p>
                                        </div>
                                        <div className="flex flex-col gap-1 items-end">
                                            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Estado</span>
                                            <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-none font-bold text-[10px] uppercase rounded-lg h-5">
                                                Activo
                                            </Badge>
                                        </div>
                                    </div>

                                    <div className="flex gap-3 mt-6">
                                        <Button
                                            onClick={() => setEmployeeToGeneratePayroll(employee)}
                                            variant="outline"
                                            className="flex-1 rounded-2xl border-gray-100 hover:border-primary hover:bg-primary/5 hover:text-primary font-bold h-11 transition-all group-hover:shadow-lg group-hover:shadow-primary/5"
                                        >
                                            Generar Nómina IA
                                        </Button>
                                        <Button
                                            onClick={() => router.push(`/dashboard/finanzas/empleados/${employee.id}`)}
                                            variant="outline"
                                            className="flex-1 rounded-2xl border-gray-100 hover:border-amber-500 hover:bg-amber-500/5 hover:text-amber-500 font-bold h-11 transition-all group-hover:shadow-lg group-hover:shadow-amber-500/5"
                                        >
                                            Editar Perfil
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card className="border-none shadow-xl bg-white rounded-[32px] overflow-hidden">
                        <Table>
                            <TableHeader className="bg-gray-50/50">
                                <TableRow className="hover:bg-transparent border-gray-100">
                                    <TableHead className="text-[10px] font-black uppercase tracking-widest py-5 pl-8">Empleado</TableHead>
                                    <TableHead className="text-[10px] font-black uppercase tracking-widest py-5">Puesto</TableHead>
                                    <TableHead className="text-[10px] font-black uppercase tracking-widest py-5">Salario Bruto</TableHead>
                                    <TableHead className="text-[10px] font-black uppercase tracking-widest py-5">Estado</TableHead>
                                    <TableHead className="text-right pr-8 py-5">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {employees.map((employee) => (
                                    <TableRow key={employee.id} className="group hover:bg-gray-50/50 transition-colors border-gray-50">
                                        <TableCell className="py-4 pl-8">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-10 w-10 border-2 border-white shadow-sm ring-1 ring-gray-100">
                                                    <AvatarImage src={(employee as any).avatar} alt={employee.name} />
                                                    <AvatarFallback className="bg-primary/5 text-primary text-xs font-black">
                                                        {getInitials(employee.name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="text-sm font-black text-gray-900 leading-none">{employee.name}</p>
                                                    <p className="text-[10px] text-muted-foreground font-medium mt-1 uppercase tracking-tighter">ID: {employee.id.slice(0, 8)}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="bg-primary/5 p-1 rounded-md">
                                                    <Briefcase className="h-3 w-3 text-primary" />
                                                </div>
                                                <span className="text-xs font-bold text-gray-700">{employee.position || 'No asignado'}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="text-xs font-black text-gray-800">
                                                    {employee.salaryType === 'Según Convenio'
                                                        ? 'Según Convenio'
                                                        : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(employee.grossAnnualSalary)
                                                    }
                                                </span>
                                                <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">Anual s/c</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-none font-bold text-[9px] uppercase rounded-lg h-5">
                                                Activo
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right pr-8">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    onClick={() => setEmployeeToGeneratePayroll(employee)}
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-9 px-3 rounded-xl font-bold gap-1.5 hover:bg-primary/10 hover:text-primary transition-all"
                                                >
                                                    <FileSignature className="h-4 w-4" />
                                                    <span className="hidden xl:inline">Nómina IA</span>
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="rounded-xl hover:bg-gray-100">
                                                            <MoreVertical className="h-5 w-5 text-gray-400" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-2xl p-2 min-w-[200px]">
                                                        <DropdownMenuItem onClick={() => handleViewHistory(employee)} className="rounded-xl font-bold gap-2 py-3">
                                                            <History className="h-4 w-4 text-blue-500" />
                                                            Ver Historial
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator className="bg-gray-50 my-1" />
                                                        <DropdownMenuItem onClick={() => router.push(`/dashboard/finanzas/empleados/${employee.id}`)} className="rounded-xl font-bold gap-2 py-3">
                                                            <Pencil className="h-4 w-4 text-amber-500" />
                                                            Editar Perfil
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => setEmployeeToDelete(employee)} className="rounded-xl font-bold gap-2 py-3 text-rose-500 focus:text-rose-500 focus:bg-rose-50">
                                                            <Trash2 className="h-4 w-4" />
                                                            Eliminar
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                )
            ) : (
                <div className="py-20 bg-gray-50/50 rounded-[40px] border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-center px-12">
                    <div className="bg-white p-6 rounded-full shadow-lg mb-6">
                        <User className="h-12 w-12 text-gray-300" />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 mb-2">Tu plantilla está vacía</h3>
                    <p className="text-muted-foreground font-medium max-w-sm">
                        Comienza añadiendo un empleado para gestionar sus nóminas, fichajes y ausencias desde un solo lugar.
                    </p>
                </div>
            )}
        </>
    );
}
