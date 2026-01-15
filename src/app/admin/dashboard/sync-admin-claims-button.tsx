'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { auth } from '@/lib/firebase/config';

/**
 * Componente para sincronizar custom claims de usuarios admin existentes.
 * Este botón solo debe usarse una vez después de implementar el sistema de custom claims,
 * o cuando sea necesario volver a sincronizar.
 */
export function SyncAdminClaimsButton() {
    const [isLoading, setIsLoading] = useState(false);
    const [syncResult, setSyncResult] = useState<{ synced: number; errors: number } | null>(null);
    const { toast } = useToast();

    const handleSync = async () => {
        if (!confirm('¿Estás seguro de que quieres sincronizar los custom claims de todos los usuarios admin? Esta acción actualizará los tokens de Firebase Auth.')) {
            return;
        }

        setIsLoading(true);
        setSyncResult(null);

        try {
            const currentUser = auth.currentUser;
            if (!currentUser) {
                throw new Error('No hay usuario autenticado');
            }

            const idToken = await currentUser.getIdToken();

            const response = await fetch('/api/admin/sync-admin-claims', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                }
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Error al sincronizar custom claims');
            }

            const result = await response.json();
            setSyncResult({ synced: result.synced, errors: result.errors });

            toast({
                title: 'Sincronización completada',
                description: `${result.synced} usuarios sincronizados correctamente${result.errors > 0 ? `, ${result.errors} errores` : ''}.`,
                variant: result.errors > 0 ? 'default' : 'default'
            });

        } catch (error: any) {
            console.error('Error syncing admin claims:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'No se pudieron sincronizar los custom claims'
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Sincronizar Custom Claims de Administradores
                </CardTitle>
                <CardDescription>
                    Sincroniza los custom claims de Firebase Auth para todos los usuarios con rol de administrador.
                    Esto es necesario para que la funcionalidad de suplantación de usuario funcione correctamente.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Button
                    onClick={handleSync}
                    disabled={isLoading}
                    variant="outline"
                >
                    {isLoading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sincronizando...
                        </>
                    ) : (
                        <>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Sincronizar Ahora
                        </>
                    )}
                </Button>

                {syncResult && (
                    <div className="p-4 border rounded-md bg-muted/50">
                        <div className="flex items-start gap-2">
                            {syncResult.errors === 0 ? (
                                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                            ) : (
                                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                            )}
                            <div className="space-y-1">
                                <p className="text-sm font-medium">Resultado de la sincronización:</p>
                                <ul className="text-sm text-muted-foreground space-y-1">
                                    <li>✅ Usuarios sincronizados: <strong>{syncResult.synced}</strong></li>
                                    {syncResult.errors > 0 && (
                                        <li className="text-yellow-700">⚠️ Errores: <strong>{syncResult.errors}</strong></li>
                                    )}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}

                <div className="text-xs text-muted-foreground">
                    <p><strong>Nota:</strong> Después de sincronizar, los usuarios admin deben cerrar sesión y volver a iniciar sesión para que los cambios surtan efecto en sus tokens.</p>
                </div>
            </CardContent>
        </Card>
    );
}
