'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, DollarSign, Wallet, PiggyBank, Calendar as CalendarIcon, Filter } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Area, AreaChart } from 'recharts';
import { cn } from '@/lib/utils';
import { PeriodValue } from '../impuestos-tab';
import { useState, useMemo } from 'react';
import { BarChart3 } from 'lucide-react';

import { Expense } from '../../gastos/page';
import type { Document } from '@/app/dashboard/documentos/page';
import { TaxAuditorWidget } from './tax-auditor-widget';

interface TaxSummaryViewProps {
    taxIVA: number;
    taxIRPF: number;
    totalTaxes: number;
    netProfit: number;
    loading: boolean;
    selectedYear: string;
    selectedPeriod: PeriodValue;
    onYearChange: (val: string) => void;
    onPeriodChange: (val: PeriodValue) => void;
    expenses: Expense[];
    invoices: Document[]; // Ahora recibimos las facturas para la gráfica
}

export function TaxSummaryView({
    taxIVA, taxIRPF, totalTaxes, netProfit, loading,
    selectedYear, selectedPeriod, onYearChange, onPeriodChange,
    expenses, invoices
}: TaxSummaryViewProps) {
    const [chartType, setChartType] = useState<'area' | 'bar'>('area');

    // Generación dinámica de datos para la gráfica
    const chartData = useMemo(() => {
        const yearInt = parseInt(selectedYear);
        let months: { name: string, monthIndex: number }[] = [];

        if (selectedPeriod === 'Anual') {
            months = [
                { name: 'Ene', monthIndex: 0 }, { name: 'Feb', monthIndex: 1 }, { name: 'Mar', monthIndex: 2 },
                { name: 'Abr', monthIndex: 3 }, { name: 'May', monthIndex: 4 }, { name: 'Jun', monthIndex: 5 },
                { name: 'Jul', monthIndex: 6 }, { name: 'Ago', monthIndex: 7 }, { name: 'Sep', monthIndex: 8 },
                { name: 'Oct', monthIndex: 9 }, { name: 'Nov', monthIndex: 10 }, { name: 'Dic', monthIndex: 11 }
            ];
        } else if (selectedPeriod === '1T') {
            months = [{ name: 'Ene', monthIndex: 0 }, { name: 'Feb', monthIndex: 1 }, { name: 'Mar', monthIndex: 2 }];
        } else if (selectedPeriod === '2T') {
            months = [{ name: 'Abr', monthIndex: 3 }, { name: 'May', monthIndex: 4 }, { name: 'Jun', monthIndex: 5 }];
        } else if (selectedPeriod === '3T') {
            months = [{ name: 'Jul', monthIndex: 6 }, { name: 'Ago', monthIndex: 7 }, { name: 'Sep', monthIndex: 8 }];
        } else if (selectedPeriod === '4T') {
            months = [{ name: 'Oct', monthIndex: 9 }, { name: 'Nov', monthIndex: 10 }, { name: 'Dic', monthIndex: 11 }];
        }

        return months.map(m => {
            // Filtrar y sumar para el mes específico de ese año
            const monthlyInvoices = invoices.filter(inv => {
                const d = new Date(inv.fechaEmision);
                return d.getFullYear() === yearInt && d.getMonth() === m.monthIndex;
            });
            const monthlyExpenses = expenses.filter(exp => {
                const d = new Date(exp.fecha);
                return d.getFullYear() === yearInt && d.getMonth() === m.monthIndex;
            });

            return {
                name: m.name,
                ingresos: monthlyInvoices.reduce((sum, i) => sum + i.subtotal, 0),
                gastos: monthlyExpenses.reduce((sum, e) => sum + e.importe, 0),
            };
        });
    }, [selectedYear, selectedPeriod, invoices, expenses]);

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-32 bg-muted rounded-xl"></div>
                ))}
                <div className="col-span-1 md:col-span-2 h-[300px] bg-muted rounded-xl"></div>
                <div className="col-span-1 h-[300px] bg-muted rounded-xl"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Filtros de Fecha */}
            <div className="flex items-center justify-end gap-3 pb-2">
                <div className="flex items-center gap-2 bg-background p-1 rounded-lg border shadow-sm">
                    <Filter className="h-4 w-4 text-muted-foreground ml-2" />
                    <Select value={selectedPeriod} onValueChange={(v) => onPeriodChange(v as PeriodValue)}>
                        <SelectTrigger className="w-[120px] border-0 focus:ring-0 shadow-none h-8">
                            <SelectValue placeholder="Periodo" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="1T">1º Trimestre</SelectItem>
                            <SelectItem value="2T">2º Trimestre</SelectItem>
                            <SelectItem value="3T">3º Trimestre</SelectItem>
                            <SelectItem value="4T">4º Trimestre</SelectItem>
                            <SelectItem value="Anual">Anual</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="w-px h-6 bg-border mx-1" />
                    <Select value={selectedYear} onValueChange={onYearChange}>
                        <SelectTrigger className="w-[100px] border-0 focus:ring-0 shadow-none h-8">
                            <SelectValue placeholder="Año" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="2026">2026</SelectItem>
                            <SelectItem value="2025">2025</SelectItem>
                            <SelectItem value="2024">2024</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* KPIs Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-background border-indigo-500/20 shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total a Liquidar</CardTitle>
                        <div className="h-8 w-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
                            <Wallet className="h-4 w-4 text-indigo-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-400">
                            {totalTaxes.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center">
                            <span className="text-indigo-600 font-medium mr-1">{selectedPeriod} {selectedYear}</span>
                            estimado
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-background shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">IVA a Pagar</CardTitle>
                        <div className="h-8 w-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                            <TrendingUp className="h-4 w-4 text-emerald-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                            {taxIVA.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Devengado - Soportado
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-background shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">IRPF Estimado</CardTitle>
                        <div className="h-8 w-8 rounded-full bg-amber-500/10 flex items-center justify-center">
                            <PiggyBank className="h-4 w-4 text-amber-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                            {taxIRPF.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            20% del beneficio neto
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-cyan-500/5 to-background shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Beneficio Neto</CardTitle>
                        <div className="h-8 w-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                            <DollarSign className="h-4 w-4 text-blue-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-blue-700 dark:text-blue-400' : 'text-red-700 dark:text-red-400'}`}>
                            {netProfit.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Ingresos - Gastos
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Chart */}
                <Card className="lg:col-span-2 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Evolución Fiscal</CardTitle>
                            <CardDescription>Comparativa de ingresos y gastos deducibles</CardDescription>
                        </div>
                        <div className="flex bg-muted/50 p-1 rounded-lg border">
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn("h-7 px-2", chartType === 'area' && "bg-background shadow-sm")}
                                onClick={() => setChartType('area')}
                            >
                                <TrendingUp className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn("h-7 px-2", chartType === 'bar' && "bg-background shadow-sm")}
                                onClick={() => setChartType('bar')}
                            >
                                <BarChart3 className="h-4 w-4" />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                {chartType === 'area' ? (
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="colorGastos" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `€${value}`} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                                            itemStyle={{ color: 'hsl(var(--foreground))' }}
                                            formatter={(value: number) => [`${value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}`, '']}
                                        />
                                        <Area type="monotone" dataKey="ingresos" name="Ingresos" stroke="#6366f1" fillOpacity={1} fill="url(#colorIngresos)" strokeWidth={2} />
                                        <Area type="monotone" dataKey="gastos" name="Gastos" stroke="#ec4899" fillOpacity={1} fill="url(#colorGastos)" strokeWidth={2} />
                                    </AreaChart>
                                ) : (
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `€${value}`} />
                                        <Tooltip
                                            cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                                            contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                                            itemStyle={{ color: 'hsl(var(--foreground))' }}
                                            formatter={(value: number) => [`${value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}`, '']}
                                        />
                                        <Bar dataKey="ingresos" name="Ingresos" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="gastos" name="Gastos" fill="#ec4899" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                )}
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Side Stats / TAX AUDITOR */}
                <div className="space-y-6">
                    {/* WIDGET AUDITORÍA */}
                    <TaxAuditorWidget expenses={expenses} />

                    <Card className="shadow-sm">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium">Accesos Directos</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Button variant="outline" className="w-full justify-start h-auto py-3">
                                <div className="flex flex-col items-start text-left">
                                    <span className="font-medium">Subir Gastos</span>
                                    <span className="text-xs text-muted-foreground">Registrar factura recibida</span>
                                </div>
                                <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground" />
                            </Button>
                            <Button variant="outline" className="w-full justify-start h-auto py-3">
                                <div className="flex flex-col items-start text-left">
                                    <span className="font-medium">Emitir Factura</span>
                                    <span className="text-xs text-muted-foreground">Crear nuevo ingreso</span>
                                </div>
                                <ArrowDownRight className="ml-auto h-4 w-4 text-muted-foreground" />
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
