'use client';

import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Loader2, Gift, Search, Crown, Clock, XCircle } from 'lucide-react';
import { collection, getDocs, Timestamp, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { getRoleBadgeClass } from '@/lib/utils';
import { cn } from '@/lib/utils';

type UserRole = 'free' | 'pro' | 'admin' | 'empresa' | 'employee';

interface ManualPlanUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  subscriptionStatus?: string;
  manualPlan?: string;
  manualPlanReason?: string;
  manualPlanExpiry?: Timestamp | null;
  manualPlanAssignedBy?: string;
  manualPlanAssignedAt?: Timestamp | null;
}

interface ManualPlansTabProps {
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function ManualPlansTab({ addNotification }: ManualPlansTabProps) {
  const { user: adminUser } = useContext(AuthContext);
  const { toast } = useToast();
  const [users, setUsers] = useState<ManualPlanUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');

  // Dialog state for assigning plan
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [targetUser, setTargetUser] = useState<ManualPlanUser | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'empresa'>('pro');
  const [reason, setReason] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dialog state for revoking plan
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [revokeUser, setRevokeUser] = useState<ManualPlanUser | null>(null);

  const fetchUsers = async () => {
    if (!db || !adminUser || adminUser.role !== 'admin') {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Traer usuarios con role pro o empresa (incluye planes manuales y de Stripe)
      const q = query(
        collection(db, 'users'),
        where('role', 'in', ['pro', 'empresa']),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);

      const userList: ManualPlanUser[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.displayName || 'Sin nombre',
          email: data.email || '',
          role: (data.role || 'free') as UserRole,
          subscriptionStatus: data.subscriptionStatus,
          manualPlan: data.manualPlan,
          manualPlanReason: data.manualPlanReason,
          manualPlanExpiry: data.manualPlanExpiry ?? null,
          manualPlanAssignedBy: data.manualPlanAssignedBy,
          manualPlanAssignedAt: data.manualPlanAssignedAt ?? null,
        };
      });

      setUsers(userList);
    } catch (error) {
      console.error('Error al obtener usuarios:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudieron cargar los usuarios.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [adminUser]);

  const filteredUsers = users.filter(user => {
    if (!searchText) return true;
    return (
      user.name.toLowerCase().includes(searchText.toLowerCase()) ||
      user.email.toLowerCase().includes(searchText.toLowerCase())
    );
  });

  const handleAssignClick = (user: ManualPlanUser) => {
    setTargetUser(user);
    setSelectedPlan(user.manualPlan === 'empresa' ? 'empresa' : 'pro');
    setReason(user.manualPlanReason || '');
    setExpiryDate('');
    setAssignDialogOpen(true);
  };

  const handleRevokeClick = (user: ManualPlanUser) => {
    setRevokeUser(user);
    setRevokeDialogOpen(true);
  };

  const getToken = async () => {
    const { getAuth } = await import('firebase/auth');
    const auth = getAuth();
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('No se pudo obtener el token de autenticación');
    return token;
  };

  const handleAssignSubmit = async () => {
    if (!targetUser) return;

    setSubmitting(true);
    try {
      const token = await getToken();
      const response = await fetch('/api/admin/assign-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUserId: targetUser.id,
          plan: selectedPlan,
          reason: reason || undefined,
          expiryDate: expiryDate || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al asignar plan');
      }

      toast({
        title: 'Plan asignado',
        description: `Plan ${selectedPlan} asignado a ${targetUser.name}.`,
      });

      if (addNotification) {
        addNotification('Plan Manual Asignado', `Plan ${selectedPlan} asignado a ${targetUser.name}`, 'success');
      }

      setAssignDialogOpen(false);
      setReason('');
      setExpiryDate('');
      fetchUsers();
    } catch (error: any) {
      console.error('Error asignando plan:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo asignar el plan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeSubmit = async () => {
    if (!revokeUser) return;

    setSubmitting(true);
    try {
      const token = await getToken();
      const response = await fetch('/api/admin/assign-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUserId: revokeUser.id,
          plan: 'free',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al revocar plan');
      }

      toast({
        title: 'Plan revocado',
        description: `Plan manual revocado. ${revokeUser.name} ahora es free.`,
      });

      if (addNotification) {
        addNotification('Plan Manual Revocado', `Plan revocado a ${revokeUser.name}`, 'warning');
      }

      setRevokeDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      console.error('Error revocando plan:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo revocar el plan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (ts?: Timestamp | null) => {
    if (!ts) return '—';
    try {
      const date = ts instanceof Timestamp ? ts.toDate() : new Date(ts as any);
      return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return '—';
    }
  };

  const isExpired = (ts?: Timestamp | null) => {
    if (!ts) return false;
    try {
      const date = ts instanceof Timestamp ? ts.toDate() : new Date(ts as any);
      return date < new Date();
    } catch {
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Planes Manuales</h2>
        <p className="text-muted-foreground">
          Asigna o revoca planes Pro/Empresa manualmente, sin pasar por Stripe. Para regalos, trueques, pruebas de partners, etc.
        </p>
      </div>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o email..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10 max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Nombre</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Suscripción Stripe</TableHead>
                    <TableHead>Plan Manual</TableHead>
                    <TableHead>Expira</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                      <TableRow key={user.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(getRoleBadgeClass(user.role))}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.subscriptionStatus ? (
                            <Badge variant="secondary" className={
                              user.subscriptionStatus === 'active' ? 'bg-green-100 text-green-800' :
                              user.subscriptionStatus === 'past_due' ? 'bg-yellow-100 text-yellow-800' :
                              user.subscriptionStatus === 'canceled' ? 'bg-red-100 text-red-800' : ''
                            }>
                              {user.subscriptionStatus}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.manualPlan ? (
                            <div className="flex items-center gap-2">
                              <Badge className="bg-purple-100 text-purple-800">
                                <Gift className="h-3 w-3 mr-1" />
                                {user.manualPlan}
                              </Badge>
                              {user.manualPlanReason && (
                                <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                                  {user.manualPlanReason}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.manualPlanExpiry ? (
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-muted-foreground" />
                              <span className={cn('text-sm', isExpired(user.manualPlanExpiry) && 'text-red-600 font-medium')}>
                                {formatDate(user.manualPlanExpiry)}
                              </span>
                            </div>
                          ) : user.manualPlan ? (
                            <span className="text-muted-foreground text-sm">Sin caducidad</span>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAssignClick(user)}
                            >
                              <Crown className="h-3 w-3 mr-1" />
                              {user.manualPlan ? 'Cambiar' : 'Asignar'}
                            </Button>
                            {user.manualPlan && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => handleRevokeClick(user)}
                              >
                                <XCircle className="h-3 w-3 mr-1" />
                                Revocar
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center">
                        No se encontraron usuarios con los filtros aplicados.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog: Asignar/Cambiar plan manual */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {targetUser?.manualPlan ? 'Cambiar plan manual' : 'Asignar plan manual'}
            </DialogTitle>
            <DialogDescription>
              Usuario: {targetUser?.name} ({targetUser?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Plan</Label>
              <Select value={selectedPlan} onValueChange={(v) => setSelectedPlan(v as 'pro' | 'empresa')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pro">Pro (Autónomo)</SelectItem>
                  <SelectItem value="empresa">Empresa</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reason">Motivo (opcional)</Label>
              <Input
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej: Trueque gimnasio, Concurso marzo 2026..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiry">Fecha de expiración (opcional)</Label>
              <Input
                id="expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Si lo dejas vacío, el plan no caducará hasta que lo revokes manualmente.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button onClick={handleAssignSubmit} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {targetUser?.manualPlan ? 'Cambiar plan' : 'Asignar plan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Revocar plan manual */}
      <AlertDialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revocar plan manual</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres revocar el plan manual de{' '}
              <span className="font-bold">{revokeUser?.name}</span>? El usuario pasará a ser free.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRevokeSubmit}
              disabled={submitting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sí, revocar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
