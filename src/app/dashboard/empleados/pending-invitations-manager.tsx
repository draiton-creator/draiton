'use client';

import { useState, useEffect, useContext } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Check, X, Clock, Building } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Invitation {
  id: string;
  companyId: string;
  companyName: string;
  employeeId: string;
  employeeEmail: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
  respondedAt?: Date;
  expiresAt: Date;
}

export function PendingInvitationsManager() {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'invitations'),
      where('employeeId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const invitationsData: Invitation[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Omit<Invitation, 'id' | 'createdAt' | 'respondedAt' | 'expiresAt'> & {
          createdAt?: { toDate?: () => Date };
          respondedAt?: { toDate?: () => Date };
          expiresAt?: { toDate?: () => Date };
        };
        invitationsData.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          respondedAt: data.respondedAt?.toDate ? data.respondedAt.toDate() : undefined,
          expiresAt: data.expiresAt?.toDate ? data.expiresAt.toDate() : new Date()
        });
      });
      setInvitations(invitationsData);
      setLoading(false);
    }, (error) => {
      console.error("Error al cargar invitaciones:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAcceptInvitation = async (invitationId: string) => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      
      const response = await fetch(`/api/employees/invitation-response`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invitationId,
          action: 'accept'
        })
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: 'Invitación Aceptada',
          description: 'Has aceptado la invitación correctamente.',
        });
      } else {
        throw new Error(result.error || 'No se pudo aceptar la invitación.');
      }
    } catch (error: any) {
      console.error("Error al aceptar invitación:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo aceptar la invitación.',
      });
    }
  };

  const handleRejectInvitation = async (invitationId: string) => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      
      const response = await fetch(`/api/employees/invitation-response`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invitationId,
          action: 'reject'
        })
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: 'Invitación Rechazada',
          description: 'Has rechazado la invitación correctamente.',
        });
      } else {
        throw new Error(result.error || 'No se pudo rechazar la invitación.');
      }
    } catch (error: any) {
      console.error("Error al rechazar invitación:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo rechazar la invitación.',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-20">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Invitaciones Pendientes</CardTitle>
          <CardDescription>No tienes invitaciones pendientes de empresas.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Cuando una empresa te invite a unirte como empleado, aparecerá aquí.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Invitaciones Pendientes
        </CardTitle>
        <CardDescription>Estas son las invitaciones que has recibido para unirte a empresas como empleado.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {invitations.map((invitation) => (
            <div key={invitation.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Building className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-medium">{invitation.companyName}</h4>
                  <p className="text-sm text-muted-foreground">{invitation.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Enviada: {invitation.createdAt.toLocaleDateString('es-ES', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                  {invitation.expiresAt && (
                    <p className="text-xs text-muted-foreground">
                      Expira: {invitation.expiresAt.toLocaleDateString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      })}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  Pendiente
                </Badge>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => handleRejectInvitation(invitation.id)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
                <Button 
                  size="sm" 
                  onClick={() => handleAcceptInvitation(invitation.id)}
                  className="h-8 w-8 p-0 bg-green-500 hover:bg-green-600"
                >
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}