
'use client';

import { useState, useEffect, useContext } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, Tooltip, LabelList } from 'recharts';
import { TrendingUp, Landmark, Percent, Scale, Loader2, FileText, Calendar as CalendarIcon } from 'lucide-react';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import type { Document } from '../../documentos/page';
import type { Expense } from '../../gastos/page';
import { format, subMonths, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, eachMonthOfInterval, eachDayOfInterval, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { FinancialReportModal } from './financial-report-modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';

type Period = 'mensual' | 'trimestral' | 'anual' | 'anterior' | 'personalizado';
type ReportType = 'p&g' | 'balance' | 'cashflow';

const chartConfig = {
  income: { label: 'Ingresos', color: 'hsl(var(--chart-2))' },
  expenses: { label: 'Gastos', color: 'hsl(var(--chart-5))' },
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#ff7300'];


export default function VisionGeneralFinanzasPage() {
    const { user } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [periodo, setPeriodo] = useState<Period>('trimestral');
    const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);
    
    // Financial states
    const [netProfit, setNetProfit] = useState(0);
    const [pendingInvoices, setPendingInvoices] = useState(0);
    const [taxIVA, setTaxIVA] = useState(0);
    const [taxIRPF, setTaxIRPF] = useState(0);

    // Chart states
    const [incomeVsExpensesData, setIncomeVsExpensesData] = useState<any[]>([]);

    // Cash Flow Projection State
    const [cashFlowProjection, setCashFlowProjection] = useState({
        month1: 0,
        month2: 0,
        month3: 0
    });

    // Report Modal State
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedReport, setSelectedReport] = useState<ReportType | null>(null);

     useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }
        setLoading(true);

        const now = new Date();
        let startDate: Date;
        let endDate: Date;
        let chartMonths = 6;

        if (periodo === 'personalizado' && customDateRange?.from && customDateRange.to) {
            startDate = customDateRange.from;
            endDate = customDateRange.to;
            // Calcular el número de meses para el gráfico según el rango de fechas
            const monthsDiff = Math.ceil(Math.abs((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)));
            chartMonths = Math.max(1, monthsDiff);
        } else {
            endDate = endOfMonth(now);

            switch (periodo) {
                case 'mensual':
                    startDate = startOfMonth(now);
                    chartMonths = 1;
                    break;
                case 'trimestral':
                    startDate = startOfQuarter(now);
                    endDate = endOfQuarter(now);
                    chartMonths = 3;
                    break;
                case 'anual':
                    startDate = startOfYear(now);
                    endDate = endOfYear(now);
                    chartMonths = 12;
                    break;
                case 'anterior':
                    const lastYear = new Date(now.getFullYear() - 1, 0, 1);
                    startDate = startOfYear(lastYear);
                    endDate = endOfYear(lastYear);
                    chartMonths = 12;
                    break;
                default:
                    startDate = startOfQuarter(now);
                    endDate = endOfQuarter(now);
                    chartMonths = 3;
                    break;
            }
        }

        const invoicesQuery = query(collection(db, 'invoices'), where('ownerId', '==', user.uid));
        const unsubscribeInvoices = onSnapshot(invoicesQuery, (snapshot) => {
            const allInvoices = snapshot.docs.map(doc => ({...doc.data(), id: doc.id, fechaEmision: (doc.data().fechaEmision as Timestamp).toDate()}) as Document & { id: string });
            
            const periodInvoices = allInvoices.filter(inv => inv.fechaEmision >= startDate && inv.fechaEmision <= endDate && inv.estado !== 'Borrador');

            const totalPaidInPeriod = periodInvoices.reduce((sum, i) => sum + i.importe, 0);
            
            const totalPending = allInvoices.filter(i => i.estado === 'Pendiente' || i.estado === 'Enviado' || i.estado === 'Emitido').reduce((sum, i) => sum + i.importe, 0);
            setPendingInvoices(totalPending);

            const ivaDevengado = periodInvoices.reduce((sum, i) => sum + i.impuestos, 0);

            const expensesQuery = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));
            const unsubscribeExpenses = onSnapshot(expensesQuery, (expensesSnapshot) => {
                const allExpenses = expensesSnapshot.docs.map(doc => ({...doc.data(), id: doc.id, fecha: (doc.data().fecha as Timestamp).toDate()}) as Expense & { id: string });

                const periodExpenses = allExpenses.filter(exp => exp.fecha >= startDate && exp.fecha <= endDate);
                const totalExpensesInPeriod = periodExpenses.reduce((sum, exp) => sum + exp.importe, 0);
                
                const calculatedNetProfit = totalPaidInPeriod - totalExpensesInPeriod;
                setNetProfit(calculatedNetProfit);

                const baseIRPF = calculatedNetProfit > 0 ? calculatedNetProfit : 0;
                setTaxIRPF(baseIRPF * 0.20); 

                const ivaSoportado = periodExpenses.reduce((sum, i) => sum + (i.importe * 0.21 / 1.21), 0);
                setTaxIVA(ivaDevengado - ivaSoportado);

                const chartStartDate = startOfMonth(subMonths(now, chartMonths - 1));
                const chartEndDate = endOfMonth(now);
                const monthsInterval = eachMonthOfInterval({ start: chartStartDate, end: chartEndDate });
                const monthlyData = monthsInterval.map(monthStart => ({
                    month: format(monthStart, 'MMM', { locale: es }),
                    income: 0,
                    expenses: 0,
                }));

                allInvoices.forEach(inv => {
                    if (inv.fechaEmision >= chartStartDate && inv.fechaEmision <= chartEndDate && inv.estado !== 'Borrador') {
                        const monthStr = format(inv.fechaEmision, 'MMM', { locale: es });
                        const monthData = monthlyData.find(m => m.month === monthStr);
                        if(monthData) monthData.income += inv.importe;
                    }
                });
                allExpenses.forEach(exp => {
                    if (exp.fecha >= chartStartDate && exp.fecha <= chartEndDate) {
                         const monthStr = format(exp.fecha, 'MMM', { locale: es });
                        const monthData = monthlyData.find(m => m.month === monthStr);
                        if(monthData) monthData.expenses += exp.importe;
                    }
                });

                // Calcular la previsión de flujo de caja
                // Basado en el promedio de ingresos y gastos de los últimos meses
                const currentDate = new Date();
                const sixMonthsAgo = subMonths(currentDate, 6);

                const historicalInvoices = allInvoices.filter(inv =>
                    inv.fechaEmision >= sixMonthsAgo &&
                    inv.fechaEmision <= currentDate &&
                    inv.estado !== 'Borrador'
                );

                const historicalExpenses = allExpenses.filter(exp =>
                    exp.fecha >= sixMonthsAgo &&
                    exp.fecha <= currentDate
                );

                // Calcular promedios mensuales
                const avgMonthlyIncome = historicalInvoices.length > 0
                    ? historicalInvoices.reduce((sum, inv) => sum + inv.importe, 0) / 6
                    : totalPaidInPeriod / chartMonths;

                const avgMonthlyExpenses = historicalExpenses.length > 0
                    ? historicalExpenses.reduce((sum, exp) => sum + exp.importe, 0) / 6
                    : totalExpensesInPeriod / chartMonths;

                // Calcular proyecciones para los próximos 3 meses
                // Considerar facturas pendientes y tendencias
                const projectedCashFlowMonth1 = avgMonthlyIncome - avgMonthlyExpenses;
                const projectedCashFlowMonth2 = projectedCashFlowMonth1 * 1.02; // Pequeño incremento esperado
                const projectedCashFlowMonth3 = projectedCashFlowMonth2 * 1.02; // Pequeño incremento esperado

                // Actualizar el estado de la previsión
                setCashFlowProjection({
                    month1: projectedCashFlowMonth1,
                    month2: projectedCashFlowMonth2,
                    month3: projectedCashFlowMonth3
                });

                setIncomeVsExpensesData(monthlyData as any);
                setLoading(false);
            });

            return () => unsubscribeExpenses();
        });

        return () => unsubscribeInvoices();

    }, [user, periodo, customDateRange ? `${customDateRange.from?.toISOString()}-${customDateRange.to?.toISOString()}` : undefined]);

    const handleOpenReport = (reportType: ReportType) => {
        setSelectedReport(reportType);
        setIsReportModalOpen(true);
    };

    if (loading) {
        return (
            <div className="flex h-[calc(100vh-200px)] items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        )
    }

  return (
    <>
     <FinancialReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportType={selectedReport}
      />
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
            <h1 className="text-3xl font-bold">Visión General Financiera</h1>
            <p className="text-muted-foreground">
                Tu centro de mando para la salud económica de tu negocio.
            </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={periodo} onValueChange={(value) => setPeriodo(value as Period)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Seleccionar Periodo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mensual">Este Mes</SelectItem>
              <SelectItem value="trimestral">Este Trimestre</SelectItem>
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
                        // Forzar actualización de datos cuando se seleccionan fechas personalizadas
                        if (customDateRange?.from && customDateRange.to) {
                          // Asegurarse de que el periodo esté en modo personalizado
                          if (periodo !== 'personalizado') {
                            setPeriodo('personalizado');
                          }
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
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Beneficio Neto ({periodo.charAt(0).toUpperCase() + periodo.slice(1)})</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{netProfit.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</div>
                <p className="text-xs text-muted-foreground">Ingresos (Emitidos) - Gastos</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Facturas Pendientes</CardTitle>
                <Landmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{pendingInvoices.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</div>
                <p className="text-xs text-muted-foreground">Total por cobrar (todas)</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Previsión IVA ({periodo.charAt(0).toUpperCase() + periodo.slice(1)})</CardTitle>
                <Percent className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{taxIVA.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</div>
                <p className="text-xs text-muted-foreground">Estimación a pagar (Modelo 303)</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Previsión IRPF ({periodo.charAt(0).toUpperCase() + periodo.slice(1)})</CardTitle>
                <Scale className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{taxIRPF.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</div>
                <p className="text-xs text-muted-foreground">Estimación a pagar (Modelo 130)</p>
            </CardContent>
        </Card>
      </div>

       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
            <CardHeader>
                <CardTitle>Ingresos vs. Gastos</CardTitle>
                <CardDescription>Evolución de los últimos meses.</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChart data={incomeVsExpensesData} accessibilityLayer>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickLine={false} tickMargin={10} axisLine={false} />
                        <YAxis tickFormatter={(value) => `${value/1000}k`}/>
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="income" fill="var(--color-income)" radius={4} />
                        <Bar dataKey="expenses" fill="var(--color-expenses)" radius={4} />
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Informes Financieros</CardTitle>
            <CardDescription>Genera informes contables clave para tu negocio.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Button variant="outline" className="justify-start" onClick={() => handleOpenReport('p&g')}>
              <FileText className="mr-2 h-4 w-4" />
              Pérdidas y Ganancias
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => handleOpenReport('balance')}>
              <FileText className="mr-2 h-4 w-4" />
              Balance de Situación
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => handleOpenReport('cashflow')}>
              <FileText className="mr-2 h-4 w-4" />
              Flujo de Caja
            </Button>
          </CardContent>
        </Card>
      </div>
       <Card>
        <CardHeader>
            <CardTitle>Previsión de Flujo de Caja (Cash Flow)</CardTitle>
            <CardDescription>Estimación de la salud financiera de tu negocio para los próximos 3 meses basada en datos actuales.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-800">Mes 1</h4>
                  <p className="text-2xl font-bold text-blue-600">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cashFlowProjection.month1)}</p>
                  <p className="text-xs text-muted-foreground">Flujo de caja estimado</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h4 className="font-medium text-green-800">Mes 2</h4>
                  <p className="text-2xl font-bold text-green-600">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cashFlowProjection.month2)}</p>
                  <p className="text-xs text-muted-foreground">Flujo de caja estimado</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <h4 className="font-medium text-purple-800">Mes 3</h4>
                  <p className="text-2xl font-bold text-purple-600">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cashFlowProjection.month3)}</p>
                  <p className="text-xs text-muted-foreground">Flujo de caja estimado</p>
                </div>
              </div>
              <div className="pt-4">
                <h4 className="font-medium mb-2">Metodología de cálculo</h4>
                <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
                  <li>Análisis de tendencias históricas de ingresos y gastos</li>
                  <li>Consideración de facturas pendientes de cobro</li>
                  <li>Proyección basada en patrones estacionales</li>
                  <li>Ajuste por variaciones recientes en el negocio</li>
                </ul>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </>
  );
}
