
'use client';

import { useState, useMemo, useEffect, useContext, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    Sparkles, FileText, Copy, Download, Mail, Loader2, CalendarIcon,
    BarChart3, PieChart, Activity, TrendingUp, ChevronRight, Printer,
    Trash2
} from 'lucide-react';
import { AuthContext } from '@/context/auth-context';
import { collection, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { Project } from '../proyectos/page';
import jsPDF from 'jspdf';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';
import Image from 'next/image';


export default function InformesPage() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [generatedReport, setGeneratedReport] = useState<string | null>(null);
    const printableRef = useRef<HTMLDivElement>(null);
    const [isDownloading, setIsDownloading] = useState(false);
    const [period, setPeriod] = useState<string>('mes');
    const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);


    useEffect(() => {
        if (!db || !user) {
            setLoading(false);
            return;
        }
        setLoading(true);
        const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const docsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
            setProjects(docsList);
            setLoading(false);
        }, (error) => {
            toast({ variant: 'destructive', title: 'Error de Permisos', description: 'No se pudieron cargar los proyectos. Revisa tus reglas de seguridad de Firestore.' });
            setLoading(false);
        });
        return () => unsubscribe();
    }, [user, toast]);

    const handleGenerateReport = () => {
        setGeneratedReport(`**Informe de Progreso - Resumen Interno (Q3 2024)**

**1. Resumen Ejecutivo:**
El proyecto "Desarrollo Web Corporativa" para Tech Solutions avanza según lo planeado, con un 75% de las tareas completadas. El equipo ha mostrado un rendimiento excelente, superando los hitos clave de diseño y desarrollo inicial. El presupuesto se mantiene dentro de los límites establecidos, con un gasto actual del 60%.

**2. Hitos Clave Completados:**
-   **Diseño UI/UX Aprobado:** 15 de Julio, 2024
-   **Desarrollo del Frontend (Componentes Principales):** 1 de Agosto, 2024
-   **Configuración del Backend y Base de Datos:** 10 de Agosto, 2024

**3. Próximos Pasos:**
-   Integración del CMS y funcionalidades del blog.
-   Fase de Pruebas y QA.
-   Lanzamiento y despliegue final.

**4. Riesgos y Mitigaciones:**
-   **Riesgo:** Posible retraso en la entrega de contenido por parte del cliente.
-   **Mitigación:** Se ha establecido un calendario de contenido compartido y recordatorios automáticos.
`);
    };

    const handleDownloadPdf = async () => {
        const reportElement = printableRef.current;
        if (!reportElement || !generatedReport) return;
        setIsDownloading(true);

        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const margin = 15;
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const textWidth = pdfWidth - margin * 2;

            let cursorY = 20;

            // --- Render Header with html2canvas ---
            const headerElement = reportElement.querySelector('#report-header');
            if (headerElement) {
                const canvas = await import('html2canvas').then(mod => mod.default);
                const headerCanvas = await canvas(headerElement as HTMLElement, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: null,
                });
                const imgData = headerCanvas.toDataURL('image/png');
                const imgProps = pdf.getImageProperties(imgData);
                const headerHeight = (imgProps.height * pdfWidth) / imgProps.width;
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, headerHeight);
                cursorY = headerHeight + 10; // Start position after dynamic header
            }

            // --- Render Text Content with jsPDF ---
            pdf.setFontSize(11);
            pdf.setTextColor(40);

            const lines = pdf.splitTextToSize(generatedReport, textWidth);

            lines.forEach((line: string) => {
                if (cursorY > pdf.internal.pageSize.getHeight() - margin) {
                    pdf.addPage();
                    cursorY = margin;
                }
                pdf.text(line, margin, cursorY);
                cursorY += 7; // Line height
            });


            pdf.save('informe-generado.pdf');

        } catch (error) {
            console.error('Error al generar el PDF:', error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo generar el informe en PDF.' });
        } finally {
            setIsDownloading(false);
        }
    };

    const handleCopyToClipboard = () => {
        if (!generatedReport) return;
        navigator.clipboard.writeText(generatedReport).then(() => {
            toast({
                title: 'Informe Copiado',
                description: 'El contenido del informe ha sido copiado al portapapeles.',
            });
        });
    };


    return (
        <div className="space-y-8 pb-12 pt-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Panel de Configuración Izquierda */}
                <div className="lg:col-span-4 space-y-6">
                    <Card className="border-none shadow-xl bg-slate-900 text-white overflow-hidden rounded-[2.5rem]">
                        <CardHeader className="p-8 pb-4">
                            <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center mb-4">
                                <BarChart3 className="h-5 w-5 text-indigo-400" />
                            </div>
                            <CardTitle className="text-2xl font-black tracking-tight">Constructor de Informes</CardTitle>
                            <p className="text-slate-400 text-sm font-medium">Configura los parámetros para que la IA genere un análisis detallado.</p>
                        </CardHeader>
                        <CardContent className="p-8 pt-4 space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Origen de Datos</Label>
                                    <Select>
                                        <SelectTrigger className="bg-white/5 border-white/10 rounded-xl h-11 text-slate-200">
                                            <SelectValue placeholder="Todos los proyectos" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-700 text-slate-200 rounded-xl">
                                            <SelectItem value="todos">Todos los proyectos</SelectItem>
                                            {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Enfoque Analítico</Label>
                                    <Select>
                                        <SelectTrigger className="bg-white/5 border-white/10 rounded-xl h-11 text-slate-200">
                                            <SelectValue placeholder="Tipo de Informe" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-700 text-slate-200 rounded-xl">
                                            <SelectItem value="progreso">🚀 Informe de Progreso</SelectItem>
                                            <SelectItem value="financiero">💰 Resumen Financiero</SelectItem>
                                            <SelectItem value="tareas">✔️ Detalle de Tareas</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Público Objetivo</Label>
                                    <Select>
                                        <SelectTrigger className="bg-white/5 border-white/10 rounded-xl h-11 text-slate-200">
                                            <SelectValue placeholder="Destinatario" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-700 text-slate-200 rounded-xl">
                                            <SelectItem value="interno">Resumen Directivo</SelectItem>
                                            <SelectItem value="cliente">Reporte de Cliente</SelectItem>
                                            <SelectItem value="equipo">Instrucciones de Equipo</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Rango Temporal</Label>
                                    <Select value={period} onValueChange={setPeriod}>
                                        <SelectTrigger className="bg-white/5 border-white/10 rounded-xl h-11 text-slate-200">
                                            <SelectValue placeholder="Periodo" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-700 text-slate-200 rounded-xl">
                                            <SelectItem value="semana">Última Semana</SelectItem>
                                            <SelectItem value="mes">Último Mes</SelectItem>
                                            <SelectItem value="trimestre">Último Trimestre</SelectItem>
                                            <SelectItem value="custom">Personalizado...</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {period === 'custom' && (
                                    <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant={"outline"} className={cn("w-full h-11 justify-start text-left font-medium bg-white/5 border-white/10 rounded-xl text-slate-200")}>
                                                    <CalendarIcon className="mr-2 h-4 w-4 text-indigo-400" />
                                                    {customDateRange?.from ? (
                                                        customDateRange.to ? (<>{format(customDateRange.from, "dd MMM")} - {format(customDateRange.to, "dd MMM")}</>) : (format(customDateRange.from, "dd MMM"))
                                                    ) : (<span>Elegir rango</span>)}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0 border-none shadow-2xl rounded-2xl overflow-hidden" align="start">
                                                <Calendar
                                                    mode="range"
                                                    selected={customDateRange}
                                                    onSelect={setCustomDateRange}
                                                    locale={es}
                                                    numberOfMonths={1}
                                                    classNames={{
                                                        months: "p-4 bg-slate-900 text-white",
                                                        day_selected: "bg-indigo-600 text-white rounded-lg",
                                                        day_today: "bg-slate-800 text-indigo-400 rounded-lg underline",
                                                        day: "h-9 w-9 text-center text-sm p-0 rounded-lg hover:bg-white/10 transition-colors",
                                                        head_cell: "text-slate-500 font-bold text-[10px] uppercase w-9",
                                                    }}
                                                />
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                )}
                            </div>

                            <Button
                                className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black uppercase tracking-wider shadow-lg shadow-indigo-500/20 active:scale-95 transition-all mt-4"
                                onClick={handleGenerateReport}
                            >
                                <Sparkles className="mr-2 h-5 w-5" />
                                Generar Inteligencia
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* Visualizador de Documento Derecha */}
                <div className="lg:col-span-8">
                    <div className="relative group">
                        {/* Barra de Herramientas Flotante */}
                        {generatedReport && (
                            <div className="absolute -top-6 right-8 z-20 flex items-center gap-2 bg-white p-2 rounded-2xl shadow-xl border border-slate-100 animate-in fade-in slide-in-from-bottom-2">
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl" onClick={handleCopyToClipboard}><Copy className="h-4 w-4" /></Button>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Copiar Texto</p></TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl" onClick={handleDownloadPdf} disabled={isDownloading}>
                                                {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Descargar PDF</p></TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl"><Printer className="h-4 w-4" /></Button>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Imprimir</p></TooltipContent>
                                    </Tooltip>
                                    <div className="w-[1px] h-6 bg-slate-100 mx-1" />
                                    <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-400 hover:text-rose-500 rounded-xl" onClick={() => setGeneratedReport(null)}><Trash2 className="h-4 w-4" /></Button>
                                </TooltipProvider>
                            </div>
                        )}

                        <Card className={cn(
                            "border-none shadow-2xl transition-all duration-500 relative overflow-hidden",
                            generatedReport ? "bg-slate-200/50 p-12 min-h-[800px]" : "bg-white/50 border-2 border-dashed border-slate-200 flex items-center justify-center min-h-[600px] rounded-[3rem]"
                        )}>
                            {generatedReport ? (
                                <div
                                    ref={printableRef}
                                    className="bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-sm p-12 mx-auto max-w-[800px] min-h-[1000px] relative animate-in zoom-in-95 duration-500"
                                >
                                    {/* Cabecera del Documento */}
                                    <header id="report-header" className="flex justify-between items-start mb-12 pb-8 border-b-2 border-slate-100">
                                        <div className="space-y-4">
                                            <div className="h-12 w-32 bg-slate-100 rounded-lg flex items-center justify-center overflow-hidden">
                                                <Image
                                                    src="https://firebasestorage.googleapis.com/v0/b/emprende-total.firebasestorage.app/o/logo1.jpg?alt=media&token=a1592962-ac39-48cb-8cc1-55d21909329e"
                                                    alt="Logo"
                                                    width={110}
                                                    height={40}
                                                    className="opacity-80 grayscale contrast-125"
                                                />
                                            </div>
                                            <div>
                                                <h2 className="font-black text-xl text-slate-900 uppercase tracking-tight">{user?.company?.name || 'Compañía Operativa'}</h2>
                                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{user?.company?.cif || 'CIF: B-00000000'}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="inline-block px-4 py-1 rounded-full bg-indigo-600 text-[10px] font-black text-white uppercase tracking-widest mb-4">
                                                Documento Oficial
                                            </div>
                                            <h3 className="text-3xl font-light text-slate-900 tracking-tighter">Análisis de <span className="font-black">Operaciones</span></h3>
                                            <p className="text-sm font-medium text-slate-400 pt-1">Expedido: {format(new Date(), "dd 'de' MMMM, yyyy", { locale: es })}</p>
                                        </div>
                                    </header>

                                    {/* Cuerpo del Informe */}
                                    <Textarea
                                        value={generatedReport}
                                        onChange={(e) => setGeneratedReport(e.target.value)}
                                        className="w-full min-h-[700px] border-none focus-visible:ring-0 p-0 text-slate-700 leading-relaxed font-serif text-lg resize-none placeholder:text-slate-300"
                                        placeholder="Empieza a escribir el informe..."
                                    />

                                    {/* Pie de Página */}
                                    <footer className="mt-12 pt-8 border-t border-slate-50 text-[10px] text-slate-300 flex justify-between items-center italic">
                                        <p>Generado automáticamente por el motor de IA de Draiton</p>
                                        <p>Página 1 de 1</p>
                                    </footer>
                                </div>
                            ) : (
                                <div className="text-center space-y-6 max-w-sm">
                                    <div className="h-20 w-20 rounded-[2rem] bg-indigo-50 flex items-center justify-center mx-auto shadow-inner">
                                        <PieChart className="h-10 w-10 text-indigo-400" />
                                    </div>
                                    <div>
                                        <h4 className="text-xl font-black text-slate-900">Sin Datos para Mostrar</h4>
                                        <p className="text-slate-400 font-medium px-4">Configura los parámetros en el panel izquierdo y pulsa "Generar Inteligencia".</p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        className="rounded-xl border-slate-200 text-slate-400 hover:text-slate-900 transition-all font-bold"
                                        onClick={handleGenerateReport}
                                    >
                                        Cargar Ejemplo Rápido
                                    </Button>
                                </div>
                            )}
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
