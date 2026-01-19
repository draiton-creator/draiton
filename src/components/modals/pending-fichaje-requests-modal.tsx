'use client';

import { useState, useEffect, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, getDocs, query, where, collection, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, User, AlertCircle, Check, X, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AuthContext } from '@/context/auth-context';
import type { Fichaje } from '@/app/dashboard/proyectos/types';

interface PendingFichajeRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  ownerId: string;
}

export function PendingFichajeRequestsModal({ isOpen, onClose, ownerId }: PendingFichajeRequestsModalProps) {
  const { toast } = useToast();
  const { user } = useContext(AuthContext);
  const [pendingRequests, setPendingRequests] = useState<Fichaje[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [adjustmentStates, setAdjustmentStates] = useState<Record<string, { isAdjusting: boolean; adjustedTimestamp: Date | null }>>({});

  useEffect(() => {
    if (isOpen && ownerId) {
      loadPendingRequests();
    }
  }, [isOpen, ownerId]);

  const loadPendingRequests = async () => {
    setIsLoading(true);
    try {
      const q = query(
        collection(db, 'fichajes'),
        where('requestStatus', '==', 'pending'),
        where('ownerId', '==', ownerId)
      );

      const snapshot = await getDocs(q);
      const requests = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(data.timestamp),
          requestedTimestamp: data.requestedTimestamp instanceof Timestamp ? data.requestedTimestamp.toDate() :
            data.requestedTimestamp ? new Date(data.requestedTimestamp) : null,
        } as Fichaje;
      });

      setPendingRequests(requests);
    } catch (error) {
      console.error('Error loading pending requests:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudieron cargar las solicitudes pendientes.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (fichajeId: string) => {
    if (!user) return;

    try {
      const fichajeRef = doc(db, 'fichajes', fichajeId);
      const fichaje = pendingRequests.find(f => f.id === fichajeId);

      if (!fichaje) return;

      const adjustmentState = adjustmentStates[fichajeId];
      const newTimestamp = adjustmentState?.isAdjusting && adjustmentState.adjustedTimestamp
        ? adjustmentState.adjustedTimestamp
        : fichaje.requestedTimestamp || fichaje.timestamp;
      const newType = (fichaje as any).requestedType || fichaje.type;

      await updateDoc(fichajeRef, {
        timestamp: Timestamp.fromDate(newTimestamp as Date),
        type: newType,
        requestStatus: 'approved',
        approvedById: user.uid,
        approvedAt: Timestamp.now(),
        requestedType: null,
        ...(adjustmentState?.isAdjusting && { adminAdjustment: true }),
      });

      // Actualizar la lista localmente
      setPendingRequests(prev => prev.filter(f => f.id !== fichajeId));

      toast({
        title: 'Solicitud Aprobada',
        description: 'El cambio de fichaje ha sido aprobado correctamente.',
      });
    } catch (error) {
      console.error('Error approving fichaje change:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo aprobar la solicitud de cambio.',
      });
    }
  };

  const handleApproveWithAdjustment = (fichajeId: string) => {
    const fichaje = pendingRequests.find(f => f.id === fichajeId);
    if (!fichaje) return;

    // Inicializar el estado de ajuste con la hora solicitada o la original
    const initialTime = fichaje.requestedTimestamp || fichaje.timestamp;

    setAdjustmentStates(prev => ({
      ...prev,
      [fichajeId]: {
        isAdjusting: true,
        adjustedTimestamp: initialTime
      }
    }));
  };

  const handleTimeChange = (fichajeId: string, time: string) => {
    const fichaje = pendingRequests.find(f => f.id === fichajeId);
    if (!fichaje) return;

    const [hours, minutes] = time.split(':').map(Number);
    const adjustmentState = adjustmentStates[fichajeId];
    const currentDate = adjustmentState?.adjustedTimestamp || fichaje.requestedTimestamp || fichaje.timestamp;
    const newDate = new Date(currentDate);
    newDate.setHours(hours, minutes, 0, 0);

    setAdjustmentStates(prev => ({
      ...prev,
      [fichajeId]: {
        isAdjusting: true,
        adjustedTimestamp: newDate
      }
    }));
  };

  const handleDateChange = (fichajeId: string, date: Date | undefined) => {
    const fichaje = pendingRequests.find(f => f.id === fichajeId);
    if (!fichaje || !date) return;

    const adjustmentState = adjustmentStates[fichajeId];
    const currentTime = adjustmentState?.adjustedTimestamp || fichaje.requestedTimestamp || fichaje.timestamp;
    const newDate = new Date(date);
    newDate.setHours(currentTime.getHours(), currentTime.getMinutes(), 0, 0);

    setAdjustmentStates(prev => ({
      ...prev,
      [fichajeId]: {
        isAdjusting: true,
        adjustedTimestamp: newDate
      }
    }));
  };

  const handleReject = async (fichajeId: string) => {
    if (!user) return;

    try {
      const fichajeRef = doc(db, 'fichajes', fichajeId);

      await updateDoc(fichajeRef, {
        requestStatus: 'rejected',
        rejectedById: user.uid,
        rejectedAt: Timestamp.now(),
      });

      // Actualizar la lista localmente
      setPendingRequests(prev => prev.filter(f => f.id !== fichajeId));

      toast({
        title: 'Solicitud Rechazada',
        description: 'El cambio de fichaje ha sido rechazado.',
      });
    } catch (error) {
      console.error('Error rejecting fichaje change:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo rechazar la solicitud de cambio.',
      });
    }
  };

  const handleClose = () => {
    setPendingRequests([]);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto rounded-[32px] border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">Gestión de Solicitudes Pendientes</DialogTitle>
          <DialogDescription className="font-medium">
            Revisa y gestiona todas las solicitudes de cambio de fichaje pendientes.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-4">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <p className="text-sm font-bold text-muted-foreground animate-pulse">Cargando solicitudes pendientes...</p>
          </div>
        ) : pendingRequests.length > 0 ? (
          <div className="py-2 space-y-4 max-h-[50vh] overflow-y-auto">
            {pendingRequests.map((fichaje) => (
              <div
                key={fichaje.id}
                className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Empleado</p>
                        <p className="text-sm font-bold text-gray-900">{fichaje.employeeName || 'Desconocido'}</p>
                      </div>
                    </div>
                    <div className="mb-3">
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Fecha de la Solicitud</p>
                      <p className="text-sm font-bold text-primary">
                        {fichaje.requestedTimestamp ? format(fichaje.requestedTimestamp, 'dd/MM/yyyy', { locale: es }) : format(fichaje.timestamp, 'dd/MM/yyyy', { locale: es })}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                      <div className="p-3 rounded-xl bg-gray-50">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Registro Original</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-bold text-slate-500 line-through">
                            {fichaje.type} a las {format(fichaje.timestamp, 'HH:mm:ss')}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                        <p className="text-[10px] font-bold text-blue-700 uppercase mb-1">Solicitud de Cambio</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-black text-blue-700">
                            {(fichaje as any).requestedType || fichaje.type} a las {fichaje.requestedTimestamp ? format(fichaje.requestedTimestamp, 'HH:mm:ss') : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {adjustmentStates[fichaje.id]?.isAdjusting && (
                      <div className="pt-4 border-t border-dashed border-gray-100 mt-2 animate-in zoom-in-95 duration-200">
                        <p className="text-[10px] font-black text-amber-600 uppercase mb-2 tracking-widest">Ajuste Manual del Administrador</p>
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <input
                              type="time"
                              value={adjustmentStates[fichaje.id]?.adjustedTimestamp ? format(adjustmentStates[fichaje.id].adjustedTimestamp!, 'HH:mm') : ''}
                              onChange={(e) => handleTimeChange(fichaje.id, e.target.value)}
                              className="w-full bg-amber-50/50 border-amber-100 rounded-xl px-3 py-2 text-sm font-black text-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-200 transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertCircle className="h-4 w-4 text-slate-400" />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Motivo de la Solicitud</span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed italic">
                        "{fichaje.requestChangeReason || 'No se proporcionó un motivo específico para el cambio.'}"
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 min-w-fit">
                    <Badge className="w-fit rounded-lg font-black text-[10px] uppercase h-6 px-3 border-none bg-amber-100 text-amber-700">
                      Pendiente de Revisión
                    </Badge>

                    <div className="flex flex-col gap-2 mt-2">
                      <Button
                        onClick={() => handleApprove(fichaje.id)}
                        disabled={isProcessing}
                        className="bg-emerald-500 text-white hover:bg-emerald-600 font-bold rounded-xl gap-1 transition-all h-9"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Aprobar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleApproveWithAdjustment(fichaje.id)}
                        disabled={isProcessing}
                        className="border-amber-200 text-amber-600 hover:bg-amber-50 font-bold rounded-xl gap-1 transition-all h-9"
                      >
                        Ajustar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleReject(fichaje.id)}
                        disabled={isProcessing}
                        className="border-rose-200 text-rose-600 hover:bg-rose-50 font-bold rounded-xl gap-1 transition-all h-9"
                      >
                        <XCircle className="h-4 w-4" />
                        Rechazar
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">¡No hay solicitudes pendientes!</h3>
            <p className="text-sm text-muted-foreground">
              En este momento no hay solicitudes de cambio de fichaje pendientes de revisión.
            </p>
          </div>
        )}

        <DialogFooter className="gap-2 pt-4">
          <Button 
            variant="outline" 
            onClick={handleClose} 
            disabled={isProcessing} 
            className="font-bold rounded-2xl hover:bg-gray-100"
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}