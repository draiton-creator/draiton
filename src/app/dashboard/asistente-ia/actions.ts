
'use server';

import { taxAssistant } from '@/ai/flows/tax-assistant-flow';
import { fiscalAssistant } from '@/ai/flows/fiscal-assistant';
import { type MessageData } from 'genkit/model';
import { generateBusinessIdeas, GenerateBusinessIdeasOutput } from '@/ai/flows/generate-business-ideas';

export async function askBusinessAssistantAction(
    history: MessageData[],
    message: string,
    documentContent: string | null,
    fiscalContext?: {
        income?: number;
        expenses?: number;
        ivaDevengado?: number;
        ivaSoportado?: number;
        netProfit?: number;
        invoiceCount?: number;
        expenseCount?: number;
        incomeTotal?: number;
        expensesTotal?: number;
        ivaDevengadoTotal?: number;
        ivaSoportadoTotal?: number;
        netProfitTotal?: number;
        invoiceCountTotal?: number;
        expenseCountTotal?: number;
        regime?: string;
    }
): Promise<{ response: string | null; error: string | null; }> {
    try {
        // Determinar si el mensaje está relacionado con modelos fiscales o datos fiscales
        const lowerMessage = message.toLowerCase();
        let taxModel: 'Modelo 303 (IVA)' | 'Modelo 130 (IRPF)' | 'Modelo 111 (Retenciones)' | 'Modelo 347 (Operaciones con terceros)' | null = null;

        if (lowerMessage.includes('modelo 303') || lowerMessage.includes('iva')) {
            taxModel = 'Modelo 303 (IVA)';
        } else if (lowerMessage.includes('modelo 130') || lowerMessage.includes('irpf')) {
            taxModel = 'Modelo 130 (IRPF)';
        } else if (lowerMessage.includes('modelo 111') || lowerMessage.includes('retenciones')) {
            taxModel = 'Modelo 111 (Retenciones)';
        } else if (lowerMessage.includes('modelo 347') || lowerMessage.includes('operaciones')) {
            taxModel = 'Modelo 347 (Operaciones con terceros)';
        }

        // Detectar si el mensaje está relacionado con datos fiscales generales
        const isFinancialQuery = lowerMessage.includes('beneficio') ||
                                 lowerMessage.includes('ingresos') ||
                                 lowerMessage.includes('gastos') ||
                                 lowerMessage.includes('iva') ||
                                 lowerMessage.includes('irpf') ||
                                 lowerMessage.includes('fiscal') ||
                                 lowerMessage.includes('contable') ||
                                 lowerMessage.includes('ganancias') ||
                                 lowerMessage.includes('pérdidas') ||
                                 lowerMessage.includes('neto') ||
                                 lowerMessage.includes('bruto') ||
                                 lowerMessage.includes('factura') ||
                                 lowerMessage.includes('facturas') ||
                                 lowerMessage.includes('gasto') ||
                                 lowerMessage.includes('gastos') ||
                                 lowerMessage.includes('número') ||
                                 lowerMessage.includes('cantidad');

        // Si se detecta un modelo fiscal y hay contexto fiscal, usar fiscalAssistant
        if (taxModel && fiscalContext) {
            const result = await fiscalAssistant({
                taxModel,
                income: fiscalContext.income || 0,
                expenses: fiscalContext.expenses || 0,
                ivaDevengado: fiscalContext.ivaDevengado,
                ivaSoportado: fiscalContext.ivaSoportado,
                netProfit: fiscalContext.netProfit,
                regime: fiscalContext.regime as any,
                notes: message
            });

            // Convertir el resultado a texto legible
            let response = `**Resumen del ${result.modelSummary}**\n\n`;
            response += `**Instrucciones para rellenar:**\n`;
            result.instructions.forEach(instruction => {
                response += `- **${instruction.field}**: ${instruction.value} - ${instruction.explanation}\n`;
            });
            response += `\n**Resultado final:** ${result.finalResult}\n`;
            response += `\n**Notas importantes:** ${result.importantNotes}`;

            return { response, error: null };
        }
        // Si es una consulta fiscal general y hay contexto fiscal, proporcionar información basada en el contexto
        else if (isFinancialQuery && fiscalContext) {
            // Generar respuesta basada en el contexto fiscal disponible
            let response = "📊 **Información Fiscal Actual:**\n\n";

            // Detectar si la pregunta es específicamente sobre facturas o gastos
            const isInvoiceQuery = lowerMessage.includes('factura') || lowerMessage.includes('facturas');
            const isExpenseQuery = lowerMessage.includes('gasto') || lowerMessage.includes('gastos');

            // Detectar si se pregunta por un año específico
            const yearMatch = message.match(/\b(202[0-9]|20[3-9][0-9]|[2-9][0-9]{3})\b/);
            const specificYear = yearMatch ? parseInt(yearMatch[0]) : null;

            // Usar datos filtrados por año si se solicitó un año específico, de lo contrario usar totales acumulados
            const useSpecificYearData = specificYear !== null;
            const invoiceCount = useSpecificYearData ? fiscalContext.invoiceCount : fiscalContext.invoiceCountTotal;
            const expenseCount = useSpecificYearData ? fiscalContext.expenseCount : fiscalContext.expenseCountTotal;
            const income = useSpecificYearData ? fiscalContext.income : fiscalContext.incomeTotal;
            const expenses = useSpecificYearData ? fiscalContext.expenses : fiscalContext.expensesTotal;
            const netProfit = useSpecificYearData ? fiscalContext.netProfit : fiscalContext.netProfitTotal;
            const ivaDevengado = useSpecificYearData ? fiscalContext.ivaDevengado : fiscalContext.ivaDevengadoTotal;
            const ivaSoportado = useSpecificYearData ? fiscalContext.ivaSoportado : fiscalContext.ivaSoportadoTotal;

            if (isInvoiceQuery && invoiceCount !== undefined) {
                const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                response += `• **Número de facturas registradas${yearText}:** ${invoiceCount}\n`;
            } else if (!isInvoiceQuery) {
                if (income !== undefined) {
                    const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                    response += `• **Ingresos${yearText}:** ${income.toFixed(2)} €\n`;
                }
                if (invoiceCount !== undefined) {
                    const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                    response += `• **Número de facturas registradas${yearText}:** ${invoiceCount}\n`;
                }
            }

            if (isExpenseQuery && expenseCount !== undefined) {
                const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                response += `• **Número de gastos registrados${yearText}:** ${expenseCount}\n`;
            } else if (!isExpenseQuery) {
                if (expenses !== undefined) {
                    const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                    response += `• **Gastos${yearText}:** ${expenses.toFixed(2)} €\n`;
                }
                if (expenseCount !== undefined) {
                    const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                    response += `• **Número de gastos registrados${yearText}:** ${expenseCount}\n`;
                }
            }

            if (netProfit !== undefined && !isInvoiceQuery && !isExpenseQuery) {
                const profitText = netProfit >= 0 ? "beneficio" : "pérdida";
                const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                response += `• **Beneficio/Pérdida neta${yearText}:** ${Math.abs(netProfit).toFixed(2)} € (${profitText})\n`;
            }
            if (ivaDevengado !== undefined && !isInvoiceQuery && !isExpenseQuery) {
                const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                response += `• **IVA devengado${yearText}:** ${ivaDevengado.toFixed(2)} €\n`;
            }
            if (ivaSoportado !== undefined && !isInvoiceQuery && !isExpenseQuery) {
                const yearText = specificYear ? ` en ${specificYear}` : ' totales';
                response += `• **IVA soportado${yearText}:** ${ivaSoportado.toFixed(2)} €\n`;
            }

            response += `\nEsta información se basa en tus datos actuales en el sistema. Si necesitas información sobre un período específico o modelos fiscales, indícamelo.`;

            return { response, error: null };
        } else {
            // Si no hay contexto fiscal o no se detecta modelo, usar el asistente general
            const result = await taxAssistant({ history, message, documentContent });
            return { response: result.response, error: null };
        }
    } catch (e: any) {
        console.error(e);
        return { response: null, error: 'Ha ocurrido un error al contactar al asistente. Inténtalo de nuevo.' };
    }
}
