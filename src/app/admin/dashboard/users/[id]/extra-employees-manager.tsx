'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Minus, AlertCircle, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { cn } from "@/lib/utils";

interface ExtraEmployeesManagerProps {
    userId: string;
    currentExtraSeats: number;
    userRole: string;
}

export function ExtraEmployeesManager({ userId, currentExtraSeats = 0, userRole }: ExtraEmployeesManagerProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [extraSeats, setExtraSeats] = useState<number>(currentExtraSeats || 0);
    const [hasChanges, setHasChanges] = useState(false);

    const handleIncrement = () => {
        setExtraSeats(prev => {
            const newValue = prev + 1;
            setHasChanges(newValue !== (currentExtraSeats || 0));
            return newValue;
        });
    };

    const handleDecrement = () => {
        setExtraSeats(prev => {
            const newValue = Math.max(0, prev - 1);
            setHasChanges(newValue !== (currentExtraSeats || 0));
            return newValue;
        });
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = parseInt(e.target.value);
        if (!isNaN(val) && val >= 0) {
            setExtraSeats(val);
            setHasChanges(val !== (currentExtraSeats || 0));
        } else if (e.target.value === '') {
            setExtraSeats(0);
            setHasChanges(0 !== (currentExtraSeats || 0));
        }
    };

    const handleSave = async () => {
        if (!userId) return;

        setLoading(true);
        try {
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, {
                extraSeats: extraSeats,
                lastAdminUpdate: serverTimestamp()
            });

            toast({
                title: "Asientos extra actualizados",
                description: `El usuario ahora tiene ${extraSeats} asientos adicionales.`,
            });

            // Actualizar estado 'initial' para resetear hasChanges
            // En una app real, esto vendría via props al actualizarse el padre, 
            // pero para feedback inmediato lo seteamos aquí
            setHasChanges(false);

        } catch (error) {
            console.error("Error al actualizar asientos extra:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "No se pudieron guardar los cambios.",
            });
        } finally {
            setLoading(false);
        }
    };

    const BASE_LIMIT = 5;
    const totalCapacity = BASE_LIMIT + extraSeats;

    if (userRole !== 'empresa') {
        return null;
    }

    return (
        <Card className="border-blue-100 shadow-sm">
            <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-base flex items-center gap-2">
                            Gestión de Empleados Extra
                            {hasChanges && <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Sin guardar</Badge>}
                        </CardTitle>
                        <CardDescription>
                            Añade capacidad manual por encima del límite base de 5.
                        </CardDescription>
                    </div>
                    <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-md text-xs font-medium">
                        Capacidad Total: {totalCapacity}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-4">
                    <div className="flex items-center border rounded-md">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 rounded-r-none"
                            onClick={handleDecrement}
                            disabled={loading || extraSeats <= 0}
                        >
                            <Minus className="h-4 w-4" />
                        </Button>
                        <div className="w-16 text-center border-x h-9 flex items-center justify-center bg-gray-50">
                            <Input
                                type="number"
                                min="0"
                                value={extraSeats}
                                onChange={handleInputChange}
                                className="h-8 border-none bg-transparent text-center focus-visible:ring-0 px-0"
                            />
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 rounded-l-none"
                            onClick={handleIncrement}
                            disabled={loading}
                        >
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="text-sm text-muted-foreground flex-1">
                        <p>
                            <span className="font-medium text-foreground">{BASE_LIMIT}</span> base + <span className="font-medium text-foreground">{extraSeats}</span> extra
                        </p>
                    </div>

                    <Button
                        onClick={handleSave}
                        disabled={!hasChanges || loading}
                        size="sm"
                        className={cn(hasChanges ? "animate-pulse" : "")}
                    >
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar
                    </Button>
                </div>

                <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground bg-gray-50 p-2 rounded">
                    <AlertCircle className="h-4 w-4 mt-0.5 text-blue-500" />
                    <p>
                        Estos cambios son manuales y permanentes hasta que se modifiquen de nuevo.
                        Úsalo para corregir problemas de sincronización con Stripe o para bonificaciones.
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
