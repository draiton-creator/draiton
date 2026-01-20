import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Download, ExternalLink, Clock, CheckCircle2, AlertCircle, Play, Search, Filter, CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';
import { TaxAlert } from '@/components/tax-alerts/types';
import { TaxModelEditor } from './tax-model-editor';
import type { Document } from '@/app/dashboard/documentos/page';
import type { Expense } from '@/app/dashboard/gastos/page';

interface TaxModelsListProps {
    alerts: TaxAlert[];
    invoices: Document[]; // Todos los documentos
    expenses: Expense[]; // Todos los gastos
    currentYear: string;
    currentPeriod: string;
}

export function TaxModelsList({ alerts, invoices, expenses, currentYear, currentPeriod }: TaxModelsListProps) {
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
    const [typeFilter, setTypeFilter] = useState<'all' | 'IVA' | 'IRPF'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Filtros de tiempo
    const [yearFilter, setYearFilter] = useState<string>('all');
    const [periodFilter, setPeriodFilter] = useState<string>('all');
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

    // Estado del editor
    const [editorOpen, setEditorOpen] = useState(false);
    const [selectedModel, setSelectedModel] = useState<{ code: string, year: string, period: string } | null>(null);

    // Filtrar alertas que sean modelos tributarios (código numérico habitual)
    const modelAlerts = alerts.filter(a => a.taxModel && a.taxModel !== 'custom');

    const getModelType = (code: string): 'IVA' | 'IRPF' | 'DOC' => {
        if (['303', '390', '347'].includes(code)) return 'IVA';
        if (['130', '111', '115', '100'].includes(code)) return 'IRPF';
        return 'DOC';
    }

    const extractModelInfo = (title: string, modelCode: string) => {
        // Lógica simple para extraer trimestre y año del nombre
        // Ej: "Retenciones IRPF T4 2025" -> T4, 2025
        const currentYearStr = new Date().getFullYear().toString();
        let yearMs = title.match(/20\d{2}/);
        let year = yearMs ? yearMs[0] : currentYearStr;

        let period = '1T'; // Default
        if (title.includes('T1') || title.includes('1T')) period = '1T';
        if (title.includes('T2') || title.includes('2T')) period = '2T';
        if (title.includes('T3') || title.includes('3T')) period = '3T';
        if (title.includes('T4') || title.includes('4T')) period = '4T';
        if (title.toLowerCase().includes('enero')) period = '1T'; // Mensual?
        if (title.toLowerCase().includes('anual') || title.toLowerCase().includes('resumen')) period = 'Anual';

        return { year, period };
    };

    const filteredModels = modelAlerts.filter(model => {
        const type = getModelType(model.taxModel);
        const { year, period } = extractModelInfo(model.modelName, model.taxModel);

        // 1. Filtro Estado
        if (statusFilter === 'pending' && model.status !== 'pending') return false;
        if (statusFilter === 'completed' && model.status !== 'completed') return false;

        // 2. Filtro Tipo
        if (typeFilter !== 'all' && type !== typeFilter) return false;

        // 3. Filtro Tiempo (Año y Periodo)
        if (periodFilter === 'custom' && dateRange?.from) {
            const dueDate = model.dueDate instanceof Date ? model.dueDate : new Date(model.dueDate);
            if (dueDate < dateRange.from) return false;
            if (dateRange.to && dueDate > dateRange.to) return false;
        } else {
            if (yearFilter !== 'all' && year !== yearFilter) return false;
            if (periodFilter !== 'all' && periodFilter !== 'custom' && period !== periodFilter) return false;
        }

        // 4. Filtro Búsqueda
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            return (
                model.modelName.toLowerCase().includes(query) ||
                model.taxModel.includes(query)
            );
        }

        return true;
    });

    const getStatusBadge = (status: TaxAlert['status']) => {
        switch (status) {
            case 'completed':
                return <Badge variant="default" className="bg-green-500/15 text-green-700 hover:bg-green-500/25 border-green-200">Presentado</Badge>;
            case 'pending':
                return <Badge variant="destructive" className="bg-red-500/15 text-red-700 hover:bg-red-500/25 border-red-200">Pendiente</Badge>;
            // case 'dismissed': handled by default as it's not in type
            default:
                return <Badge variant="secondary" className="text-muted-foreground">Próximamente</Badge>;
        }
    };

    // (Función getModelType movida arriba)

    const getModelDescription = (code: string): string => {
        const descriptions: Record<string, string> = {
            '303': 'Autoliquidación trimestral de IVA',
            '130': 'Pago fraccionado IRPF (Estimación Directa)',
            '111': 'Retenciones e ingresos a cuenta',
            '390': 'Resumen anual IVA',
            '100': 'Declaración anual de la Renta'
        };
        return descriptions[code] || 'Modelo oficial AEAT';
    }

    // (Función extractModelInfo movida arriba)

    const handlePrepare = (model: TaxAlert) => {
        const code = model.taxModel;
        // Permitir 111 y 115 también
        if (['303', '130', '111', '115'].includes(code)) {
            const { year, period } = extractModelInfo(model.modelName, code);
            setSelectedModel({ code, year, period });
            setEditorOpen(true);
        } else {
            alert(`El editor para el modelo ${code} estará disponible pronto.`);
        }
    };

    const getIcon = (type: 'IVA' | 'IRPF' | 'DOC') => {
        switch (type) {
            case 'IVA': return <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xs">IVA</div>
            case 'IRPF': return <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 font-bold text-xs">IRPF</div>
            default: return <div className="h-10 w-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-400 font-bold text-xs">DOC</div>
        }
    }

    return (
        <>
            <Card className="h-full flex flex-col">
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Modelos Tributarios</CardTitle>
                            <CardDescription>
                                Obligaciones fiscales detectadas para el periodo {currentPeriod} {currentYear}
                            </CardDescription>
                        </div>
                    </div>
                    {/* BARRA DE FILTROS SUPERIOR */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar modelo (ej: 303, IVA...)"
                                className="pl-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Tipo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos Tipos</SelectItem>
                                <SelectItem value="IVA">IVA</SelectItem>
                                <SelectItem value="IRPF">IRPF</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* FILTROS DE TIEMPO */}
                        <div className="flex gap-2">
                            {periodFilter === 'custom' ? (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            id="date"
                                            variant={"outline"}
                                            className={cn(
                                                "w-[240px] justify-start text-left font-normal",
                                                !dateRange && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {dateRange?.from ? (
                                                dateRange.to ? (
                                                    <>
                                                        {format(dateRange.from, "LLL dd, y", { locale: es })} -{" "}
                                                        {format(dateRange.to, "LLL dd, y", { locale: es })}
                                                    </>
                                                ) : (
                                                    format(dateRange.from, "LLL dd, y", { locale: es })
                                                )
                                            ) : (
                                                <span>Seleccionar fechas</span>
                                            )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            initialFocus
                                            mode="range"
                                            defaultMonth={dateRange?.from}
                                            selected={dateRange}
                                            onSelect={setDateRange}
                                            numberOfMonths={2}
                                            locale={es}
                                        />
                                        <div className="p-2 border-t">
                                            <Button variant="ghost" size="sm" onClick={() => setPeriodFilter('all')} className="w-full">
                                                Volver a filtros estándar
                                            </Button>
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            ) : (
                                <>
                                    <Select value={yearFilter} onValueChange={setYearFilter}>
                                        <SelectTrigger className="w-[90px]">
                                            <SelectValue placeholder="Año" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Año</SelectItem>
                                            <SelectItem value="2026">2026</SelectItem>
                                            <SelectItem value="2025">2025</SelectItem>
                                            <SelectItem value="2024">2024</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Select value={periodFilter} onValueChange={setPeriodFilter}>
                                        <SelectTrigger className="w-[110px]">
                                            <SelectValue placeholder="Periodo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Periodo</SelectItem>
                                            <SelectItem value="1T">1º Trim.</SelectItem>
                                            <SelectItem value="2T">2º Trim.</SelectItem>
                                            <SelectItem value="3T">3º Trim.</SelectItem>
                                            <SelectItem value="4T">4º Trim.</SelectItem>
                                            <SelectItem value="Anual">Anual</SelectItem>
                                            <SelectItem value="custom">Personalizado...</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </>
                            )}
                        </div>

                        <div className="flex bg-muted p-1 rounded-lg">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setStatusFilter('all')}
                                className={cn("h-8 rounded-md px-3", statusFilter === 'all' && "bg-background shadow-sm")}
                            >
                                Todos
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setStatusFilter('pending')}
                                className={cn("h-8 rounded-md px-3", statusFilter === 'pending' && "bg-background shadow-sm text-amber-600")}
                            >
                                Pendientes
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setStatusFilter('completed')}
                                className={cn("h-8 rounded-md px-3", statusFilter === 'completed' && "bg-background shadow-sm text-green-600")}
                            >
                                Hechos
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 p-0">
                    <div className="px-6 space-y-4 py-6">
                        {filteredModels.map((model) => (
                            <div key={model.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border bg-card hover:bg-accent/5 transition-colors gap-4">
                                <div className="flex items-start gap-4">
                                    {getIcon(getModelType(model.taxModel))}
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-semibold text-lg">{model.modelName}</h4>
                                            {getStatusBadge(model.status)}
                                        </div>
                                        <p className="text-sm text-foreground/80 font-medium">{getModelDescription(model.taxModel)}</p>
                                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                <span>Vence: {model.dueDate instanceof Date ? model.dueDate.toLocaleDateString() : new Date(model.dueDate).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex sm:flex-col gap-2 min-w-[120px]">
                                    <Button
                                        size="sm"
                                        className="w-full"
                                        disabled={model.status === 'completed'}
                                        onClick={() => handlePrepare(model)}
                                    >
                                        {model.status === 'completed' ? (
                                            <>
                                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                                Presentado
                                            </>
                                        ) : (
                                            <>
                                                <Play className="mr-2 h-4 w-4" />
                                                Preparar
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        ))}
                        {filteredModels.length === 0 && (
                            <div className="text-center py-12">
                                <div className="bg-muted/50 rounded-full h-16 w-16 flex items-center justify-center mx-auto mb-4">
                                    <FileText className="h-8 w-8 text-muted-foreground" />
                                </div>
                                <h3 className="text-lg font-medium">No hay modelos pendientes</h3>
                                <p className="text-sm text-muted-foreground">¡Estás al día con tus obligaciones fiscales!</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* EDITOR MODAL */}
            {selectedModel && (
                <TaxModelEditor
                    isOpen={editorOpen}
                    onClose={() => setEditorOpen(false)}
                    modelCode={selectedModel.code}
                    year={selectedModel.year}
                    period={selectedModel.period}
                    allInvoices={invoices}
                    allExpenses={expenses}
                />
            )}
        </>
    );
}
