'use client';

import { useState, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { doc, updateDoc, getDoc, Timestamp, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import type { Fichaje, FichajeChangeLogEntry } from './types';

interface EditFichajeModalProps {
    isOpen: boolean;
    onClose: () => void;
    fichaje: Fichaje;
}

export function EditFichajeModal({ isOpen, onClose, fichaje }: EditFichajeModalProps) {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);

    const [date, setDate] = useState(format(fichaje.timestamp, 'yyyy-MM-dd'));
    const [time, setTime] = useState(format(fichaje.timestamp, 'HH:mm'));
    const [type, setType] = useState<Fichaje['type']>(fichaje.type);
    const [reason, setReason] = useState('');

    const handleSave = async () => {
        if (!reason.trim()) {
            toast({ variant: 'destructive', title: 'Motivo requerido', description: 'Por favor indica el motivo de la edición.' });
            return;
        }

        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            return;
        }

        setLoading(true);
        try {
            const newDateTime = new Date(`${date}T${time}`);
            const fichajeRef = doc(db, 'fichajes', fichaje.id);

            // Primero obtenemos el documento actual para tener el historial completo
            const fichajeDoc = await getDoc(fichajeRef);
            const currentHistory = fichajeDoc.data()?.changeHistory || [];

            const newChangeLogEntry: Omit<FichajeChangeLogEntry, 'changedAt'> & { changedAt: Date } = {
                changedAt: new Date(),
                changedBy: user.uid,
                changedByName: user.displayName || 'Usuario',
                reason: reason.trim(),
                previousValues: {
                    timestamp: fichaje.timestamp,
                    type: fichaje.type,
                },
                newValues: {
                    timestamp: newDateTime,
                    type: type,
                },
            };

            await updateDoc(fichajeRef, {
                timestamp: Timestamp.fromDate(newDateTime),
                type: type,
                updatedBy: user.uid,
                updatedByName: user.displayName || 'Usuario',
                updateReason: reason,
                updatedAt: serverTimestamp(),
                changeHistory: [...currentHistory, newChangeLogEntry]
            });

            toast({ title: 'Fichaje actualizado', description: 'El registro ha sido modificado correctamente.' });
            onClose();
        } catch (error) {
            console.error("Error updating fichaje:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar el fichaje.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Editar registro de fichaje</DialogTitle>
                    <DialogDescription>
                        Modifica los detalles de este registro. Esta acción quedará registrada.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Fecha</Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Hora</Label>
                            <Input
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Tipo de registro</Label>
                        <Select value={type} onValueChange={(v) => setType(v as Fichaje['type'])}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Entrada">Entrada</SelectItem>
                                <SelectItem value="Salida">Salida</SelectItem>
                                <SelectItem value="Inicio Descanso">Inicio Descanso</SelectItem>
                                <SelectItem value="Fin Descanso">Fin Descanso</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Motivo de la edición (Obligatorio)</Label>
                        <Textarea
                            placeholder="Ej: Error al fichar, olvido de móvil..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancelar</Button>
                    <Button onClick={handleSave} disabled={loading}>
                        {loading ? 'Guardando...' : 'Guardar Cambios'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
