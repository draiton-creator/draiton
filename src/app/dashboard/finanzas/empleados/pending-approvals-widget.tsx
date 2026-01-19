'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardList, ArrowRight, Clock, AlertCircle } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { PendingFichajeRequestsModal } from '@/components/modals/pending-fichaje-requests-modal';

interface PendingApprovalsWidgetProps {
    onReviewClick?: () => void;
}

export function PendingApprovalsWidget({ onReviewClick }: PendingApprovalsWidgetProps) {
    const { user, isEmpresa, isAdmin } = useContext(AuthContext);
    const [pendingRequests, setPendingRequests] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (!user || (!isEmpresa && !isAdmin)) return;

        // Query pending fichaje change requests directly on fichajes collection
        const q = query(
            collection(db, 'fichajes'),
            where('requestStatus', '==', 'pending'),
            where('ownerId', '==', user.uid) // Filter by company owner to ensure safety/performance
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            setPendingRequests(snapshot.size);
        });

        return () => unsubscribe();
    }, [user, isEmpresa, isAdmin]);

    if ((!isEmpresa && !isAdmin) || pendingRequests === 0) {
        return null;
    }

    const handleOpenModal = () => {
        setIsModalOpen(true);
        // Opcionalmente podemos llamar a onReviewClick si se desea algún efecto secundario
        // pero no para desplazamiento si estamos usando el modal
        if (onReviewClick) onReviewClick();
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    return (
        <>
            <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 mb-6">
                <CardHeader className="pb-2">
                    <CardTitle className="text-amber-700 dark:text-amber-400 flex items-center gap-2">
                        <AlertCircle className="h-5 w-5" />
                        Solicitudes Pendientes
                    </CardTitle>
                    <CardDescription className="text-amber-600/80 dark:text-amber-500/80">
                        Tienes empleados esperando aprobación de cambios en sus fichajes.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-amber-700 dark:text-amber-400">
                                {pendingRequests}
                            </span>
                            <span className="text-sm font-medium text-amber-600 dark:text-amber-500">
                                solicitudes
                            </span>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-300 text-amber-700 hover:bg-amber-100 hover:text-amber-800 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-900/50"
                            onClick={handleOpenModal}
                        >
                            Revisar
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {user && (
                <PendingFichajeRequestsModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    ownerId={user.uid}
                />
            )}
        </>
    );
}
