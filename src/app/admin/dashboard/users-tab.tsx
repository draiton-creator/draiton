
'use client';

import { useState, useEffect, useContext, useMemo } from "react";
import { AuthContext } from "@/context/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, User, Trash2, ShieldCheck, UserCog, FilterX, ChevronLeft, ChevronRight, Eye, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { collection, onSnapshot, Timestamp, query, where, orderBy, limit, getDocs, type Query, type DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { updateUserRole, deleteUser } from "@/lib/firebase/admin-actions";
import { logAuditEvent } from "@/lib/admin/audit-logger";
import { getRoleBadgeClass } from "@/lib/utils";
import { EditUserModal } from "./edit-user-modal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";


export type UserRole = 'free' | 'pro' | 'admin' | 'empresa' | 'employee';

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  registered: Date;
  provider: string;
  verifactiStatus?: string;
  verifactiSuspendedReason?: string;
};

const userFormSchema = z.object({
  name: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  email: z.string().email({ message: 'Introduce un correo electrónico válido.' }),
  password: z.string().min(6, { message: 'La contraseña debe tener al menos 6 caracteres.' }),
  role: z.enum(['free', 'pro', 'admin', 'empresa', 'employee']),
});

type UserFormValues = z.infer<typeof userFormSchema>;

interface CreateUserFormProps {
  onClose: () => void;
  onCreateUser: (userData: UserFormValues) => void;
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function CreateUserForm({
  onClose,
  onCreateUser,
  addNotification
}: CreateUserFormProps) {
  const { toast } = useToast();
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'free',
    },
  });

  // Validar si el email ya está en uso
  const validateEmailUniqueness = async (email: string) => {
    try {
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', email)
      );
      const snapshot = await getDocs(usersQuery);

      if (!snapshot.empty) {
        return { email: 'Este correo electrónico ya está en uso por otro usuario.' };
      }

      return true;
    } catch (error) {
      console.error('Error al validar email:', error);
      return { email: 'Error al validar el correo electrónico. Inténtalo de nuevo.' };
    }
  };

  async function onSubmit(data: UserFormValues) {
    try {
      // Validar unicidad del email antes de crear
      const emailValidation = await validateEmailUniqueness(data.email);
      if (emailValidation !== true) {
        form.setError('email', { message: emailValidation.email });
        return;
      }

      await onCreateUser(data);
    } catch (error) {
      console.error("Error al crear el usuario:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo crear el usuario. Inténtalo de nuevo.',
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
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
                    if (field.value) {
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
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <FormControl>
                <Input placeholder="Contraseña segura" type="password" {...field} />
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
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={form.formState.isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Crear Usuario
          </Button>
        </div>
      </form>
    </Form>
  );
}

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateUser: (userData: UserFormValues) => void;
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function CreateUserModal({ isOpen, onClose, onCreateUser, addNotification }: CreateUserModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Usuario</DialogTitle>
          <DialogDescription>
            Añade un nuevo usuario a la plataforma.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-6 -mr-6">
          <div className="py-4 pr-2">
            <CreateUserForm onClose={onClose} onCreateUser={onCreateUser} addNotification={addNotification} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const userRoles: UserRole[] = ['free', 'pro', 'admin', 'empresa', 'employee'];

const formatProvider = (providerId: string) => {
    if (providerId === 'google.com') return 'Google';
    if (providerId === 'password') return 'Password';
    return providerId;
}

interface UsersTabProps {
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function UsersTab({ addNotification }: UsersTabProps) {
    const { user: adminUser } = useContext(AuthContext);
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);
    const [userToEdit, setUserToEdit] = useState<User | null>(null);
    const [userToChangeRole, setUserToChangeRole] = useState<{ user: User; newRole: UserRole } | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [showMassActions, setShowMassActions] = useState(false);
    const { toast } = useToast();

    // Filter states
    const [filtroTexto, setFiltroTexto] = useState('');
    const [filtroRol, setFiltroRol] = useState<UserRole | 'all'>('all');

    // Pagination states
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    const fetchUsers = async () => {
        if (!db || !adminUser || adminUser.role !== 'admin') {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);

            // Construir la consulta base
            let usersQuery: Query<DocumentData> = collection(db, "users");

            // Si solo se filtra por rol (sin texto de búsqueda), usar consulta en Firestore
            if (filtroTexto === '') {
                if (filtroRol !== 'all') {
                    usersQuery = query(usersQuery, where('role', '==', filtroRol), orderBy('createdAt', 'desc'));
                } else {
                    usersQuery = query(usersQuery, orderBy('createdAt', 'desc'));
                }

                const snapshot = await getDocs(usersQuery);

                const userList = snapshot.docs.map(doc => {
                    const data = doc.data();
                    const registeredDate = data.createdAt instanceof Timestamp
                        ? data.createdAt.toDate()
                        : new Date();

                    const provider = (data.providerData && data.providerData.length > 0)
                        ? data.providerData[0].providerId
                        : 'password';

                    return {
                        id: doc.id,
                        name: data.displayName || 'Sin nombre',
                        email: data.email,
                        role: data.role || 'free',
                        registered: registeredDate,
                        provider: provider,
                        verifactiStatus: data.verifactiStatus || 'inactive'
                    };
                });

                // Aplicar paginación en el cliente
                const startIndex = (currentPage - 1) * itemsPerPage;
                const endIndex = startIndex + itemsPerPage;
                const paginatedUserList = userList.slice(startIndex, endIndex);

                setUsers(paginatedUserList);
            } else {
                // Para búsqueda de texto, necesitamos traer más datos o usar una solución diferente
                // Por simplicidad en esta implementación, traeremos todos los usuarios filtrados por rol
                // y luego aplicaremos la búsqueda de texto
                if (filtroRol !== 'all') {
                    usersQuery = query(usersQuery, where('role', '==', filtroRol), orderBy('createdAt', 'desc'));
                } else {
                    usersQuery = query(usersQuery, orderBy('createdAt', 'desc'));
                }

                const snapshot = await getDocs(usersQuery);

                let userList = snapshot.docs.map(doc => {
                    const data = doc.data();
                    const registeredDate = data.createdAt instanceof Timestamp
                        ? data.createdAt.toDate()
                        : new Date();

                    const provider = (data.providerData && data.providerData.length > 0)
                        ? data.providerData[0].providerId
                        : 'password';

                    return {
                        id: doc.id,
                        name: data.displayName || 'Sin nombre',
                        email: data.email,
                        role: data.role || 'free',
                        registered: registeredDate,
                        provider: provider,
                        verifactiStatus: data.verifactiStatus || 'inactive'
                    };
                });

                // Aplicar filtro de texto en el cliente
                userList = userList.filter(user =>
                    user.name.toLowerCase().includes(filtroTexto.toLowerCase()) ||
                    user.email.toLowerCase().includes(filtroTexto.toLowerCase())
                );

                // Aplicar paginación en el cliente
                const startIndex = (currentPage - 1) * itemsPerPage;
                const endIndex = startIndex + itemsPerPage;
                const paginatedUserList = userList.slice(startIndex, endIndex);

                setUsers(paginatedUserList);
            }
        } catch (error) {
            console.error("Error al obtener usuarios:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'No se pudieron cargar los usuarios. Revisa los permisos de Firestore.'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Cada vez que cambian los filtros o la paginación, recargar los usuarios
        fetchUsers();
    }, [adminUser, filtroRol, filtroTexto, itemsPerPage, currentPage, toast]);

    // En la paginación del servidor, los usuarios ya están filtrados y paginados
    // Por lo tanto, no necesitamos hacer filtrado adicional en el cliente
    const paginatedUsers = users;

    const [totalUsers, setTotalUsers] = useState(0);

    // Calcular el total de páginas basado en el total de usuarios
    const totalPages = Math.ceil(totalUsers / itemsPerPage);

    const fetchTotalUsers = async () => {
        if (!db || !adminUser || adminUser.role !== 'admin') {
            return;
        }

        try {
            let countQuery: Query<DocumentData> = collection(db, "users");

            // Aplicar filtro de rol si no es 'all'
            if (filtroRol !== 'all') {
                countQuery = query(countQuery, where('role', '==', filtroRol));
            }

            const snapshot = await getDocs(countQuery);
            let userList = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    name: data.displayName || 'Sin nombre',
                    email: data.email,
                    role: data.role || 'free',
                };
            });

            // Aplicar filtro de texto en el cliente para contar
            if (filtroTexto) {
                userList = userList.filter(user =>
                    user.name.toLowerCase().includes(filtroTexto.toLowerCase()) ||
                    user.email.toLowerCase().includes(filtroTexto.toLowerCase())
                );
            }

            setTotalUsers(userList.length);
        } catch (error) {
            console.error("Error al obtener el total de usuarios:", error);
            // En caso de error, usar la longitud del array actual
            setTotalUsers(users.length);
        }
    };

    // Obtener el total de usuarios cuando cambian los filtros
    useEffect(() => {
        fetchTotalUsers();
    }, [filtroRol, filtroTexto]);

    const resetFilters = () => {
        setFiltroTexto('');
        setFiltroRol('all');
        setCurrentPage(1);
    };

    const handleItemsPerPageChange = (value: string) => {
        setItemsPerPage(Number(value));
        setCurrentPage(1); // Reiniciar a la primera página al cambiar el tamaño de página
    };

    const handleRoleChange = async () => {
        if (!userToChangeRole || !adminUser) return;

        try {
            await updateUserRole(userToChangeRole.user.id, userToChangeRole.newRole);

            // Registrar evento de auditoría
            await logAuditEvent({
                action: 'change_user_role',
                userId: adminUser.uid,
                userName: adminUser.displayName || adminUser.email || 'Usuario desconocido',
                targetUserId: userToChangeRole.user.id,
                targetUserName: userToChangeRole.user.name,
                details: {
                    oldRole: userToChangeRole.user.role,
                    newRole: userToChangeRole.newRole
                }
            });

            toast({ title: 'Éxito', description: `El rol de ${userToChangeRole.user.name} ha sido cambiado a ${userToChangeRole.newRole}.` });
            if (addNotification) {
                addNotification('Rol Actualizado', `El rol de ${userToChangeRole.user.name} ha sido cambiado a ${userToChangeRole.newRole}`, 'info');
            }
        } catch (error) {
            console.error("Error al cambiar rol:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo cambiar el rol del usuario.' });
        } finally {
            setUserToChangeRole(null);
        }
    };

    const handleCreateUser = async (userData: { name: string; email: string; password: string; role: UserRole }) => {
        if (!adminUser) return;

        try {
            // Enviar solicitud al API para crear usuario
            const response = await fetch('/api/admin/create-user', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData),
            });

            if (response.ok) {
                // Registrar evento de auditoría
                await logAuditEvent({
                    action: 'create_user',
                    userId: adminUser.uid,
                    userName: adminUser.displayName || adminUser.email || 'Usuario desconocido',
                    targetUserName: userData.name,
                    details: {
                        role: userData.role,
                        email: userData.email
                    }
                });

                toast({ title: 'Éxito', description: `El usuario ${userData.name} ha sido creado.` });
                if (addNotification) {
                    addNotification('Usuario Creado', `El usuario ${userData.name} ha sido creado`, 'success');
                }
                setShowCreateModal(false);
            } else {
                const errorData = await response.json();
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: errorData.message || 'No se pudo crear el usuario.'
                });
            }
        } catch (error) {
            console.error("Error al crear usuario:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Ocurrió un error al crear el usuario.'
            });
        }
    };

    const toggleUserSelection = (userId: string) => {
        setSelectedUsers(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const toggleSelectAll = (usersToToggle: User[]) => {
        if (selectedUsers.length === usersToToggle.length) {
            setSelectedUsers([]);
        } else {
            setSelectedUsers(usersToToggle.map(user => user.id));
        }
    };

    const handleMassDelete = async () => {
        if (selectedUsers.length === 0 || !adminUser) return;

        try {
            // Eliminar usuarios seleccionados
            const deletePromises = selectedUsers.map(async (userId) => {
                // Eliminar usuario de Firebase Auth
                const response = await fetch('/api/admin/delete-user', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ userId }),
                });

                if (!response.ok) {
                    // Verificar si la respuesta es JSON antes de intentar parsearla
                    const contentType = response.headers.get('content-type');
                    if (contentType && contentType.includes('application/json')) {
                        const errorData = await response.json();
                        throw new Error(errorData.message || 'Error al eliminar usuario de autenticación');
                    } else {
                        // Si no es JSON, leer como texto y lanzar un error
                        const errorText = await response.text();
                        console.error('Error response:', errorText);
                        throw new Error(`Error al eliminar usuario de autenticación: ${response.status} ${response.statusText}`);
                    }
                }

                // Eliminar usuario de Firestore
                await deleteUser(userId);
            });

            await Promise.all(deletePromises);

            // Registrar evento de auditoría
            await logAuditEvent({
                action: 'mass_delete_users',
                userId: adminUser.uid,
                userName: adminUser.displayName || adminUser.email || 'Usuario desconocido',
                details: {
                    userCount: selectedUsers.length
                }
            });

            toast({
                title: 'Éxito',
                description: `${selectedUsers.length} usuarios han sido eliminados.`
            });

            if (addNotification) {
                addNotification('Usuarios Eliminados', `${selectedUsers.length} usuarios han sido eliminados`, 'success');
            }

            setSelectedUsers([]);
        } catch (error) {
            console.error("Error al eliminar usuarios:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'No se pudieron eliminar algunos usuarios.'
            });
        }
    };

    const handleMassRoleChange = async (newRole: UserRole) => {
        if (selectedUsers.length === 0 || !adminUser) return;

        try {
            // Cambiar rol de usuarios seleccionados
            const updatePromises = selectedUsers.map(userId =>
                updateUserRole(userId, newRole)
            );

            await Promise.all(updatePromises);

            // Registrar evento de auditoría
            await logAuditEvent({
                action: 'mass_change_user_role',
                userId: adminUser.uid,
                userName: adminUser.displayName || adminUser.email || 'Usuario desconocido',
                details: {
                    userCount: selectedUsers.length,
                    newRole: newRole
                }
            });

            toast({
                title: 'Éxito',
                description: `El rol de ${selectedUsers.length} usuarios ha sido actualizado a ${newRole}.`
            });

            if (addNotification) {
                addNotification('Roles Actualizados', `El rol de ${selectedUsers.length} usuarios ha sido actualizado a ${newRole}`, 'info');
            }

            setSelectedUsers([]);
        } catch (error) {
            console.error("Error al cambiar roles:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'No se pudieron actualizar algunos roles.'
            });
        }
    };

    const handleDeleteUser = async () => {
        if (!userToDelete || !adminUser) return;

        try {
            // Eliminar usuario de Firebase Auth
            const response = await fetch('/api/admin/delete-user', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ userId: userToDelete.id }),
            });

            if (!response.ok) {
                // Verificar si la respuesta es JSON antes de intentar parsearla
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Error al eliminar usuario de autenticación');
                } else {
                    // Si no es JSON, leer como texto y lanzar un error
                    const errorText = await response.text();
                    console.error('Error response:', errorText);
                    throw new Error(`Error al eliminar usuario de autenticación: ${response.status} ${response.statusText}`);
                }
            }

            // Eliminar usuario de Firestore
            await deleteUser(userToDelete.id);

            // Registrar evento de auditoría
            await logAuditEvent({
                action: 'delete_user',
                userId: adminUser.uid,
                userName: adminUser.displayName || adminUser.email || 'Usuario desconocido',
                targetUserId: userToDelete.id,
                targetUserName: userToDelete.name,
                details: {
                    deletedRole: userToDelete.role
                }
            });

            toast({ title: 'Éxito', description: `El usuario ${userToDelete.name} ha sido eliminado completamente.` });
            if (addNotification) {
                addNotification('Usuario Eliminado', `El usuario ${userToDelete.name} ha sido eliminado completamente`, 'success');
            }
        } catch (error) {
            console.error("Error al eliminar usuario:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error instanceof Error ? error.message : 'No se pudo eliminar al usuario.'
            });
        } finally {
            setUserToDelete(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Gestión de Usuarios</h2>
                    <p className="text-muted-foreground">
                        Ver y administrar todos los usuarios registrados en la plataforma.
                    </p>
                </div>
                <Button onClick={() => setShowCreateModal(true)}>
                    <User className="mr-2 h-4 w-4" />
                    Nuevo Usuario
                </Button>
            </div>

            <Card>
                <CardHeader className="p-4 sm:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por nombre o email..."
                                value={filtroTexto}
                                onChange={(e) => setFiltroTexto(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select value={filtroRol} onValueChange={(value) => setFiltroRol(value as any)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Filtrar por rol" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los roles</SelectItem>
                                {userRoles.map(role => (
                                    <SelectItem key={role} value={role}>
                                        {role.charAt(0).toUpperCase() + role.slice(1)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={resetFilters} className="flex-1">
                                <FilterX className="mr-2 h-4 w-4" />
                                Limpiar
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center py-10">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            {selectedUsers.length > 0 && (
                                <div className="mb-4 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-md p-2">
                                    <span className="text-sm font-medium">
                                        {selectedUsers.length} usuario(s) seleccionado(s)
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setShowMassActions(!showMassActions)}
                                    >
                                        Acciones
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setSelectedUsers([])}
                                    >
                                        Deseleccionar
                                    </Button>
                                </div>
                            )}
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12">
                                            <input
                                                type="checkbox"
                                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                checked={paginatedUsers.length > 0 && paginatedUsers.every(user => selectedUsers.includes(user.id))}
                                                onChange={() => toggleSelectAll(paginatedUsers)}
                                            />
                                        </TableHead>
                                        <TableHead className="w-[200px]">Nombre</TableHead>
                                        <TableHead>Email</TableHead>
                                        <TableHead>Proveedor</TableHead>
                                        <TableHead>Rol</TableHead>
                                        <TableHead>Fecha de Registro</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedUsers.length > 0 ? (
                                        paginatedUsers.map(user => (
                                            <TableRow key={user.id} className="hover:bg-muted/50">
                                                <TableCell>
                                                    <input
                                                        type="checkbox"
                                                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                        checked={selectedUsers.includes(user.id)}
                                                        onChange={() => toggleUserSelection(user.id)}
                                                    />
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
                                                            <User className="h-4 w-4" />
                                                        </div>
                                                        <span>{user.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-medium">{user.email}</TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {formatProvider(user.provider)}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={cn(getRoleBadgeClass(user.role))}>
                                                        {user.role}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    {user.registered.toLocaleDateString('es-ES', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric'
                                                    })}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={() => router.push(`/admin/dashboard/users/${user.id}`)}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                Ver Detalles
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => setUserToEdit(user)}>
                                                                <UserCog className="mr-2 h-4 w-4" />
                                                                Editar Usuario
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSub>
                                                                <DropdownMenuSubTrigger>
                                                                    <ShieldCheck className="mr-2 h-4 w-4" />
                                                                    Cambiar Rol
                                                                </DropdownMenuSubTrigger>
                                                                <DropdownMenuSubContent>
                                                                    {userRoles.map(role => (
                                                                        <DropdownMenuItem
                                                                            key={role}
                                                                            onClick={() => setUserToChangeRole({ user, newRole: role })}
                                                                        >
                                                                            {role.charAt(0).toUpperCase() + role.slice(1)}
                                                                        </DropdownMenuItem>
                                                                    ))}
                                                                </DropdownMenuSubContent>
                                                            </DropdownMenuSub>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                className="text-destructive focus:text-destructive"
                                                                onClick={() => setUserToDelete(user)}
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Eliminar Usuario
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={6} className="h-24 text-center">
                                                No se encontraron usuarios con los filtros aplicados.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t px-6 py-4">
                    <div className="text-sm text-muted-foreground">
                        Mostrando <span className="font-medium">{Math.min((currentPage - 1) * itemsPerPage + 1, users.length)}</span> a <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalUsers)}</span> de <span className="font-medium">{totalUsers}</span> usuarios
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Resultados por página:</span>
                            <Select value={String(itemsPerPage)} onValueChange={handleItemsPerPageChange}>
                                <SelectTrigger className="h-8 w-20">
                                    <SelectValue placeholder={itemsPerPage} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10</SelectItem>
                                    <SelectItem value="20">20</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                    <SelectItem value="100">100</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">
                                Página {currentPage} de {totalPages > 0 ? totalPages : 1}
                            </span>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardFooter>
            </Card>

            {userToEdit && (
                <EditUserModal
                    isOpen={!!userToEdit}
                    onClose={() => setUserToEdit(null)}
                    user={userToEdit}
                    addNotification={addNotification}
                />
            )}

            {showMassActions && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-96 max-w-90vw">
                        <h3 className="text-lg font-semibold mb-4">Acciones en Masa</h3>
                        <p className="text-sm text-gray-600 mb-4">
                            Seleccionaste {selectedUsers.length} usuarios. ¿Qué acción deseas realizar?
                        </p>

                        <div className="space-y-3">
                            <Button
                                className="w-full"
                                variant="destructive"
                                onClick={handleMassDelete}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Eliminar Usuarios
                            </Button>

                            <div className="pt-2 border-t">
                                <p className="text-sm font-medium mb-2">Cambiar Rol:</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {userRoles.map(role => (
                                        <Button
                                            key={role}
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                handleMassRoleChange(role as UserRole);
                                                setShowMassActions(false);
                                            }}
                                            className="text-xs"
                                        >
                                            {role.charAt(0).toUpperCase() + role.slice(1)}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 flex justify-end">
                            <Button
                                variant="outline"
                                onClick={() => setShowMassActions(false)}
                            >
                                Cancelar
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <CreateUserModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onCreateUser={handleCreateUser}
                addNotification={addNotification}
            />

            <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción es irreversible. Se eliminará el usuario <span className="font-bold">{userToDelete?.name}</span> de la base de datos de la aplicación. Esta acción no elimina al usuario del proveedor de autenticación de Firebase.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setUserToDelete(null)}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive hover:bg-destructive/90">
                            Sí, eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={!!userToChangeRole} onOpenChange={(open) => !open && setUserToChangeRole(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Cambio de Rol</AlertDialogTitle>
                        <AlertDialogDescription>
                            ¿Estás seguro de que quieres cambiar el rol de <span className="font-bold">{userToChangeRole?.user.name}</span> a <span className="font-bold">{userToChangeRole?.newRole}</span>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setUserToChangeRole(null)}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRoleChange}>
                            Sí, cambiar rol
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
