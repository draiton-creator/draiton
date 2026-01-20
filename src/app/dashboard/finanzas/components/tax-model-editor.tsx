
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, Calculator, Save, FileCheck, ArrowRight } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import type { Document } from '@/app/dashboard/documentos/page';
import type { Expense } from '@/app/dashboard/gastos/page';

interface TaxModelEditorProps {
    isOpen: boolean;
    onClose: () => void;
    modelCode: string; // '303' | '130' | '111' | '115'
    year: string;
    period: string;
    allInvoices: Document[];
    allExpenses: Expense[];
}

export function TaxModelEditor({ isOpen, onClose, modelCode, year, period, allInvoices, allExpenses }: TaxModelEditorProps) {
    const [step, setStep] = useState(1);
    const [stats, setStats] = useState({ invCount: 0, expCount: 0 });
    // Estado para las casillas del modelo (mapa clave-valor)
    const [boxes, setBoxes] = useState<Record<string, number>>({});

    // Cálculos Iniciales
    useEffect(() => {
        if (isOpen) {
            calculateBoxes();
        }
    }, [isOpen, modelCode, year, period, allInvoices, allExpenses]);

    const getPeriodDates = () => {
        const y = parseInt(year);
        if (period === '1T') return { start: new Date(y, 0, 1), end: new Date(y, 2, 31) };
        if (period === '2T') return { start: new Date(y, 3, 1), end: new Date(y, 5, 30) };
        if (period === '3T') return { start: new Date(y, 6, 1), end: new Date(y, 8, 30) };
        if (period === '4T') return { start: new Date(y, 9, 1), end: new Date(y, 11, 31) };
        if (period === 'Anual') return { start: new Date(y, 0, 1), end: new Date(y, 11, 31) };
        return { start: new Date(y, 0, 1), end: new Date(y, 11, 31) };
    };

    const calculateBoxes = () => {
        const { start, end } = getPeriodDates();

        // FILTRADO DE DATOS DEL PERIODO
        const invoices = allInvoices.filter(inv => {
            const d = new Date(inv.fechaEmision);
            return d >= start && d <= end;
        });
        const expenses = allExpenses.filter(exp => {
            const d = new Date(exp.fecha);
            return d >= start && d <= end;
        });

        setStats({ invCount: invoices.length, expCount: expenses.length });

        const newBoxes: Record<string, number> = {};

        if (modelCode === '303') {
            // --- MODELO 303 (IVA) ---

            // IVA DEVENGADO (Ventas)
            // Simplificación: Todo al 21% por defecto si no distinguimos tipos
            // Casilla 01: Base Imponible
            const baseVentas = invoices.reduce((sum, inv) => sum + inv.subtotal, 0);
            newBoxes['01'] = baseVentas;
            // Casilla 03: Cuota
            const cuotaVentas = invoices.reduce((sum, inv) => sum + inv.impuestos, 0);
            newBoxes['03'] = cuotaVentas;
            // Casilla 27: Total Cuota Devengada
            newBoxes['27'] = cuotaVentas;

            // IVA DEDUCIBLE (Compras/Gastos)
            // Casilla 28: Base
            const baseGastos = expenses.reduce((sum, exp) => sum + exp.importe / 1.21, 0); // Estimación reversa
            newBoxes['28'] = baseGastos;
            // Casilla 29: Cuota (Estimamos 21% de la base o diferencia)
            const cuotaGastos = expenses.reduce((sum, exp) => sum + (exp.importe - (exp.importe / 1.21)), 0);
            newBoxes['29'] = cuotaGastos;
            // Casilla 45: Total a deducir
            newBoxes['45'] = cuotaGastos;

            // RESULTADO
            // Casilla 46: Resultado Régimen General
            newBoxes['46'] = newBoxes['27'] - newBoxes['45'];

            // Resultado final (simplificado)
            newBoxes['71'] = newBoxes['46']; // Si es positivo, a ingresar

        } else if (modelCode === '130') {
            // --- MODELO 130 (IRPF) ---

            // Casilla 01: Ingresos computables (Base Imponible Ventas)
            const ingresos = invoices.reduce((sum, inv) => sum + inv.subtotal, 0);
            newBoxes['01'] = ingresos;

            // Casilla 02: Gastos deducibles
            const gastos = expenses.reduce((sum, exp) => sum + exp.importe, 0); // En IRPF se deduce el total si no recuperas IVA, o base si si. Simplificamos a total por ahora para autonomos sin iva.
            // NOTA: Si es autonomo con IVA, debería ser la BASE. Vamos a asumir BASE para ser conservadores.
            // Mejor: Usar el importe total de gastos como "Gastos fiscalmente deducibles" genérico
            newBoxes['02'] = expenses.reduce((sum, exp) => sum + exp.importe, 0);

            // Casilla 03: Rendimiento Neto
            const neto = newBoxes['01'] - newBoxes['02'];
            newBoxes['03'] = neto;

            // Casilla 04: 20% del Rendimiento (si es positivo)
            newBoxes['04'] = neto > 0 ? neto * 0.20 : 0;

            // Casilla 07: Pago fraccionado previo (Casilla 04 - Retenciones).
            // Asumimos 0 retenciones por ahora (Casilla 06)
            newBoxes['06'] = 0;

            newBoxes['07'] = newBoxes['04'] - newBoxes['06'];

            // Resultado final
            newBoxes['19'] = newBoxes['07'] > 0 ? newBoxes['07'] : 0;

        } else if (modelCode === '111') {
            // --- MODELO 111 (RETENCIONES TRABAJO/PROFESIONALES) ---
            // Asumimos que los gastos con categoría 'Servicios Profesionales' tienen retención 15%
            const professionalExpenses = expenses.filter(e =>
                e.categoria?.toLowerCase().includes('profesional') ||
                e.descripcion?.toLowerCase().includes('asesor') ||
                e.descripcion?.toLowerCase().includes('notari')
            );

            // Percepción Dineraria (Base)
            newBoxes['01'] = professionalExpenses.length; // Nº Perceptores
            newBoxes['02'] = professionalExpenses.reduce((sum, e) => sum + e.importe, 0); // Importe percepciones

            // Retenciones (Est. 15%)
            newBoxes['03'] = newBoxes['02'] * 0.15;

            // Total 
            newBoxes['28'] = newBoxes['03']; // Suma retenciones
            newBoxes['30'] = newBoxes['28']; // A ingresar

        } else if (modelCode === '115') {
            // --- MODELO 115 (RETENCIONES ALQUILER) ---
            // Asumimos gastos cat 'Alquiler'
            const rentExpenses = expenses.filter(e =>
                e.categoria?.toLowerCase().includes('alquiler') ||
                e.descripcion?.toLowerCase().includes('alquiler')
            );

            newBoxes['01'] = rentExpenses.length; // Nº Perceptores
            newBoxes['02'] = rentExpenses.reduce((sum, e) => sum + e.importe, 0); // Base retenciones
            newBoxes['03'] = newBoxes['02'] * 0.19; // Retención 19%

            newBoxes['05'] = newBoxes['03']; // A ingresar
        }

        setBoxes(newBoxes);
    };

    const handleBoxChange = (boxId: string, value: string) => {
        const numVal = parseFloat(value) || 0;
        setBoxes(prev => {
            const updated = { ...prev, [boxId]: numVal };
            // Recálculos simples dinámicos
            if (modelCode === '303') {
                updated['27'] = (updated['03'] || 0); // Actualizar total devengado
                updated['45'] = (updated['29'] || 0); // Actualizar total deducible
                updated['46'] = updated['27'] - updated['45']; // Resultado
                updated['71'] = updated['46'];
            }
            if (modelCode === '130') {
                updated['03'] = (updated['01'] || 0) - (updated['02'] || 0);
                updated['04'] = updated['03'] > 0 ? updated['03'] * 0.20 : 0;
                updated['07'] = updated['04'] - (updated['06'] || 0);
                updated['19'] = updated['07'];
            }
            if (modelCode === '111') {
                updated['28'] = updated['03'] || 0;
                updated['30'] = updated['28'];
            }
            if (modelCode === '115') {
                updated['05'] = updated['03'] || 0;
            }
            return updated;
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 gap-0">
                <DialogHeader className="px-6 py-4 border-b bg-muted/40">
                    <div className="flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-2xl flex items-center gap-2">
                                Modelo {modelCode}
                                <Badge variant="outline" className="text-primary border-primary">
                                    {year} - {period}
                                </Badge>
                            </DialogTitle>
                            <DialogDescription>
                                {modelCode === '303' && 'Autoliquidación de IVA'}
                                {modelCode === '130' && 'Pago Fraccionado IRPF'}
                                {modelCode === '111' && 'Retenciones Trabajo/Profesionales'}
                                {modelCode === '115' && 'Retenciones Alquiler'}
                            </DialogDescription>
                        </div>
                        <div className="text-right">
                            <span className="text-sm text-muted-foreground">Resultado prevista</span>
                            <p className="text-2xl font-bold text-blue-600">
                                {formatCurrency(
                                    modelCode === '303' ? (boxes['71'] || 0) :
                                        modelCode === '130' ? (boxes['19'] || 0) :
                                            modelCode === '111' ? (boxes['30'] || 0) :
                                                modelCode === '115' ? (boxes['05'] || 0) : 0
                                )}
                            </p>
                        </div>
                    </div>
                </DialogHeader>

                <ScrollArea className="flex-1 p-6">
                    {/* Alerta de Modo Borrador */}
                    <Alert className="mb-6 bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900">
                        <Calculator className="h-4 w-4 text-blue-600" />
                        <AlertTitle>Cálculo Automático Activo</AlertTitle>
                        <AlertDescription className="text-blue-700 dark:text-blue-300">
                            Draiton ha rellenado este modelo basándose en tus {stats.invCount} facturas y {stats.expCount} gastos del periodo ({period} {year}).
                        </AlertDescription>
                    </Alert>

                    {modelCode === '303' && (
                        <div className="space-y-8">
                            {/* SECCIÓN IVA DEVENGADO */}
                            <section className="space-y-4">
                                <h3 className="font-semibold text-lg border-b pb-2">IVA Devengado (Ingresos)</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="space-y-2">
                                        <Label>Base Imponible (21%) [01]</Label>
                                        <Input type="number" value={boxes['01']} onChange={(e) => handleBoxChange('01', e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Tipo %</Label>
                                        <Input disabled value="21%" className="bg-muted" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Cuota [03]</Label>
                                        <Input type="number" value={boxes['03']} onChange={(e) => handleBoxChange('03', e.target.value)} />
                                    </div>
                                </div>
                            </section>

                            {/* SECCIÓN IVA DEDUCIBLE */}
                            <section className="space-y-4">
                                <h3 className="font-semibold text-lg border-b pb-2">IVA Deducible (Gastos)</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Base Imponible [28]</Label>
                                        <Input type="number" value={boxes['28']} onChange={(e) => handleBoxChange('28', e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Cuota Deducible [29]</Label>
                                        <Input type="number" value={boxes['29']} onChange={(e) => handleBoxChange('29', e.target.value)} />
                                    </div>
                                </div>
                            </section>

                            {/* RESULTADO */}
                            <section className="space-y-4 bg-muted/30 p-4 rounded-xl">
                                <h3 className="font-semibold text-lg">Resultado</h3>
                                <div className="flex items-center justify-between">
                                    <span>Resultado [46] = [27] - [45]</span>
                                    <Badge variant="secondary" className="text-xl px-4 py-1">
                                        {formatCurrency(boxes['46'] || 0)}
                                    </Badge>
                                </div>
                            </section>
                        </div>
                    )}

                    {modelCode === '130' && (
                        <div className="space-y-8">
                            <section className="space-y-4">
                                <h3 className="font-semibold text-lg border-b pb-2">Rendimientos Actividad</h3>
                                <div className="grid grid-cols-1 gap-6">
                                    <div className="space-y-2">
                                        <Label>Ingresos computables [01]</Label>
                                        <Input type="number" value={boxes['01']} onChange={(e) => handleBoxChange('01', e.target.value)} />
                                        <p className="text-xs text-muted-foreground">{stats.invCount} facturas emitidas</p>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Gastos deducibles [02]</Label>
                                        <Input type="number" value={boxes['02']} onChange={(e) => handleBoxChange('02', e.target.value)} />
                                        <p className="text-xs text-muted-foreground">{stats.expCount} gastos registrados</p>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Rendimiento Neto [03]</Label>
                                        <Input disabled value={boxes['03']} className="bg-muted font-bold" />
                                    </div>
                                </div>
                            </section>

                            <section className="space-y-4 bg-muted/30 p-4 rounded-xl">
                                <h3 className="font-semibold text-lg">Autoliquidación</h3>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <Label>I.R.P.F. (20%) [04]</Label>
                                        <span className="font-mono">{formatCurrency(boxes['04'] || 0)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Retenciones [06]</Label>
                                            <Input type="number" value={boxes['06']} onChange={(e) => handleBoxChange('06', e.target.value)} placeholder="0.00" />
                                        </div>
                                    </div>
                                    <Separator />
                                    <div className="flex items-center justify-between pt-2">
                                        <span className="font-bold">Total a ingresar [19]</span>
                                        <Badge className="text-xl px-4 py-1 bg-primary">
                                            {formatCurrency(boxes['19'] || 0)}
                                        </Badge>
                                    </div>
                                </div>
                            </section>
                        </div>
                    )}

                    {modelCode === '111' && (
                        <div className="space-y-8">
                            <section className="space-y-4">
                                <h3 className="font-semibold text-lg border-b pb-2">Retenciones (Trabajo/Profesional)</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Nº Perceptores [01]</Label>
                                        <Input type="number" value={boxes['01']} onChange={(e) => handleBoxChange('01', e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Importe percepciones [02]</Label>
                                        <Input type="number" value={boxes['02']} onChange={(e) => handleBoxChange('02', e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Retenciones [03]</Label>
                                        <Input type="number" value={boxes['03']} onChange={(e) => handleBoxChange('03', e.target.value)} />
                                    </div>
                                </div>
                            </section>
                            <section className="space-y-4 bg-muted/30 p-4 rounded-xl">
                                <h3 className="font-semibold text-lg">Total Liquidación</h3>
                                <div className="flex items-center justify-between">
                                    <span>Total a ingresar [30]</span>
                                    <Badge className="text-xl px-4 py-1 bg-primary">
                                        {formatCurrency(boxes['30'] || 0)}
                                    </Badge>
                                </div>
                            </section>
                        </div>
                    )}

                    {modelCode === '115' && (
                        <div className="space-y-8">
                            <section className="space-y-4">
                                <h3 className="font-semibold text-lg border-b pb-2">Retenciones Alquileres</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Nº Perceptores [01]</Label>
                                        <Input type="number" value={boxes['01']} onChange={(e) => handleBoxChange('01', e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Base retenciones [02]</Label>
                                        <Input type="number" value={boxes['02']} onChange={(e) => handleBoxChange('02', e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Retenciones [03]</Label>
                                        <Input type="number" value={boxes['03']} onChange={(e) => handleBoxChange('03', e.target.value)} />
                                    </div>
                                </div>
                            </section>
                            <section className="space-y-4 bg-muted/30 p-4 rounded-xl">
                                <h3 className="font-semibold text-lg">Total Liquidación</h3>
                                <div className="flex items-center justify-between">
                                    <span>Total a ingresar [05]</span>
                                    <Badge className="text-xl px-4 py-1 bg-primary">
                                        {formatCurrency(boxes['05'] || 0)}
                                    </Badge>
                                </div>
                            </section>
                        </div>
                    )}

                </ScrollArea>

                <DialogFooter className="px-6 py-4 border-t bg-muted/40">
                    <Button variant="outline" onClick={onClose}>Cancelar</Button>
                    <Button className="bg-blue-600 hover:bg-blue-700">
                        <FileCheck className="mr-2 h-4 w-4" />
                        Generar Borrador PDF
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
