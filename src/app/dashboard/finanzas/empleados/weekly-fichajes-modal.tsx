'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, isSameDay, eachDayOfInterval, startOfWeek, endOfWeek, isMonday, isFriday, addWeeks, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Fichaje, Employee } from './types';
import { Clock, Coffee, LogOut, LogIn, Calendar, Edit3, Save, X, Download } from 'lucide-react';
import { useState, useEffect, useContext } from 'react';
import { doc, updateDoc, getDoc, Timestamp, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RequestFichajeChangeModal } from './request-fichaje-change-modal';
import { EditFichajeModal } from './edit-fichaje-modal';


interface WeeklyFichajesModalProps {
    isOpen: boolean;
    onClose: () => void;
    employee: Employee;
    fichajes: Fichaje[];
    selectedDate?: Date; // Fecha de referencia para la semana
}

export function WeeklyFichajesModal({
    isOpen,
    onClose,
    employee,
    fichajes,
    selectedDate = new Date()
}: WeeklyFichajesModalProps) {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();

    // Estado para la fecha seleccionada
    const [currentWeekDate, setCurrentWeekDate] = useState<Date>(selectedDate);
    const [fichajeToEditOrRequest, setFichajeToEditOrRequest] = useState<Fichaje | null>(null);
    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    // Obtener la semana actual basada en la fecha seleccionada
    const weekStart = startOfWeek(currentWeekDate, { weekStartsOn: 1 }); // Lunes
    const weekEnd = endOfWeek(currentWeekDate, { weekStartsOn: 1 }); // Domingo

    // Funciones para navegar entre semanas
    const goToPreviousWeek = () => {
        setCurrentWeekDate(prev => addWeeks(prev, -1));
    };

    const goToNextWeek = () => {
        setCurrentWeekDate(prev => addWeeks(prev, 1));
    };

    const goToCurrentWeek = () => {
        setCurrentWeekDate(new Date());
    };

    const handleFichajeEditClick = (fichaje: Fichaje) => {
        setFichajeToEditOrRequest(fichaje);
        // Check if the current user is the owner (admin) of the employee
        if (user?.uid === employee.ownerId) {
            setIsEditModalOpen(true);
        } else {
            setIsRequestModalOpen(true);
        }
    };

    // Función para generar el PDF de la hoja de cálculo
    const generatePDF = async () => {
        const pdfDoc = new jsPDF();

        // Agrupar fichajes por día
        const fichajesByDay = fichajes.reduce((acc, fichaje) => {
            const dayKey = format(fichaje.timestamp, 'yyyy-MM-dd');
            if (!acc[dayKey]) {
                acc[dayKey] = [];
            }
            acc[dayKey].push(fichaje);
            return acc;
        }, {} as Record<string, Fichaje[]>);

        // Calcular horas trabajadas por día
        const calculateDailyHours = (dayFichajes: Fichaje[]) => {
            if (!dayFichajes || dayFichajes.length === 0) return { hours: 0, minutes: 0, entries: [], breaks: [] };

            // Ordenar fichajes por hora
            const sortedFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

            const entries = sortedFichajes.filter(f => f.type === 'Entrada');
            const exits = sortedFichajes.filter(f => f.type === 'Salida');

            // Separar pausas
            const breaks = sortedFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

            // Calcular horas trabajadas considerando posibles múltiples sesiones
            let totalMinutes = 0;

            // Agrupar entradas y salidas en sesiones
            for (let i = 0; i < entries.length; i++) {
                const entry = entries[i];

                // Encontrar la siguiente salida después de esta entrada
                const nextExits = exits.filter(exit => exit.timestamp >= entry.timestamp);
                if (nextExits.length > 0) {
                    const exit = nextExits[0]; // Tomamos la primera salida después de la entrada

                    // Calcular minutos trabajados en esta sesión
                    let sessionMinutes = (exit.timestamp.getTime() - entry.timestamp.getTime()) / (1000 * 60);

                    // Restar pausas que ocurrieron durante esta sesión
                    const sessionBreaks = breaks.filter(breakEvent =>
                        breakEvent.timestamp > entry.timestamp && breakEvent.timestamp < exit.timestamp
                    );

                    // Agrupar pausas por inicio-fin
                    for (let j = 0; j < sessionBreaks.length; j++) {
                        if (sessionBreaks[j].type === 'Inicio Descanso') {
                            const nextBreak = sessionBreaks[j + 1];
                            if (nextBreak && nextBreak.type === 'Fin Descanso') {
                                const breakMinutes = (nextBreak.timestamp.getTime() - sessionBreaks[j].timestamp.getTime()) / (1000 * 60);
                                sessionMinutes -= breakMinutes;
                                j++; // Saltar el Fin Descanso ya procesado
                            }
                        }
                    }

                    totalMinutes += Math.max(0, sessionMinutes); // Asegurar que no sea negativo
                }
            }

            const hours = Math.floor(totalMinutes / 60);
            const minutes = Math.floor(totalMinutes % 60);

            return {
                hours,
                minutes,
                entries: entries.map(e => format(e.timestamp, 'HH:mm')),
                breaks: breaks.map(b => ({
                    type: b.type,
                    time: format(b.timestamp, 'HH:mm'),
                    details: b.breakDetails
                }))
            };
        };

        // Calcular horas totales de la semana
        const weeklyTotal = weekDays.reduce((total, day) => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayFichajes = fichajesByDay[dayKey] || [];
            const dailyHours = calculateDailyHours(dayFichajes);
            return total + dailyHours.hours * 60 + dailyHours.minutes;
        }, 0);

        const weeklyHours = Math.floor(weeklyTotal / 60);
        const weeklyMinutes = weeklyTotal % 60;

        // Agregar encabezado
        try {
            // Aquí se podría agregar el logo de la empresa si está disponible
            // Por ahora, pondremos el nombre de la empresa en lugar del logo
            pdfDoc.setFontSize(16);
            pdfDoc.setFont('helvetica', 'bold');
            pdfDoc.text('DRAITON', 20, 20);
            pdfDoc.setFont('helvetica', 'normal');
            pdfDoc.setFontSize(10);
            pdfDoc.text('Tu centro de operaciones para autónomos y pequeñas empresas', 20, 26);
        } catch (e) {
            console.error('Error al agregar el logo:', e);
        }

        // Título principal
        pdfDoc.setFontSize(18);
        pdfDoc.setFont('helvetica', 'bold');
        pdfDoc.text('Hoja de Cálculo de Fichajes', 105, 40, { align: 'center' });
        pdfDoc.setFont('helvetica', 'normal');

        // Datos del empleado
        pdfDoc.setFontSize(12);
        pdfDoc.setFont('helvetica', 'bold');
        pdfDoc.text('Datos del Empleado:', 20, 50);
        pdfDoc.setFont('helvetica', 'normal');
        pdfDoc.text(`Nombre: ${employee.name}`, 20, 56);
        pdfDoc.text(`Email: ${employee.email}`, 20, 62);
        pdfDoc.text(`Posición: ${employee.position}`, 20, 68);
        pdfDoc.text(`Semana: ${format(weekStart, 'dd/MM/yyyy', { locale: es })} - ${format(weekEnd, 'dd/MM/yyyy', { locale: es })}`, 20, 74);

        // Preparar datos para la tabla
        const tableData = weekDays.map(day => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayFichajes = fichajesByDay[dayKey] || [];
            const sortedDayFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

            // Obtener entradas y salidas
            const entries = sortedDayFichajes.filter(f => f.type === 'Entrada');
            const exits = sortedDayFichajes.filter(f => f.type === 'Salida');
            const breaks = sortedDayFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

            // Calcular horas del día
            const dailyHours = calculateDailyHours(dayFichajes);
            const dailyHoursStr = dailyHours.hours > 0 || dailyHours.minutes > 0
                ? `${String(dailyHours.hours).padStart(2, '0')}:${String(dailyHours.minutes).padStart(2, '0')}`
                : '--:--';

            return [
                format(day, 'EEE dd/MM', { locale: es }),
                entries.map(e => format(e.timestamp, 'HH:mm')).join(', ') || '-',
                breaks.filter(b => b.type === 'Inicio Descanso').map(b => format(b.timestamp, 'HH:mm')).join(', ') || '-',
                exits.map(e => format(e.timestamp, 'HH:mm')).join(', ') || '-',
                dailyHoursStr
            ];
        });

        // Agregar tabla con los datos
        autoTable(pdfDoc, {
            head: [['Día', 'Entradas', 'Inicio Descanso', 'Salidas', 'Horas Trabajadas']],
            body: tableData,
            startY: 115,
            styles: {
                fontSize: 10,
                cellPadding: 3
            },
            headStyles: {
                fillColor: [66, 133, 244], // Azul Google
                textColor: [255, 255, 255],
                fontSize: 11
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            }
        });

        // Agregar totales
        const finalY = (pdfDoc as any).lastAutoTable.finalY || 115;
        pdfDoc.setFontSize(12);
        pdfDoc.setFont('helvetica', 'bold');
        pdfDoc.text(`Total Semanal: ${String(weeklyHours).padStart(2, '0')}:${String(weeklyMinutes).padStart(2, '0')}`, 20, finalY + 15);
        pdfDoc.setFont('helvetica', 'normal');

        // Pie de página
        pdfDoc.setLineWidth(0.5);
        pdfDoc.line(20, pdfDoc.internal.pageSize.height - 25, pdfDoc.internal.pageSize.width - 20, pdfDoc.internal.pageSize.height - 25);
        pdfDoc.setFontSize(8);
        pdfDoc.text(`Generado el: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 20, pdfDoc.internal.pageSize.height - 15);
        pdfDoc.text('Documento Confidencial', pdfDoc.internal.pageSize.width - 60, pdfDoc.internal.pageSize.height - 15);

        // Guardar el PDF
        pdfDoc.save(`hoja-calculo-${employee.name}-${format(weekStart, 'yyyy-MM-dd')}.pdf`);
    };

    // Agrupar fichajes por día
    const fichajesByDay = fichajes.reduce((acc, fichaje) => {
        const dayKey = format(fichaje.timestamp, 'yyyy-MM-dd');
        if (!acc[dayKey]) {
            acc[dayKey] = [];
        }
        acc[dayKey].push(fichaje);
        return acc;
    }, {} as Record<string, Fichaje[]>);

    // Obtener todos los días de la semana (lunes a domingo)
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

    // Estados para añadir nuevos fichajes
    const [showAddFichajeForm, setShowAddFichajeForm] = useState(false);
    const [selectedDayForNewFichaje, setSelectedDayForNewFichaje] = useState<Date | null>(null);
    const [newFichajeTime, setNewFichajeTime] = useState('09:00');
    const [newFichajeType, setNewFichajeType] = useState<Fichaje['type']>('Entrada');
    const [newFichajeJustification, setNewFichajeJustification] = useState('');

    const handleAddNewFichaje = async (day: Date, employee: Employee) => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            return;
        }

        if (!newFichajeJustification.trim()) {
            toast({ variant: 'destructive', title: 'Error', description: 'La justificación es obligatoria.' });
            return;
        }

        try {
            const newDateTime = new Date(`${format(day, 'yyyy-MM-dd')}T${newFichajeTime}`);
            const fichajeData = {
                employeeId: employee.id,
                ownerId: employee.ownerId,
                employeeName: employee.name,
                type: newFichajeType,
                timestamp: Timestamp.fromDate(newDateTime),
                createdByAdmin: true,
                creationReason: newFichajeJustification.trim(),
                createdById: user.uid,
                createdByName: user.displayName || 'Usuario',
                createdAt: serverTimestamp(),
            };

            await addDoc(collection(db, 'fichajes'), fichajeData);

            toast({
                title: 'Fichaje añadido',
                description: `Se ha añadido un nuevo fichaje de ${newFichajeType} para el día.`
            });

            // Limpiar formulario y cerrar
            setShowAddFichajeForm(false);
            setNewFichajeTime('09:00');
            setNewFichajeType('Entrada');
            setNewFichajeJustification('');
        } catch (error) {
            console.error("Error adding fichaje:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo añadir el fichaje.' });
        }
    };

    // Calcular horas trabajadas por día
    const calculateDailyHours = (dayFichajes: Fichaje[]) => {
        if (!dayFichajes || dayFichajes.length === 0) return { hours: 0, minutes: 0, entries: [], breaks: [] };

        // Ordenar fichajes por hora
        const sortedFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
        
        const entries = sortedFichajes.filter(f => f.type === 'Entrada');
        const exits = sortedFichajes.filter(f => f.type === 'Salida');
        
        // Separar pausas
        const breaks = sortedFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');
        
        // Calcular horas trabajadas considerando posibles múltiples sesiones
        let totalMinutes = 0;
        
        // Agrupar entradas y salidas en sesiones
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            
            // Encontrar la siguiente salida después de esta entrada
            const nextExits = exits.filter(exit => exit.timestamp >= entry.timestamp);
            if (nextExits.length > 0) {
                const exit = nextExits[0]; // Tomamos la primera salida después de la entrada
                
                // Calcular minutos trabajados en esta sesión
                let sessionMinutes = (exit.timestamp.getTime() - entry.timestamp.getTime()) / (1000 * 60);
                
                // Restar pausas que ocurrieron durante esta sesión
                const sessionBreaks = breaks.filter(breakEvent => 
                    breakEvent.timestamp > entry.timestamp && breakEvent.timestamp < exit.timestamp
                );
                
                // Agrupar pausas por inicio-fin
                for (let j = 0; j < sessionBreaks.length; j++) {
                    if (sessionBreaks[j].type === 'Inicio Descanso') {
                        const nextBreak = sessionBreaks[j + 1];
                        if (nextBreak && nextBreak.type === 'Fin Descanso') {
                            const breakMinutes = (nextBreak.timestamp.getTime() - sessionBreaks[j].timestamp.getTime()) / (1000 * 60);
                            sessionMinutes -= breakMinutes;
                            j++; // Saltar el Fin Descanso ya procesado
                        }
                    }
                }
                
                totalMinutes += Math.max(0, sessionMinutes); // Asegurar que no sea negativo
            }
        }
        
        const hours = Math.floor(totalMinutes / 60);
        const minutes = Math.floor(totalMinutes % 60);
        
        return { 
            hours, 
            minutes, 
            entries: entries.map(e => format(e.timestamp, 'HH:mm')),
            breaks: breaks.map(b => ({
                type: b.type,
                time: format(b.timestamp, 'HH:mm'),
                details: b.breakDetails
            }))
        };
    };

    // Calcular horas totales de la semana
    const weeklyTotal = weekDays.reduce((total, day) => {
        const dayKey = format(day, 'yyyy-MM-dd');
        const dayFichajes = fichajesByDay[dayKey] || [];
        const dailyHours = calculateDailyHours(dayFichajes);
        return total + dailyHours.hours * 60 + dailyHours.minutes;
    }, 0);
    
    const weeklyHours = Math.floor(weeklyTotal / 60);
    const weeklyMinutes = weeklyTotal % 60;

    return (
        <>
            {fichajeToEditOrRequest && (
                <>
                    <RequestFichajeChangeModal
                        isOpen={isRequestModalOpen}
                        onClose={() => {
                            setIsRequestModalOpen(false);
                            setFichajeToEditOrRequest(null);
                        }}
                        fichaje={fichajeToEditOrRequest}
                    />
                    <EditFichajeModal
                        isOpen={isEditModalOpen}
                        onClose={() => {
                            setIsEditModalOpen(false);
                            setFichajeToEditOrRequest(null);
                        }}
                        fichaje={fichajeToEditOrRequest}
                    />
                </>
            )}
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
                    <DialogHeader className="flex-shrink-0">
                        <div className="flex justify-between items-start">
                            <div>
                                <DialogTitle>Detalle Semanal de Fichajes</DialogTitle>
                                <div className="flex items-center justify-between">
                                    <DialogDescription>
                                        {employee.name} - Semana del {format(weekStart, 'dd/MM/yyyy', { locale: es })} al {format(weekEnd, 'dd/MM/yyyy', { locale: es })} (Lunes a Domingo)
                                    </DialogDescription>
                                    <div className="flex items-center gap-1 ml-4">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={async () => {
                                                await generatePDF();
                                            }}
                                            className="h-7 px-2 text-xs"
                                        >
                                            <Download className="h-4 w-4 mr-1" />
                                            PDF
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={goToPreviousWeek}
                                            className="h-7 w-7 p-0"
                                        >
                                            &lt;
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={goToCurrentWeek}
                                            className="h-7 px-2 text-xs"
                                        >
                                            Hoy
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={goToNextWeek}
                                            className="h-7 w-7 p-0"
                                        >
                                            &gt;
                                        </Button>
                                    </div>
                                </div>
                            </div>
                            <Button variant="outline" onClick={onClose}>Cerrar</Button>
                        </div>
                    </DialogHeader>

                    <ScrollArea className="flex-grow max-h-[60vh] overflow-y-auto" style={{ height: '100%' }}>
                        <div className="space-y-6 py-4 pr-4">
                            {/* Tabla de resumen semanal */}
                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Día</th>
                                            <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Entradas</th>
                                            <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Pausas</th>
                                            <th className="p-3 text-left text-sm font-semibold text-gray-700 border-r">Salidas</th>
                                            <th className="p-3 text-left text-sm font-semibold text-gray-700">Horas Trabajadas</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {weekDays.map((day, index) => {
                                            const dayKey = format(day, 'yyyy-MM-dd');
                                            const dayFichajes = fichajesByDay[dayKey] || [];
                                            const dailyHours = calculateDailyHours(dayFichajes);

                                            // Obtener salidas para el día
                                            const exits = dayFichajes
                                                .filter(f => f.type === 'Salida')
                                                .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
                                                .map(f => format(f.timestamp, 'HH:mm'));

                                            return (
                                                <tr key={dayKey} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-25'}>
                                                    <td className="p-3 border-r border-b">
                                                        <div className="font-medium">{format(day, 'EEEE dd/MM', { locale: es })}</div>
                                                    </td>
                                                    <td className="p-3 border-r border-b">
                                                        <div className="space-y-1">
                                                            {dailyHours.entries.length > 0 ? (
                                                                dailyHours.entries.map((entry, idx) => (
                                                                    <div key={idx} className="flex items-center gap-2">
                                                                        <LogIn className="h-3 w-3 text-green-600" />
                                                                        <span>{entry}</span>
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <span className="text-gray-400 text-sm">-</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="p-3 border-r border-b">
                                                        <div className="space-y-1">
                                                            {dailyHours.breaks.length > 0 ? (
                                                                dailyHours.breaks.map((brk, idx) => (
                                                                    <div key={idx} className="flex items-center gap-2">
                                                                        <Coffee className={`h-3 w-3 ${brk.type.includes('Inicio') ? 'text-blue-600' : 'text-blue-800'}`} />
                                                                        <span>{brk.time} {brk.type.includes('Inicio') ? '(inicio)' : '(fin)'}</span>
                                                                        {brk.details && brk.details.type === 'justified' && (
                                                                            <Badge variant="outline" className="ml-1 text-[10px] px-1.5 py-0.5">
                                                                                {brk.details.justificationType || 'Justificada'}
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <span className="text-gray-400 text-sm">-</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="p-3 border-r border-b">
                                                        <div className="space-y-1">
                                                            {exits.length > 0 ? (
                                                                exits.map((exit, idx) => (
                                                                    <div key={idx} className="flex items-center gap-2">
                                                                        <LogOut className="h-3 w-3 text-red-600" />
                                                                        <span>{exit}</span>
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <span className="text-gray-400 text-sm">-</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="p-3 border-b">
                                                        <div className="font-bold text-lg">
                                                            {dailyHours.hours > 0 || dailyHours.minutes > 0
                                                                ? `${String(dailyHours.hours).padStart(2, '0')}:${String(dailyHours.minutes).padStart(2, '0')}`
                                                                : '--:--'}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}

                                        {/* Fila de total semanal */}
                                        <tr className="bg-gray-100 font-bold">
                                            <td className="p-3 border-r border-t">TOTAL SEMANA</td>
                                            <td className="p-3 border-r border-t"></td>
                                            <td className="p-3 border-r border-t"></td>
                                            <td className="p-3 border-r border-t"></td>
                                            <td className="p-3 border-t">
                                                <div className="font-black text-xl text-primary">
                                                    {`${String(weeklyHours).padStart(2, '0')}:${String(weeklyMinutes).padStart(2, '0')}`}
                                                </div>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            {/* Detalle completo de fichajes con scroll independiente */}
                            <div>
                                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                    <Calendar className="h-5 w-5" />
                                    Detalle Completo de Fichajes
                                </h3>

                                <div className="max-h-96 overflow-y-auto border rounded-lg p-2">
                                    <div className="space-y-4">
                                        {weekDays.map(day => {
                                            const dayKey = format(day, 'yyyy-MM-dd');
                                            const dayFichajes = fichajesByDay[dayKey] || [];
                                            const sortedDayFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

                                            return (
                                                <div key={dayKey} className="border rounded-lg p-4 bg-white">
                                                    <div className="flex justify-between items-center mb-2">
                                                        <h4 className="font-bold text-gray-700">
                                                            {format(day, 'EEEE dd/MM/yyyy', { locale: es })}
                                                        </h4>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => {
                                                                setSelectedDayForNewFichaje(day);
                                                                setShowAddFichajeForm(true);
                                                            }}
                                                        >
                                                            + Añadir Fichaje
                                                        </Button>
                                                    </div>

                                                    {sortedDayFichajes.length > 0 ? (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-1">
                                                            {sortedDayFichajes.map((fichaje, idx) => {
                                                                let icon, bgColor, textColor;

                                                                // Determinar si este fichaje tiene una solicitud pendiente
                                                                const hasPendingRequest = fichaje.requestStatus === 'pending';
                                                                const requestedTime = fichaje.requestedTimestamp ? new Date(fichaje.requestedTimestamp) : null;

                                                                switch (fichaje.type) {
                                                                    case 'Entrada':
                                                                        icon = <LogIn className="h-4 w-4" />;
                                                                        bgColor = hasPendingRequest ? 'bg-green-100' : 'bg-green-50';
                                                                        textColor = hasPendingRequest ? 'text-green-800' : 'text-green-700';
                                                                        break;
                                                                    case 'Salida':
                                                                        icon = <LogOut className="h-4 w-4" />;
                                                                        bgColor = hasPendingRequest ? 'bg-red-100' : 'bg-red-50';
                                                                        textColor = hasPendingRequest ? 'text-red-800' : 'text-red-700';
                                                                        break;
                                                                    case 'Inicio Descanso':
                                                                        icon = <Coffee className="h-4 w-4" />;
                                                                        bgColor = hasPendingRequest ? 'bg-blue-100' : 'bg-blue-50';
                                                                        textColor = hasPendingRequest ? 'text-blue-800' : 'text-blue-700';
                                                                        break;
                                                                    case 'Fin Descanso':
                                                                        icon = <Coffee className="h-4 w-4" />;
                                                                        bgColor = hasPendingRequest ? 'bg-blue-200' : 'bg-blue-100';
                                                                        textColor = hasPendingRequest ? 'text-blue-900' : 'text-blue-800';
                                                                        break;
                                                                    default:
                                                                        icon = <Clock className="h-4 w-4" />;
                                                                        bgColor = hasPendingRequest ? 'bg-gray-100' : 'bg-gray-50';
                                                                        textColor = hasPendingRequest ? 'text-gray-800' : 'text-gray-700';
                                                                }

                                                                return (
                                                                                                                                                                                                    <FichajeEditable
                                                                                                                                                                                                        key={`${fichaje.id}-${idx}`}
                                                                                                                                                                                                        fichaje={fichaje}
                                                                                                                                                                                                        bgColor={bgColor}
                                                                                                                                                                                                        textColor={textColor}
                                                                                                                                                                                                        icon={icon}
                                                                                                                                                                                                        hasPendingRequest={hasPendingRequest}
                                                                                                                                                                                                        requestedTime={requestedTime}
                                                                                                                                                                                                        onEditClick={handleFichajeEditClick}
                                                                                                                                                                                                    />                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <p className="text-gray-500 italic">No hay fichajes registrados para este día.</p>
                                                    )}

                                                    {/* Formulario para añadir nuevo fichaje */}
                                                    {showAddFichajeForm && selectedDayForNewFichaje &&
                                                     format(selectedDayForNewFichaje, 'yyyy-MM-dd') === dayKey && (
                                                        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                                            <h5 className="font-medium text-blue-800 mb-2">Añadir nuevo fichaje</h5>
                                                            <div className="space-y-2">
                                                                <div className="flex gap-2">
                                                                    <Input
                                                                        type="time"
                                                                        value={newFichajeTime}
                                                                        onChange={(e) => setNewFichajeTime(e.target.value)}
                                                                        className="w-24"
                                                                    />
                                                                    <Select value={newFichajeType} onValueChange={(value) => setNewFichajeType(value as 'Entrada' | 'Salida' | 'Inicio Descanso' | 'Fin Descanso')}>
                                                                        <SelectTrigger className="w-32">
                                                                            <SelectValue placeholder="Tipo" />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value="Entrada">Entrada</SelectItem>
                                                                            <SelectItem value="Salida">Salida</SelectItem>
                                                                            <SelectItem value="Inicio Descanso">Inicio Descanso</SelectItem>
                                                                            <SelectItem value="Fin Descanso">Fin Descanso</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                </div>
                                                                <Input
                                                                    placeholder="Justificación (obligatorio)"
                                                                    value={newFichajeJustification}
                                                                    onChange={(e) => setNewFichajeJustification(e.target.value)}
                                                                    className="text-sm"
                                                                />
                                                                <div className="flex gap-2 mt-2">
                                                                    <Button
                                                                        size="sm"
                                                                        onClick={() => handleAddNewFichaje(day, employee)}
                                                                        disabled={!newFichajeJustification.trim()}
                                                                        className="flex-1"
                                                                    >
                                                                        Añadir
                                                                    </Button>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={() => {
                                                                            setShowAddFichajeForm(false);
                                                                            setNewFichajeTime('09:00');
                                                                            setNewFichajeType('Entrada');
                                                                            setNewFichajeJustification('');
                                                                        }}
                                                                        className="flex-1"
                                                                    >
                                                                        Cancelar
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>
        </>
    );
}

interface FichajeEditableProps {
    fichaje: Fichaje;
    bgColor: string;
    textColor: string;
    icon: React.ReactNode;
    hasPendingRequest: boolean;
    requestedTime: Date | null;
    onEditClick: (fichaje: Fichaje) => void;
}

const FichajeEditable: React.FC<FichajeEditableProps> = ({ fichaje, bgColor, textColor, icon, hasPendingRequest, requestedTime, onEditClick }) => {
    const { toast } = useToast(); // Keep toast for potential errors
    // const [loading, setLoading] = useState(false); // No longer needed for internal save

    return (
        <div className={`p-2 rounded-md ${bgColor} flex items-center justify-between`}>
            <>
                <div className="flex items-center gap-2 flex-1">
                    <span className={textColor}>{icon}</span>
                    <span className={`font-medium ${textColor} truncate`}>{fichaje.type}</span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="text-xs">{isValid(fichaje.timestamp) ? format(fichaje.timestamp, 'HH:mm:ss') : '--:--:--'}</span>
                    {hasPendingRequest && requestedTime && (
                        <span className="text-xs opacity-60">
                            ({format(requestedTime, 'HH:mm')})
                        </span>
                    )}
                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => onEditClick(fichaje)}
                        // disabled={loading} // loading handled by parent or modals
                        className="h-6 w-6 p-0 ml-1"
                    >
                        <Edit3 className="h-3 w-3" />
                    </Button>
                </div>
            </>
        </div>
    );
};
