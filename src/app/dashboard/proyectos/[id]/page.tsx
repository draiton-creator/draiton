

'use client';

import { useEffect, useState, useContext } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, onSnapshot, updateDoc, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import type { Project, ProjectStatus } from '@/app/dashboard/proyectos/page';
import type { Task } from '@/app/dashboard/tareas/types';
import type { Document } from '@/app/dashboard/documentos/page';
import { Loader2, ArrowLeft, Briefcase, FileText, Clock, User, HardHat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { EditProjectModal } from '../edit-project-modal';
import { ProjectTaskList } from './project-task-list';
import { TimeTracker } from './time-tracker';
import { useToast } from '@/hooks/use-toast';
import { ClientPortalCard } from './client-portal-card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { deleteTaskClient } from '@/lib/firebase/task-actions';

const getStatusBadgeClass = (status: ProjectStatus) => {
  switch (status) {
    case 'En Progreso': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Planificación': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'Completado': return 'bg-green-100 text-green-800 border-green-200';
    case 'En Espera': return 'bg-gray-100 text-gray-800 border-gray-200';
    case 'Cancelado': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-secondary text-secondary-foreground';
  }
};

export default function ProjectDetailPage() {
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const params = useParams();
  const projectId = params?.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string; }[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (!user || !projectId) return;

    // Fetch the single project
    const docRef = doc(db, 'projects', projectId);
    const unsubscribeProject = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const isOwner = data.ownerId === user.uid;
        const isCompanyEmployee = user.role === 'employee' && user.companyOwnerId && data.ownerId === user.companyOwnerId;
        if (isOwner || isCompanyEmployee) {
          setProject({
            id: docSnap.id,
            ...data,
            startDate: data.startDate?.toDate(),
            endDate: data.endDate?.toDate(),
            createdAt: data.createdAt?.toDate(),
          } as Project);
        } else {
          router.push('/dashboard/proyectos');
        }
      } else {
        router.push('/dashboard/proyectos');
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching project details:", error);
      router.push('/dashboard/proyectos');
    });

    // Fetch all projects for the dropdown
    const ownerIdForQueries = user.role === 'employee' && user.companyOwnerId ? user.companyOwnerId : user.uid;
    const projectsQuery = query(collection(db, 'projects'), where('ownerId', '==', ownerIdForQueries));
    const unsubscribeProjects = onSnapshot(projectsQuery, (snapshot) => {
      let fetchedProjects = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
      // Si es empleado, solo mostrar proyectos donde está asignado explícitamente
      if (user.role === 'employee') {
        fetchedProjects = fetchedProjects.filter(project => project.memberIds?.includes(user.uid) ?? false);
      }
      setProjects(fetchedProjects);
    });

    // Fetch tasks for this project
    const tasksQuery = query(
      collection(db, 'tasks'),
      where('projectId', '==', projectId),
      where('ownerId', '==', ownerIdForQueries)
    );
    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      let fetchedTasks = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          dueDate: data.dueDate ? data.dueDate.toDate() : undefined,
          createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
        } as Task;
      });
      // Empleados solo ven tareas asignadas a ellos
      if (user.role === 'employee') {
        fetchedTasks = fetchedTasks.filter(t => t.assigneeId === user.uid);
      }
      setTasks(fetchedTasks);
    }, (error) => {
      console.error("Error fetching tasks:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar las tareas. Revisa los permisos.' });
    });

    // Fetch all users (owner + employees) for the dropdown
    const fetchUsers = async () => {
      const userList = new Map<string, { id: string; name: string; }>();
      // Fetch owner
      userList.set(user.uid, { id: user.uid, name: user.displayName || 'Tú' });

      // Fetch employees of this company if user is empresa or employee
      if (user.role === 'empresa') {
        const employeesQuery = query(collection(db, 'users'), where('companyOwnerId', '==', user.uid));
        const employeesSnapshot = await getDocs(employeesQuery);
        employeesSnapshot.forEach(doc => {
          userList.set(doc.id, { id: doc.id, name: doc.data().displayName || 'Empleado' });
        });
      } else if (user.role === 'employee' && user.companyOwnerId) {
        // Fetch the company owner and other employees
        const ownerDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', user.companyOwnerId)));
        ownerDoc.forEach(doc => {
          userList.set(doc.id, { id: doc.id, name: doc.data().displayName || 'Empresa' });
        });
        const employeesQuery = query(collection(db, 'users'), where('companyOwnerId', '==', user.companyOwnerId));
        const employeesSnapshot = await getDocs(employeesQuery);
        employeesSnapshot.forEach(doc => {
          userList.set(doc.id, { id: doc.id, name: doc.data().displayName || 'Empleado' });
        });
      }
      setUsers(Array.from(userList.values()));
    }
    fetchUsers();


    return () => {
      unsubscribeProject();
      unsubscribeProjects();
      unsubscribeTasks();
    };
  }, [user, projectId, router, toast]);

  const handleProgressChange = async (newProgress: number) => {
    if (!project) return;
    try {
      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, { progress: newProgress });
      // El estado local se actualizará a través del listener onSnapshot
    } catch (error) {
      console.error("Error al actualizar el progreso del proyecto:", error);
    }
  };

  const handleDeleteProject = async () => {
    if (!project || !user) return;

    try {
      // Eliminar todas las tareas asociadas al proyecto
      const tasksQuery = query(
        collection(db, 'tasks'),
        where('projectId', '==', project.id)
      );
      const tasksSnapshot = await getDocs(tasksQuery);

      // Eliminar todas las tareas asociadas al proyecto
      const deleteTasksPromises = tasksSnapshot.docs.map(async (taskDoc) => {
        await deleteDoc(doc(db, 'tasks', taskDoc.id));
      });

      await Promise.all(deleteTasksPromises);

      // Eliminar el proyecto
      const projectDocRef = doc(db, 'projects', project.id);
      await deleteDoc(projectDocRef);

      toast({
        title: 'Proyecto Eliminado',
        description: `El proyecto "${project.name}" y todas sus tareas han sido eliminados.`,
      });
      router.push('/dashboard/proyectos');
    } catch (error) {
      console.error('Error eliminando proyecto:', error);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: 'Ocurrió un error inesperado al eliminar el proyecto',
      });
    } finally {
      setIsDeleteDialogOpen(false);
    }
  };


  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center">
        <p>Proyecto no encontrado o no tienes permiso para verlo.</p>
        <Button onClick={() => router.push('/dashboard/proyectos')} className="mt-4">
          Volver a Proyectos
        </Button>
      </div>
    )
  }

  return (
    <>
      {project && (
        <EditProjectModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          project={project}
        />
      )}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará permanentemente el proyecto <strong>{project?.name}</strong> y todas sus tareas asociadas. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProject} className="bg-destructive hover:bg-destructive/90">
              Sí, eliminar proyecto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => router.push('/dashboard/proyectos')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold">{project.name}</h1>
                <Badge className={getStatusBadgeClass(project.status)}>{project.status}</Badge>
              </div>
              <p className="text-muted-foreground">Proyecto para <span className="font-semibold">{project.client}</span></p>
            </div>
          </div>
          {user?.role !== 'employee' && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsEditModalOpen(true)}>Editar Proyecto</Button>
              <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Eliminar Proyecto
              </Button>
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Información General</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Presupuesto</p>
              <p className="text-2xl font-bold">{project.budget ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(project.budget) : 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Fecha Inicio</p>
              <p className="text-lg font-semibold">{project.startDate ? format(project.startDate, "dd MMM, yyyy", { locale: es }) : 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Fecha Fin</p>
              <p className="text-lg font-semibold">{project.endDate ? format(project.endDate, "dd MMM, yyyy", { locale: es }) : 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Creado</p>
              <p className="text-lg font-semibold">{project.createdAt ? formatDistanceToNow(project.createdAt, { locale: es, addSuffix: true }) : 'N/A'}</p>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="tasks" className="w-full">
          <TabsList>
            <TabsTrigger value="tasks"><HardHat className="mr-2 h-4 w-4" /> Tareas</TabsTrigger>
            <TabsTrigger value="time"><Clock className="mr-2 h-4 w-4" /> Seguimiento de Tiempo</TabsTrigger>
            <TabsTrigger value="invoices"><FileText className="mr-2 h-4 w-4" /> Facturas</TabsTrigger>
            <TabsTrigger value="client-portal"><User className="mr-2 h-4 w-4" /> Portal Cliente</TabsTrigger>
          </TabsList>
          <div className="mt-4">
            <TabsContent value="tasks">
              <ProjectTaskList
                projectId={project.id}
                initialProgress={project.progress || 0}
                onProgressChange={handleProgressChange}
                projects={projects}
                users={users}
                tasks={tasks}
              />
            </TabsContent>
            <TabsContent value="time">
              <TimeTracker tasks={tasks} />
            </TabsContent>
            <TabsContent value="invoices">
              <Card>
                <CardHeader><CardTitle>Facturas del Proyecto</CardTitle></CardHeader>
                <CardContent><p>Las facturas vinculadas a este proyecto aparecerán aquí.</p></CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="client-portal">
              <ClientPortalCard project={project} />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </>
  );
}
