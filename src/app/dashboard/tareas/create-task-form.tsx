

'use client';

import { useState, useContext, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon, Loader2, PlusCircle } from 'lucide-react';
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useToast } from '@/hooks/use-toast';
import { type Project } from '../proyectos/page';
import { collection, addDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import Link from 'next/link';

type TaskStatus = 'Pendiente' | 'En Progreso' | 'Completado' | 'Revisar';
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

  const selectedProject = projectId !== 'sin-proyecto' ? projects.find(p => p.id === projectId) : null;
  const eligibleAssignees = selectedProject?.memberIds?.length
    ? users.filter(u => selectedProject.memberIds!.includes(u.id))
    : users;

  // Set default assignee based on project members or current user
  useEffect(() => {
    if (!user) return;
    if (eligibleAssignees.length === 1) {
      setAssigneeId(eligibleAssignees[0].id);
    } else if (eligibleAssignees.length > 1 && !eligibleAssignees.some(u => u.id === assigneeId)) {
      setAssigneeId(user.uid);
    } else if (eligibleAssignees.length === 0) {
      setAssigneeId(user.uid);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, user, eligibleAssignees.length]);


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

    const effectiveOwnerId = user.role === 'employee' && user.companyOwnerId ? user.companyOwnerId : user.uid;

    const taskData: Record<string, any> = {
      ownerId: effectiveOwnerId,
      title,
      description,
      projectId: projectId === 'sin-proyecto' ? null : projectId,
      status,
      priority,
      assigneeId: assigneeId || user.uid,
      createdAt: serverTimestamp(),
      isCompleted: status === 'Completado',
    };

    if (dueDate !== undefined) {
      taskData.dueDate = dueDate;
    }

    try {
      await addDoc(collection(db, 'tasks'), taskData);
      toast({
        title: 'Tarea Creada',
        description: `La tarea "${title}" ha sido creada con éxito.`,
      });
      onClose();
    } catch (error) {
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
    <form onSubmit={handleCreateTask} className="space-y-8">
      <div className="space-y-4">
        <div className="space-y-2 group">
          <Label htmlFor="task-title" className="text-[11px] font-black uppercase tracking-widest text-primary/60 ml-1">Título de la Tarea</Label>
          <Input
            id="task-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="¿Qué hay que hacer?"
            className="h-14 text-lg font-bold bg-muted/30 border-none rounded-2xl focus-visible:ring-primary/20 px-6 transition-all group-focus-within:bg-background group-focus-within:shadow-inner"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-description" className="text-[11px] font-black uppercase tracking-widest text-primary/60 ml-1">Descripción</Label>
          <Textarea
            id="task-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Añade detalles, links o instrucciones..."
            className="min-h-[120px] bg-muted/30 border-none rounded-2xl focus-visible:ring-primary/20 px-6 py-4 resize-none transition-all focus:bg-background focus:shadow-inner"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-muted/20 p-6 rounded-[2.5rem] border border-muted/30">
        <div className="space-y-2">
          <Label htmlFor="task-project" className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground/60 ml-1">Proyecto Vinculado</Label>
          <Select value={projectId} onValueChange={setProjectId}>
            <SelectTrigger id="task-project" className="h-11 bg-background/50 border-none rounded-xl shadow-sm hover:shadow-md transition-all">
              <SelectValue placeholder="Sin Proyecto" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-none shadow-2xl">
              <SelectItem value="sin-proyecto">General (Sin Proyecto)</SelectItem>
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-status" className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground/60 ml-1">Estado Inicial</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as TaskStatus)}>
            <SelectTrigger id="task-status" className="h-11 bg-background/50 border-none rounded-xl shadow-sm hover:shadow-md transition-all">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-none shadow-2xl">
              <SelectItem value="Pendiente">⏳ Pendiente</SelectItem>
              <SelectItem value="En Progreso">🚀 En Progreso</SelectItem>
              <SelectItem value="Completado">✅ Completado</SelectItem>
              <SelectItem value="Revisar">🔍 Revisar</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-assignee" className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground/60 ml-1">
            Responsable {selectedProject?.memberIds?.length ? '(Miembros del Proyecto)' : ''}
          </Label>
          <Select value={assigneeId} onValueChange={setAssigneeId}>
            <SelectTrigger id="task-assignee" className="h-11 bg-background/50 border-none rounded-xl shadow-sm hover:shadow-md transition-all">
              <SelectValue placeholder="Asignar a..." />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-none shadow-2xl">
              {eligibleAssignees.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground/60 ml-1">Fecha Límite</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full h-11 justify-start text-left font-medium bg-background/50 border-none rounded-xl shadow-sm hover:shadow-md transition-all",
                  !dueDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-primary/40" />
                {dueDate ? format(dueDate, "PPP", { locale: es }) : <span>¿Para cuándo?</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 border-none shadow-2xl rounded-2xl overflow-hidden">
              <Calendar
                mode="single"
                selected={dueDate}
                onSelect={setDueDate}
                initialFocus
                classNames={{
                  months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 p-4 bg-background",
                  day_selected: "bg-primary text-primary-foreground hover:bg-primary/90 focus:bg-primary rounded-xl",
                  day_today: "bg-muted text-foreground rounded-xl font-black underline",
                  day: "h-9 w-9 p-0 font-medium text-sm rounded-xl transition-all hover:bg-primary/10",
                  head_cell: "text-muted-foreground rounded-md w-9 font-black text-[10px] uppercase",
                }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="space-y-3">
        <Label className="text-[11px] font-black uppercase tracking-widest text-primary/60 ml-1">Prioridad del Trabajo</Label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { val: 'Baja', col: 'bg-indigo-500/10 text-indigo-600 border-indigo-200', active: 'bg-indigo-500 text-white shadow-lg shadow-indigo-200' },
            { val: 'Media', col: 'bg-amber-500/10 text-amber-600 border-amber-200', active: 'bg-amber-500 text-white shadow-lg shadow-amber-200' },
            { val: 'Alta', col: 'bg-rose-500/10 text-rose-600 border-rose-200', active: 'bg-rose-500 text-white shadow-lg shadow-rose-200' }
          ].map((p) => (
            <button
              key={p.val}
              type="button"
              onClick={() => setPriority(p.val as TaskPriority)}
              className={cn(
                "h-12 rounded-2xl text-xs font-black uppercase tracking-widest border-2 transition-all duration-300",
                priority === p.val ? p.active : p.col + " border-transparent opacity-60 hover:opacity-100"
              )}
            >
              {p.val}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-6 border-t border-muted/30">
        <Button variant="ghost" onClick={onClose} disabled={isLoading} className="text-muted-foreground hover:text-foreground font-bold rounded-xl px-8 transition-colors">
          Descartar
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          className="h-14 px-10 rounded-[1.25rem] font-black uppercase tracking-wider shadow-xl shadow-primary/20 hover:shadow-primary/40 active:scale-95 transition-all"
        >
          {isLoading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <PlusCircle className="mr-2 h-5 w-5" />
          )}
          Lanzar Tarea
        </Button>
      </div>
    </form>
  );
}
