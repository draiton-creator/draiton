
'use client';

import { useContext, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthContext } from '@/context/auth-context';
import { Loader2, ShieldAlert, ArrowLeft, Users, BarChart3, PencilRuler, Settings, Activity, Database, Globe, Shield, Bell, X, Download, Upload, Search, HelpCircle, MessageCircle, Paintbrush, Zap, MessageSquare, Video, HelpCircle as HelpIconCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus } from 'lucide-react';

// Importar los componentes de pestañas directamente
import { UsersTab } from './users-tab';
import { AnalyticsTab } from './analytics-tab';
import { ContentTab } from './content-tab';
import { AppSettingsTab } from './app-settings-tab';
import { TicketManagementTab } from './ticket-management-tab';
import { VideoTutorialsManagementTab } from './video-tutorials-management-tab';
import { HelpCenterManagementTab } from './help-center-management-tab';

// Componente para mostrar logs de auditoría y backup
const AuditLogsTab = ({ addNotification }: { addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void }) => {
  const [backupLoading, setBackupLoading] = useState(false);

  const handleCreateBackup = async () => {
    if (!addNotification) return;

    setBackupLoading(true);
    try {
      // Simular creación de backup
      await new Promise(resolve => setTimeout(resolve, 1500));
      addNotification('Backup Creado', 'El backup de datos se ha generado exitosamente', 'success');
    } catch (error) {
      console.error('Error al crear backup:', error);
      addNotification('Error', 'No se pudo crear el backup de datos', 'error');
    } finally {
      setBackupLoading(false);
    }
  };

  const handleRestoreBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!addNotification) return;

    const file = event.target.files?.[0];
    if (!file) return;

    setBackupLoading(true);
    try {
      // Simular restauración de backup
      await new Promise(resolve => setTimeout(resolve, 2000));
      addNotification('Backup Restaurado', 'El backup de datos se ha restaurado exitosamente', 'success');
    } catch (error) {
      console.error('Error al restaurar backup:', error);
      addNotification('Error', 'No se pudo restaurar el backup de datos', 'error');
    } finally {
      setBackupLoading(false);
      // Resetear el input de archivo
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Logs de Auditoría y Backup</h2>
        <p className="text-muted-foreground">
          Registro de todas las acciones importantes realizadas en el sistema y herramientas de backup.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Herramientas de Backup</CardTitle>
          <CardDescription>
            Crea y restaura copias de seguridad de los datos importantes de la aplicación.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={handleCreateBackup}
              disabled={backupLoading}
              className="w-full sm:w-auto"
            >
              {backupLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creando...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Crear Backup
                </>
              )}
            </Button>

            <div className="relative w-full sm:w-auto">
              <Input
                type="file"
                accept=".json"
                onChange={handleRestoreBackup}
                disabled={backupLoading}
                className="cursor-pointer"
                style={{ display: 'none' }}
                id="restore-backup-input"
              />
              <label
                htmlFor="restore-backup-input"
                className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md border cursor-pointer ${
                  backupLoading
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:bg-muted cursor-pointer'
                }`}
              >
                {backupLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Restaurando...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Restaurar Backup
                  </>
                )}
              </label>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            El backup incluye usuarios, configuración y logs de auditoría. La restauración sobrescribirá los datos actuales.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registros de Auditoría</CardTitle>
          <CardDescription>
            Historial de todas las acciones importantes realizadas en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <p className="text-lg font-medium mb-2">Sistema de Logs de Auditoría</p>
              <p className="text-muted-foreground mb-4">
                Esta funcionalidad mostrará un historial completo de todas las acciones importantes
                realizadas en el sistema, incluyendo creación, edición y eliminación de usuarios,
                cambios de roles y otras operaciones críticas.
              </p>
              <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-md">
                <Shield className="h-4 w-4" />
                <span>Funcionalidad en desarrollo</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Componente para gestión de roles y permisos
const RoleManagementTab = ({ addNotification }: { addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void }) => {
  const [roles, setRoles] = useState([
    { id: 'free', name: 'Free', description: 'Usuario gratuito con funcionalidades básicas', permissions: ['view_dashboard', 'create_invoices_basic'] },
    { id: 'pro', name: 'Pro', description: 'Usuario premium con funcionalidades avanzadas', permissions: ['view_dashboard', 'create_invoices_basic', 'create_invoices_advanced', 'view_reports'] },
    { id: 'empresa', name: 'Empresa', description: 'Usuario empresa con funcionalidades empresariales', permissions: ['view_dashboard', 'create_invoices_basic', 'create_invoices_advanced', 'manage_employees', 'view_reports', 'manage_payrolls'] },
    { id: 'admin', name: 'Admin', description: 'Administrador con acceso completo', permissions: ['view_dashboard', 'create_invoices_basic', 'create_invoices_advanced', 'manage_employees', 'view_reports', 'manage_payrolls', 'manage_users', 'manage_roles', 'manage_system'] },
    { id: 'employee', name: 'Empleado', description: 'Empleado con acceso limitado', permissions: ['view_own_data', 'clock_in_out', 'view_own_schedule'] }
  ]);

  const [selectedRole, setSelectedRole] = useState<any>(null);
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [newRole, setNewRole] = useState({ name: '', description: '', permissions: [] as string[] });
  const [availablePermissions] = useState([
    { id: 'view_dashboard', name: 'Ver Dashboard', description: 'Permite ver el panel principal' },
    { id: 'create_invoices_basic', name: 'Crear facturas básicas', description: 'Permite crear facturas simples' },
    { id: 'create_invoices_advanced', name: 'Crear facturas avanzadas', description: 'Permite crear facturas con funcionalidades avanzadas' },
    { id: 'manage_employees', name: 'Gestionar empleados', description: 'Permite gestionar empleados de la empresa' },
    { id: 'view_reports', name: 'Ver informes', description: 'Permite ver informes y estadísticas' },
    { id: 'manage_payrolls', name: 'Gestionar nóminas', description: 'Permite gestionar nóminas de empleados' },
    { id: 'manage_users', name: 'Gestionar usuarios', description: 'Permite gestionar otros usuarios' },
    { id: 'manage_roles', name: 'Gestionar roles', description: 'Permite gestionar roles y permisos' },
    { id: 'manage_system', name: 'Gestionar sistema', description: 'Permite gestionar configuraciones del sistema' },
    { id: 'view_own_data', name: 'Ver datos propios', description: 'Permite ver sus propios datos' },
    { id: 'clock_in_out', name: 'Fichar entrada/salida', description: 'Permite fichar entrada y salida' },
    { id: 'view_own_schedule', name: 'Ver horario propio', description: 'Permite ver su propio horario' }
  ]);

  const handleRoleSelect = (role: any) => {
    setSelectedRole(role);
  };

  const handleCreateRole = () => {
    if (!newRole.name.trim()) {
      addNotification?.('Error', 'El nombre del rol es obligatorio', 'error');
      return;
    }

    const roleExists = roles.some(r => r.name.toLowerCase() === newRole.name.toLowerCase());
    if (roleExists) {
      addNotification?.('Error', 'Ya existe un rol con este nombre', 'error');
      return;
    }

    const newRoleId = newRole.name.toLowerCase().replace(/\s+/g, '_');
    const createdRole = {
      id: newRoleId,
      name: newRole.name,
      description: newRole.description,
      permissions: newRole.permissions
    };

    setRoles([...roles, createdRole]);
    setNewRole({ name: '', description: '', permissions: [] });
    setShowCreateRoleModal(false);
    addNotification?.('Rol creado', `El rol "${newRole.name}" ha sido creado exitosamente`, 'success');
  };

  const handlePermissionToggle = (permissionId: string) => {
    if (!selectedRole) return;

    const updatedRoles = roles.map(role => {
      if (role.id === selectedRole.id) {
        const updatedPermissions = role.permissions.includes(permissionId)
          ? role.permissions.filter((p: string) => p !== permissionId)
          : [...role.permissions, permissionId];

        return { ...role, permissions: updatedPermissions };
      }
      return role;
    });

    setRoles(updatedRoles);
    setSelectedRole({ ...selectedRole, permissions: updatedRoles.find(r => r.id === selectedRole.id)?.permissions || [] });
  };

  const handleNewRolePermissionToggle = (permissionId: string) => {
    setNewRole(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(p => p !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gestión de Roles y Permisos</h2>
        <p className="text-muted-foreground">
          Define roles con diferentes permisos y asigna usuarios a roles.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel de roles */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex justify-between items-center">
                <span>Roles del Sistema</span>
                <Button size="sm" onClick={() => setShowCreateRoleModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Rol
                </Button>
              </CardTitle>
              <CardDescription>
                Gestiona los roles disponibles en el sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {roles.map((role) => (
                  <div
                    key={role.id}
                    className={`p-3 rounded-md cursor-pointer transition-colors ${
                      selectedRole?.id === role.id
                        ? 'bg-primary/10 border border-primary'
                        : 'hover:bg-muted'
                    }`}
                    onClick={() => handleRoleSelect(role)}
                  >
                    <div className="font-medium">{role.name}</div>
                    <div className="text-sm text-muted-foreground truncate">{role.description}</div>
                    <div className="text-xs mt-1">
                      {role.permissions.length} permiso{role.permissions.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Panel de detalles del rol */}
        <div className="lg:col-span-2">
          {selectedRole ? (
            <Card>
              <CardHeader>
                <CardTitle>Detalles del Rol: {selectedRole.name}</CardTitle>
                <CardDescription>
                  Gestiona los permisos asignados a este rol
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <Label>Descripción</Label>
                  <p className="text-sm text-muted-foreground">{selectedRole.description}</p>
                </div>

                <div>
                  <Label className="mb-2 block">Permisos Asignados</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-80 overflow-y-auto p-2 border rounded-md">
                    {availablePermissions.map((permission) => (
                      <div key={permission.id} className="flex items-start space-x-2 p-2 hover:bg-muted rounded">
                        <Checkbox
                          id={permission.id}
                          checked={selectedRole.permissions.includes(permission.id)}
                          onCheckedChange={() => handlePermissionToggle(permission.id)}
                        />
                        <div>
                          <Label htmlFor={permission.id} className="text-sm font-medium">
                            {permission.name}
                          </Label>
                          <p className="text-xs text-muted-foreground">{permission.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-64">
                <div className="text-center">
                  <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-1">Selecciona un rol</h3>
                  <p className="text-sm text-muted-foreground">
                    Elige un rol de la lista para ver y gestionar sus permisos
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modal para crear nuevo rol */}
      <Dialog open={showCreateRoleModal} onOpenChange={setShowCreateRoleModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Rol</DialogTitle>
            <DialogDescription>
              Define un nuevo rol con sus permisos correspondientes
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="roleName">Nombre del Rol</Label>
              <Input
                id="roleName"
                value={newRole.name}
                onChange={(e) => setNewRole({...newRole, name: e.target.value})}
                placeholder="Ej: Supervisor, Contador, etc."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="roleDescription">Descripción</Label>
              <Textarea
                id="roleDescription"
                value={newRole.description}
                onChange={(e) => setNewRole({...newRole, description: e.target.value})}
                placeholder="Breve descripción del rol..."
              />
            </div>
            <div>
              <Label className="mb-2 block">Permisos</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-2 border rounded-md">
                {availablePermissions.map((permission) => (
                  <div key={permission.id} className="flex items-start space-x-2 p-2 hover:bg-muted rounded">
                    <Checkbox
                      id={`new-${permission.id}`}
                      checked={newRole.permissions.includes(permission.id)}
                      onCheckedChange={() => handleNewRolePermissionToggle(permission.id)}
                    />
                    <div>
                      <Label htmlFor={`new-${permission.id}`} className="text-sm font-medium">
                        {permission.name}
                      </Label>
                      <p className="text-xs text-muted-foreground">{permission.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateRoleModal(false)}>Cancelar</Button>
            <Button onClick={handleCreateRole}>Crear Rol</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
  read: boolean;
}

export default function AdminDashboardPage() {
    const { user, loading } = useContext(AuthContext);
    const router = useRouter();
    const searchParams = useSearchParams();
    const [activeTab, setActiveTab] = useState('users');
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        if (!loading && (!user || user.role !== 'admin')) {
        router.push('/dashboard');
        }
    }, [user, loading, router]);

    // Función para agregar una notificación
    const addNotification = (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
        const newNotification: Notification = {
            id: Date.now().toString(),
            title,
            message,
            type,
            timestamp: new Date(),
            read: false
        };

        setNotifications(prev => [newNotification, ...prev]);
    };

    // Función para marcar una notificación como leída
    const markAsRead = (id: string) => {
        setNotifications(prev =>
            prev.map(notification =>
                notification.id === id ? { ...notification, read: true } : notification
            )
        );
    };

    // Función para marcar todas las notificaciones como leídas
    const markAllAsRead = () => {
        setNotifications(prev =>
            prev.map(notification => ({ ...notification, read: true }))
        );
    };

    // Función para eliminar una notificación
    const clearNotification = (id: string) => {
        setNotifications(prev => prev.filter(notification => notification.id !== id));
    };

    // Función para eliminar todas las notificaciones
    const clearAllNotifications = () => {
        setNotifications([]);
    };

    // Contar notificaciones no leídas
    const unreadCount = notifications.filter(n => !n.read).length;

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab && ['users', 'analytics', 'content', 'settings'].includes(tab)) {
            setActiveTab(tab);
        } else {
            setActiveTab('users');
        }
    }, [searchParams]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (user?.role !== 'admin') {
         return (
            <div className="flex h-screen items-center justify-center p-4">
                <Card className="w-full max-w-md text-center">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-center gap-2">
                            <ShieldAlert className="h-6 w-6 text-destructive" />
                            Acceso Denegado
                        </CardTitle>
                        <CardDescription>
                            No tienes permisos para acceder a esta sección.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            El panel de administración es exclusivo para usuarios con rol de administrador.
                        </p>
                        <Button asChild className="mt-4">
                            <Link href="/dashboard">Volver al Dashboard</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Encabezado del panel de administración */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Panel de Administración</h1>
                    <p className="text-muted-foreground mt-1">
                        Control total sobre la aplicación, usuarios y contenido.
                    </p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                    {/* Campo de búsqueda global */}
                    <div className="relative flex-1 sm:flex-none">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar usuarios, contenido, configuraciones..."
                            className="pl-10 w-full sm:w-64"
                        />
                    </div>
                    {/* Botón de ayuda contextual */}
                    <Button
                        variant="outline"
                        className="h-9"
                        onClick={() => {
                            if (addNotification) {
                                addNotification(
                                    'Ayuda Contextual',
                                    'Estás viendo la ayuda para el panel de administración. Aquí encontrarás información sobre cómo usar cada sección.',
                                    'info'
                                );
                            }
                        }}
                    >
                        <HelpCircle className="h-4 w-4" />
                    </Button>
                    {/* Botón de notificaciones */}
                    <Button
                        variant="outline"
                        className="h-9 relative"
                        onClick={() => setShowNotifications(!showNotifications)}
                    >
                        <Bell className="h-4 w-4" />
                        {unreadCount > 0 && (
                            <Badge
                                variant="destructive"
                                className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center rounded-full text-xs"
                            >
                                {unreadCount}
                            </Badge>
                        )}
                    </Button>
                    <Button asChild variant="outline" className="h-9">
                        <Link href="/dashboard">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Regresar a la aplicación
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Notificaciones */}
            {showNotifications && (
                <Card className="w-80 absolute right-4 top-4 z-50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Notificaciones</CardTitle>
                        <div className="flex items-center gap-2">
                            {unreadCount > 0 && (
                                <Badge variant="secondary" className="h-5 w-5 p-0 flex items-center justify-center">
                                    {unreadCount}
                                </Badge>
                            )}
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={markAllAsRead}
                                disabled={notifications.every(n => n.read)}
                            >
                                Marcar todo como leído
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearAllNotifications}
                                disabled={notifications.length === 0}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="max-h-96 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    No hay notificaciones
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {notifications.map((notification) => (
                                        <div
                                            key={notification.id}
                                            className={`p-3 rounded-md border ${
                                                notification.read
                                                    ? 'bg-muted/30'
                                                    : 'bg-background border-primary/30'
                                            }`}
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-medium text-sm truncate">
                                                        {notification.title}
                                                    </h4>
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        {notification.message}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground mt-2">
                                                        {notification.timestamp.toLocaleString('es-ES')}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-1 ml-2">
                                                    {!notification.read && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => markAsRead(notification.id)}
                                                        >
                                                            <Bell className="h-3 w-3" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => markAsRead(notification.id)}
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}


            {/* Pestañas de navegación */}
            <Card className="overflow-hidden">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
                        <TabsTrigger value="users" className="flex items-center justify-center gap-2">
                            <Users className="mr-2 h-4 w-4" />
                            Gestión de Usuarios
                        </TabsTrigger>
                        <TabsTrigger value="analytics" className="flex items-center justify-center gap-2">
                            <BarChart3 className="mr-2 h-4 w-4" />
                            Analíticas y Reportes
                        </TabsTrigger>
                        <TabsTrigger value="content" className="flex items-center justify-center gap-2">
                            <PencilRuler className="mr-2 h-4 w-4" />
                            Gestión de Contenido
                        </TabsTrigger>
                        <TabsTrigger value="settings" className="flex items-center justify-center gap-2">
                            <Settings className="mr-2 h-4 w-4" />
                            Configuración App
                        </TabsTrigger>
                        <TabsTrigger value="roles" className="flex items-center justify-center gap-2">
                            <Shield className="mr-2 h-4 w-4" />
                            Gestión de Roles
                        </TabsTrigger>
                        <TabsTrigger value="audit-logs" className="flex items-center justify-center gap-2">
                            <Shield className="mr-2 h-4 w-4" />
                            Logs de Auditoría
                        </TabsTrigger>
                        <TabsTrigger value="tickets" className="flex items-center justify-center gap-2">
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Tickets de Soporte
                        </TabsTrigger>
                        <TabsTrigger value="video-tutorials" className="flex items-center justify-center gap-2">
                            <Video className="mr-2 h-4 w-4" />
                            Tutoriales en Video
                        </TabsTrigger>
                        <TabsTrigger value="help-center" className="flex items-center justify-center gap-2">
                            <HelpCircle className="mr-2 h-4 w-4" />
                            Centro de Ayuda
                        </TabsTrigger>
                    </TabsList>

                    <div className="p-6">
                        <TabsContent value="users" className="mt-0 border-0 p-0">
                            <UsersTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="analytics" className="mt-0 border-0 p-0">
                            <AnalyticsTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="content" className="mt-0 border-0 p-0">
                            <ContentTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="settings" className="mt-0 border-0 p-0">
                            <AppSettingsTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="roles" className="mt-0 border-0 p-0">
                            <RoleManagementTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="audit-logs" className="mt-0 border-0 p-0">
                            <AuditLogsTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="tickets" className="mt-0 border-0 p-0">
                            <TicketManagementTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="video-tutorials" className="mt-0 border-0 p-0">
                            <VideoTutorialsManagementTab addNotification={addNotification} />
                        </TabsContent>
                        <TabsContent value="help-center" className="mt-0 border-0 p-0">
                            <HelpCenterManagementTab addNotification={addNotification} />
                        </TabsContent>
                    </div>
                </Tabs>
            </Card>
        </div>
    );
}

 
 
 

 

 

 
