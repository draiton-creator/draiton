'use client';

import { useState, useEffect, useContext } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import type { Document } from '../documentos/page';
import type { Expense } from '../gastos/page';
import { TaxSummaryView } from './components/tax-summary-view';
import { TaxModelsList } from './components/tax-models-list';
import { TaxCalendarView } from './components/tax-calendar-view';
import { TaxSettingsView } from './components/tax-settings-view';
import { TaxAdvisorAiView } from './components/tax-advisor-ai-view';
import { startOfQuarter, endOfQuarter, getQuarter, startOfYear, endOfYear, setQuarter } from 'date-fns';
import { LayoutDashboard, FileSpreadsheet, CalendarDays, Settings2, Loader2, Download, Sparkles } from 'lucide-react';
import { generateAdvisorPack } from '@/lib/tax-export-utils';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

/* IMPORTS RESTAURADOS PARA ALERTAS E IA */
import { TaxNotifications } from '@/components/tax-alerts/tax-notifications';
import { TaxAlert } from '@/components/tax-alerts/types';
import { getAllTaxAlerts } from '@/lib/tax-alerts-manager';

/* TIPOS */
export type PeriodValue = '1T' | '2T' | '3T' | '4T' | 'Anual';

export function ImpuestosTab() {
    const { user } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('resumen');

    // Estado de Filtros de Fecha
    const currentYearStr = new Date().getFullYear().toString();
    const currentQ = getQuarter(new Date());
    const [selectedYear, setSelectedYear] = useState(currentYearStr);
    const [selectedPeriod, setSelectedPeriod] = useState<PeriodValue>(`${currentQ}T` as PeriodValue);

    // Estado global de impuestos calculados
    const [taxIVA, setTaxIVA] = useState(0);
    const [taxIRPF, setTaxIRPF] = useState(0);
    const [netProfit, setNetProfit] = useState(0);

    // Estado de datos filtrados para Pack Asesor y Auditoría
    const [filteredInvoices, setFilteredInvoices] = useState<Document[]>([]);
    const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);

    // Estado de TODOS los datos (para TaxModelEditor)
    const [allDocuments, setAllDocuments] = useState<Document[]>([]);
    const [allExpensesList, setAllExpensesList] = useState<Expense[]>([]);

    // Estado para alertas de impuestos
    const [taxAlerts, setTaxAlerts] = useState<TaxAlert[]>([]);
    const [alertsLoading, setAlertsLoading] = useState(true);

    // Preferencia de usuario: Empresa vs Autónomo
    const [isEmpresa, setIsEmpresa] = useState(true);

    // Lógica de cálculo de impuestos
    useEffect(() => {
        if (!user) {
            setLoading(false);
            setAlertsLoading(false);
            return;
        }

        setLoading(true);

        const invoicesQuery = query(collection(db, 'invoices'), where('ownerId', '==', user.uid));
        const expensesQuery = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));

        const unsubscribeInvoices = onSnapshot(invoicesQuery, (invoicesSnapshot) => {
            const allInvoices = invoicesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), fechaEmision: (doc.data().fechaEmision as Timestamp).toDate() }) as Document);
            setAllDocuments(allInvoices);

            const unsubscribeExpenses = onSnapshot(expensesQuery, (expensesSnapshot) => {
                const allExpenses = expensesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), fecha: (doc.data().fecha as Timestamp).toDate() }) as Expense);
                setAllExpensesList(allExpenses);

                // Determinar fechas de inicio y fin según selección
                const yearInt = parseInt(selectedYear);
                let startDate: Date;
                let endDate: Date;

                if (selectedPeriod === 'Anual') {
                    startDate = startOfYear(new Date(yearInt, 0, 1));
                    endDate = endOfYear(new Date(yearInt, 0, 1));
                } else {
                    const quarterMap: Record<string, number> = { '1T': 1, '2T': 2, '3T': 3, '4T': 4 };
                    const qIndex = quarterMap[selectedPeriod];
                    startDate = startOfQuarter(new Date(yearInt, (qIndex - 1) * 3));
                    endDate = endOfQuarter(new Date(yearInt, (qIndex - 1) * 3));
                }

                // Filtrar facturas y gastos en el rango
                const invoicesInPeriod = allInvoices.filter(inv => inv.fechaEmision >= startDate && inv.fechaEmision <= endDate);
                const expensesInPeriod = allExpenses.filter(exp => exp.fecha >= startDate && exp.fecha <= endDate);

                // Guardar datos filtrados para uso posterior (Pack Asesor / Auditoría)
                setFilteredInvoices(invoicesInPeriod);
                setFilteredExpenses(expensesInPeriod);

                // Calcular IVA (Devengado - Soportado)
                const ivaDevengado = invoicesInPeriod.reduce((sum, i) => sum + i.impuestos, 0);
                // Usar el campo impuestos de los gastos en lugar de asumir un 21% universal
                const ivaSoportado = expensesInPeriod.reduce((sum, i) => sum + (i.impuestos || 0), 0);

                // Calcular IRPF (20% del beneficio neto)
                const totalIncome = invoicesInPeriod.filter(i => i.estado === 'Pagado').reduce((sum, i) => sum + i.subtotal, 0); // Base imponible cobrada
                const totalExpenses = expensesInPeriod.reduce((sum, exp) => sum + exp.importe, 0);
                const netProfit = totalIncome - totalExpenses;

                setTaxIVA(ivaDevengado - ivaSoportado);
                setTaxIRPF(netProfit > 0 ? netProfit * 0.20 : 0);

                // Calcular beneficio neto para mostrarlo en el resumen
                setNetProfit(netProfit);

                setLoading(false);
            });

            return () => unsubscribeExpenses();
        });

        // Carga de alertas (independiente de fecahs resumen, o filtros futuros)
        const fetchTaxAlerts = async () => {
            try {
                const dbTaxAlerts = await getAllTaxAlerts(user.uid);
                setTaxAlerts(dbTaxAlerts);
            } catch (error) {
                console.error("Error al cargar las alertas de impuestos:", error);
            } finally {
                setAlertsLoading(false);
            }
        };
        fetchTaxAlerts();

        return () => unsubscribeInvoices();

    }, [user, selectedYear, selectedPeriod]);

    const totalTaxes = taxIVA + taxIRPF;

    const handleDownloadPack = async () => {
        try {
            toast({ title: "Generando Pack Asesor...", description: "Estamos recopilando tus documentos." });
            await generateAdvisorPack(
                selectedPeriod,
                selectedYear,
                filteredInvoices,
                filteredExpenses,
                { iva: taxIVA, irpf: taxIRPF, total: totalTaxes }
            );
            toast({ title: "¡Listo!", description: "La descarga ha comenzado." });
        } catch (error) {
            console.error(error);
            toast({ variant: "destructive", title: "Error", description: "No se pudo generar el archivo." });
        }
    };

    if (!user) {
        return <div className="p-8 flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
    }

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">Fiscalidad e Impuestos</h2>
                    <p className="text-muted-foreground mt-1">Gestión integral de tus obligaciones tributarias.</p>
                </div>
                <Button onClick={handleDownloadPack} className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg">
                    <Download className="mr-2 h-4 w-4" />
                    Pack Asesor 1-Click
                </Button>
            </div>

            {/* SECCIÓN DE NOTIFICACIONES */}
            {!alertsLoading && taxAlerts.length > 0 && (
                <TaxNotifications alerts={taxAlerts} />
            )}

            <Tabs defaultValue="resumen" className="space-y-6" onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-5 lg:w-[750px] h-12 p-1 bg-muted/50 rounded-xl">
                    <TabsTrigger value="resumen" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                        <LayoutDashboard className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Resumen</span>
                    </TabsTrigger>
                    <TabsTrigger value="modelos" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                        <FileSpreadsheet className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Modelos</span>
                    </TabsTrigger>
                    <TabsTrigger value="calendario" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                        <CalendarDays className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Calendario</span>
                    </TabsTrigger>
                    <TabsTrigger value="asesor-ia" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                        <Sparkles className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Asesor IA</span>
                    </TabsTrigger>
                    <TabsTrigger value="configuracion" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                        <Settings2 className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Configuración</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="resumen" className="space-y-4 focus-visible:outline-none focus-visible:ring-0">
                    <TaxSummaryView
                        taxIVA={taxIVA}
                        taxIRPF={taxIRPF}
                        totalTaxes={totalTaxes}
                        netProfit={netProfit}
                        loading={loading}
                        selectedYear={selectedYear}
                        selectedPeriod={selectedPeriod}
                        onYearChange={setSelectedYear}
                        onPeriodChange={setSelectedPeriod}
                        expenses={filteredExpenses}
                        invoices={filteredInvoices}
                    />
                </TabsContent>

                <TabsContent value="modelos" className="focus-visible:outline-none focus-visible:ring-0">
                    <TaxModelsList
                        alerts={taxAlerts}
                        invoices={allDocuments} // Pasamos TODOS para que el editor pueda filtrar por el periodo del modelo
                        expenses={allExpensesList}
                        currentYear={selectedYear}
                        currentPeriod={selectedPeriod}
                    />
                </TabsContent>

                <TabsContent value="calendario" className="focus-visible:outline-none focus-visible:ring-0">
                    <TaxCalendarView alerts={taxAlerts} userId={user.uid} />
                </TabsContent>

                <TabsContent value="asesor-ia" className="focus-visible:outline-none focus-visible:ring-0">
                    <TaxAdvisorAiView />
                </TabsContent>

                <TabsContent value="configuracion" className="focus-visible:outline-none focus-visible:ring-0">
                    <TaxSettingsView
                        isEmpresa={isEmpresa}
                        onTypeChange={setIsEmpresa}
                        userId={user.uid}
                        onAlertsAdded={(newAlerts) => setTaxAlerts(prev => [...prev, ...newAlerts])}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
