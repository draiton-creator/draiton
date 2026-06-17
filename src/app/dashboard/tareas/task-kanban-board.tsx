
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
import { useToast } from '@/hooks/use-toast';
import { TaskCard } from './task-card';
import { type Task, type TaskStatus, taskStatuses } from './types';
import type { Project } from '../proyectos/page';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { updateTaskStatus } from '@/lib/firebase/task-actions';

interface TaskKanbanBoardProps {
    tasks: Task[];
    projects: Project[];
    onEditTask: (task: Task) => void;
}

function KanbanColumn({ status, tasks, projects, onEditTask }: { status: TaskStatus; tasks: Task[]; projects: Project[], onEditTask: (task: Task) => void; }) {
    const { setNodeRef } = useSortable({ id: status, data: { type: 'column' } });

    const getStatusStyle = (status: TaskStatus) => {
        switch (status) {
            case 'Pendiente': return 'text-amber-500 bg-amber-500/10';
            case 'En Progreso': return 'text-blue-500 bg-blue-500/10';
            case 'Completado': return 'text-emerald-500 bg-emerald-500/10';
            case 'Revisar': return 'text-violet-500 bg-violet-500/10';
            default: return 'text-muted-foreground bg-muted/20';
        }
    }

    return (
        <div ref={setNodeRef} className="w-full md:flex-1 min-w-0 flex flex-col gap-6">
            <div className="flex items-center gap-3 px-4">
                <div className={cn("px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-sm", getStatusStyle(status))}>
                    {status}
                </div>
                <span className="h-6 w-6 rounded-full bg-muted/30 flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                    {tasks.length}
                </span>
            </div>

            <div className="bg-muted/10 p-3 rounded-[2.5rem] min-h-[600px] transition-colors border border-dashed border-transparent hover:border-primary/20">
                <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-3">
                        {tasks.map((task) => (
                            <div key={task.id} onClick={() => onEditTask(task)} className="cursor-pointer transition-transform hover:scale-[1.02] active:scale-95">
                                <TaskCard
                                    task={task}
                                    project={projects.find(p => p.id === task.projectId)}
                                />
                            </div>
                        ))}
                        {tasks.length === 0 && (
                            <div className="h-24 flex flex-col items-center justify-center text-muted-foreground/20 border-2 border-dashed border-muted/20 rounded-[2rem] mt-2">
                                <p className="text-[11px] font-black uppercase tracking-tighter italic">Vaciando lista...</p>
                            </div>
                        )}
                    </div>
                </SortableContext>
            </div>
        </div>
    )
}

export function TaskKanbanBoard({ tasks, projects, onEditTask }: TaskKanbanBoardProps) {
    const [activeTask, setActiveTask] = useState<Task | null>(null);
    const { toast } = useToast();
    const isMobile = useIsMobile();

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        })
    );

    const columns = useMemo(() => {
        return taskStatuses.reduce((acc, status) => {
            acc[status] = tasks.filter(t => t.status === status);
            return acc;
        }, {} as Record<TaskStatus, Task[]>);
    }, [tasks]);

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        const task = tasks.find(t => t.id === active.id);
        if (task) {
            setActiveTask(task);
        }
    }

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveTask(null);

        if (!over) return;

        const activeId = active.id;
        const overId = over.id;

        if (activeId === overId) return;

        const overStatus = over.data.current?.status || (over.data.current?.type === 'column' ? over.id : null);
        const task = tasks.find(t => t.id === activeId);

        if (task && overStatus && task.status !== overStatus) {
            try {
                await updateTaskStatus(task.id, overStatus as TaskStatus);
                toast({
                    title: 'Tarea actualizada',
                    description: `El estado de "${task.title}" se cambió a "${overStatus}".`
                });
            } catch (error: any) {
                console.error("Error updating task status:", error);
                toast({
                    variant: 'destructive',
                    title: 'Error al actualizar',
                    description: error.message || "No se pudo actualizar el estado de la tarea. Revisa los permisos."
                });
            }
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className={cn("flex gap-4 p-2 -m-2", isMobile ? "flex-col" : "flex-row")}>
                {taskStatuses.map(status => (
                    <KanbanColumn
                        key={status}
                        status={status}
                        tasks={columns[status] || []}
                        projects={projects}
                        onEditTask={onEditTask}
                    />
                ))}
            </div>
            <DragOverlay>
                {activeTask ? <TaskCard task={activeTask} project={projects.find(p => p.id === activeTask.projectId)} /> : null}
            </DragOverlay>
        </DndContext>
    );
}
