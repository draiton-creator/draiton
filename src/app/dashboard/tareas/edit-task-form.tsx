

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon, Loader2, Clock } from 'lucide-react';
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useToast } from '@/hooks/use-toast';
import { type Project } from '../proyectos/page';
import { type Task, type TaskStatus, type TaskPriority } from './types';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';


interface EditTaskFormProps {
  onClose: () => void;
  task: Task;
  projects: Project[];
  users: { id: string; name: string; }[];
}

const formatTimeTracked = (seconds?: number) => {
  if (!seconds) return '0h 0m';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

export function EditTaskForm({ onClose, task, projects, users }: EditTaskFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Form state, initialized directly from the task prop
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [projectId, setProjectId] = useState<string>(task.projectId || 'sin-proyecto');
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [assigneeId, setAssigneeId] = useState<string>(task.assigneeId);
  const [dueDate, setDueDate] = useState<Date | undefined>(task.dueDate);

  const selectedProject = projectId !== 'sin-proyecto' ? projects.find(p => p.id === projectId) : null;
  const eligibleAssignees = selectedProject?.memberIds?.length
    ? users.filter(u => selectedProject.memberIds!.includes(u.id))
    : users;

  // Reset form when task changes
  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description || '');
    setProjectId(task.projectId || 'sin-proyecto');
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assigneeId);
    setDueDate(task.dueDate);
  }, [task]);


  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      toast({ variant: 'destructive', title: 'Error de validación', description: 'El título de la tarea es obligatorio.' });
      return;
    }

    setIsLoading(true);

    try {
      const taskRef = doc(db, 'tasks', task.id);
      const updatedData: Partial<Task> = {
        title,
        description,
        status,
        priority,
        assigneeId,
        isCompleted: status === 'Completado',
      };

      if (projectId !== 'sin-proyecto') {
        updatedData.projectId = projectId;
      }
      if (dueDate !== undefined) {
        updatedData.dueDate = dueDate;
      }

      await updateDoc(taskRef, updatedData);
      toast({ title: 'Tarea Actualizada', description: `La tarea "${title}" ha sido actualizada.` });
      onClose();
    } catch (error: any) {
      console.error('Error updating task:', error);
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: error?.message || 'No se pudo actualizar la tarea. Revisa los permisos de Firestore.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleUpdateTask} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="task-title">Título de la Tarea</Label>
        <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="task-description">Descripción</Label>
        <Textarea id="task-description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="task-project">Proyecto</Label>
          <Select value={projectId} onValueChange={setProjectId}>
            <SelectTrigger id="task-project">
              <SelectValue placeholder="Asociar a un proyecto" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sin-proyecto">Sin Proyecto</SelectItem>
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-status">Estado</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as TaskStatus)}>
            <SelectTrigger id="task-status">
              <SelectValue placeholder="Seleccionar estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Pendiente">Pendiente</SelectItem>
              <SelectItem value="En Progreso">En Progreso</SelectItem>
              <SelectItem value="Completado">Completado</SelectItem>
              <SelectItem value="Revisar">Revisar</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="task-assignee">
            Responsable {selectedProject?.memberIds?.length ? '(Miembros del Proyecto)' : ''}
          </Label>
          <Select value={assigneeId} onValueChange={setAssigneeId}>
            <SelectTrigger id="task-assignee">
              <SelectValue placeholder="Asignar a un usuario" />
            </SelectTrigger>
            <SelectContent>
              {eligibleAssignees.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Fecha de Entrega</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dueDate && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dueDate ? format(dueDate, "dd/MM/yyyy", { locale: es }) : <span>dd/mm/aaaa</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={dueDate}
                onSelect={setDueDate}
                initialFocus
                // Añadir estilos personalizados para mejorar la presentación
                classNames={{
                  months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                  month: "space-y-4",
                  caption: "flex justify-between items-center",
                  caption_label: "text-sm font-medium",
                  nav: "space-x-1 flex items-center",
                  nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                  nav_button_previous: "",
                  nav_button_next: "",
                  table: "w-full border-collapse",
                  head_row: "flex",
                  head_cell: "w-9 font-normal text-[0.8rem]",
                  row: "flex w-full mt-2",
                  cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                  day: "relative h-9 w-9 p-0 text-sm",
                  day_range_end: "day-range-end",
                  day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                  day_today: "bg-accent text-accent-foreground",
                  day_outside: "day-outside text-muted-foreground opacity-50",
                  day_disabled: "text-muted-foreground opacity-50",
                  day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                  day_hidden: "invisible",
                }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="task-priority">Prioridad</Label>
          <Select value={priority} onValueChange={(value) => setPriority(value as TaskPriority)}>
            <SelectTrigger id="task-priority">
              <SelectValue placeholder="Seleccionar prioridad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Baja">Baja</SelectItem>
              <SelectItem value="Media">Media</SelectItem>
              <SelectItem value="Alta">Alta</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Tiempo Registrado</Label>
          <div className="flex items-center h-10 px-3 rounded-md border border-input bg-muted">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-mono">{formatTimeTracked(task.timeTracked)}</span>
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Guardar Cambios
        </Button>
      </div>
    </form>
  );
}
