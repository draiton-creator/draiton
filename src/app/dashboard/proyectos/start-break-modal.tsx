'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Loader2, AlertCircle, Clock } from 'lucide-react';
import type { BreakDetails, BreakType } from '@/app/dashboard/finanzas/empleados/types';

interface StartBreakModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (details: BreakDetails) => void;
  isSubmitting: boolean;
  allowSplitShift: boolean;
}

export function StartBreakModal({ isOpen, onClose, onSubmit, isSubmitting, allowSplitShift }: StartBreakModalProps) {
  const [breakType, setBreakType] = useState<BreakType>('personal');
  const [moreInfo, setMoreInfo] = useState('');
  const [justificationType, setJustificationType] = useState<'Visita medica' | 'Tratamiento' | 'Gestiones administrativas' | 'Tutoria' | 'Otros' | undefined>(undefined);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setBreakType('personal');
      setMoreInfo('');
      setJustificationType(undefined);
    }
  }, [isOpen]);

  const handleSubmit = () => {
    const details: BreakDetails = {
      type: breakType,
      isPersonal: breakType === 'personal', // Legacy/Compat
      isSplitShift: breakType === 'split_shift', // Legacy/Compat
      isJustified: breakType === 'justified', // Legacy/Compat
      moreInfo: moreInfo,
    };

    if (breakType === 'justified' && justificationType) {
      details.justificationType = justificationType;
    }

    onSubmit(details);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Pausa</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <RadioGroup value={breakType} onValueChange={(v) => setBreakType(v as BreakType)} className="space-y-3">

            {/* Pausa Personal */}
            <div className="flex items-start space-x-3 space-y-0 rounded-md border p-3 hover:bg-accent/50 cursor-pointer" onClick={() => setBreakType('personal')}>
              <RadioGroupItem value="personal" id="personal" className="mt-1" />
              <div className="grid gap-1.5 leading-none">
                <Label htmlFor="personal" className="font-semibold cursor-pointer">Pausa Personal</Label>
                <p className="text-xs text-muted-foreground">Descanso para café, fumar, etc.</p>
                {breakType === 'personal' && (
                  <div className="flex items-center gap-1 text-xs text-amber-600 font-medium mt-1">
                    <Clock className="h-3 w-3" />
                    El tiempo de trabajo se detendrá.
                  </div>
                )}
              </div>
            </div>

            {/* Pausa Justificada */}
            <div className="flex items-start space-x-3 space-y-0 rounded-md border p-3 hover:bg-accent/50 cursor-pointer" onClick={() => setBreakType('justified')}>
              <RadioGroupItem value="justified" id="justified" className="mt-1" />
              <div className="grid gap-1.5 leading-none">
                <Label htmlFor="justified" className="font-semibold cursor-pointer">Pausa Justificada</Label>
                <p className="text-xs text-muted-foreground">Médico, gestiones permitidas, etc.</p>
              </div>
            </div>

            {/* Jornada Partida */}
            <div className={`flex items-start space-x-3 space-y-0 rounded-md border p-3 ${!allowSplitShift ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent/50 cursor-pointer'}`}
              onClick={() => allowSplitShift && setBreakType('split_shift')}>
              <RadioGroupItem value="split_shift" id="split_shift" disabled={!allowSplitShift} className="mt-1" />
              <div className="grid gap-1.5 leading-none">
                <Label htmlFor="split_shift" className={`font-semibold ${!allowSplitShift ? 'cursor-not-allowed' : 'cursor-pointer'}`}>Jornada Partida</Label>
                <p className="text-xs text-muted-foreground">Interrupción para comida/cena entre turnos.</p>
                {breakType === 'split_shift' && (
                  <div className="flex items-center gap-1 text-xs text-amber-600 font-medium mt-1">
                    <Clock className="h-3 w-3" />
                    El tiempo de trabajo se detendrá.
                  </div>
                )}
              </div>
            </div>
          </RadioGroup>

          {breakType === 'justified' && (
            <div className="space-y-2 animate-in fade-in zoom-in-95 duration-200">
              <Label>Motivo de la justificación</Label>
              <Select onValueChange={(v) => setJustificationType(v as any)} value={justificationType}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un motivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Visita medica">Visita médica</SelectItem>
                  <SelectItem value="Tratamiento">Tratamiento</SelectItem>
                  <SelectItem value="Gestiones administrativas">Gestiones administrativas</SelectItem>
                  <SelectItem value="Tutoria">Tutoría</SelectItem>
                  <SelectItem value="Otros">Otros</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Notas adicionales (opcional)</Label>
            <Textarea
              placeholder="Añade más detalles si es necesario..."
              value={moreInfo}
              onChange={(e) => setMoreInfo(e.target.value)}
              className="resize-none"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || (breakType === 'justified' && !justificationType)}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirmar Pausa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
