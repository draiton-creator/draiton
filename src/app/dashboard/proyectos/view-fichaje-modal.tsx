
'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Fichaje } from './types';
import { Clock, Building, Briefcase, Info, AlertCircle, Calendar, Coffee, History, ArrowRight, Save, Edit3 } from 'lucide-react';
import { useState, useContext } from 'react';
import { doc, updateDoc, getDoc, Timestamp, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';

interface ViewFichajeModalProps {
    isOpen: boolean;
    onClose: () => void;
    fichaje: Fichaje;
    onFichajeUpdated?: (updatedFichaje: Fichaje) => void; // Callback opcional para actualizar el fichaje después de editar
}

const DetailRow = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: React.ReactNode }) => (
    <div className="flex items-start gap-4">
        <div className="text-muted-foreground">{icon}</div>
        <div>
            <p className="font-semibold text-sm">{label}</p>
            <div className="text-sm text-muted-foreground">{value}</div>
        </div>
    </div>
);

export function ViewFichajeModal({ isOpen, onClose, fichaje, onFichajeUpdated }: ViewFichajeModalProps) {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();

    const { breakDetails, workModality, requestStatus, changeHistory } = fichaje;

    const safeDate = (date: any) => {
        if (!date) return null;
        if (date.toDate && typeof date.toDate === 'function') {
            return date.toDate();
        }
        const d = new Date(date);
        return isNaN(d.getTime()) ? null : d;
    };

    const timestampDate = safeDate(fichaje.timestamp);
    const requestedTimestampDate = safeDate(fichaje.requestedTimestamp);

    if (!timestampDate) return null;

    const hasChangeHistory = changeHistory && changeHistory.length > 0;

    // Estados para edición
    const [isEditing, setIsEditing] = useState(false);
    const [editedTime, setEditedTime] = useState(format(timestampDate, 'HH:mm'));
    const [editedType, setEditedType] = useState(fichaje.type);
    const [loading, setLoading] = useState(false);

    const handleSaveEdit = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            return;
        }

        setLoading(true);
        try {
            const newDateTime = new Date(`${format(timestampDate, 'yyyy-MM-dd')}T${editedTime}`);
            const fichajeRef = doc(db, 'fichajes', fichaje.id);

            // Obtener el historial actual
            const fichajeDoc = await getDoc(fichajeRef);
            const currentHistory = fichajeDoc.data()?.changeHistory || [];

            const newChangeLogEntry = {
                changedAt: new Date(),
                changedBy: user.uid,
                changedByName: user.displayName || 'Usuario',
                reason: 'Edición manual por administrador',
                previousValues: {
                    timestamp: timestampDate,
                    type: fichaje.type,
                },
                newValues: {
                    timestamp: newDateTime,
                    type: editedType,
                },
            };

            await updateDoc(fichajeRef, {
                timestamp: Timestamp.fromDate(newDateTime),
                type: editedType,
                updatedBy: user.uid,
                updatedByName: user.displayName || 'Usuario',
                updatedAt: serverTimestamp(),
                changeHistory: [...currentHistory, newChangeLogEntry]
            });

            toast({ title: 'Fichaje actualizado', description: 'El registro ha sido modificado correctamente.' });

            // Actualizar el fichaje en el estado padre si se proporciona el callback
            if (onFichajeUpdated) {
                const updatedFichaje = {
                    ...fichaje,
                    timestamp: newDateTime,
                    type: editedType,
                    changeHistory: [...currentHistory, newChangeLogEntry]
                };
                onFichajeUpdated(updatedFichaje);
            }

            setIsEditing(false);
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
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Detalles del Fichaje</DialogTitle>
                    <DialogDescription>
                        Información completa del registro seleccionado.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh]">
                    <div className="py-4 space-y-4">

                        {/* Registro editable */}
                        <div className="flex items-start gap-4">
                            <div className="text-muted-foreground"><Clock className="h-5 w-5" /></div>
                            <div className="flex-1">
                                <p className="font-semibold text-sm">Registro</p>
                                {isEditing ? (
                                    <div className="flex gap-2 mt-1">
                                        <Input
                                            type="time"
                                            value={editedTime}
                                            onChange={(e) => setEditedTime(e.target.value)}
                                            className="w-32"
                                        />
                                        <Select value={editedType} onValueChange={(v) => setEditedType(v as any)}>
                                            <SelectTrigger className="w-32">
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
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <div className="text-sm text-muted-foreground">
                                            <span className="font-bold">{fichaje.type}</span> a las {format(timestampDate, 'HH:mm:ss')}
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => setIsEditing(true)}
                                            disabled={loading}
                                        >
                                            <Edit3 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Fecha */}
                        <DetailRow
                            icon={<Calendar className="h-5 w-5" />}
                            label="Fecha"
                            value={format(timestampDate, 'PPP', { locale: es })}
                        />

                        {/* Modalidad de trabajo */}
                        {workModality && (
                            <DetailRow
                                icon={workModality === 'Presencial' ? <Building className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
                                label="Modalidad de Trabajo"
                                value={<Badge variant="outline">{workModality}</Badge>}
                            />
                        )}

                        {/* Detalles de la pausa */}
                        {breakDetails && (
                            <>
                                <Separator />
                                <DetailRow
                                    icon={<Coffee className="h-5 w-5" />}
                                    label="Detalles de la Pausa"
                                    value={
                                        <ul className="list-disc list-inside space-y-1">
                                            {breakDetails.isSplitShift && <li>Pausa de jornada partida</li>}
                                            {breakDetails.isPersonal && <li>Pausa personal</li>}
                                            {breakDetails.isJustified && (
                                                <li>Pausa justificada: <strong>{breakDetails.justificationType}</strong></li>
                                            )}
                                        </ul>
                                    }
                                />
                                {breakDetails.moreInfo && (
                                    <DetailRow
                                        icon={<Info className="h-5 w-5" />}
                                        label="Información Adicional"
                                        value={<p className="italic">"{breakDetails.moreInfo}"</p>}
                                    />
                                )}
                            </>
                        )}

                        {/* Solicitud de cambio - Mostrar con opacidad si está pendiente */}
                        {requestStatus && (
                            <>
                                <Separator />
                                <DetailRow
                                    icon={<AlertCircle className="h-5 w-5" />}
                                    label="Solicitud de Cambio"
                                    value={
                                        <div className="space-y-1">
                                            <Badge variant={requestStatus === 'approved' ? 'default' : requestStatus === 'rejected' ? 'destructive' : 'secondary'}>
                                                {requestStatus.charAt(0).toUpperCase() + requestStatus.slice(1)}
                                            </Badge>
                                            <p className={requestStatus === 'pending' ? 'opacity-60' : ''}>
                                                Hora solicitada: {requestedTimestampDate ? format(requestedTimestampDate, 'HH:mm') : '-'}
                                            </p>
                                            {fichaje.requestChangeReason && (
                                                <p className={`italic ${requestStatus === 'pending' ? 'opacity-60' : ''}`}>
                                                    Motivo: "{fichaje.requestChangeReason}"
                                                </p>
                                            )}
                                        </div>
                                    }
                                />

                                {/* Mostrar la hora solicitada como semi-transparente si está pendiente */}
                                {requestStatus === 'pending' && requestedTimestampDate && (
                                    <div className="flex items-start gap-4 ml-8">
                                        <div className="text-muted-foreground opacity-60">
                                            <Clock className="h-4 w-4" />
                                        </div>
                                        <div className="text-sm text-muted-foreground opacity-60">
                                            <span className="font-bold">Hora solicitada:</span> {format(requestedTimestampDate, 'HH:mm:ss')}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Historial de cambios */}
                        {hasChangeHistory && (
                            <>
                                <Separator />
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <History className="h-5 w-5" />
                                        <p className="font-semibold text-sm">Historial de Cambios ({changeHistory!.length})</p>
                                    </div>
                                    <ScrollArea className="max-h-[200px]">
                                        <div className="space-y-3">
                                            {changeHistory!.slice().reverse().map((entry, index) => {
                                                const changedAtDate = safeDate(entry.changedAt);
                                                const prevTimestamp = safeDate(entry.previousValues?.timestamp);
                                                const newTimestamp = safeDate(entry.newValues?.timestamp);

                                                return (
                                                    <div key={index} className="p-3 bg-muted/50 rounded-lg border border-border/50 space-y-2">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-xs font-semibold text-primary">
                                                                {entry.changedByName}
                                                            </span>
                                                            <span className="text-[10px] text-muted-foreground">
                                                                {changedAtDate ? format(changedAtDate, 'dd/MM/yy HH:mm', { locale: es }) : '-'}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-xs">
                                                            <div className="flex-1 text-center p-1.5 bg-red-50 dark:bg-red-950/30 rounded border border-red-200/50 dark:border-red-800/50">
                                                                <div className="font-medium text-red-700 dark:text-red-400">
                                                                    {entry.previousValues?.type || '-'}
                                                                </div>
                                                                <div className="text-[10px] text-red-600/70 dark:text-red-400/70">
                                                                    {prevTimestamp ? format(prevTimestamp, 'HH:mm') : '-'}
                                                                </div>
                                                            </div>
                                                            <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                            <div className="flex-1 text-center p-1.5 bg-green-50 dark:bg-green-950/30 rounded border border-green-200/50 dark:border-green-800/50">
                                                                <div className="font-medium text-green-700 dark:text-green-400">
                                                                    {entry.newValues?.type || '-'}
                                                                </div>
                                                                <div className="text-[10px] text-green-600/70 dark:text-green-400/70">
                                                                    {newTimestamp ? format(newTimestamp, 'HH:mm') : '-'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {entry.reason && (
                                                            <p className="text-[10px] text-muted-foreground italic">
                                                                "{entry.reason}"
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </ScrollArea>
                                </div>
                            </>
                        )}
                    </div>
                </ScrollArea>
                <DialogFooter className="flex gap-2">
                    {isEditing && (
                        <>
                            <Button
                                variant="outline"
                                onClick={() => setIsEditing(false)}
                                disabled={loading}
                            >
                                Cancelar
                            </Button>
                            <Button
                                onClick={handleSaveEdit}
                                disabled={loading}
                            >
                                {loading ? 'Guardando...' : <><Save className="h-4 w-4 mr-2" /> Guardar</>}
                            </Button>
                        </>
                    )}
                    {!isEditing && (
                        <Button variant="outline" onClick={onClose}>Cerrar</Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
