'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from '@/components/ui/dialog';
import { Plus, Minus, CreditCard, Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { loadStripe } from '@stripe/stripe-js';
import { Badge } from '@/components/ui/badge';

interface BuyExtraSeatsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function BuyExtraSeatsModal({ isOpen, onClose }: BuyExtraSeatsModalProps) {
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const PRICE_PER_SEAT = 1; // 1€

    const handleBuy = async () => {
        setLoading(true);
        try {
            const { getAuth } = await import('firebase/auth');
            const auth = getAuth();
            const token = await auth.currentUser?.getIdToken();

            const res = await fetch('/api/billing/create-extra-checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ quantity })
            });

            const data = await res.json();

            if (data.error) throw new Error(data.error);

            // Caso A: Checkout Session
            if (data.url) {
                window.location.href = data.url;
                return;
            }

            // Caso B: Actualización Directa (Ya tenía suscripción)
            if (data.updated) {
                toast({
                    title: 'Asientos añadidos',
                    description: 'Se han añadido los asientos a tu suscripción y se ha cobrado la diferencia.',
                });
                // Recargar página o actualizar estado local
                window.location.reload();
                return;
            }

        } catch (error: any) {
            console.error(error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'No se pudo iniciar el pago.'
            });
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md rounded-[32px] border-none shadow-2xl p-0 overflow-hidden">
                <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-8 pb-6">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black flex items-center gap-2">
                            <Sparkles className="h-6 w-6 text-amber-500" />
                            Ampliar Capacidad
                        </DialogTitle>
                        <DialogDescription className="text-base text-gray-600 font-medium pt-2">
                            Compra espacios extra para tu equipo. Paga ahora y usa los huecos cuando quieras.
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-8 pt-4 space-y-6">
                    <div className="flex items-center justify-center gap-6">
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-12 w-12 rounded-2xl border-2 border-gray-100 hover:border-primary/50 hover:bg-primary/5"
                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        >
                            <Minus className="h-5 w-5" />
                        </Button>
                        <div className="text-center">
                            <span className="text-4xl font-black text-gray-900 tabular-nums">{quantity}</span>
                            <p className="text-[10px] uppercase font-black tracking-widest text-muted-foreground mt-1">Asientos</p>
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-12 w-12 rounded-2xl border-2 border-gray-100 hover:border-primary/50 hover:bg-primary/5"
                            onClick={() => setQuantity(quantity + 1)}
                        >
                            <Plus className="h-5 w-5" />
                        </Button>
                    </div>

                    <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex justify-between items-center">
                        <div>
                            <p className="text-xs font-black uppercase text-muted-foreground tracking-widest">Total a pagar</p>
                            <p className="text-xs text-gray-500 font-medium">+ {(quantity * PRICE_PER_SEAT).toFixed(2)}€ / mes recurrentes</p>
                        </div>
                        <div className="text-right">
                            <span className="text-2xl font-black text-primary">
                                {(quantity * PRICE_PER_SEAT).toFixed(2)}€
                            </span>
                        </div>
                    </div>

                    <Button
                        onClick={handleBuy}
                        disabled={loading}
                        className="w-full h-14 text-lg rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] transition-all"
                    >
                        {loading ? (
                            <Loader2 className="animate-spin mr-2" />
                        ) : (
                            <>
                                <CreditCard className="mr-2 h-5 w-5" />
                                Pagar y Añadir Espacios
                            </>
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
