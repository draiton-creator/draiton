
'use client';

import { useState, useEffect, useContext } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sparkles, Send, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { AiAssistantChat } from '@/app/dashboard/ai-assistant-chat';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, startOfQuarter, endOfQuarter, startOfYear, endOfYear, getQuarter } from 'date-fns';
import { es } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import type { Document } from '../documentos/page';
import type { Expense } from '../gastos/page';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';


const taxModels = {
    mensuales: [
        { name: 'Modelo 303 (IVA para REDEME)', link: '#' },
        { name: 'Modelo 322 (IVA para grupos)', link: '#' },
        { name: 'Modelo 349 (Operaciones Intracomunitarias)', link: '#' },
        { name: 'Modelo 353 (IVA para grupos - agregado)', link: '#' },
        { name: 'Modelo 369 (Regímenes especiales OSS/IOSS)', link: '#' },
        { name: 'Modelo 380 (Operaciones asimiladas a importaciones)', link: '#' },
    ],
    trimestrales: [
        { name: 'Modelo 303 (IVA Trimestral)', link: '/dashboard/gestor-ia/asistente-fiscal?modelo=303' },
        { name: 'Modelo 130 (IRPF Estimación Directa)', link: '/dashboard/gestor-ia/asistente-fiscal?modelo=130' },
        { name: 'Modelo 131 (IRPF Módulos)', link: '#' },
        { name: 'Modelo 111 (Retenciones IRPF)', link: '/dashboard/gestor-ia/asistente-fiscal?modelo=111' },
        { name: 'Modelo 115 (Retenciones Alquileres)', link: '#' },
        { name: 'Modelo 123 (Capital Mobiliario)', link: '#' },
        { name: 'Modelo 309 (Liquidación no periódica IVA)', link: '#' },
        { name: 'Modelo 349 (Operaciones Intracomunitarias)', link: '#' },
        { name: 'Modelo 490 (Servicios Digitales)', link: '#' },
    ],
    anuales: [
         { name: 'Modelo 100 (Declaración de la Renta)', link: '#' },
         { name: 'Modelo 390 (Resumen Anual IVA)', link: '#' },
         { name: 'Modelo 190 (Resumen Anual Mod. 111)', link: '#' },
         { name: 'Modelo 180 (Resumen Anual Mod. 115)', link: '#' },
         { name: 'Modelo 347 (Operaciones con Terceros)', link: '/dashboard/gestor-ia/asistente-fiscal?modelo=347' },
         { name: 'Modelo 714 (Declaración de Patrimonio)', link: '#' },
         { name: 'Modelo 720 (Bienes en el extranjero)', link: '#' },
         { name: 'Modelo 721 (Monedas virtuales)', link: '#' },
         { name: 'Modelo 188 (Resumen Anual Mod. 123)', link: '#' },
         { name: 'Modelo 480 (Primas de seguros)', link: '#' },
    ],
    censales: [
        { name: 'Modelo 036/037 (Alta/Modificación censal)', link: '#' },
    ]
};

type PeriodValue = 'q1' | 'q2' | 'q3' | 'q4' | 'anterior' | 'custom';

const getQuarterDateRange = (quarter: number): DateRange => {
    const year = new Date().getFullYear();
    const startDate = startOfQuarter(new Date(year, (quarter - 1) * 3));
    const endDate = endOfQuarter(new Date(year, (quarter - 1) * 3));
    return { from: startDate, to: endDate };
}

const getPeriodLabel = (period: PeriodValue): string => {
    switch (period) {
        case 'q1': return '1er Trimestre';
        case 'q2': return '2º Trimestre';
        case 'q3': return '3er Trimestre';
        case 'q4': return '4º Trimestre';
        case 'anterior': return 'Año Anterior';
        default: return 'Personalizado';
    }
}


export function ImpuestosTab() {
    const { user } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<PeriodValue>(`q${getQuarter(new Date())}` as PeriodValue);
    const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);
    
    const [taxIVA, setTaxIVA] = useState(0);
    const [taxIRPF, setTaxIRPF] = useState(0);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        setLoading(true);

        const invoicesQuery = query(collection(db, 'invoices'), where('ownerId', '==', user.uid));
        const expensesQuery = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));

        const unsubscribeInvoices = onSnapshot(invoicesQuery, (invoicesSnapshot) => {
            const allInvoices = invoicesSnapshot.docs.map(doc => ({...doc.data(), fechaEmision: (doc.data().fechaEmision as Timestamp).toDate()}) as Document);
            
            const unsubscribeExpenses = onSnapshot(expensesQuery, (expensesSnapshot) => {
                const allExpenses = expensesSnapshot.docs.map(doc => ({...doc.data(), fecha: (doc.data().fecha as Timestamp).toDate()}) as Expense);
                
                let dateRange: DateRange | undefined;
                if (period === 'custom') {
                    dateRange = customDateRange;
                } else if (period === 'anterior') {
                    // Para el año anterior, calcular el rango de fechas del año pasado
                    const currentYear = new Date().getFullYear();
                    const previousYear = currentYear - 1;
                    dateRange = {
                        from: new Date(previousYear, 0, 1), // 1 de enero del año anterior
                        to: new Date(previousYear, 11, 31)  // 31 de diciembre del año anterior
                    };
                } else {
                    dateRange = getQuarterDateRange(parseInt(period.replace('q','')));
                }

                if (!dateRange || !dateRange.from) {
                    setTaxIVA(0);
                    setTaxIRPF(0);
                    setLoading(false);
                    return;
                }

                const { from: startDate, to: endDate = new Date() } = dateRange;

                const invoicesInPeriod = allInvoices.filter(inv => inv.fechaEmision >= startDate && inv.fechaEmision <= endDate);
                const expensesInPeriod = allExpenses.filter(exp => exp.fecha >= startDate && exp.fecha <= endDate);

                const totalPaidInPeriod = invoicesInPeriod.filter(i => i.estado === 'Pagado').reduce((sum, i) => sum + i.subtotal, 0);
                const ivaDevengado = invoicesInPeriod.reduce((sum, i) => sum + i.impuestos, 0);
                
                const totalExpensesInPeriod = expensesInPeriod.reduce((sum, exp) => sum + exp.importe, 0);
                
                const netProfit = totalPaidInPeriod - totalExpensesInPeriod;
                setTaxIRPF(netProfit > 0 ? netProfit * 0.20 : 0);

                const ivaSoportado = expensesInPeriod.reduce((sum, i) => sum + (i.importe * 0.21 / 1.21), 0);
                setTaxIVA(ivaDevengado - ivaSoportado);
                setLoading(false);
            });

            return () => unsubscribeExpenses();
        });

        return () => unsubscribeInvoices();

    }, [user, period, customDateRange]);
    
    const totalTaxes = taxIVA + taxIRPF;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Previsión de Impuestos</CardTitle>
                     <div className="pt-2 space-y-2">
                        <Select value={period} onValueChange={(value) => setPeriod(value as PeriodValue)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccionar Periodo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="q1">1er Trimestre</SelectItem>
                                <SelectItem value="q2">2º Trimestre</SelectItem>
                                <SelectItem value="q3">3er Trimestre</SelectItem>
                                <SelectItem value="q4">4º Trimestre</SelectItem>
                                <SelectItem value="anterior">Año Anterior</SelectItem>
                                <SelectItem value="custom">Personalizado</SelectItem>
                            </SelectContent>
                        </Select>
                        {period === 'custom' && (
                             <Popover>
                                <PopoverTrigger asChild>
                                <Button id="date" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !customDateRange && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {customDateRange?.from ? (customDateRange.to ? (<>{format(customDateRange.from, "dd LLL, y")} - {format(customDateRange.to, "dd LLL, y")}</>) : (format(customDateRange.from, "dd LLL, y"))) : (<span>Elige un rango</span>)}
                                </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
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
                                </PopoverContent>
                            </Popover>
                        )}
                    </div>
                </CardHeader>
                 {loading ? (
                    <CardContent className="h-[150px] flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground"/>
                    </CardContent>
                ) : (
                    <CardContent className="space-y-4">
                        <div className="flex justify-between items-baseline">
                            <span className="text-muted-foreground">IVA a pagar</span>
                            <span className="font-bold text-lg">{taxIVA.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</span>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <span className="text-muted-foreground">IRPF a cuenta</span>
                            <span className="font-bold text-lg">{taxIRPF.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</span>
                        </div>
                        <Separator />
                        <div className="flex justify-between items-baseline text-primary">
                            <span className="font-semibold">Total a liquidar</span>
                            <span className="font-bold text-2xl">{totalTaxes.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</span>
                        </div>
                    </CardContent>
                )}
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Modelos Tributarios</CardTitle>
                </CardHeader>
                <CardContent>
                    <Accordion type="multiple" className="w-full">
                        <AccordionItem value="trimestrales">
                            <AccordionTrigger>Modelos Trimestrales</AccordionTrigger>
                            <AccordionContent>
                                {taxModels.trimestrales.map((model) => (
                                    <div key={model.name} className="flex justify-between items-center py-2">
                                        <span className="text-sm">{model.name}</span>
                                        <Button asChild variant="link" size="sm" disabled={model.link === '#'}>
                                            <Link href={model.link}>{model.link === '#' ? 'Próximamente' : 'Preparar'}</Link>
                                        </Button>
                                    </div>
                                ))}
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="anuales">
                            <AccordionTrigger>Modelos Anuales y Resúmenes</AccordionTrigger>
                            <AccordionContent>
                               {taxModels.anuales.map((model) => (
                                    <div key={model.name} className="flex justify-between items-center py-2">
                                        <span className="text-sm">{model.name}</span>
                                        <Button asChild variant="link" size="sm" disabled={model.link === '#'}>
                                            <Link href={model.link}>{model.link === '#' ? 'Próximamente' : 'Preparar'}</Link>
                                        </Button>
                                    </div>
                                ))}
                            </AccordionContent>
                        </AccordionItem>
                         <AccordionItem value="mensuales">
                            <AccordionTrigger>Modelos Mensuales</AccordionTrigger>
                            <AccordionContent>
                                {taxModels.mensuales.length > 0 ? taxModels.mensuales.map((model) => (
                                    <div key={model.name} className="flex justify-between items-center py-2">
                                        <span className="text-sm">{model.name}</span>
                                        <Button asChild variant="link" size="sm" disabled={model.link === '#'}>
                                            <Link href={model.link}>{model.link === '#' ? 'Próximamente' : 'Preparar'}</Link>
                                        </Button>
                                    </div>
                                )) : <p className="text-sm text-muted-foreground py-2">No hay modelos mensuales comunes para este perfil.</p>}
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="censales">
                            <AccordionTrigger>Modelos Censales (Puntuales)</AccordionTrigger>
                             <AccordionContent>
                                {taxModels.censales.map((model) => (
                                    <div key={model.name} className="flex justify-between items-center py-2">
                                        <span className="text-sm">{model.name}</span>
                                        <Button asChild variant="link" size="sm" disabled>
                                            <Link href="#">Próximamente</Link>
                                        </Button>
                                    </div>
                                ))}
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </CardContent>
            </Card>
        </div>

        <Card className="lg:col-span-2 flex flex-col h-[600px] lg:h-auto">
           <AiAssistantChat />
        </Card>
    </div>
  );
}
