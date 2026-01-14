

'use client';

import { useState, useMemo } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Calendar, FileText, Clock, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { type Project, type ProjectStatus, projectStatuses } from './page';
import { cn } from '@/lib/utils';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useIsMobile } from '@/hooks/use-mobile';


function getStatusBadgeClass(status: ProjectStatus) {
  switch (status) {
    case 'En Progreso': return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300';
    case 'Planificación': return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300';
    case 'Completado': return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300';
    case 'En Espera': return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-900/30 dark:text-slate-300';
    case 'Cancelado': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300';
    default: return 'bg-secondary text-secondary-foreground';
  }
}

const getInitials = (name: string) => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
}


function ProjectCard({ project }: { project: Project }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: project.id, data: { status: project.status } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.6 : 1,
  };

  const getStatusColor = (status: ProjectStatus) => {
    switch (status) {
      case 'En Progreso': return 'bg-blue-500';
      case 'Planificación': return 'bg-amber-500';
      case 'Completado': return 'bg-emerald-500';
      case 'En Espera': return 'bg-slate-400';
      case 'Cancelado': return 'bg-rose-500';
      default: return 'bg-primary';
    }
  };

  return (
    <Link href={`/dashboard/proyectos/${project.id}`}>
      <Card
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={cn(
          "mb-4 group bg-card/80 backdrop-blur-sm border-muted/50 transition-all duration-300",
          "hover:border-primary/50 hover:shadow-xl hover:-translate-y-1 active:scale-95",
          isDragging && "ring-2 ring-primary shadow-2xl scale-105"
        )}
      >
        <div className={cn("h-1.5 w-full rounded-t-xl opacity-80", getStatusColor(project.status))} />
        <CardContent className="p-5">
          <div className="flex justify-between items-start mb-3">
            <div className="space-y-1">
              <p className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">{project.name}</p>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{project.client}</p>
            </div>
            <Avatar className="h-9 w-9 border-2 border-background shadow-sm group-hover:scale-110 transition-transform">
              <AvatarImage src={`https://i.pravatar.cc/32?u=${project.client}`} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{getInitials(project.client)}</AvatarFallback>
            </Avatar>
          </div>

          <div className="space-y-3 mt-4">
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground font-medium">Progreso</span>
              <span className="font-bold text-primary">{project.progress || 0}%</span>
            </div>
            <div className="h-2 w-full bg-secondary/50 rounded-full overflow-hidden border border-muted/20">
              <div
                className={cn("h-full transition-all duration-1000 ease-out rounded-full", getStatusColor(project.status))}
                style={{ width: `${project.progress || 0}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between mt-5 pt-4 border-t border-muted/30">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{project.endDate ? format(project.endDate, 'dd MMM', { locale: es }) : 'S/F'}</span>
            </div>
            <Badge variant="outline" className={cn("text-[10px] uppercase font-bold px-2 py-0 border-none", getStatusBadgeClass(project.status))}>
              {project.status}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function KanbanColumn({ status, projects }: { status: ProjectStatus; projects: Project[] }) {
  const { setNodeRef } = useSortable({ id: status, data: { type: 'column' } });

  const getColumnIcon = (status: ProjectStatus) => {
    switch (status) {
      case 'Planificación': return <FileText className="h-4 w-4 text-amber-500" />;
      case 'En Progreso': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'En Espera': return <AlertCircle className="h-4 w-4 text-slate-400" />;
      case 'Completado': return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'Cancelado': return <XCircle className="h-4 w-4 text-rose-500" />;
      default: return null;
    }
  };

  return (
    <div ref={setNodeRef} className="w-full md:w-[320px] flex flex-col gap-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-background shadow-sm border border-muted/20">
            {getColumnIcon(status)}
          </div>
          <h3 className="font-bold text-sm tracking-tight">{status}</h3>
        </div>
        <Badge variant="secondary" className="rounded-full h-5 min-w-[20px] px-1 flex items-center justify-center text-[10px] font-bold">
          {projects.length}
        </Badge>
      </div>

      <div className="bg-muted/30 dark:bg-muted/10 p-3 rounded-2xl min-h-[500px] border border-muted/20 shadow-inner">
        <SortableContext items={projects.map(p => p.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-1">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
            {projects.length === 0 && (
              <div className="h-32 flex flex-col items-center justify-center text-muted-foreground/30 border-2 border-dashed border-muted/20 rounded-xl mt-2">
                <p className="text-xs font-medium">Vacío</p>
              </div>
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  )
}

export function KanbanBoard({ projects, loading }: { projects: Project[]; loading: boolean }) {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const columns = useMemo(() => {
    return projectStatuses.reduce((acc, status) => {
      acc[status] = projects.filter(p => p.status === status);
      return acc;
    }, {} as Record<ProjectStatus, Project[]>);
  }, [projects]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const project = projects.find(p => p.id === active.id);
    if (project) {
      setActiveProject(project);
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveProject(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    // This logic covers dragging card over a column, or over another card in a column
    const overStatus = over.data.current?.status || (over.data.current?.type === 'column' ? over.id : null);
    const project = projects.find(p => p.id === activeId);

    if (project && overStatus && project.status !== overStatus) {
      const projectRef = doc(db, 'projects', project.id);
      try {
        await updateDoc(projectRef, { status: overStatus });
        toast({
          title: 'Proyecto actualizado',
          description: `El estado de "${project.name}" se cambió a "${overStatus}".`
        });
      } catch (error) {
        console.error("Error al actualizar el estado del proyecto:", error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'No se pudo actualizar el estado del proyecto.'
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className={cn("flex gap-4 p-2 -m-2", isMobile ? "flex-col" : "flex-row flex-wrap")}>
        {projectStatuses.map(status => {
          const projectsInColumn = columns[status] || [];
          if (isMobile && projectsInColumn.length === 0) return null; // Don't show empty columns on mobile
          return <KanbanColumn key={status} status={status} projects={projectsInColumn} />
        })}
      </div>
      <DragOverlay>
        {activeProject ? <ProjectCard project={activeProject} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
