'use client';

import { useState, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { doc, updateDoc, getDoc, Timestamp, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import type { Fichaje } from './types';

interface RequestFichajeChangeModalProps {
    isOpen: boolean;
    onClose: () => void;
    fichaje: Fichaje;
}

export function RequestFichajeChangeModal({ isOpen, onClose, fichaje }: RequestFichajeChangeModalProps) {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);

    const [date, setDate] = useState(format(fichaje.timestamp, 'yyyy-MM-dd'));
    const [time, setTime] = useState(format(fichaje.timestamp, 'HH:mm'));
    const [reason, setReason] = useState('');

    const handleRequestChange = async () => {
        if (!reason.trim()) {
            toast({ variant: 'destructive', title: 'Motivo requerido', description: 'Por favor indica el motivo del cambio.' });
            return;
        }

        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            return;
        }

        setLoading(true);
        try {
            const newDateTime = new Date(`${date}T${time}`);

            const requestData = {
                employeeId: user.uid, // This must match request.auth.uid for security rules
                fichajeId: fichaje.id,
                ownerId: fichaje.ownerId,
                requestedBy: user.uid,
                requestedByName: user.displayName,
                originalTimestamp: fichaje.timestamp,
                requestedTimestamp: Timestamp.fromDate(newDateTime),
                reason: reason.trim(),
                status: 'pending', // pending, approved, rejected
                createdAt: serverTimestamp(),
            };

            await addDoc(collection(db, 'fichajeChangeRequests'), requestData);

            // Update the fichaje to indicate a pending change (now allowed by updated rules)
            const fichajeRef = doc(db, 'fichajes', fichaje.id);
            await updateDoc(fichajeRef, {
                requestStatus: 'pending',
                requestedTimestamp: Timestamp.fromDate(newDateTime),
            });

            toast({ title: 'Solicitud enviada', description: 'Tu solicitud de cambio ha sido enviada para su aprobación.' });
            onClose();
        } catch (error) {
            console.error("Error creating change request:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo enviar la solicitud de cambio.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Solicitar cambio de fichaje</DialogTitle>
                    <DialogDescription>
                        Propón un cambio para este registro. Tu solicitud será revisada por un administrador.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label>Fecha Original</Label>
                            <Input type="text" value={format(fichaje.timestamp, 'dd/MM/yyyy')} disabled />
                        </div>
                        <div>
                            <Label>Hora Original</Label>
                            <Input type="text" value={format(fichaje.timestamp, 'HH:mm')} disabled />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Nueva Fecha</Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Nueva Hora</Label>
                            <Input
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Motivo del cambio (Obligatorio)</Label>
                        <Textarea
                            placeholder="Ej: Olvidé fichar a la hora correcta..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancelar</Button>
                    <Button onClick={handleRequestChange} disabled={loading}>
                        {loading ? 'Enviando...' : 'Enviar Solicitud'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
