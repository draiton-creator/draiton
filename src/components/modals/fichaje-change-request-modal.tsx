'use client';
import { useState, useEffect, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, getDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, User, AlertCircle, Check, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AuthContext } from '@/context/auth-context';
import type { Fichaje } from '@/app/dashboard/proyectos/types';
interface FichajeChangeRequestModalProps { isOpen: boolean; onClose: () => void; fichajeId: string; }
export function FichajeChangeRequestModal({ isOpen, onClose, fichajeId }: FichajeChangeRequestModalProps) {
  const { toast } = useToast();
  const { user } = useContext(AuthContext);
  const [fichaje, setFichaje] = useState<Fichaje | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [adjustedTimestamp, setAdjustedTimestamp] = useState<Date | null>(null);

  useEffect(() => {
    if (isOpen && fichajeId) {
      loadFichaje();
    }
  }, [isOpen, fichajeId]);

  const loadFichaje = async () => {
    setIsLoading(true);
    try {
      const fichajeDoc = await getDoc(doc(db, 'fichajes', fichajeId));
      if (fichajeDoc.exists()) {
        const data = fichajeDoc.data();
        if (data.requestedTimestamp) {
          const reqDate = data.requestedTimestamp instanceof Timestamp ? data.requestedTimestamp.toDate() : new Date(data.requestedTimestamp);
          setAdjustedTimestamp(reqDate);
        }
        setFichaje({
          id: fichajeDoc.id,
          ...data,
          timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(data.timestamp),
          requestedTimestamp: data.requestedTimestamp instanceof Timestamp ? data.requestedTimestamp.toDate() :
            data.requestedTimestamp ? new Date(data.requestedTimestamp) : null,
        } as Fichaje);
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'No se encontró el fichaje solicitado.',
        });
        onClose();
      }
    } catch (error) {
      console.error('Error loading fichaje:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo cargar la información del fichaje.',
      });
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!fichaje || !user) return;

    setIsProcessing(true);
    try {
      const fichajeRef = doc(db, 'fichajes', fichaje.id);

      const newTimestamp = adjustedTimestamp || fichaje.requestedTimestamp;
      const newType = (fichaje as any).requestedType || fichaje.type;

      await updateDoc(fichajeRef, {
        timestamp: Timestamp.fromDate(newTimestamp as Date),
        type: newType,
        requestStatus: 'approved',
        approvedById: user.uid,
        approvedAt: Timestamp.now(),
        adminAdjustment: isAdjusting,
        requestedType: null,
      });

      toast({
        title: 'Solicitud Aprobada',
        description: 'El cambio de fichaje ha sido aprobado correctamente.',
      });
      onClose();
    } catch (error) {
      console.error('Error approving fichaje change:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo aprobar la solicitud de cambio.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!fichaje || !user) return;

    setIsProcessing(true);
    try {
      const fichajeRef = doc(db, 'fichajes', fichaje.id);
      await updateDoc(fichajeRef, {
        requestStatus: 'rejected',
        rejectedById: user.uid,
        rejectedAt: Timestamp.now(),
      });

      toast({
        title: 'Solicitud Rechazada',
        description: 'El cambio de fichaje ha sido rechazado.',
      });
      onClose();
    } catch (error) {
      console.error('Error rejecting fichaje change:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo rechazar la solicitud de cambio.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTimeChange = (time: string) => {
    if (!adjustedTimestamp) return;
    const [hours, minutes] = time.split(':').map(Number);
    const newDate = new Date(adjustedTimestamp);
    newDate.setHours(hours, minutes, 0, 0);
    setAdjustedTimestamp(newDate);
  };

  const handleDateChange = (date: Date | undefined) => {
    if (!date || !adjustedTimestamp) return;
    const newDate = new Date(date);
    newDate.setHours(adjustedTimestamp.getHours(), adjustedTimestamp.getMinutes(), 0, 0);
    setAdjustedTimestamp(newDate);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">Solicitud de Cambio</DialogTitle>
          <DialogDescription className="font-medium">
            Gestiona la petición de modificación de registro horario.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-4">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <p className="text-sm font-bold text-muted-foreground animate-pulse">Cargando información...</p>
          </div>
        ) : fichaje ? (
          <div className="py-2 space-y-6">
            <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 flex items-center gap-4 transition-all hover:bg-gray-50">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Empleado</p>
                <p className="text-sm font-bold text-gray-900">{fichaje.employeeName || 'Desconocido'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">Registros de Tiempo</span>
                </div>

                <div className="flex justify-between items-center group">
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Original</p>
                    <p className="text-sm font-bold text-slate-500 line-through">
                      {fichaje.type}: {format(fichaje.timestamp, 'HH:mm:ss')}
                    </p>
                  </div>
                  <div className="text-right flex-1">
                    <p className="text-[10px] font-black text-primary uppercase">Solicitado</p>
                    <p className="text-sm font-black text-primary">
                      {(fichaje as any).requestedType || fichaje.type}: {fichaje.requestedTimestamp ? format(fichaje.requestedTimestamp, 'HH:mm:ss') : 'N/A'}
                    </p>
                  </div>
                </div>

                {isAdjusting && adjustedTimestamp && (
                  <div className="pt-4 border-t border-dashed border-gray-100 mt-2 animate-in zoom-in-95 duration-200">
                    <p className="text-[10px] font-black text-amber-600 uppercase mb-2 tracking-widest">Ajuste Manual del Administrador</p>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <input
                          type="time"
                          value={format(adjustedTimestamp, 'HH:mm')}
                          onChange={(e) => handleTimeChange(e.target.value)}
                          className="w-full bg-amber-50/50 border-amber-100 rounded-xl px-3 py-2 text-sm font-black text-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-200 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-slate-400" />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Motivo de la Solicitud</span>
              </div>
              <p className="text-xs text-slate-600 font-medium leading-relaxed italic italic-quote">
                "{fichaje.requestChangeReason || 'No se proporcionó un motivo específico para el cambio.'}"
              </p>
            </div>

            <div className="flex items-center justify-between px-2">
              <Badge className={cn(
                "rounded-lg font-black text-[10px] uppercase h-6 px-3 border-none",
                fichaje.requestStatus === 'pending' ? "bg-amber-100 text-amber-700" :
                  fichaje.requestStatus === 'approved' ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
              )}>
                {fichaje.requestStatus === 'pending' ? 'Pendiente de Revisión' :
                  fichaje.requestStatus === 'approved' ? 'Aprobado' : 'Rechazado'}
              </Badge>

              {fichaje.requestStatus === 'pending' && !isAdjusting && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAdjusting(true)}
                  className="text-[10px] font-black uppercase text-amber-600 hover:bg-amber-50 h-8 rounded-xl"
                >
                  Ajustar Hora
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-muted-foreground font-medium">
            No se ha podido recuperar la información del fichaje.
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={isProcessing} className="flex-1 sm:flex-none font-bold rounded-2xl hover:bg-gray-100">
            Cerrar
          </Button>

          {fichaje?.requestStatus === 'pending' && (
            <>
              <Button
                variant="outline"
                onClick={handleReject}
                disabled={isProcessing}
                className="flex-1 sm:flex-none border-none bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold rounded-2xl gap-2 transition-all"
              >
                <X className="h-4 w-4" />
                Rechazar
              </Button>
              <Button
                onClick={handleApprove}
                disabled={isProcessing}
                className="flex-1 sm:flex-none bg-primary text-white hover:bg-primary/90 font-bold rounded-2xl gap-2 shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Check className="h-4 w-4" />
                {isAdjusting ? 'Confirmar Ajuste' : 'Aprobar Cambio'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 
