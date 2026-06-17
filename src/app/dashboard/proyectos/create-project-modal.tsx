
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
import { CalendarIcon, Loader2, Sparkles, Wrench, HardHat, Euro, Briefcase, Info, PlusCircle, User } from 'lucide-react';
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
import { ProjectMemberSelector } from './project-member-selector';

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
  const [memberIds, setMemberIds] = useState<string[]>([]);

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
    setMemberIds([]);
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
        memberIds: memberIds.length > 0 ? memberIds : [],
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
      <DialogContent className="sm:max-w-2xl max-h-[95vh] flex flex-col rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
        <DialogHeader className="bg-gradient-to-br from-slate-900 to-slate-800 p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 scale-150">
            <HardHat size={120} />
          </div>
          <DialogTitle className="text-3xl font-black tracking-tight flex items-center gap-4 relative z-10">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-xl">
              <PlusCircle className="h-6 w-6 text-white" />
            </div>
            Nuevo Proyecto
          </DialogTitle>
          <DialogDescription className="text-slate-300 font-medium pt-2 max-w-md relative z-10 leading-relaxed">
            {showAIGeneration
              ? "Nuestra IA está analizando los requisitos para estructurar el plan de trabajo perfecto."
              : "Define los cimientos de tu próxima gran operación. Establece plazos, presupuesto y alcance."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/50">
          {!showAIGeneration ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 group">
                  <Label htmlFor="project-name" className="text-[11px] font-black uppercase tracking-widest text-slate-500/70 ml-1 flex items-center gap-2">
                    <Briefcase className="h-3 w-3" /> Nombre del Proyecto
                  </Label>
                  <Input
                    id="project-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej: Reforma Integral Gran Vía"
                    className="h-12 bg-white border-slate-200 rounded-xl focus:ring-slate-400/20 transition-all shadow-sm focus:shadow-md"
                  />
                </div>
                <div className="space-y-2 group">
                  <Label htmlFor="project-client" className="text-[11px] font-black uppercase tracking-widest text-slate-500/70 ml-1 flex items-center gap-2">
                    <User className="h-3 w-3" /> Cliente / Entidad
                  </Label>
                  <Input
                    id="project-client"
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                    placeholder="Ej: Inmobiliaria Mediterránea"
                    className="h-12 bg-white border-slate-200 rounded-xl focus:ring-slate-400/20 transition-all shadow-sm focus:shadow-md"
                  />
                </div>
              </div>

              <div className="space-y-2 group">
                <Label htmlFor="project-description" className="text-[11px] font-black uppercase tracking-widest text-slate-500/70 ml-1 flex items-center gap-2">
                  <Info className="h-3 w-3" /> Alcance y Detalles
                </Label>
                <Textarea
                  id="project-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe los objetivos, requerimientos clave y metas del proyecto..."
                  rows={4}
                  className="bg-white border-slate-200 rounded-2xl focus:ring-slate-400/20 px-4 py-4 resize-none transition-all shadow-sm focus:shadow-md"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100/50 shadow-inner">
                <Button
                  type="button"
                  size="lg"
                  variant="default"
                  onClick={handleGenerateWithAI}
                  disabled={!description.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95 shrink-0"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generar Plan con IA
                </Button>
                <p className="text-[11px] text-indigo-600/70 font-medium leading-tight self-center">
                  Utiliza inteligencia artificial para desglosar tu descripción en una lista profesional de tareas sugeridas.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 rounded-[2rem] bg-slate-200/30 border border-slate-300/20 shadow-inner group">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500/60 ml-1">Fecha de Lanzamiento</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant={"outline"} className={cn("w-full h-11 justify-start text-left font-medium bg-white border-transparent rounded-xl shadow-sm hover:shadow-md transition-all", !startDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4 text-slate-400" />
                        {startDate ? format(startDate, "PPP", { locale: es }) : <span>Seleccionar Inicio</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 border-none shadow-2xl rounded-2xl overflow-hidden">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={setStartDate}
                        initialFocus
                        classNames={{
                          months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 p-4 bg-white",
                          day_selected: "bg-slate-900 text-white hover:bg-slate-800 focus:bg-slate-900 rounded-xl",
                          day_today: "bg-slate-100 text-slate-900 rounded-xl font-black underline",
                          day: "h-9 w-9 p-0 font-medium text-sm rounded-xl transition-all hover:bg-slate-100",
                          head_cell: "text-slate-400 rounded-md w-9 font-black text-[10px] uppercase",
                        }}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500/60 ml-1">Fecha de Entrega</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant={"outline"} className={cn("w-full h-11 justify-start text-left font-medium bg-white border-transparent rounded-xl shadow-sm hover:shadow-md transition-all", !endDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4 text-slate-400" />
                        {endDate ? format(endDate, "PPP", { locale: es }) : <span>Seleccionar Entrega</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 border-none shadow-2xl rounded-2xl overflow-hidden">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={setEndDate}
                        initialFocus
                        classNames={{
                          months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 p-4 bg-white",
                          day_selected: "bg-slate-900 text-white hover:bg-slate-800 focus:bg-slate-900 rounded-xl",
                          day_today: "bg-slate-100 text-slate-900 rounded-xl font-black underline",
                          day: "h-9 w-9 p-0 font-medium text-sm rounded-xl transition-all hover:bg-slate-100",
                          head_cell: "text-slate-400 rounded-md w-9 font-black text-[10px] uppercase",
                        }}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2 group">
                  <Label htmlFor="project-budget" className="text-[11px] font-black uppercase tracking-widest text-slate-500/70 ml-1 flex items-center gap-2">
                    <Euro className="h-3 w-3" /> Presupuesto Estimado
                  </Label>
                  <div className="relative">
                    <Input
                      id="project-budget"
                      type="number"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="0.00"
                      className="h-11 bg-white border-slate-200 rounded-xl focus:ring-slate-400/20 pl-4 pr-10 transition-all shadow-sm focus:shadow-md font-mono"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">€</span>
                  </div>
                </div>
                <div className="space-y-2 group">
                  <Label htmlFor="project-status" className="text-[11px] font-black uppercase tracking-widest text-slate-500/70 ml-1 flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-slate-400" /> Estado del Proyecto
                  </Label>
                  <Select value={status} onValueChange={(value) => setStatus(value as ProjectStatus)}>
                    <SelectTrigger id="project-status" className="h-11 bg-white border-slate-200 rounded-xl focus:ring-slate-400/20 shadow-sm hover:shadow-md transition-all">
                      <SelectValue placeholder="Selecciona un estado" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-2xl">
                      <SelectItem value="Planificación">📁 Planificación</SelectItem>
                      <SelectItem value="En Progreso">⚡ En Progreso</SelectItem>
                      <SelectItem value="En Espera">⏱️ En Espera</SelectItem>
                      <SelectItem value="Completado">✅ Completado</SelectItem>
                      <SelectItem value="Cancelado">❌ Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {user && (
                <ProjectMemberSelector
                  ownerId={user.uid}
                  value={memberIds}
                  onChange={setMemberIds}
                />
              )}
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
          <DialogFooter className="p-8 bg-white border-t border-slate-100 mt-0">
            <Button variant="ghost" onClick={onClose} disabled={isLoading} className="text-slate-500 hover:text-slate-900 font-bold rounded-xl px-8">
              Cancelar
            </Button>
            <Button
              onClick={handleCreateProject}
              disabled={isLoading}
              className="h-12 px-8 bg-slate-900 hover:bg-slate-800 text-white font-black uppercase tracking-wider rounded-xl shadow-xl shadow-slate-200 active:scale-95 transition-all"
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle className="mr-2 h-4 w-4" />
              )}
              Iniciar Proyecto {generatedTasks.length > 0 && `(${generatedTasks.length} tareas)`}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
