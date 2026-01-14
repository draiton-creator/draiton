
'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { type Task, type TaskPriority } from './types';
import type { Project } from '../proyectos/page';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: Task;
  project?: Project;
}

const getPriorityColor = (priority: TaskPriority) => {
  switch (priority) {
    case 'Alta': return 'bg-rose-500';
    case 'Media': return 'bg-amber-400';
    case 'Baja': return 'bg-indigo-400';
    default: return 'bg-slate-300';
  }
};

const formatTimeTracked = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function TaskCard({ task, project }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, data: { status: task.status } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "group bg-card hover:bg-muted/50 transition-all duration-300 border-none shadow-sm rounded-2xl overflow-hidden",
        isDragging && "shadow-2xl scale-105 rotate-2"
      )}
    >
      <div className="flex h-full">
        {/* Indicador de Prioridad Lateral */}
        <div className={cn("w-1.5 shrink-0 transition-opacity group-hover:opacity-100 opacity-70", getPriorityColor(task.priority))} />

        <div className="flex-1 p-4 space-y-3">
          <div className="flex justify-between items-start gap-4">
            <p className="font-bold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {task.title}
            </p>
            {task.priority === 'Alta' && (
              <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse shrink-0 mt-1" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {project && (
              <div className="px-2 py-0.5 rounded-md bg-primary/5 text-[10px] font-bold text-primary/70 uppercase border border-primary/10">
                {project.name}
              </div>
            )}
            <div className={cn(
              "px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase text-white tracking-tighter",
              getPriorityColor(task.priority)
            )}>
              {task.priority}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-muted/20">
            <div className="flex items-center gap-3">
              {task.dueDate && (
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span className="text-[10px] font-medium leading-none">
                    {format(task.dueDate, "dd MMM", { locale: es })}
                  </span>
                </div>
              )}
              {task.timeTracked && task.timeTracked > 0 && (
                <div className="flex items-center gap-1 text-primary/60">
                  <div className="h-1 w-1 rounded-full bg-primary/40" />
                  <span className="text-[10px] font-mono font-bold leading-none">
                    {formatTimeTracked(task.timeTracked)}
                  </span>
                </div>
              )}
            </div>

            <div className="h-6 w-6 rounded-full bg-muted/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
