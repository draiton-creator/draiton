'use client';

import { useState, useEffect, useContext } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc
} from 'firebase/firestore';
import { 
  Plus, 
  Trash2, 
  Edit, 
  Check, 
  X,
  Shield
} from 'lucide-react';

// Tipos para roles y permisos
interface Permission {
  id: string;
  name: string;
  description: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

// Permisos disponibles en el sistema
const availablePermissions: Permission[] = [
  { id: 'view_dashboard', name: 'Ver Dashboard', description: 'Permite ver el panel principal' },
  { id: 'create_invoices', name: 'Crear Facturas', description: 'Permite crear nuevas facturas' },
  { id: 'manage_employees', name: 'Gestionar Empleados', description: 'Permite gestionar empleados de la empresa' },
  { id: 'view_reports', name: 'Ver Informes', description: 'Permite ver informes y estadísticas' },
  { id: 'manage_payrolls', name: 'Gestionar Nóminas', description: 'Permite gestionar nóminas de empleados' },
  { id: 'manage_users', name: 'Gestionar Usuarios', description: 'Permite gestionar otros usuarios' },
  { id: 'manage_roles', name: 'Gestionar Roles', description: 'Permite gestionar roles y permisos' },
  { id: 'manage_system', name: 'Gestionar Sistema', description: 'Permite gestionar configuraciones del sistema' },
  { id: 'view_own_data', name: 'Ver Datos Propios', description: 'Permite ver sus propios datos' },
  { id: 'clock_in_out', name: 'Fichar Entrada/Salida', description: 'Permite fichar entrada y salida' },
  { id: 'view_own_schedule', name: 'Ver Horario Propio', description: 'Permite ver su propio horario' },
  { id: 'request_absences', name: 'Solicitar Ausencias', description: 'Permite solicitar ausencias o vacaciones' },
  { id: 'manage_company_info', name: 'Gestionar Info Empresa', description: 'Permite gestionar la información de la empresa' },
  { id: 'manage_documents', name: 'Gestionar Documentos', description: 'Permite gestionar documentos y archivos' },
  { id: 'manage_projects', name: 'Gestionar Proyectos', description: 'Permite gestionar proyectos y tareas' },
  { id: 'manage_expenses', name: 'Gestionar Gastos', description: 'Permite gestionar gastos de la empresa' },
  { id: 'manage_contacts', name: 'Gestionar Contactos', description: 'Permite gestionar contactos y clientes' },
  { id: 'manage_support_tickets', name: 'Gestionar Tickets Soporte', description: 'Permite gestionar tickets de soporte' },
  { id: 'view_financial_data', name: 'Ver Datos Financieros', description: 'Permite ver datos financieros de la empresa' },
  { id: 'manage_time_tracking', name: 'Gestionar Control Horario', description: 'Permite gestionar el control horario de empleados' }
];

export function RolePermissionManagement() {
  const { user } = useContext(AuthContext);
  const [roles, setRoles] = useState<Role[]>([]);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newRole, setNewRole] = useState({ name: '', description: '', permissions: [] as string[] });
  const [loading, setLoading] = useState(true);

  // Cargar roles existentes
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'roles'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rolesData: Role[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        rolesData.push({
          id: doc.id,
          name: data.name,
          description: data.description,
          permissions: data.permissions || []
        });
      });
      setRoles(rolesData);
      setLoading(false);
    }, (error) => {
      console.error("Error al cargar roles:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleCreateRole = async () => {
    if (!newRole.name.trim()) return;

    try {
      const roleId = Date.now().toString(); // Generar ID único
      await setDoc(doc(db, 'roles', roleId), {
        name: newRole.name,
        description: newRole.description,
        permissions: newRole.permissions,
        createdAt: new Date(),
        createdBy: user?.uid
      });

      setNewRole({ name: '', description: '', permissions: [] });
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error("Error al crear rol:", error);
    }
  };

  const handleUpdateRole = async () => {
    if (!editingRole) return;

    try {
      const roleRef = doc(db, 'roles', editingRole.id);
      await updateDoc(roleRef, {
        name: editingRole.name,
        description: editingRole.description,
        permissions: editingRole.permissions
      });

      setEditingRole(null);
    } catch (error) {
      console.error("Error al actualizar rol:", error);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este rol? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      const roleRef = doc(db, 'roles', roleId);
      await deleteDoc(roleRef);
    } catch (error) {
      console.error("Error al eliminar rol:", error);
    }
  };

  const togglePermission = (permissionId: string, isEditing: boolean) => {
    if (isEditing && editingRole) {
      setEditingRole(prev => {
        if (!prev) return null;
        const hasPermission = prev.permissions.includes(permissionId);
        return {
          ...prev,
          permissions: hasPermission
            ? prev.permissions.filter(p => p !== permissionId)
            : [...prev.permissions, permissionId]
        };
      });
    } else {
      setNewRole(prev => {
        const hasPermission = prev.permissions.includes(permissionId);
        return {
          ...prev,
          permissions: hasPermission
            ? prev.permissions.filter(p => p !== permissionId)
            : [...prev.permissions, permissionId]
        };
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gestión de Roles y Permisos</h2>
        <p className="text-muted-foreground">
          Define roles personalizados con permisos específicos y asigna usuarios a roles.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Roles del Sistema
            </CardTitle>
            <CardDescription>
              Gestiona los roles y sus permisos asociados
            </CardDescription>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Rol
          </Button>
        </CardHeader>
        <CardContent>
          {roles.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rol</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Permisos</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell className="font-medium">{role.name}</TableCell>
                    <TableCell>{role.description}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.slice(0, 3).map(permissionId => {
                          const permission = availablePermissions.find(p => p.id === permissionId);
                          return permission ? (
                            <Badge key={permissionId} variant="secondary" className="text-xs">
                              {permission.name}
                            </Badge>
                          ) : null;
                        })}
                        {role.permissions.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{role.permissions.length - 3} más
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingRole(role)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteRole(role.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">No hay roles definidos aún.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Diálogo para crear nuevo rol */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Rol</DialogTitle>
            <DialogDescription>
              Define un nuevo rol con sus permisos asociados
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
              <Input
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
                  <div 
                    key={permission.id} 
                    className={`flex items-center space-x-2 p-2 rounded cursor-pointer hover:bg-muted ${
                      newRole.permissions.includes(permission.id) ? 'bg-primary/10' : ''
                    }`}
                    onClick={() => togglePermission(permission.id, false)}
                  >
                    <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                      newRole.permissions.includes(permission.id) 
                        ? 'bg-primary border-primary' 
                        : 'border-input'
                    }`}>
                      {newRole.permissions.includes(permission.id) && (
                        <Check className="h-3 w-3 text-primary-foreground" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{permission.name}</div>
                      <div className="text-xs text-muted-foreground">{permission.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsCreateDialogOpen(false);
                setNewRole({ name: '', description: '', permissions: [] });
              }}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateRole}>Crear Rol</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo para editar rol */}
      <Dialog open={!!editingRole} onOpenChange={(open) => !open && setEditingRole(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Rol: {editingRole?.name}</DialogTitle>
            <DialogDescription>
              Modifica el nombre, descripción y permisos del rol
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editRoleName">Nombre del Rol</Label>
              <Input
                id="editRoleName"
                value={editingRole?.name || ''}
                onChange={(e) => setEditingRole(prev => prev ? {...prev, name: e.target.value} : null)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editRoleDescription">Descripción</Label>
              <Input
                id="editRoleDescription"
                value={editingRole?.description || ''}
                onChange={(e) => setEditingRole(prev => prev ? {...prev, description: e.target.value} : null)}
              />
            </div>
            <div>
              <Label className="mb-2 block">Permisos</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-2 border rounded-md">
                {availablePermissions.map((permission) => (
                  <div 
                    key={permission.id} 
                    className={`flex items-center space-x-2 p-2 rounded cursor-pointer hover:bg-muted ${
                      editingRole?.permissions.includes(permission.id) ? 'bg-primary/10' : ''
                    }`}
                    onClick={() => togglePermission(permission.id, true)}
                  >
                    <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                      editingRole?.permissions.includes(permission.id) 
                        ? 'bg-primary border-primary' 
                        : 'border-input'
                    }`}>
                      {editingRole?.permissions.includes(permission.id) && (
                        <Check className="h-3 w-3 text-primary-foreground" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{permission.name}</div>
                      <div className="text-xs text-muted-foreground">{permission.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setEditingRole(null)}
            >
              Cancelar
            </Button>
            <Button onClick={handleUpdateRole}>Guardar Cambios</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}