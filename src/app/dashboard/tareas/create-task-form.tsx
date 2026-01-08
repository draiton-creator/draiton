

'use client';

import { useState, useContext, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useToast } from '@/hooks/use-toast';
import { type Project } from '../proyectos/page';
import { collection, addDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import Link from 'next/link';

type TaskStatus = 'Pendiente' | 'En Progreso' | 'Completado';
type TaskPriority = 'Baja' | 'Media' | 'Alta';

interface CreateTaskFormProps {
  onClose: () => void;
  projects: Project[];
  users: { id: string; name: string; }[];
}

export function CreateTaskForm({ onClose, projects, users }: CreateTaskFormProps) {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState<string>('sin-proyecto');
  const [status, setStatus] = useState<TaskStatus>('Pendiente');
  const [priority, setPriority] = useState<TaskPriority>('Media');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [dueDate, setDueDate] = useState<Date | undefined>();

  // Set current user as default assignee
  useEffect(() => {
    if (user) {
        setAssigneeId(user.uid);
    }
  }, [user]);


  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      toast({
        variant: 'destructive',
        title: 'Error de validación',
        description: 'El título de la tarea es obligatorio.',
      });
      return;
    }
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión para crear una tarea.' });
        return;
    }

    setIsLoading(true);

    const taskData = {
      ownerId: user.uid,
      title,
      description,
      projectId: projectId === 'sin-proyecto' ? null : projectId,
      status,
      priority,
      assigneeId: assigneeId || user.uid,
      dueDate: dueDate || null,
      createdAt: serverTimestamp(),
      isCompleted: status === 'Completado',
    };
    
    try {
        await addDoc(collection(db, 'tasks'), taskData);
        toast({
          title: 'Tarea Creada',
          description: `La tarea "${title}" ha sido creada con éxito.`,
        });
        onClose();
    } catch(error) {
         console.error("Error al crear la tarea:", error);
         toast({
            variant: 'destructive',
            title: 'Error al crear la tarea',
            description: 'No se pudo guardar la tarea en la base de datos. Revisa los permisos de Firestore y la consola para más detalles.',
        });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleCreateTask} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="task-title">Título de la Tarea</Label>
        <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Diseñar la página de inicio" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="task-description">Descripción</Label>
        <Textarea id="task-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Añadir más detalles sobre la tarea..." />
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
            </SelectContent>
          </Select>
        </div>
      </div>
       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="task-assignee">Responsable</Label>
            <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger id="task-assignee">
                <SelectValue placeholder="Asignar a un usuario" />
                </SelectTrigger>
                <SelectContent>
                {users.map(u => (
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
                {dueDate ? format(dueDate, "dd/MM/yyyy", {locale: es}) : <span>dd/mm/aaaa</span>}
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
       <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>
             {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Crear Tarea
          </Button>
        </div>
    </form>
  );
}
