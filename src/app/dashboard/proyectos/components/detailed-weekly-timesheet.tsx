'use client';

import { useState, useMemo, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, isSameDay, eachDayOfInterval, startOfWeek, endOfWeek, addWeeks, subWeeks } from 'date-fns';
import { es } from 'date-fns/locale';
import { LogIn, LogOut, Coffee, Clock, Calendar as CalendarIcon, Edit3, Save, X, Download, AlertCircle } from 'lucide-react';
import { FichajeEditable } from './fichaje-editable';
import type { Fichaje, Employee, BreakDetails } from '../types';
import { Timestamp, serverTimestamp, collection, addDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RequestFichajeChangeModal } from '../../finanzas/empleados/request-fichaje-change-modal';
import { EditFichajeModal } from '../../finanzas/empleados/edit-fichaje-modal';

interface DetailedWeeklyTimesheetProps {
    employee: Employee;
    fichajes: Fichaje[];
    currentDate: Date; // A reference date within the week to display
}

// Helper function to calculate daily hours, copied from WeeklyFichajesModal
const calculateDailyHours = (dayFichajes: Fichaje[]) => {
    if (!dayFichajes || dayFichajes.length === 0) return { hours: 0, minutes: 0, entries: [], breaks: [] };

    const sortedFichajes = [...dayFichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    const entries = sortedFichajes.filter(f => f.type === 'Entrada');
    const exits = sortedFichajes.filter(f => f.type === 'Salida');
    const breaks = sortedFichajes.filter(f => f.type === 'Inicio Descanso' || f.type === 'Fin Descanso');

    let totalMinutes = 0;

    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const nextExits = exits.filter(exit => exit.timestamp >= entry.timestamp);
        if (nextExits.length > 0) {
            const exit = nextExits[0];
            let sessionMinutes = (exit.timestamp.getTime() - entry.timestamp.getTime()) / (1000 * 60);

            const sessionBreaks = breaks.filter(breakEvent =>
                breakEvent.timestamp > entry.timestamp && breakEvent.timestamp < exit.timestamp
            );

            for (let j = 0; j < sessionBreaks.length; j++) {
                if (sessionBreaks[j].type === 'Inicio Descanso') {
                    const nextBreak = sessionBreaks[j + 1];
                    if (nextBreak && nextBreak.type === 'Fin Descanso') {
                        const breakMinutes = (nextBreak.timestamp.getTime() - sessionBreaks[j].timestamp.getTime()) / (1000 * 60);
                        sessionMinutes -= breakMinutes;
                        j++;
                    }
                }
            }

            totalMinutes += Math.max(0, sessionMinutes);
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

export function DetailedWeeklyTimesheet({ employee, fichajes, currentDate }: DetailedWeeklyTimesheetProps) {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [currentWeekDate, setCurrentWeekDate] = useState<Date>(currentDate);

    const weekStart = startOfWeek(currentWeekDate, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentWeekDate, { weekStartsOn: 1 });

    const goToPreviousWeek = () => setCurrentWeekDate(prev => subWeeks(prev, 1));
    const goToNextWeek = () => setCurrentWeekDate(prev => addWeeks(prev, 1));
    const goToCurrentWeek = () => setCurrentWeekDate(new Date());

    const fichajesByDay = useMemo(() => {
        return fichajes.reduce((acc, fichaje) => {
            const dayKey = format(fichaje.timestamp, 'yyyy-MM-dd');
            if (!acc[dayKey]) {
                acc[dayKey] = [];
            }
            acc[dayKey].push(fichaje);
            return acc;
        }, {} as Record<string, Fichaje[]>);
    }, [fichajes]);

    const weekDays = useMemo(() => eachDayOfInterval({ start: weekStart, end: weekEnd }), [weekStart, weekEnd]);

    const weeklyTotal = useMemo(() => {
        return weekDays.reduce((total, day) => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayFichajes = fichajesByDay[dayKey] || [];
            const dailyHours = calculateDailyHours(dayFichajes);
            return total + dailyHours.hours * 60 + dailyHours.minutes;
        }, 0);
    }, [weekDays, fichajesByDay]);

    const weeklyHours = Math.floor(weeklyTotal / 60);
    const weeklyMinutes = weeklyTotal % 60;

    const [showAddFichajeForm, setShowAddFichajeForm] = useState(false);
    const [selectedDayForNewFichaje, setSelectedDayForNewFichaje] = useState<Date | null>(null);
    const [newFichajeTime, setNewFichajeTime] = useState('09:00');
    const [newFichajeType, setNewFichajeType] = useState<Fichaje['type']>('Entrada');
    const [newFichajeJustification, setNewFichajeJustification] = useState('');

    // Modal states
    const [fichajeToEditOrRequest, setFichajeToEditOrRequest] = useState<Fichaje | null>(null);
    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const handleFichajeEditClick = (fichaje: Fichaje) => {
        setFichajeToEditOrRequest(fichaje);
        // Check if the current user is the owner (admin) of the employee
        if (user?.uid === employee.ownerId) {
            setIsEditModalOpen(true);
        } else {
            setIsRequestModalOpen(true);
        }
    };


    const handleAddNewFichaje = async (day: Date) => {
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
                createdByAdmin: true, // This component is intended for employee (self-correction or viewing)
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

            setShowAddFichajeForm(false);
            setNewFichajeTime('09:00');
            setNewFichajeType('Entrada');
            setNewFichajeJustification('');
        } catch (error) {
            console.error("Error adding fichaje:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo añadir el fichaje.' });
        }
    };

    const generatePDF = async () => {
        const pdfDoc = new jsPDF();
        // ... (PDF generation logic from WeeklyFichajesModal - simplified for now, could be passed as prop or extracted to utility)

        // Placeholder for PDF generation
        pdfDoc.setFontSize(18);
        pdfDoc.text('Hoja de Cálculo de Fichajes (Vista Previa)', 10, 20);
        pdfDoc.setFontSize(12);
        pdfDoc.text(`Semana: ${format(weekStart, 'dd/MM/yyyy', { locale: es })} - ${format(weekEnd, 'dd/MM/yyyy', { locale: es })}`, 10, 30);
        pdfDoc.text(`Empleado: ${employee.name}`, 10, 40);

        const tableData = weekDays.map(day => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayFichajes = fichajesByDay[dayKey] || [];
            const dailyHours = calculateDailyHours(dayFichajes);
            const dailyHoursStr = dailyHours.hours > 0 || dailyHours.minutes > 0
                ? `${String(dailyHours.hours).padStart(2, '0')}:${String(dailyHours.minutes).padStart(2, '0')}`
                : '--:--';
            return [
                format(day, 'EEE dd/MM', { locale: es }),
                dailyHours.entries.map(e => e).join(', ') || '-',
                dailyHours.breaks.filter(b => b.type === 'Inicio Descanso').map(b => b.time).join(', ') || '-',
                dailyHours.breaks.filter(b => b.type === 'Fin Descanso').map(b => b.time).join(', ') || '-', // Separate breaks for PDF
                dailyHoursStr
            ];
        });

        autoTable(pdfDoc, {
            head: [['Día', 'Entradas', 'Inicio Descanso', 'Fin Descanso', 'Horas Trabajadas']],
            body: tableData,
            startY: 50,
            styles: { fontSize: 10, cellPadding: 3 },
            headStyles: { fillColor: [66, 133, 244], textColor: [255, 255, 255], fontSize: 11 },
            alternateRowStyles: { fillColor: [245, 245, 245] }
        });

        const finalY = (pdfDoc as any).lastAutoTable.finalY || 100;
        pdfDoc.setFontSize(12);
        pdfDoc.setFont('helvetica', 'bold');
        pdfDoc.text(`Total Semanal: ${String(weeklyHours).padStart(2, '0')}:${String(weeklyMinutes).padStart(2, '0')}`, 20, finalY + 10);
        pdfDoc.save(`hoja-calculo-${employee.name}-${format(weekStart, 'yyyy-MM-dd')}.pdf`);
    };

    return (
        <div className="space-y-6">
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
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Detalle Semanal de Fichajes</h2>
                <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={generatePDF} className="h-7 px-2 text-xs">
                        <Download className="h-4 w-4 mr-1" />
                        PDF
                    </Button>
                    <Button size="sm" variant="outline" onClick={goToPreviousWeek} className="h-7 w-7 p-0">&lt;</Button>
                    <Button size="sm" variant="outline" onClick={goToCurrentWeek} className="h-7 px-2 text-xs">Hoy</Button>
                    <Button size="sm" variant="outline" onClick={goToNextWeek} className="h-7 w-7 p-0">&gt;</Button>
                </div>
            </div>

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
                    <CalendarIcon className="h-5 w-5" />
                    Detalle Completo de Fichajes
                </h3>

                <ScrollArea className="max-h-96 overflow-y-auto border rounded-lg p-2">
                    <div className="space-y-4">
                        {weekDays.map(day => {
                            const dayKey = format(day, 'yyyy-MM-dd');
                            const sortedDayFichajes = (fichajesByDay[dayKey] || []).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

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

                                                const hasPendingRequest = fichaje.requestStatus === 'pending';
                                                const requestedTime = fichaje.requestedTimestamp ? (fichaje.requestedTimestamp instanceof Timestamp ? fichaje.requestedTimestamp.toDate() : new Date(fichaje.requestedTimestamp)) : null;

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

                                                // This component (FichajeEditable) is not available here,
                                                // I need to decide if I copy it or pass it as a prop.
                                                // For now, I'll just render basic info or a placeholder.
                                                // If the user wants full editable functionality here,
                                                // FichajeEditable would need to be a separate component.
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
                                                    />
                                                );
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
                                                        <Select value={newFichajeType} onValueChange={(val: Fichaje['type']) => setNewFichajeType(val)}>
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
                                                            onClick={() => handleAddNewFichaje(day)}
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
                </ScrollArea>
            </div>
        </div>
    );
}
