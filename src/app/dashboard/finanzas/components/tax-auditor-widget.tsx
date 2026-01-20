'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertCircle, CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Expense } from '../../gastos/page';

interface TaxAuditorWidgetProps {
    expenses: Expense[];
}

interface AuditIssue {
    id: string;
    type: 'warning' | 'error' | 'info';
    message: string;
    expenseId: string;
    expenseAmount: number;
    expenseDate: Date;
}

export function TaxAuditorWidget({ expenses }: TaxAuditorWidgetProps) {
    // 1. Lógica de Análisis (Heurística)
    const issues: AuditIssue[] = [];

    expenses.forEach((exp, index) => {
        const date = new Date(exp.fecha);
        const day = date.getDay();
        const isWeekend = day === 0 || day === 6;

        // Fallback para ID si viene undefined (evita error de keys duplicadas)
        const safeId = exp.id || `unknown-${index}-${Date.now()}`;

        // Regla 1: Gastos en Fin de Semana
        if (isWeekend) {
            issues.push({
                id: `weekend-${safeId}`,
                type: 'warning',
                message: 'Gasto registrado en fin de semana. Asegúrate de que está vinculado a la actividad.',
                expenseId: safeId,
                expenseAmount: exp.importe,
                expenseDate: date
            });
        }

        // Regla 2: Importe elevado sin factura (Simulado por ahora si no tenemos campo "hasInvoice")
        if (exp.importe > 1000) {
            issues.push({
                id: `high-${safeId}`,
                type: 'info',
                message: 'Importe superior a 1000€. Hacienda requiere factura completa y justificante de pago.',
                expenseId: safeId,
                expenseAmount: exp.importe,
                expenseDate: date
            });
        }
    });

    // Calcular "Salud Fiscal"
    const riskScore = Math.max(0, 100 - (issues.length * 5)); // Cada issue baja 5 puntos

    let statusColor = 'text-emerald-500';
    let statusText = 'Excelente';
    if (riskScore < 90) { statusColor = 'text-amber-500'; statusText = 'Con Riesgos'; }
    if (riskScore < 70) { statusColor = 'text-red-500'; statusText = 'Atención Requerida'; }

    return (
        <Card className="border-l-4 border-l-indigo-500 shadow-sm">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Search className="h-5 w-5 text-indigo-600" />
                            Auditor Virtual IA
                        </CardTitle>
                        <CardDescription>Análisis de deducibilidad en tiempo real</CardDescription>
                    </div>
                    <div className="text-right">
                        <div className={`text-2xl font-bold ${statusColor}`}>{riskScore}%</div>
                        <div className="text-xs text-muted-foreground">Salud Fiscal</div>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {issues.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-4 text-center text-muted-foreground h-[200px]">
                        <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-2" />
                        <p className="font-medium text-foreground">Todo parece correcto</p>
                        <p className="text-sm">No se han detectado riesgos de deducibilidad en este periodo.</p>
                    </div>
                ) : (
                    <ScrollArea className="h-[200px] w-full pr-4">
                        <div className="space-y-3">
                            {issues.map(issue => (
                                <div key={issue.id} className="flex gap-3 p-3 rounded-lg bg-muted/50 border hover:bg-muted transition-colors">
                                    <div className="mt-0.5">
                                        {issue.type === 'warning' ? <AlertTriangle className="h-4 w-4 text-amber-500" /> : <AlertCircle className="h-4 w-4 text-blue-500" />}
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm font-medium leading-none">{issue.message}</p>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <span>{format(issue.expenseDate, "d MMM yyyy", { locale: es })}</span>
                                            <span>•</span>
                                            <span className="font-semibold text-foreground">{issue.expenseAmount.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                )}
            </CardContent>
        </Card>
    );
}
