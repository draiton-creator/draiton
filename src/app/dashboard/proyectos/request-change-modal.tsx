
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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Loader2, CalendarIcon, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Fichaje } from './types';
import { AuthContext } from '@/context/auth-context';
import { useNotifications } from '@/context/notifications-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';

interface RequestChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  fichaje?: Fichaje; // Opcional para modo adición
  mode?: 'edit' | 'add';
  initialType?: Fichaje['type'];
}

export function RequestChangeModal({ isOpen, onClose, fichaje, mode = 'edit', initialType }: RequestChangeModalProps) {
  const { toast } = useToast();
  const { user } = useContext(AuthContext);
  const { sendNotification } = useNotifications();
  const [isLoading, setIsLoading] = useState(false);
  const [reason, setReason] = useState('');

  // States for new date and time
  const [newDate, setNewDate] = useState<Date | undefined>(fichaje?.timestamp || new Date());
  const [newTime, setNewTime] = useState(fichaje ? format(fichaje.timestamp, 'HH:mm') : format(new Date(), 'HH:mm'));
  const [selectedType, setSelectedType] = useState<Fichaje['type']>(initialType || fichaje?.type || 'Entrada');

  const handleSubmit = async () => {
    if (!reason || !newTime || !newDate) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'Debes indicar la nueva fecha, la hora y el motivo del cambio.',
      });
      return;
    }
    if (!user || !(user as any).companyOwnerId) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar a tu empresa.' });
      return;
    }

    setIsLoading(true);

    // Combine date and time
    const [hours, minutes] = newTime.split(':').map(Number);
    const newTimestamp = new Date(newDate);
    newTimestamp.setHours(hours, minutes, 0, 0);

    try {
      if (mode === 'edit' && fichaje) {
        const fichajeRef = doc(db, 'fichajes', fichaje.id);
        await updateDoc(fichajeRef, {
          requestedTimestamp: newTimestamp,
          requestedType: selectedType,
          requestChangeReason: reason,
          requestStatus: 'pending',
          requestedAt: new Date(),
          requesterId: user.uid,
          requesterName: user.displayName,
        });
      } else {
        // Modo ADICIÓN
        const isCompanyUser = (user as any).role === 'empresa' || (user as any).role === 'admin';
        const ownerId = isCompanyUser ? user.uid : (user as any).companyOwnerId;

        if (!ownerId) {
          toast({ variant: 'destructive', title: 'Error', description: 'No se pudo determinar el propietario de la empresa.' });
          setIsLoading(false);
          return;
        }

        await addDoc(collection(db, 'fichajes'), {
          employeeId: user.uid,
          ownerId: ownerId,
          employeeName: user.displayName,
          type: selectedType, // El tipo que el usuario elige
          timestamp: newTimestamp, // La hora que el usuario elige
          requestStatus: 'pending',
          isManualEntry: true,
          requestChangeReason: reason,
          requestedAt: new Date(),
          requesterId: user.uid,
          requesterName: user.displayName,
        });
      }

      // Notificación para la empresa usando el contexto
      if (sendNotification) {
        await sendNotification(
          (user as any).companyOwnerId,
          'Solicitud de Cambio de Fichaje',
          `${user.displayName} ${mode === 'edit' ? 'solicita corregir un fichaje' : 'solicita añadir un fichaje manual'}.`,
          'info',
          'fichaje',
          '/dashboard/finanzas?tab=empleados&subtab=fichajes'
        );
      }


      toast({
        title: 'Solicitud Enviada',
        description: 'Tu solicitud de cambio ha sido enviada para su revisión.',
      });
      onClose();
    } catch (error) {
      console.error("Error al solicitar cambio de fichaje:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo enviar tu solicitud. Inténtalo de nuevo.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg rounded-[32px] border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">
            {mode === 'edit' ? 'Solicitar Corrección' : 'Añadir Registro Olvidado'}
          </DialogTitle>
          <DialogDescription className="font-medium">
            {mode === 'edit'
              ? `Corrige tu registro de ${fichaje?.type} del ${fichaje ? format(fichaje.timestamp, 'PPP', { locale: es }) : ''}.`
              : 'Indica los detalles del fichaje que olvidaste realizar.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {mode === 'edit' && fichaje && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-2 block">Dato Original</Label>
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                    <Clock className="h-4 w-4 opacity-50" />
                    {format(fichaje.timestamp, 'dd/MM/yy HH:mm')}
                  </div>
                  <div className="mt-1 text-xs font-black text-primary/70 uppercase">{fichaje.type}</div>
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Tipo de Registro</Label>
                <Select value={selectedType} onValueChange={(value: any) => setSelectedType(value)}>
                  <SelectTrigger className="w-full rounded-xl border-slate-200 font-bold h-11">
                    <SelectValue placeholder="Selecciona el tipo" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-none shadow-xl">
                    <SelectItem value="Entrada" className="font-bold">Entrada</SelectItem>
                    <SelectItem value="Salida" className="font-bold text-rose-600">Salida</SelectItem>
                    <SelectItem value="Inicio Descanso" className="font-bold text-amber-600">Inicio Descanso</SelectItem>
                    <SelectItem value="Fin Descanso" className="font-bold text-emerald-600">Fin Descanso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Nueva Fecha</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn("w-full justify-start text-left font-bold rounded-xl h-11 border-slate-200", !newDate && "text-muted-foreground")}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                      {newDate ? format(newDate, "dd/MM/yyyy") : <span>Elige fecha</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 rounded-3xl border-none shadow-2xl">
                    <Calendar mode="single" selected={newDate} onSelect={setNewDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Hora Exacta</Label>
                <Input
                  type="time"
                  step="1"
                  value={newTime}
                  onChange={e => setNewTime(e.target.value)}
                  className="h-11 rounded-xl border-slate-200 font-bold"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Explica el motivo (obligatorio)</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej: Fallo en la app, olvidé fichar al salir, entré 15min antes..."
              className="rounded-2xl border-slate-200 min-h-[100px] font-medium resize-none focus:ring-primary/20"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar Solicitud
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
