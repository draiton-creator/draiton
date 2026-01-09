'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RotateCcw, Check, X } from 'lucide-react';
import { TaskSuggestion } from '@/ai/flows/generate-project-tasks';
import { TaskPriority } from '../tareas/types';

interface AITaskSuggestionsProps {
  projectId: string;
  projectName: string;
  projectDescription: string;
  clientInfo?: string;
  budgetInfo?: string;
  onAcceptTasks: (tasks: TaskSuggestion[]) => void;
  onCancel: () => void;
}

export function AITaskSuggestions({
  projectId,
  projectName,
  projectDescription,
  clientInfo,
  budgetInfo,
  onAcceptTasks,
  onCancel
}: AITaskSuggestionsProps) {
  const [suggestedTasks, setSuggestedTasks] = useState<TaskSuggestion[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Simular la generación de tareas por IA
  useEffect(() => {
    const generateTasks = async () => {
      try {
        setLoading(true);

        // Por ahora, usar directamente el flujo de IA en el cliente para desarrollo
        // En producción, usaríamos una acción del servidor
        const aiModule = await import('@/ai/flows/generate-project-tasks');
        const generateProjectTasks = aiModule.generateProjectTasks;

        const result = await generateProjectTasks({
          projectDescription,
          projectName,
          clientInfo: clientInfo || '',
          budgetInfo: budgetInfo || ''
        });

        setSuggestedTasks(result.taskSuggestions);

        // Por defecto, seleccionar todas las tareas sugeridas
        const allTaskIds = new Set(result.taskSuggestions.map(task => task.title));
        setSelectedTasks(allTaskIds);
      } catch (err) {
        console.error('Error generating tasks:', err);
        setError('No se pudieron generar las tareas sugeridas por IA. Puedes crear tareas manualmente.');

        // En caso de error, proporcionar algunas tareas predeterminadas como ejemplo
        const fallbackTasks: TaskSuggestion[] = [
          {
            title: 'Planificación del proyecto',
            description: 'Definir objetivos, alcance y entregables del proyecto',
            estimatedTime: 8,
            priority: 'Alta',
            category: 'Planificación',
            dependencies: []
          },
          {
            title: 'Análisis de requisitos',
            description: 'Recopilar y analizar los requisitos del cliente',
            estimatedTime: 16,
            priority: 'Alta',
            category: 'Análisis',
            dependencies: []
          },
          {
            title: 'Diseño de la solución',
            description: 'Crear diseños y prototipos de la solución',
            estimatedTime: 24,
            priority: 'Media',
            category: 'Diseño',
            dependencies: ['Planificación del proyecto']
          }
        ];

        setSuggestedTasks(fallbackTasks);
        const allTaskIds = new Set(fallbackTasks.map(task => task.title));
        setSelectedTasks(allTaskIds);
      } finally {
        setLoading(false);
      }
    };

    generateTasks();
  }, [projectDescription, projectName, clientInfo, budgetInfo]);

  const handleTaskSelection = (taskId: string) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTasks(newSelected);
  };

  const handleAcceptSelected = () => {
    const acceptedTasks = suggestedTasks.filter(task => selectedTasks.has(task.title));
    onAcceptTasks(acceptedTasks);
  };

  const handleRegenerateTasks = async () => {
    try {
      setLoading(true);
      setError(null);

      // Importar dinámicamente la función de IA
      const aiModule = await import('@/ai/flows/generate-project-tasks');
      const generateProjectTasks = aiModule.generateProjectTasks;

      // Agregar un poco de aleatoriedad para simular diferentes sugerencias
      const result = await generateProjectTasks({
        projectDescription: `${projectDescription} (variante ${Math.random()})`,
        projectName,
        clientInfo: clientInfo || '',
        budgetInfo: budgetInfo || ''
      });

      setSuggestedTasks(result.taskSuggestions);

      // Por defecto, seleccionar todas las nuevas tareas sugeridas
      const allTaskIds = new Set(result.taskSuggestions.map(task => task.title));
      setSelectedTasks(allTaskIds);
    } catch (err) {
      console.error('Error regenerating tasks:', err);
      setError('No se pudieron regenerar las tareas sugeridas por IA.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="text-primary" />
            Tareas Sugeridas por IA
          </CardTitle>
          <Badge variant="secondary">IA Generativa</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          La IA ha generado tareas sugeridas basadas en la descripción de tu proyecto "{projectName}". 
          Selecciona las que deseas incluir en tu proyecto.
        </p>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 p-3 bg-destructive/10 border border-destructive rounded-md">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-3"></div>
            <p className="text-muted-foreground">La IA está generando tareas sugeridas...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {suggestedTasks.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                No se generaron tareas sugeridas. Puedes crear tareas manualmente.
              </p>
            ) : (
              <div className="space-y-3">
                {suggestedTasks.map((task, index) => (
                  <div 
                    key={`${task.title}-${index}`} 
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      selectedTasks.has(task.title) 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border'
                    }`}
                  >
                    <div className="pt-1">
                      <Checkbox
                        id={`task-${index}`}
                        checked={selectedTasks.has(task.title)}
                        onCheckedChange={() => handleTaskSelection(task.title)}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <Label 
                          htmlFor={`task-${index}`} 
                          className="font-semibold text-base cursor-pointer"
                        >
                          {task.title}
                        </Label>
                        <div className="flex gap-2 ml-2">
                          <Badge 
                            variant={
                              task.priority === 'Urgente' ? 'destructive' : 
                              task.priority === 'Alta' ? 'default' : 
                              'secondary'
                            }
                          >
                            {task.priority}
                          </Badge>
                          <Badge variant="outline">{task.category}</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {task.description}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>Tiempo estimado: {task.estimatedTime}h</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <div className="flex flex-wrap gap-2 pt-4">
              <Button 
                variant="outline" 
                onClick={handleRegenerateTasks}
                disabled={loading}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Regenerar Tareas
              </Button>
              
              <Button 
                variant="outline" 
                onClick={onCancel}
                disabled={loading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
              
              <Button 
                onClick={handleAcceptSelected}
                disabled={loading || suggestedTasks.length === 0}
                className="ml-auto"
              >
                <Check className="h-4 w-4 mr-2" />
                Aceptar {selectedTasks.size} Tareas
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}