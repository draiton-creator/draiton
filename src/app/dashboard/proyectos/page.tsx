'use client';

import { useState, useMemo, useEffect, useContext } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PlusCircle, Loader2, User, HardHat, FileText, BarChart2, Clock, Lock, CalendarOff } from 'lucide-react';
import { CreateProjectModal } from './create-project-modal';
import { AuthContext } from '@/context/auth-context';
import { collection, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { KanbanBoard } from './kanban-board';
import { ProjectListView } from './project-list-view';
import { CreateTaskModal } from '../tareas/create-task-modal';
import TareasPage from '../tareas/page';
import InformesPage from '../informes/page';
import { FichajesTab } from '../finanzas/empleados/fichajes-tab';
import ContactosPage from '../contactos/page';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, X, Grid, List } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { FichajeEmpleadoTab } from './fichaje-empleado-tab';
import { EmployeeAbsenceCalendar } from './employee-absence-calendar';
import type { Task } from '../tareas/types';
import { cn } from '@/lib/utils';

export type ProjectStatus = 'Planificación' | 'En Progreso' | 'En Espera' | 'Completado' | 'Cancelado';

export interface Project {
  id: string;
  name: string;
  client: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  budget: number;
  startDate: Date | null;
  endDate: Date | null;
  ownerId: string;
  createdAt: Date;
  clientPortalActive: boolean;
  clientPortalId: string;
  memberIds?: string[]; // Empleados asignados a este proyecto (vacío = todos los de la empresa)
  // Campos relacionados con IA
  aiGenerated?: boolean; // Indica si el proyecto fue generado o sugerido por IA
  aiDescription?: string; // Descripción generada por IA basada en la descripción del usuario
  aiSuggestedTasks?: string[]; // IDs de tareas sugeridas por IA
  aiProjectTimeline?: ProjectTimeline; // Cronograma generado por IA
  aiProjectMilestones?: Milestone[]; // Hitos del proyecto generados por IA
  aiSuggestions?: string[]; // Sugerencias de la IA para mejorar el proyecto
}

// Interfaces adicionales para los campos de IA
export interface ProjectTimeline {
  estimatedDuration: number; // Duración estimada en días
  phases: ProjectPhase[];
}

export interface ProjectPhase {
  name: string;
  description: string;
  estimatedDuration: number; // Duración estimada en días
  order: number;
}

export interface Milestone {
  name: string;
  description: string;
  estimatedCompletionDate: Date;
  completed: boolean;
}

export const projectStatuses: ProjectStatus[] = ['Planificación', 'En Progreso', 'En Espera', 'Completado', 'Cancelado'];



export default function OperacionesPage() {
  const { user, isEmpresa, isEmployee, isFree } = useContext(AuthContext);

  // Contenido original para usuarios no-free
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [isUpsellModalOpen, setIsUpsellModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(isEmployee ? 'fichajes' : 'proyectos');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'Todos'>('Todos');

  const filteredProjects = useMemo(() => {
    return projects.filter(project => {
      const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.client.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'Todos' || project.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [projects, searchTerm, statusFilter]);

  const PROJECT_LIMIT_FREE_PLAN = 1;
  const { activeProjectsCount, hasReachedFreeProjectLimit } = useMemo(() => {
    if (!isFree) {
      return { activeProjectsCount: 0, hasReachedFreeProjectLimit: false };
    }
    const activeProjects = projects.filter(
      p => p.status !== 'Completado' && p.status !== 'Cancelado'
    ).length;
    return {
      activeProjectsCount: activeProjects,
      hasReachedFreeProjectLimit: activeProjects >= PROJECT_LIMIT_FREE_PLAN,
    };
  }, [projects, isFree]);

  useEffect(() => {
    if (!db || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);

    // For employees, fetch projects from their company owner
    // For company owners, fetch their own projects
    const ownerIdToQuery = isEmployee && user.companyOwnerId ? user.companyOwnerId : user.uid;
    const q = query(collection(db, 'projects'), where('ownerId', '==', ownerIdToQuery));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let docsList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate instanceof Timestamp ? data.startDate.toDate() : null,
          endDate: data.endDate instanceof Timestamp ? data.endDate.toDate() : null,
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
        } as Project;
      });
      // Si es empleado, filtrar por visibilidad de miembros
      if (isEmployee && user) {
        docsList = docsList.filter(project => {
          // Si no hay memberIds definido o está vacío, es visible para todos los empleados
          if (!project.memberIds || project.memberIds.length === 0) return true;
          // Si hay memberIds, solo visible si el empleado está incluido
          return project.memberIds.includes(user.uid);
        });
      }
      setProjects(docsList.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching projects:", error);
      toast({ variant: 'destructive', title: 'Error de Permisos', description: 'No se pudieron cargar los proyectos. Revisa tus reglas de seguridad de Firestore.' });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, toast, isEmployee]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  const closeUpsellModalAndResetTab = () => {
    setIsUpsellModalOpen(false);
    setActiveTab('proyectos');
  };

  const tabsForOwner = [
    {
      value: 'proyectos', label: 'Proyectos', icon: HardHat, component: (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card/40 backdrop-blur-sm p-4 rounded-2xl border border-muted/50 shadow-sm transition-all hover:shadow-md">
            <div className="flex flex-1 items-center gap-4 w-full">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o cliente..."
                  className="pl-10 h-10 bg-background/50 border-muted/50 focus:border-primary/50 transition-all rounded-xl"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full hover:bg-muted"
                    onClick={() => setSearchTerm('')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                <SelectTrigger className="w-[180px] h-10 bg-background/50 border-muted/50 rounded-xl px-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <SelectValue placeholder="Estado" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Todos">Todos los estados</SelectItem>
                  {projectStatuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 bg-muted/20 p-1.5 rounded-xl border border-muted/30 shadow-inner">
              <Button
                variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('kanban')}
                className={cn("rounded-lg h-8 px-4 transition-all", viewMode === 'kanban' && "shadow-sm")}
              >
                <Grid className="mr-2 h-4 w-4" />
                Cuadrícula
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={cn("rounded-lg h-8 px-4 transition-all", viewMode === 'list' && "shadow-sm")}
              >
                <List className="mr-2 h-4 w-4" />
                Lista
              </Button>
            </div>
          </div>
          {viewMode === 'kanban' ? (
            <KanbanBoard projects={filteredProjects} loading={loading} />
          ) : (
            <ProjectListView projects={filteredProjects} loading={loading} />
          )}
        </div>
      )
    },
    { value: 'crm', label: 'CRM', icon: User, component: <ContactosPage /> },
    { value: 'tareas', label: 'Tareas', icon: FileText, component: <TareasPage /> },
    { value: 'informes', label: 'Informes', icon: BarChart2, component: <InformesPage /> },
  ];

  const tabsForEmployee = [
    { value: 'fichajes', label: 'Fichajes', icon: Clock, component: <FichajeEmpleadoTab /> },
    { value: 'ausencias', label: 'Mis Ausencias', icon: CalendarOff, component: <EmployeeAbsenceCalendar /> },
    {
      value: 'proyectos', label: 'Proyectos', icon: HardHat, component: (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card/40 backdrop-blur-sm p-4 rounded-2xl border border-muted/50 shadow-sm transition-all hover:shadow-md">
            <div className="flex flex-1 items-center gap-4 w-full">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o cliente..."
                  className="pl-10 h-10 bg-background/50 border-muted/50 focus:border-primary/50 transition-all rounded-xl"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full hover:bg-muted"
                    onClick={() => setSearchTerm('')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                <SelectTrigger className="w-[180px] h-10 bg-background/50 border-muted/50 rounded-xl px-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <SelectValue placeholder="Estado" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Todos">Todos los estados</SelectItem>
                  {projectStatuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 bg-muted/20 p-1.5 rounded-xl border border-muted/30 shadow-inner">
              <Button
                variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('kanban')}
                className={cn("rounded-lg h-8 px-4 transition-all", viewMode === 'kanban' && "shadow-sm")}
              >
                <Grid className="mr-2 h-4 w-4" />
                Cuadrícula
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={cn("rounded-lg h-8 px-4 transition-all", viewMode === 'list' && "shadow-sm")}
              >
                <List className="mr-2 h-4 w-4" />
                Lista
              </Button>
            </div>
          </div>
          {viewMode === 'kanban' ? (
            <KanbanBoard projects={filteredProjects} loading={loading} />
          ) : (
            <ProjectListView projects={filteredProjects} loading={loading} />
          )}
        </div>
      )
    },
    { value: 'tareas', label: 'Tareas', icon: FileText, component: <TareasPage /> },
  ];

  const visibleTabs = isEmployee ? tabsForEmployee : tabsForOwner;

  return (
    <>
      <CreateProjectModal isOpen={isCreateProjectModalOpen} onClose={() => setIsCreateProjectModalOpen(false)} />
      <CreateTaskModal
        isOpen={isCreateTaskModalOpen}
        onClose={() => setIsCreateTaskModalOpen(false)}
        projects={projects}
        users={[]}
      />
      <AlertDialog open={isUpsellModalOpen} onOpenChange={setIsUpsellModalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              Función del Plan Empresa
            </AlertDialogTitle>
            <AlertDialogDescription>
              El sistema de fichajes de empleados es una herramienta avanzada disponible en el plan Empresa. Mejora tu plan para gestionar el tiempo de tu equipo de forma eficiente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={closeUpsellModalAndResetTab}>Cancelar</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Link href="/dashboard/configuracion?tab=suscripcion">Ver Planes</Link>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-8 animate-in fade-in duration-700">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2 border-b border-muted">
          <div className="space-y-1">
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Operaciones y Proyectos
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Organiza tu trabajo, gestiona tus contactos y sigue el pulso de tu negocio con inteligencia.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!isEmployee && (
              <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-all active:scale-95" onClick={() => setIsCreateTaskModalOpen(true)}>
                <PlusCircle className="mr-2 h-5 w-5 text-primary" />
                Crear Tarea
              </Button>
            )}
            {!isEmployee && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div style={{ display: 'inline-block' }}>
                      <Button size="lg" className="shadow-lg hover:shadow-primary/20 transition-all active:scale-95 bg-primary hover:bg-primary/90" onClick={() => setIsCreateProjectModalOpen(true)} disabled={hasReachedFreeProjectLimit}>
                        <PlusCircle className="mr-2 h-5 w-5" />
                        Crear Proyecto
                      </Button>
                    </div>
                  </TooltipTrigger>
                  {hasReachedFreeProjectLimit && (
                    <TooltipContent>
                      <p>Has alcanzado el límite de {PROJECT_LIMIT_FREE_PLAN} proyecto activo en el plan gratuito.</p>
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>



        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <div className="bg-muted/30 p-1.5 rounded-xl inline-block mb-6 shadow-inner">
            <TabsList className="bg-transparent border-none">
              {visibleTabs.map(tab => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-lg px-6 py-2.5 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm transition-all"
                >
                  <tab.icon className="mr-2 h-4 w-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="mt-2 min-h-[600px]">
            {visibleTabs.map(tab => (
              <TabsContent key={tab.value} value={tab.value} className="focus-visible:outline-none focus-visible:ring-0">
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                  {tab.component}
                </div>
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </>
  );
}