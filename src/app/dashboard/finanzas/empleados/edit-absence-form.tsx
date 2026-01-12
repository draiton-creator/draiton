
'use client';

import { useState, useContext, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format, isValid } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { Employee, Absence, AbsenceType, AbsenceStatus } from './types';
import type { DateRange } from 'react-day-picker';

interface EditAbsenceFormProps {
  absence: Absence;
  employees: Employee[];
  onClose: () => void;
}

const absenceTypes: AbsenceType[] = ['Vacaciones', 'Baja por enfermedad', 'Paternidad/Maternidad', 'Día propio', 'Otro'];
const absenceStatuses: AbsenceStatus[] = ['Aprobada', 'Pendiente', 'Rechazada'];

export function EditAbsenceForm({ absence, employees, onClose }: EditAbsenceFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const [employeeId, setEmployeeId] = useState<string>(absence.employeeId);
  const [type, setType] = useState<AbsenceType>(absence.type);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: absence.startDate, to: absence.endDate });
  const [status, setStatus] = useState<AbsenceStatus>(absence.status);
  const [notes, setNotes] = useState(absence.notes || '');
  
  useEffect(() => {
    setEmployeeId(absence.employeeId);
    setType(absence.type);
    setDateRange({ from: absence.startDate, to: absence.endDate });
    setStatus(absence.status);
    setNotes(absence.notes || '');
  }, [absence]);

  const handleUpdate = async () => {
    if (!employeeId || !dateRange?.from) {
      toast({
        variant: 'destructive',
        title: 'Campos Requeridos',
        description: 'Debes seleccionar un empleado y al menos una fecha de inicio.',
      });
      return;
    }

    // Validate that end date is not before start date
    if (dateRange.to && dateRange.from > dateRange.to) {
      toast({
        variant: 'destructive',
        title: 'Fechas inválidas',
        description: 'La fecha de fin no puede ser anterior a la fecha de inicio.',
      });
      return;
    }

    setIsLoading(true);
    const absenceRef = doc(db, 'absences', absence.id);

    try {
        await updateDoc(absenceRef, {
            employeeId,
            type,
            startDate: dateRange.from,
            endDate: dateRange.to || dateRange.from,
            status,
            notes,
            updatedAt: serverTimestamp(), // Add timestamp for when the record was updated
        });
         toast({
            title: 'Ausencia Actualizada',
            description: 'El registro de ausencia ha sido actualizado correctamente.',
        });
        onClose();
    } catch (error) {
         toast({
            variant: 'destructive',
            title: 'Error al actualizar',
            description: 'No se pudo guardar la ausencia. Revisa los permisos de Firestore.',
        });
        console.error("Error al actualizar ausencia: ", error);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="py-4 space-y-4">
        <div className="space-y-2">
        <Label htmlFor="employee">Empleado</Label>
        <Select value={employeeId} onValueChange={setEmployeeId}>
            <SelectTrigger id="employee">
            <SelectValue placeholder="Selecciona un empleado" />
            </SelectTrigger>
            <SelectContent>
            {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
            </SelectContent>
        </Select>
        </div>
        <div className="space-y-2">
        <Label htmlFor="absence-type">Tipo de Ausencia</Label>
        <Select value={type} onValueChange={(v) => setType(v as AbsenceType)}>
            <SelectTrigger id="absence-type">
            <SelectValue />
            </SelectTrigger>
            <SelectContent>
            {absenceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
        </Select>
        </div>
        <div className="space-y-2">
            <Label>Periodo de Ausencia</Label>
            <Popover>
            <PopoverTrigger asChild>
            <Button id="date" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dateRange && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (dateRange.to ? (<>{format(dateRange.from, "dd LLL, y", { locale: es })} - {format(dateRange.to, "dd LLL, y", { locale: es })}</>) : (format(dateRange.from, "dd LLL, y", { locale: es }))) : (<span>Elige un rango de fechas</span>)}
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
        </div>
        <div className="space-y-2">
        <Label htmlFor="absence-status">Estado</Label>
        <Select value={status} onValueChange={(v) => setStatus(v as AbsenceStatus)}>
            <SelectTrigger id="absence-status">
            <SelectValue />
            </SelectTrigger>
            <SelectContent>
            {absenceStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
        </Select>
        </div>
        <div className="space-y-2">
        <Label htmlFor="notes">Notas (Opcional)</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Añadir notas relevantes..."/>
        </div>
        <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
            <Button onClick={handleUpdate} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Cambios
            </Button>
        </div>
    </div>
  );
}
