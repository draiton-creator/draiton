
'use client';

import { useState, useContext } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon, Loader2, Sparkles, Wrench } from 'lucide-react';
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useToast } from '@/hooks/use-toast';
import type { Project } from './page';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import { AITaskSuggestions } from './ai-task-suggestions';
import { TaskSuggestion } from '@/ai/flows/generate-project-tasks';
import { getContactsForProject, getInvoicesForProject } from '@/lib/firebase/project-document-actions';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ProjectStatus = Project['status'];

export function CreateProjectModal({ isOpen, onClose }: CreateProjectModalProps) {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showAIGeneration, setShowAIGeneration] = useState(false);

  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [budget, setBudget] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Planificación');
  const [description, setDescription] = useState('');
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');

  // Estados para manejar las tareas generadas por IA
  const [generatedTasks, setGeneratedTasks] = useState<TaskSuggestion[]>([]);

  const resetForm = () => {
      setName('');
      setClient('');
      setStartDate(undefined);
      setEndDate(undefined);
      setBudget('');
      setStatus('Planificación');
      setDescription('');
      setSelectedContactId('');
      setSelectedInvoiceId('');
      setGeneratedTasks([]);
      setShowAIGeneration(false);
  }

  const handleCreateProject = async () => {
    if (!name || !client) {
      toast({
        variant: 'destructive',
        title: 'Error de validación',
        description: 'El nombre del proyecto y el cliente son obligatorios.',
      });
      return;
    }
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión para crear un proyecto.' });
        return;
    }

    setIsLoading(true);

    try {
      // Crear el proyecto
      const projectData = {
        ownerId: user.uid,
        name,
        client,
        description,
        startDate: startDate || null,
        endDate: endDate || null,
        budget: budget ? parseFloat(budget) : null,
        status,
        progress: 0,
        createdAt: serverTimestamp(),
        // Campos relacionados con IA
        aiGenerated: generatedTasks.length > 0,
        aiSuggestedTasks: generatedTasks.map(task => task.title),
      };

      const projectDocRef = await addDoc(collection(db, "projects"), projectData);

      // Crear tareas si fueron generadas por IA
      if (generatedTasks.length > 0) {
        const taskPromises = generatedTasks.map(task =>
          addDoc(collection(db, "tasks"), {
            ownerId: user.uid,
            title: task.title,
            description: task.description,
            projectId: projectDocRef.id,
            status: 'Pendiente',
            priority: task.priority as any,
            assigneeId: user.uid, // Por defecto, la empresa se asigna la tarea
            dueDate: null,
            isCompleted: false,
            createdAt: serverTimestamp(),
            timeTracked: 0,
            // Campos de IA
            aiGenerated: true,
            estimatedTime: task.estimatedTime,
            aiCategory: task.category,
          })
        );
        await Promise.all(taskPromises);
      }

      toast({
          title: 'Proyecto Creado',
          description: `El proyecto "${name}" ha sido creado con éxito.${generatedTasks.length > 0 ? ` Se han generado ${generatedTasks.length} tareas.` : ''}`,
      });
      resetForm();
      onClose();
    } catch (error) {
        console.error("Error al crear proyecto:", error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'No se pudo crear el proyecto. Revisa los permisos de Firestore.',
        });
    } finally {
        setIsLoading(false);
    }
  };

  const handleAIGenerationComplete = (tasks: TaskSuggestion[]) => {
    setGeneratedTasks(tasks);
    setShowAIGeneration(false);
  };

  const handleGenerateWithAI = () => {
    if (!description) {
      toast({
        variant: 'destructive',
        title: 'Descripción requerida',
        description: 'Por favor, escribe una descripción del proyecto para que la IA pueda generar tareas.',
      });
      return;
    }
    setShowAIGeneration(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Proyecto</DialogTitle>
          <DialogDescription>
            {showAIGeneration
              ? "La IA está generando tareas sugeridas basadas en la descripción de tu proyecto."
              : "Rellena los detalles para empezar un nuevo proyecto."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mr-6 pr-6 py-4 space-y-4">
          {!showAIGeneration ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="project-name">Nombre del Proyecto</Label>
                <Input id="project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Desarrollo Web Corporativa" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-client">Cliente</Label>
                <Input id="project-client" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Ej: Cliente S.L." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-description">Descripción</Label>
                <Textarea
                  id="project-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Breve descripción del alcance del proyecto..."
                  rows={4}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateWithAI}
                  disabled={!description.trim()}
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generar con IA
                </Button>
                <p className="text-xs text-muted-foreground pt-2">
                  La IA creará tareas sugeridas basadas en la descripción
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Fecha de Inicio</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !startDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate ? format(startDate, "dd MMM yyyy", { locale: es }) : <span>Seleccionar fecha</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={setStartDate}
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
                <div className="space-y-2">
                  <Label>Fecha Fin Estimada</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !endDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {endDate ? format(endDate, "dd MMM yyyy", { locale: es }) : <span>Seleccionar fecha</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={setEndDate}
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
                    <Label htmlFor="project-budget">Presupuesto (€)</Label>
                    <Input id="project-budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Ej: 2500" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="project-status">Estado</Label>
                    <Select value={status} onValueChange={(value) => setStatus(value as ProjectStatus)}>
                        <SelectTrigger id="project-status">
                            <SelectValue placeholder="Selecciona un estado" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Planificación">Planificación</SelectItem>
                            <SelectItem value="En Progreso">En Progreso</SelectItem>
                            <SelectItem value="En Espera">En Espera</SelectItem>
                            <SelectItem value="Completado">Completado</SelectItem>
                            <SelectItem value="Cancelado">Cancelado</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
              </div>
            </>
          ) : (
            <AITaskSuggestions
              projectId=""
              projectName={name}
              projectDescription={description}
              clientInfo={client}
              onAcceptTasks={handleAIGenerationComplete}
              onCancel={() => setShowAIGeneration(false)}
            />
          )}
        </div>

        {!showAIGeneration && (
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
            <Button onClick={handleCreateProject} disabled={isLoading}>
               {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear Proyecto {generatedTasks.length > 0 && `(${generatedTasks.length} tareas)`}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
