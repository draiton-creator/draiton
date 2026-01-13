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
import { CreateTaskModal } from '../tareas/create-task-modal';
import TareasPage from '../tareas/page';
import InformesPage from '../informes/page';
import { FichajesTab } from '../finanzas/empleados/fichajes-tab';
import ContactosPage from '../contactos/page';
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

    const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docsList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate instanceof Timestamp ? data.startDate.toDate() : null,
          endDate: data.endDate instanceof Timestamp ? data.endDate.toDate() : null,
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
        } as Project;
      });
      setProjects(docsList.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching projects:", error);
      toast({ variant: 'destructive', title: 'Error de Permisos', description: 'No se pudieron cargar los proyectos. Revisa tus reglas de seguridad de Firestore.' });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, toast]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  const closeUpsellModalAndResetTab = () => {
    setIsUpsellModalOpen(false);
    setActiveTab('proyectos');
  };

  const tabsForOwner = [
    { value: 'proyectos', label: 'Proyectos', icon: HardHat, component: <KanbanBoard projects={projects} loading={loading} /> },
    { value: 'crm', label: 'CRM', icon: User, component: <ContactosPage /> },
    { value: 'tareas', label: 'Tareas', icon: FileText, component: <TareasPage /> },
    { value: 'informes', label: 'Informes', icon: BarChart2, component: <InformesPage /> },
  ];

  const tabsForEmployee = [
    { value: 'fichajes', label: 'Fichajes', icon: Clock, component: <FichajeEmpleadoTab /> },
    { value: 'ausencias', label: 'Mis Ausencias', icon: CalendarOff, component: <EmployeeAbsenceCalendar /> },
    { value: 'proyectos', label: 'Proyectos', icon: HardHat, component: <KanbanBoard projects={projects} loading={loading} /> },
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
              <Lock className="h-5 w-5 text-primary"/>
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

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Operaciones y Proyectos</h1>
            <p className="text-muted-foreground">
              Organiza tu trabajo, gestiona tus contactos y sigue el pulso de tu negocio.
            </p>
          </div>
          <div className="flex gap-2">
            {!isEmployee && (
              <Button variant="outline" onClick={() => setIsCreateTaskModalOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Crear Tarea
              </Button>
            )}
            {!isEmployee && (
               <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div style={{ display: 'inline-block' }}>
                      <Button onClick={() => setIsCreateProjectModalOpen(true)} disabled={hasReachedFreeProjectLimit}>
                        <PlusCircle className="mr-2 h-4 w-4" />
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
          <TabsList>
            {visibleTabs.map(tab => (
              <TabsTrigger key={tab.value} value={tab.value}>
                <tab.icon className="mr-2 h-4 w-4" />{tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="mt-6">
            {visibleTabs.map(tab => (
              <TabsContent key={tab.value} value={tab.value}>
                {tab.component}
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </>
  );
}