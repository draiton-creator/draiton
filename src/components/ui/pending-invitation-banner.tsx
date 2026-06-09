'use client';

import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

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

export function PendingInvitationBanner() {
  const { user } = useContext(AuthContext);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [bannerVisible, setBannerVisible] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'free') return;

    const q = query(
      collection(db, 'invitations'),
      where('employeeId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0]; // Tomamos la primera invitación pendiente
        const data = doc.data() as Omit<Invitation, 'id' | 'createdAt' | 'respondedAt' | 'expiresAt'> & {
          createdAt?: { toDate?: () => Date };
          respondedAt?: { toDate?: () => Date };
          expiresAt?: { toDate?: () => Date };
        };
        setInvitation({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          respondedAt: data.respondedAt?.toDate ? data.respondedAt.toDate() : undefined,
          expiresAt: data.expiresAt?.toDate ? data.expiresAt.toDate() : new Date()
        });
        setBannerVisible(true);
      } else {
        setInvitation(null);
        setBannerVisible(false);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error al cargar invitaciones pendientes:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAccept = async () => {
    if (!invitation || !user) return;

    try {
      const token = await user.getIdToken();

      const response = await fetch(`/api/employees/invitation-response`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invitationId: invitation.id,
          action: 'accept'
        })
      });

      const result = await response.json();

      if (response.ok) {
        setBannerVisible(false);
      } else {
        throw new Error(result.error || 'No se pudo aceptar la invitación.');
      }
    } catch (error: any) {
      console.error("Error al aceptar invitación:", error);
      alert('No se pudo aceptar la invitación. Inténtalo de nuevo.');
    }
  };

  const handleReject = async () => {
    if (!invitation || !user) return;

    try {
      const token = await user.getIdToken();

      const response = await fetch(`/api/employees/invitation-response`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invitationId: invitation.id,
          action: 'reject'
        })
      });

      const result = await response.json();

      if (response.ok) {
        setBannerVisible(false);
      } else {
        throw new Error(result.error || 'No se pudo rechazar la invitación.');
      }
    } catch (error: any) {
      console.error("Error al rechazar invitación:", error);
      alert('No se pudo rechazar la invitación. Inténtalo de nuevo.');
    }
  };

  if (loading || !bannerVisible || !invitation) {
    return null;
  }

  return (
    <div className="bg-blue-500 text-white p-3">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-medium">Invitación Pendiente:</span>
          <span>La empresa <span className="font-bold">{invitation.companyName}</span> te ha invitado a unirte como empleado.</span>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={handleAccept}
            className="bg-green-600 hover:bg-green-600 text-white"
          >
            Aceptar
          </Button>
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={handleReject}
            className="bg-red-600 hover:bg-red-600 text-white"
          >
            Rechazar
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setBannerVisible(false)}
            className="text-white hover:text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}