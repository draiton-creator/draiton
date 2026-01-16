'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, X, Clock, AlertTriangle, ArrowRight } from 'lucide-react';
import type { Fichaje, Employee } from './types';
import { ViewFichajeModal } from '../../proyectos/view-fichaje-modal';

interface PendingRequestsListProps {
    fichajes: Fichaje[];
    employees: Employee[];
    onClose: () => void;
}

export function PendingRequestsList({ fichajes, employees, onClose }: PendingRequestsListProps) {
    const [selectedFichaje, setSelectedFichaje] = useState<Fichaje | null>(null);

    const pendingFichajes = fichajes.filter(f => f.requestStatus === 'pending');
    const employeeMap = new Map(employees.map(e => [e.id, e]));

    if (pendingFichajes.length === 0) {
        return null;
    }

    return (
        <>
            {selectedFichaje && (
                <ViewFichajeModal
                    isOpen={!!selectedFichaje}
                    onClose={() => setSelectedFichaje(null)}
                    fichaje={selectedFichaje}
                />
            )}

            <Card className="border-amber-200 shadow-lg bg-white mb-8 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-500">
                <CardHeader className="bg-amber-50/50 border-b border-amber-100 pb-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-lg font-bold text-amber-800 flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5" />
                                Gestión de Solicitudes
                            </CardTitle>
                            <CardDescription className="text-amber-700/70">
                                Revisa y aprueba las correcciones solicitadas por tus empleados.
                            </CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" onClick={onClose} className="text-amber-700 hover:bg-amber-100 hover:text-amber-900">
                            Cerrar Panel
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="divide-y divide-amber-100/50">
                        {pendingFichajes.map((fichaje) => {
                            const emp = employeeMap.get(fichaje.employeeId);
                            const requestDate = fichaje.requestedAt ? format(fichaje.requestedAt instanceof Date ? fichaje.requestedAt : (fichaje.requestedAt as any).toDate(), 'dd MMM HH:mm', { locale: es }) : '-';

                            return (
                                <div key={fichaje.id} className="p-4 hover:bg-amber-50/30 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Avatar className="h-10 w-10 border border-amber-200">
                                            <AvatarImage src={emp?.avatar} />
                                            <AvatarFallback className="bg-amber-100 text-amber-700 font-bold">
                                                {emp?.name.substring(0, 2).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <p className="font-bold text-sm truncate">{emp?.name}</p>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-200 bg-amber-50 text-amber-700">
                                                    {fichaje.type}
                                                </Badge>
                                                <span>•</span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {format(fichaje.timestamp, 'dd MMM yyyy', { locale: es })}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex-1 px-0 sm:px-4 w-full sm:w-auto">
                                        <div className="bg-amber-50 rounded-lg p-2.5 border border-amber-100/50">
                                            <p className="text-xs font-medium text-amber-900 mb-1">Motivo de solicitud:</p>
                                            <p className="text-sm text-gray-700 italic">"{fichaje.requestChangeReason}"</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                        <Button
                                            size="sm"
                                            className="bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-200 w-full sm:w-auto"
                                            onClick={() => setSelectedFichaje(fichaje)}
                                        >
                                            Revisar
                                            <ArrowRight className="h-4 w-4 ml-1.5" />
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </>
    );
}
