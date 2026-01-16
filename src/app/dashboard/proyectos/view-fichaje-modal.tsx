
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
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Fichaje } from './types';
import { Clock, Building, Briefcase, Info, AlertCircle, Calendar, Coffee, History, ArrowRight } from 'lucide-react';

interface ViewFichajeModalProps {
    isOpen: boolean;
    onClose: () => void;
    fichaje: Fichaje;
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

export function ViewFichajeModal({ isOpen, onClose, fichaje }: ViewFichajeModalProps) {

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

    if (!timestampDate) return null;

    const hasChangeHistory = changeHistory && changeHistory.length > 0;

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

                        <DetailRow
                            icon={<Clock className="h-5 w-5" />}
                            label="Registro"
                            value={<><span className="font-bold">{fichaje.type}</span> a las {format(timestampDate, 'HH:mm:ss')}</>}
                        />
                        <DetailRow
                            icon={<Calendar className="h-5 w-5" />}
                            label="Fecha"
                            value={format(timestampDate, 'PPP', { locale: es })}
                        />

                        {workModality && (
                            <DetailRow
                                icon={workModality === 'Presencial' ? <Building className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
                                label="Modalidad de Trabajo"
                                value={<Badge variant="outline">{workModality}</Badge>}
                            />
                        )}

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
                                            <p>Hora solicitada: {fichaje.requestedTimestamp ? format(safeDate(fichaje.requestedTimestamp) || new Date(), 'HH:mm') : '-'}</p>
                                            {fichaje.requestChangeReason && <p className="italic">Motivo: "{fichaje.requestChangeReason}"</p>}
                                        </div>
                                    }
                                />
                            </>
                        )}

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
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cerrar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
