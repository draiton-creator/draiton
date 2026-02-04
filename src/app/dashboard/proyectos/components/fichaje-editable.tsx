'use client';

import { useState, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { LogIn, LogOut, Coffee, Clock, Edit3, Save, X } from 'lucide-react'; // Ensure all icons are imported
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import { doc, updateDoc, getDoc, Timestamp, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { Fichaje, BreakDetails } from '../types'; // Adjust path for types

interface FichajeEditableProps {
    fichaje: Fichaje;
    bgColor: string;
    textColor: string;
    icon: React.ReactNode;
    hasPendingRequest: boolean;
    requestedTime: Date | null;
    onEditClick?: (fichaje: Fichaje) => void;
}

export const FichajeEditable: React.FC<FichajeEditableProps> = ({ fichaje, bgColor, textColor, icon, hasPendingRequest, requestedTime, onEditClick }) => {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [isEditing, setIsEditing] = useState(false);
    const [editedTime, setEditedTime] = useState(format(fichaje.timestamp, 'HH:mm'));
    const [editedType, setEditedType] = useState(fichaje.type);
    const [loading, setLoading] = useState(false);

    const handleSaveEdit = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            return;
        }

        setLoading(true);
        try {
            const newDateTime = new Date(`${format(fichaje.timestamp, 'yyyy-MM-dd')}T${editedTime}`);
            const fichajeRef = doc(db, 'fichajes', fichaje.id);

            const fichajeDoc = await getDoc(fichajeRef);
            const currentHistory = fichajeDoc.data()?.changeHistory || [];

            const newChangeLogEntry = {
                changedAt: new Date(),
                changedBy: user.uid,
                changedByName: user.displayName || 'Usuario',
                reason: 'Edición manual por administrador', // This reason should be different for employee requests
                previousValues: {
                    timestamp: fichaje.timestamp,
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
                changeHistory: [...currentHistory, newChangeLogEntry],
                // For employee requests, you might want to add fields like
                // requestedByEmployee: user.uid,
                // requestStatus: 'pending',
                // requestedTimestamp: Timestamp.fromDate(newDateTime),
                // requestedType: editedType,
            });

            toast({ title: 'Fichaje actualizado', description: 'El registro ha sido modificado correctamente.' });
            setIsEditing(false);
        } catch (error) {
            console.error("Error updating fichaje:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar el fichaje.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`p-2 rounded-md ${bgColor} flex items-center justify-between`}>
            {isEditing ? (
                <div className="flex items-center gap-2 flex-1">
                    <Input
                        type="time"
                        value={editedTime}
                        onChange={(e) => setEditedTime(e.target.value)}
                        className="w-24 h-7 text-xs"
                    />
                    <Select value={editedType} onValueChange={(v) => setEditedType(v as Fichaje['type'])}>
                        <SelectTrigger className="w-24 h-7 text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Entrada">Entrada</SelectItem>
                            <SelectItem value="Salida">Salida</SelectItem>
                            <SelectItem value="Inicio Descanso">Inicio Descanso</SelectItem>
                            <SelectItem value="Fin Descanso">Fin Descanso</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleSaveEdit}
                        disabled={loading}
                        className="h-6 w-6 p-0"
                    >
                        <Save className="h-3 w-3" />
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setIsEditing(false)}
                        disabled={loading}
                        className="h-6 w-6 p-0"
                    >
                        <X className="h-3 w-3" />
                    </Button>
                </div>
            ) : (
                <>
                    <div className="flex items-center gap-2 flex-1">
                        <span className={textColor}>{icon}</span>
                        <span className={`font-medium ${textColor} truncate`}>{fichaje.type}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <span className="text-xs">{format(fichaje.timestamp, 'HH:mm:ss')}</span>
                        {hasPendingRequest && requestedTime && (
                            <span className="text-xs opacity-60">
                                ({format(requestedTime, 'HH:mm')})
                            </span>
                        )}
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                                if (onEditClick) {
                                    onEditClick(fichaje);
                                } else {
                                    setIsEditing(true);
                                }
                            }}
                            disabled={loading}
                            className="h-6 w-6 p-0 ml-1"
                        >
                            <Edit3 className="h-3 w-3" />
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
};
