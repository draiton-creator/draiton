
'use client';

import { useState, useContext, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle, Users, Sparkles } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { AddEmployeeModal } from './nominas/add-employee-modal';
import { ListadoEmpleadosTab } from './empleados/listado-empleados-tab';
import { AuthContext } from '@/context/auth-context';
import type { Employee } from './empleados/types';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';

export function NominasTab() {
    const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
    const { user, isEmpresa } = useContext(AuthContext);
    const { toast } = useToast();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);

    const employeeLimit = 5;
    const canAddEmployee = isEmpresa ? employees.length < employeeLimit : user?.role === 'admin';

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        setLoading(true);
        const q = query(collection(db, 'employees'), where('ownerId', '==', user.uid));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedEmployees = snapshot.docs.map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    ...data,
                } as Employee;
            });
            setEmployees(fetchedEmployees);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching employees:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los empleados.' });
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, toast]);

    return (
        <>
            <AddEmployeeModal
                isOpen={isAddEmployeeModalOpen}
                onClose={() => setIsAddEmployeeModalOpen(false)}
                onEmployeeAdded={() => { /* Could trigger a refetch if needed */ }}
            />
            <div className="space-y-8">
                <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-xl shadow-gray-200/50 relative overflow-hidden">
                    {/* Elementos decorativos de fondo */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32" />
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl -ml-24 -mb-24" />

                    <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div className="flex items-start gap-6">
                            <div className="bg-primary/10 p-4 rounded-3xl">
                                <Users className="h-8 w-8 text-primary" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <h2 className="text-3xl font-black tracking-tight text-gray-900">Gestión de Talento</h2>
                                    <div className="bg-amber-100/50 text-amber-700 p-1 rounded-lg">
                                        <Sparkles className="h-4 w-4" />
                                    </div>
                                </div>
                                <p className="text-muted-foreground font-medium max-w-md">
                                    Administra tu plantilla y genera nóminas inteligentes optimizadas por IA en segundos.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 min-w-[280px]">
                            <Button
                                onClick={() => setIsAddEmployeeModalOpen(true)}
                                disabled={!canAddEmployee}
                                className="h-12 px-6 rounded-2xl shadow-lg shadow-primary/20 hover:scale-[1.02] transition-all font-bold gap-2"
                            >
                                <PlusCircle className="h-5 w-5" />
                                Añadir Nuevo Talento
                            </Button>

                            {isEmpresa && (
                                <div className="space-y-2 px-1">
                                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-muted-foreground">
                                        <span>Cupo de Plantilla</span>
                                        <span className={cn(
                                            employees.length >= employeeLimit ? "text-rose-500" : "text-primary"
                                        )}>
                                            {employees.length} / {employeeLimit}
                                        </span>
                                    </div>
                                    <Progress
                                        value={(employees.length / employeeLimit) * 100}
                                        className="h-1.5 rounded-full bg-gray-100"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <ListadoEmpleadosTab
                        employees={employees}
                        loading={loading}
                    />
                </div>
            </div>
        </>
    )
}
