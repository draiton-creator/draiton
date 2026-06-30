
'use client';

import {
    Activity,
    ArrowRight,
    Briefcase,
    FileText,
    Landmark,
    Plus,
    TrendingUp,
    UserPlus,
    Loader2,
    Sparkles,
    Calendar as CalendarIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    CardFooter
} from '@/components/ui/card';
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from '@/components/ui/avatar';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import Link from 'next/link';
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '@/context/auth-context';
import { collection, query, where, getDocs, orderBy, limit, Timestamp, type DocumentData, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { updateUserRoleFromPendingPlan } from '@/lib/user-role-helper';
import type { Document } from './documentos/page';
import type { Expense } from './gastos/page';
import type { Contact } from './contactos/page';
import type { Project, ProjectStatus } from './proyectos/page';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, subDays, getMonth, getYear, eachDayOfInterval, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { AiAssistantChat } from './ai-assistant-chat';
import type { Task } from './tareas/types';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';
import { ScrollArea } from '@/components/ui/scroll-area';
import { EmployeeDashboard } from './employee/employee-dashboard';

type ActivityItem = {
    id: string;
    type: 'Gasto' | 'Ingreso' | 'Contacto' | 'Proyecto' | 'Tarea';
    text: string;
    date: Date;
    time: string;
};

type Period = 'mensual' | 'trimestral' | 'semestral' | 'anual' | 'anterior' | 'personalizado';

const initialFinancialChartData = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(new Date(), 5 - i);
    return { month: format(d, 'MMM', { locale: es }), income: 0, expenses: 0 };
});


export default function DashboardPage() {
    const { user, isEmployee } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [periodo, setPeriodo] = useState<Period>('semestral');
    const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);

    // Financial states
    const [income, setIncome] = useState(0);
    const [expenses, setExpenses] = useState(0);
    const [financialChartData, setFinancialChartData] = useState(initialFinancialChartData);

    // Other states
    const [activeProjects, setActiveProjects] = useState(0);
    const [pendingTasks, setPendingTasks] = useState(0);
    const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);

    useEffect(() => {
        if (!user || !db || isEmployee) {
            setLoading(false);
            return;
        }

        const fetchData = async () => {
            setLoading(true);

            try {
                // Check if user has a pending plan and update their role if needed
                const userDocRef = doc(db, 'users', user.uid);
                const userDoc = await getDoc(userDocRef);

                if (userDoc.exists()) {
                    const userData = userDoc.data();

                    // CHECK: Si venimos de un pago exitoso (param url) y el usuario sigue siendo 'free', forzamos validación
                    const urlParams = new URLSearchParams(window.location.search);
                    const paymentSuccess = urlParams.get('payment_success') === 'true';

                    if (paymentSuccess && (!userData.subscriptionStatus || userData.role === 'free' || !userData.stripeCustomerId)) {
                        console.log("Detectado retorno de pago. Sincronizando suscripción...", { role: userData.role, hasSubStatus: !!userData.subscriptionStatus, hasCustomerId: !!userData.stripeCustomerId });
                        try {
                            const idToken = await user.getIdToken();
                            const res = await fetch('/api/sync-subscription', {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${idToken}`
                                }
                            });

                            const data = await res.json();
                            if (res.ok && data.success) {
                                console.log("Sincronización exitosa:", data);
                                // Recargar para obtener el nuevo rol actualizado
                                window.location.href = '/dashboard';
                                return; // Stop execution to reload
                            } else {
                                console.warn("La sincronización no devolvió éxito:", data);
                            }
                        } catch (err) {
                            console.error("Error llamando a sync-subscription:", err);
                        }
                    }

                    if (userData.planPending) {
                        console.log(`Usuario ${user.uid} tiene plan pendiente: ${userData.planPending}. Actualizando rol...`);
                        await updateUserRoleFromPendingPlan(user.uid);
                    }
                }

                // Determine date range based on selected period
                const now = new Date();
                let startDate: Date;
                let endDate: Date;

                if (periodo === 'personalizado' && customDateRange?.from && customDateRange.to) {
                    startDate = customDateRange.from;
                    endDate = customDateRange.to;
                } else {
                    endDate = endOfMonth(now);

                    switch (periodo) {
                        case 'mensual':
                            startDate = startOfMonth(now);
                            break;
                        case 'trimestral':
                            startDate = startOfQuarter(now);
                            endDate = endOfQuarter(now);
                            break;
                        case 'anual':
                            startDate = startOfYear(now);
                            endDate = endOfYear(now);
                            break;
                        case 'anterior':
                            const lastYear = new Date(now.getFullYear() - 1, 0, 1);
                            startDate = startOfYear(lastYear);
                            endDate = endOfYear(lastYear);
                            break;
                        case 'semestral':
                        default:
                            startDate = startOfMonth(subMonths(now, 5));
                            break;
                    }
                }

                // Fetch Invoices - CORREGIDO: Ahora incluye todas las facturas que no son borradores.
                const invoicesQuery = query(collection(db, 'invoices'), where('ownerId', '==', user.uid));
                const invoicesSnapshot = await getDocs(invoicesQuery);
                const allInvoices = invoicesSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, fechaEmision: (doc.data().fechaEmision as Timestamp).toDate() }) as Document & { id: string });

                const periodInvoices = allInvoices.filter(doc =>
                    doc.fechaEmision >= startDate &&
                    doc.fechaEmision <= endDate &&
                    doc.estado !== 'Borrador'
                );

                const totalIncome = periodInvoices.reduce((acc, doc) => acc + doc.importe, 0);
                setIncome(totalIncome);

                // Fetch Expenses
                const expensesQuery = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));
                const expensesSnapshot = await getDocs(expensesQuery);
                const allExpenses = expensesSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, fecha: (doc.data().fecha as Timestamp).toDate() }) as Expense & { id: string });
                const periodExpenses = allExpenses.filter(doc => doc.fecha >= startDate && doc.fecha <= endDate);
                const totalExpenses = periodExpenses.reduce((acc, doc) => acc + doc.importe, 0);
                setExpenses(totalExpenses);

                // Process chart data
                let chartDataTemplate: { month: string, income: number, expenses: number }[];
                if (periodo === 'personalizado' && customDateRange?.from && customDateRange.to) {
                    // For custom date range, show daily data if range is less than 2 months, otherwise monthly
                    const daysDiff = Math.ceil(Math.abs((customDateRange.to.getTime() - customDateRange.from.getTime()) / (1000 * 3600 * 24)));

                    if (daysDiff <= 60) { // Less than 2 months - show daily data
                        const dates = eachDayOfInterval({ start: customDateRange.from, end: customDateRange.to });
                        chartDataTemplate = dates.map(date => ({
                            month: format(date, 'dd/MM', { locale: es }),
                            income: 0,
                            expenses: 0,
                        }));
                    } else { // More than 2 months - show monthly data
                        const startMonth = new Date(customDateRange.from.getFullYear(), customDateRange.from.getMonth(), 1);
                        const endMonth = new Date(customDateRange.to.getFullYear(), customDateRange.to.getMonth(), 1);

                        const months = [];
                        let currentMonth = startMonth;
                        while (currentMonth <= endMonth) {
                            months.push(new Date(currentMonth));
                            currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
                        }

                        chartDataTemplate = months.map(date => ({
                            month: format(date, 'MMM', { locale: es }),
                            income: 0,
                            expenses: 0,
                        }));
                    }
                } else if (periodo === 'anual' || periodo === 'anterior') {
                    const year = periodo === 'anual' ? now.getFullYear() : now.getFullYear() - 1;
                    chartDataTemplate = Array.from({ length: 12 }, (_, i) => ({
                        month: format(new Date(year, i, 1), 'MMM', { locale: es }),
                        income: 0,
                        expenses: 0,
                    }));
                } else { // mensual, trimestral, semestral
                    const monthsToDisplay = periodo === 'mensual' ? 1 : (periodo === 'trimestral' ? 3 : 6);
                    chartDataTemplate = Array.from({ length: monthsToDisplay }, (_, i) => ({
                        month: format(subMonths(now, monthsToDisplay - 1 - i), 'MMM', { locale: es }),
                        income: 0,
                        expenses: 0,
                    }));
                }

                const processFinancialData = (items: (Document | Expense)[], type: 'income' | 'expenses') => {
                    items.forEach(item => {
                        const itemDate = 'fechaEmision' in item ? item.fechaEmision : item.fecha;

                        if (periodo === 'personalizado' && customDateRange?.from && customDateRange.to) {
                            // For custom date range, we need to handle differently based on the view type
                            const daysDiff = Math.ceil(Math.abs((customDateRange.to.getTime() - customDateRange.from.getTime()) / (1000 * 3600 * 24)));

                            if (daysDiff <= 60) { // Daily view
                                const dayStr = format(itemDate, 'dd/MM', { locale: es });
                                const chartIndex = chartDataTemplate.findIndex(d => d.month === dayStr);
                                if (chartIndex !== -1) {
                                    chartDataTemplate[chartIndex][type] += item.importe || (item as Expense).importe;
                                }
                            } else { // Monthly view
                                const monthStr = format(itemDate, 'MMM', { locale: es }).toLowerCase();
                                const chartIndex = chartDataTemplate.findIndex(d => d.month.toLowerCase() === monthStr);
                                if (chartIndex !== -1) {
                                    chartDataTemplate[chartIndex][type] += item.importe || (item as Expense).importe;
                                }
                            }
                        } else {
                            // Original logic for predefined periods
                            const monthStr = format(itemDate, 'MMM', { locale: es }).toLowerCase();
                            const chartIndex = chartDataTemplate.findIndex(d => d.month.toLowerCase() === monthStr);
                            if (chartIndex !== -1) {
                                chartDataTemplate[chartIndex][type] += item.importe || (item as Expense).importe;
                            }
                        }
                    });
                };

                processFinancialData(periodInvoices, 'income');
                processFinancialData(periodExpenses, 'expenses');


                setFinancialChartData(chartDataTemplate as any);

                // Fetch Projects
                const projectsQuery = query(collection(db, 'projects'), where('ownerId', '==', user.uid), where('status', 'in', ['En Progreso', 'Planificación']));
                const projectsSnapshot = await getDocs(projectsQuery);
                setActiveProjects(projectsSnapshot.size);

                // Fetch Pending Tasks
                const tasksQuery = query(collection(db, 'tasks'), where('ownerId', '==', user.uid), where('isCompleted', '==', false));
                const tasksSnapshot = await getDocs(tasksQuery);
                setPendingTasks(tasksSnapshot.size);

                // --- START RECENT ACTIVITIES ---
                const processSnapshot = (
                    snapshot: any,
                    type: ActivityItem['type'],
                    textFieldFn: (data: DocumentData) => string,
                    dateField: string
                ) => {
                    return snapshot.docs.map((doc: any) => {
                        const data = doc.data();
                        return {
                            id: doc.id,
                            type: type,
                            text: textFieldFn(data),
                            date: data[dateField], // Keep as Timestamp
                        };
                    });
                };

                // Queries with limit but no orderBy
                const [invoicesSnap, expensesSnap, projectsSnap, tasksSnap, contactsSnap] = await Promise.all([
                    getDocs(query(collection(db, 'invoices'), where('ownerId', '==', user.uid), limit(5))),
                    getDocs(query(collection(db, 'expenses'), where('ownerId', '==', user.uid), limit(5))),
                    getDocs(query(collection(db, 'projects'), where('ownerId', '==', user.uid), limit(5))),
                    getDocs(query(collection(db, 'tasks'), where('ownerId', '==', user.uid), limit(5))),
                    getDocs(query(collection(db, 'contacts'), where('ownerId', '==', user.uid), limit(5))),
                ]);

                const activities = [
                    ...processSnapshot(invoicesSnap, 'Ingreso', data => `Factura #${data.numero} para ${data.cliente}`, 'fechaEmision'),
                    ...processSnapshot(expensesSnap, 'Gasto', data => `Gasto de ${data.proveedor} (${data.categoria})`, 'fecha'),
                    ...processSnapshot(projectsSnap, 'Proyecto', data => `Nuevo proyecto: ${data.name}`, 'createdAt'),
                    ...processSnapshot(tasksSnap, 'Tarea', data => `Nueva tarea: ${data.title}`, 'createdAt'),
                    ...processSnapshot(contactsSnap, 'Contacto', data => `Nuevo contacto: ${data.name}`, 'createdAt'),
                ];

                const sortedActivities = activities
                    .filter(act => act.date instanceof Timestamp)
                    .sort((a, b) => b.date.toMillis() - a.date.toMillis())
                    .slice(0, 10)
                    .map(act => ({
                        ...act,
                        date: act.date.toDate(),
                        time: format(act.date.toDate(), 'dd MMM', { locale: es })
                    }));

                setRecentActivities(sortedActivities);
                // --- END RECENT ACTIVITIES ---

            } catch (error) {
                console.error("Error fetching dashboard data: ", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user, periodo, customDateRange?.from?.toISOString(), customDateRange?.to?.toISOString(), isEmployee]);

    if (isEmployee) {
        return <EmployeeDashboard />;
    }

    const netProfit = income - expenses;
    const formatCurrency = (amount: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount);

    return (
        <div className="space-y-6">
            <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                    Bienvenido, {user?.displayName?.split(' ')[0] || 'Usuario'}
                </h1>
                <p className="text-muted-foreground">
                    Aquí tienes un resumen de tu negocio de hoy.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <main className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Visión Financiera</CardTitle>
                            <div className="flex items-center gap-2">
                                <Select value={periodo} onValueChange={(value) => setPeriodo(value as Period)}>
                                    <SelectTrigger className="w-[220px]">
                                        <SelectValue placeholder="Seleccionar periodo" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="mensual">Este Mes</SelectItem>
                                        <SelectItem value="trimestral">Este Trimestre</SelectItem>
                                        <SelectItem value="semestral">Últimos 6 meses</SelectItem>
                                        <SelectItem value="anual">Este Año</SelectItem>
                                        <SelectItem value="anterior">Año Pasado</SelectItem>
                                        <SelectItem value="personalizado">Personalizado</SelectItem>
                                    </SelectContent>
                                </Select>
                                {periodo === 'personalizado' && (
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="w-[280px] justify-start text-left font-normal">
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {customDateRange?.from ? (
                                                    customDateRange.to ? (
                                                        <>
                                                            {format(customDateRange.from, "dd MMM yyyy", { locale: es })} - {format(customDateRange.to, "dd MMM yyyy", { locale: es })}
                                                        </>
                                                    ) : (
                                                        format(customDateRange.from, "dd MMM yyyy", { locale: es })
                                                    )
                                                ) : (
                                                    <span>Selecciona un rango</span>
                                                )}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="end">
                                            <div className="p-3">
                                                <Calendar
                                                    initialFocus
                                                    mode="range"
                                                    defaultMonth={customDateRange?.from}
                                                    selected={customDateRange}
                                                    onSelect={setCustomDateRange}
                                                    numberOfMonths={2}
                                                    locale={es}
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
                                                />
                                                <div className="p-3 border-t">
                                                    <Button
                                                        variant="outline"
                                                        className="w-full"
                                                        onClick={() => {
                                                            // Forzar actualización de datos cuando se selecciona un rango personalizado
                                                            if (customDateRange?.from && customDateRange.to) {
                                                                // Actualizar el periodo a personalizado si no lo está ya
                                                                if (periodo !== 'personalizado') {
                                                                    setPeriodo('personalizado');
                                                                }
                                                                // El efecto ya se encargará de actualizar los datos
                                                            }
                                                        }}
                                                    >
                                                        Aplicar Fechas
                                                    </Button>
                                                </div>
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {loading ? (
                                <div className="flex justify-center items-center h-[280px]">
                                    <Loader2 className="h-8 w-8 animate-spin" />
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="p-4 bg-secondary rounded-lg">
                                            <p className="text-sm text-muted-foreground">Ingresos Totales</p>
                                            <p className="text-2xl font-bold text-green-500 dark:text-green-400">{formatCurrency(income)}</p>
                                        </div>
                                        <div className="p-4 bg-secondary rounded-lg">
                                            <p className="text-sm text-muted-foreground">Gastos Totales</p>
                                            <p className="text-2xl font-bold text-red-500 dark:text-red-400">{formatCurrency(expenses)}</p>
                                        </div>
                                        <div className="p-4 bg-secondary rounded-lg">
                                            <p className="text-sm text-muted-foreground">Beneficio Neto</p>
                                            <p className="text-2xl font-bold">{formatCurrency(netProfit)}</p>
                                        </div>
                                    </div>
                                    <div className="h-[200px] w-full">
                                        <ChartContainer config={{
                                            income: { label: 'Ingresos', color: 'hsl(var(--chart-2))' },
                                            expenses: { label: 'Gastos', color: 'hsl(var(--chart-5))' },
                                        }} className="h-full w-full">
                                            <BarChart data={financialChartData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                                                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border) / 0.5)" />
                                                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                                                <YAxis tickLine={false} axisLine={false} width={80} tickFormatter={(value) => formatCurrency(value)} />
                                                <ChartTooltip content={<ChartTooltipContent />} />
                                                <Bar dataKey="income" fill="var(--color-income)" radius={4} name="Ingresos" />
                                                <Bar dataKey="expenses" fill="var(--color-expenses)" radius={4} name="Gastos" />
                                            </BarChart>
                                        </ChartContainer>
                                    </div>
                                </>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button variant="outline" asChild>
                                <Link href="/dashboard/finanzas/vision-general">
                                    <TrendingUp className="mr-2 h-4 w-4" />
                                    Ver Análisis Completo
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>

                    <Card className="flex flex-col h-[480px]">
                        <AiAssistantChat />
                    </Card>

                </main>
                <aside className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Operaciones</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 gap-4">
                            {loading ? (
                                <div className="col-span-2 flex justify-center items-center h-[88px]">
                                    <Loader2 className="h-6 w-6 animate-spin" />
                                </div>
                            ) : (
                                <>
                                    <Link href="/dashboard/proyectos" className="block p-4 bg-secondary rounded-lg text-center transition-colors hover:bg-muted">
                                        <p className="text-3xl font-bold text-primary">{activeProjects}</p>
                                        <p className="text-sm text-muted-foreground">Proyectos Activos</p>
                                    </Link>
                                    <Link href="/dashboard/tareas" className="block p-4 bg-secondary rounded-lg text-center transition-colors hover:bg-muted">
                                        <p className="text-3xl font-bold text-yellow-500 dark:text-yellow-400">{pendingTasks}</p>
                                        <p className="text-sm text-muted-foreground">Tareas Pendientes</p>
                                    </Link>
                                </>
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Actividad Reciente</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="flex justify-center items-center h-[280px]">
                                    <Loader2 className="h-6 w-6 animate-spin" />
                                </div>
                            ) : (
                                <ScrollArea className="h-[280px]">
                                    <ul className="space-y-4">
                                        {recentActivities.map(item => (
                                            <li key={item.id + item.type} className="text-sm flex justify-between gap-2">
                                                <span className="text-foreground/90 truncate">{item.text}</span>
                                                <span className="text-muted-foreground shrink-0">{item.time}</span>
                                            </li>
                                        ))}
                                        {recentActivities.length === 0 && (
                                            <p className="text-sm text-muted-foreground text-center pt-10">No hay actividad reciente.</p>
                                        )}
                                    </ul>
                                </ScrollArea>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Accesos Rápidos</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 gap-2">
                            <Button variant="outline" asChild><Link href="/dashboard/documentos"><FileText className="mr-2" />Factura</Link></Button>
                            <Button variant="outline" asChild><Link href="/dashboard/proyectos"><Briefcase className="mr-2" />Proyecto</Link></Button>
                            <Button variant="outline" asChild><Link href="/dashboard/contactos"><UserPlus className="mr-2" />Contacto</Link></Button>
                            <Button variant="outline" asChild><Link href="/dashboard/gastos"><Landmark className="mr-2" />Gasto</Link></Button>
                        </CardContent>
                    </Card>
                </aside>
            </div>
        </div>
    );
}
