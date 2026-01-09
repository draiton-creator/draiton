
export type TaskStatus = 'Pendiente' | 'En Progreso' | 'Completado' | 'Revisar';
export type TaskPriority = 'Baja' | 'Media' | 'Alta' | 'Urgente';

export type Task = {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  projectId?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  dueDate?: Date;
  isCompleted: boolean;
  createdAt: Date;
  timeTracked?: number;
  // Campos relacionados con IA
  aiGenerated?: boolean; // Indica si la tarea fue generada por IA
  aiConfidence?: number; // Nivel de confianza de la IA en la generación (0-1)
  estimatedTime?: number; // Tiempo estimado en horas basado en IA
  dependencies?: string[]; // IDs de tareas de las que depende esta
  aiSuggestedAssignee?: string; // Empleado sugerido por IA basado en habilidades
  autoScheduled?: boolean; // Indica si la tarea fue programada automáticamente
  scheduledStartTime?: Date; // Fecha/hora programada para comenzar la tarea
  scheduledEndTime?: Date; // Fecha/hora programada para terminar la tarea
  aiCategory?: string; // Categoría de la tarea sugerida por IA
};

export const taskStatuses: TaskStatus[] = ['Pendiente', 'En Progreso', 'Completado', 'Revisar'];
