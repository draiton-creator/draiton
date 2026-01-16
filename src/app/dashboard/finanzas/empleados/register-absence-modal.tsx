
'use client';

import { useState, useContext } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';
import { collection, addDoc, serverTimestamp, doc, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import { useNotifications } from '@/context/notifications-context'; // Import hook
import type { Employee, AbsenceType, AbsenceStatus } from './types';
import type { DateRange } from 'react-day-picker';

interface RegisterAbsenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
}

const absenceTypes: AbsenceType[] = ['Vacaciones', 'Baja por enfermedad', 'Paternidad/Maternidad', 'Día propio', 'Festivo', 'Otro'];
const absenceStatuses: AbsenceStatus[] = ['Aprobada', 'Pendiente', 'Rechazada'];

export function RegisterAbsenceModal({ isOpen, onClose, employees }: RegisterAbsenceModalProps) {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const { sendNotification } = useNotifications(); // Add hook
  const [isLoading, setIsLoading] = useState(false);

  const [employeeId, setEmployeeId] = useState<string>('');
  const [type, setType] = useState<AbsenceType>('Vacaciones');
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [status, setStatus] = useState<AbsenceStatus>('Aprobada');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setEmployeeId('');
    setType('Vacaciones');
    setDateRange(undefined);
    setStatus('Aprobada');
    setNotes('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  }

  const handleRegisterAbsence = async () => {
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

    if (!user) return;

    // Validation: Check for overlapping absences
    if (employeeId !== 'all') { // Skip complex validation for 'all' for now or handle appropriately
      setIsLoading(true); // Show loading during validation
      try {
        const startDate = dateRange.from;
        const endDate = dateRange.to || dateRange.from;

        // Simple overlap check: 
        // Existing Start <= New End AND Existing End >= New Start
        // We query all absences for this employee and filter in memory for max safety/simplicity with dates
        // (Firestore standard queries for overlaps can be tricky with complex ranges)

        const q = query(
          collection(db, 'absences'),
          where('employeeId', '==', employeeId),
          where('ownerId', '==', user.uid) // Required by security rules allow list
        );

        const snapshot = await getDocs(q);
        const overlapping = snapshot.docs.some(doc => {
          const data = doc.data();
          // Ensure dates are converted from Timestamp
          const existingStart = data.startDate instanceof Timestamp ? data.startDate.toDate() : new Date(data.startDate);
          const existingEnd = data.endDate instanceof Timestamp ? data.endDate.toDate() : new Date(data.endDate);

          // Check if ranges overlap
          return existingStart <= endDate && existingEnd >= startDate;
        });

        if (overlapping) {
          toast({
            variant: 'destructive',
            title: 'Conflicto de Fechas',
            description: 'Ya existe una ausencia registrada para este empleado en las fechas seleccionadas.',
          });
          setIsLoading(false);
          return;
        }
      } catch (error) {
        console.error("Error validating absence overlap:", error);
        // Optional: fail open or closed? Let's warn but allow proceed if validation fails? No, better safe.
        toast({
          variant: 'destructive',
          title: 'Error de Validación',
          description: 'No se pudo verificar el calendario. Inténtalo de nuevo.',
        });
        setIsLoading(false);
        return;
      }
    }

    setIsLoading(true);

    try {
      if (employeeId === 'all') {
        const absencePromises = employees.map(employee => {
          const newAbsence = {
            ownerId: user.uid,
            employeeId: employee.id,
            type,
            startDate: dateRange.from,
            endDate: dateRange.to || dateRange.from,
            status,
            notes,
            createdAt: serverTimestamp(),
          };
          return addDoc(collection(db, 'absences'), newAbsence);
        });

        await Promise.all(absencePromises);

        toast({
          title: 'Ausencias Registradas',
          description: `Se ha registrado la ausencia para todos los empleados.`,
        });
      } else {
        // Single write for one employee
        await addDoc(collection(db, 'absences'), {
          ownerId: user.uid,
          employeeId,
          type,
          startDate: dateRange.from,
          endDate: dateRange.to || dateRange.from,
          status,
          notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });


        // Notify the company/manager
        if (sendNotification) {
          const ownerIdToNotify = (user as any).companyOwnerId || ((user as any).role === 'empresa' ? user.uid : undefined);
          if (ownerIdToNotify && ownerIdToNotify !== user.uid) { // Don't notify self
            await sendNotification(
              ownerIdToNotify,
              'Nueva Solicitud de Ausencia',
              `${user.displayName} ha solicitado una ausencia por ${type}.`,
              'info',
              'ausencia',
              '/dashboard/finanzas?tab=empleados&subtab=ausencias'
            );
          }
        }

        toast({
          title: 'Ausencia Registrada',
          description: 'La ausencia ha sido guardada en el calendario del empleado.',
        });
      }

      handleClose();

    } catch (error) {
      console.error("Error al registrar ausencia: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo guardar la ausencia. Revisa los permisos de Firestore.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Ausencia</DialogTitle>
          <DialogDescription>
            Añade un periodo de ausencia para uno o todos los empleados.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="employee">Empleado</Label>
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger id="employee">
                <SelectValue placeholder="Selecciona un empleado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los empleados</SelectItem>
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
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Añadir notas relevantes..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>Cancelar</Button>
          <Button onClick={handleRegisterAbsence} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Registrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
