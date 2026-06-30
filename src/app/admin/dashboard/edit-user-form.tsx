
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { User, UserRole } from './users-tab';
import { updateUser } from '@/lib/firebase/admin-actions';
import { Loader2 } from 'lucide-react';
import { ShieldCheck } from 'lucide-react';
import { db } from '@/lib/firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { logAuditEvent } from '@/lib/admin/audit-logger';
import { useContext, useState } from 'react';
import { AuthContext } from '@/context/auth-context';

const userFormSchema = z.object({
  displayName: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  email: z.string().email({ message: 'Introduce un correo electrónico válido.' }),
  role: z.enum(['free', 'pro', 'admin', 'empresa', 'employee']),
});

type UserFormValues = z.infer<typeof userFormSchema>;

interface EditUserFormProps {
  user: User;
  onClose: () => void;
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function EditUserForm({ user, onClose, addNotification }: EditUserFormProps) {
  const { toast } = useToast();
  const { user: adminUser } = useContext(AuthContext);
  const [activatingVerifacti, setActivatingVerifacti] = useState(false);
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      displayName: user.name,
      email: user.email,
      role: user.role,
    },
  });

  // Validar si el email ya está en uso por otro usuario
  const validateEmailUniqueness = async (email: string) => {
    if (email === user.email) {
      // Si el email no ha cambiado, no es necesario validar
      return true;
    }

    try {
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', email)
      );
      const snapshot = await getDocs(usersQuery);

      // Verificar si hay algún usuario con este email que no sea el actual
      const existingUser = snapshot.docs.find(doc => doc.id !== user.id);

      if (existingUser) {
        return { email: 'Este correo electrónico ya está en uso por otro usuario.' };
      }

      return true;
    } catch (error) {
      console.error('Error al validar email:', error);
      return { email: 'Error al validar el correo electrónico. Inténtalo de nuevo.' };
    }
  };

  async function onSubmit(data: UserFormValues) {
    if (!adminUser) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo identificar al administrador. Por favor, inicia sesión nuevamente.',
      });
      return;
    }

    try {
      // Validar unicidad del email antes de actualizar
      const emailValidation = await validateEmailUniqueness(data.email);
      if (emailValidation !== true) {
        form.setError('email', { message: emailValidation.email });
        return;
      }

      await updateUser(user.id, data);

      // Registrar evento de auditoría
      // Solo incluir campos que han cambiado
      const updatedFields: any = {};
      if (data.displayName !== user.name) {
        updatedFields.displayName = { old: user.name, new: data.displayName };
      }
      if (data.email !== user.email) {
        updatedFields.email = { old: user.email, new: data.email };
      }
      if (data.role !== user.role) {
        updatedFields.role = { old: user.role, new: data.role };
      }

      await logAuditEvent({
        action: 'update_user',
        userId: adminUser.uid,
        userName: adminUser.displayName || adminUser.email || 'Usuario desconocido',
        targetUserId: user.id,
        targetUserName: user.name,
        details: {
          updatedFields
        }
      });

      toast({
        title: 'Usuario Actualizado',
        description: `Los datos de ${data.displayName} se han guardado correctamente.`,
      });

      if (addNotification) {
        addNotification('Usuario Actualizado', `Los datos de ${data.displayName} se han guardado correctamente.`, 'success');
      }

      onClose();
    } catch (error) {
      console.error("Error al actualizar el usuario:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo actualizar el usuario. Inténtalo de nuevo.',
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre</FormLabel>
              <FormControl>
                <Input placeholder="Nombre del usuario" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo Electrónico</FormLabel>
              <FormControl>
                <Input
                  placeholder="email@example.com"
                  type="email"
                  {...field}
                  onBlur={async () => {
                    // Validar email cuando el campo pierde el foco
                    if (field.value !== user.email) {
                      const emailValidation = await validateEmailUniqueness(field.value);
                      if (emailValidation !== true) {
                        form.setError('email', { message: emailValidation.email });
                      } else {
                        form.clearErrors('email');
                      }
                    }
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rol</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un rol" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                  <SelectItem value="empresa">Empresa</SelectItem>
                  <SelectItem value="employee">Empleado</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
               <FormMessage />
            </FormItem>
          )}
        />
        <div className="rounded-lg border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-medium flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Verifactu / Verifacti
              </p>
              <p className="text-xs text-muted-foreground">
                {user.verifactiStatus === 'active'
                  ? `Estado: Activo${user.verifactiSuspendedReason ? ` (suspendido: ${user.verifactiSuspendedReason})` : ''}`
                  : 'Activar servicio Verifactu para este usuario (sin mandato del cliente).'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant={user.verifactiStatus === 'active' ? 'destructive' : 'outline'}
            className="w-full"
            disabled={activatingVerifacti || (user.role !== 'pro' && user.role !== 'empresa')}
            onClick={async () => {
              setActivatingVerifacti(true);
              try {
                const { getAuth } = await import('firebase/auth');
                const auth = getAuth();
                const token = await auth.currentUser?.getIdToken();
                if (!token) throw new Error('No se pudo obtener el token');

                if (user.verifactiStatus === 'active') {
                  const desactivarResponse = await fetch('/api/admin/desactivar-verifacti', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`,
                    },
                    body: JSON.stringify({ targetUserId: user.id }),
                  });
                  const desactivarData = await desactivarResponse.json();
                  if (!desactivarResponse.ok) throw new Error(desactivarData.error || desactivarData.message || 'Error');
                  toast({ title: 'Verifactu Desactivado', description: desactivarData.message });
                  if (addNotification) addNotification('Verifactu Desactivado', desactivarData.message, 'warning');
                } else {
                  const response = await fetch('/api/admin/activate-verifacti', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`,
                    },
                    body: JSON.stringify({ targetUserId: user.id }),
                  });
                  const data = await response.json();
                  if (!response.ok) throw new Error(data.error || data.message || 'Error');
                  toast({ title: 'Verifactu Activado', description: data.message });
                  if (addNotification) addNotification('Verifactu Activado', data.message, 'success');
                }
                onClose();
              } catch (error: any) {
                toast({ variant: 'destructive', title: 'Error', description: error.message });
              } finally {
                setActivatingVerifacti(false);
              }
            }}
          >
            {activatingVerifacti && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {user.verifactiStatus === 'active' ? 'Desactivar Verifactu' : 'Activar Verifactu'}
          </Button>
          {(user.role !== 'pro' && user.role !== 'empresa') && (
            <p className="text-xs text-amber-600 text-center">El usuario debe tener rol Pro o Empresa.</p>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={form.formState.isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar Cambios
          </Button>
        </div>
      </form>
    </Form>
  );
}
