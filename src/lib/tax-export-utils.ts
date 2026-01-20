
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import { Document } from '@/app/dashboard/documentos/page';
import { Expense } from '@/app/dashboard/gastos/page';

export async function generateAdvisorPack(
    periodName: string,
    year: string,
    invoices: Document[],
    expenses: Expense[],
    summary: { iva: number; irpf: number; total: number }
) {
    const zip = new JSZip();
    const folderName = `Cierre_${periodName}_${year}`;
    const root = zip.folder(folderName);

    if (!root) throw new Error("No se pudo crear la carpeta ZIP");

    // 1. GENERAR CSV FACTURAS EMITIDAS (Ingresos)
    const invoicesHeader = ["Fecha", "Numero", "Cliente NIF", "Cliente Nombre", "Base Imponible", "IVA", "Total", "Estado"].join(",") + "\n";
    const invoicesRows = invoices.map(inv => {
        const date = format(inv.fechaEmision instanceof Date ? inv.fechaEmision : new Date(), 'dd/MM/yyyy');
        return [
            date,
            inv.numero,
            inv.clienteCif || '',
            `"${inv.cliente || ''}"`, // Quote strings with spaces
            inv.subtotal.toFixed(2),
            inv.impuestos.toFixed(2),
            inv.importe.toFixed(2),
            inv.estado
        ].join(",");
    }).join("\n");

    root.file("Libro_Registro_Facturas_Emitidas.csv", invoicesHeader + invoicesRows);

    // 2. GENERAR CSV GASTOS (Facturas Recibidas)
    const expensesHeader = ["Fecha", "Proveedor", "Concepto", "Base/Total", "Categoria"].join(",") + "\n";
    const expensesRows = expenses.map(exp => {
        const date = format(exp.fecha instanceof Date ? exp.fecha : new Date(), 'dd/MM/yyyy');
        return [
            date,
            `"${exp.proveedor || ''}"`,
            `"${exp.descripcion || ''}"`,
            exp.importe.toFixed(2),
            exp.categoria
        ].join(",");
    }).join("\n");

    root.file("Libro_Registro_Gastos.csv", expensesHeader + expensesRows);

    // 3. GENERAR RESUMEN TEXTO/INFO
    const summaryContent = `
RESUMEN FISCAL - ${periodName} ${year}
----------------------------------------
Generado automáticamente por Draiton

IVA Devengado (Ingresos): ${invoices.reduce((acc, i) => acc + i.impuestos, 0).toFixed(2)} €
IVA Soportado (Gastos est.): ${(expenses.reduce((acc, e) => acc + e.importe, 0) * 0.21 / 1.21).toFixed(2)} €
----------------------------------------
Resultado IVA Estimado: ${summary.iva.toFixed(2)} €

IRPF Estimado (20% Beneficio): ${summary.irpf.toFixed(2)} €

Total Facturas Emitidas: ${invoices.length}
Total Gastos Registrados: ${expenses.length}
    `;

    root.file("Resumen_Ejecutivo.txt", summaryContent);

    // 4. GENERAR EL ARCHIVO FINAL
    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, `Pack_Asesor_${periodName}_${year}.zip`);
}
