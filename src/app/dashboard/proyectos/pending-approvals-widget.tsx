'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardList, ArrowRight, Clock, AlertCircle } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import Link from 'next/link';

export function PendingApprovalsWidget() {
    const { user, isEmpresa, isAdmin } = useContext(AuthContext);
    const [pendingRequests, setPendingRequests] = useState(0);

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

    return (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
            <CardHeader className="pb-2">
                <CardTitle className="text-amber-700 dark:text-amber-400 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    Solicitudes Pendientes
                </CardTitle>
                <CardDescription className="text-amber-600/80 dark:text-amber-500/80">
                    Tienes empleados esperando aprobación.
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
                        asChild
                    >
                        <Link href="/dashboard/finanzas?tab=empleados" onClick={() => {
                            // Optional: logic to ensure subtab is opened if managed by URL params
                        }}>
                            Revisar
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
