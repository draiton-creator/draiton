'use server';

/**
 * @fileOverview Flujo de Genkit para generar tareas de proyecto basadas en la descripción del proyecto.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'genkit';

// --- ESQUEMAS ---
const GenerateProjectTasksInputSchema = z.object({
  projectDescription: z.string().describe('Descripción detallada del proyecto para generar tareas'),
  projectName: z.string().describe('Nombre del proyecto'),
  clientInfo: z.string().optional().describe('Información sobre el cliente del proyecto'),
  budgetInfo: z.string().optional().describe('Información sobre el presupuesto o factura relacionada'),
  existingTasks: z.array(z.any()).optional().describe('Tareas existentes que ya están asociadas al proyecto')
});

export type GenerateProjectTasksInput = z.infer<typeof GenerateProjectTasksInputSchema>;

const TaskSuggestionSchema = z.object({
  title: z.string().describe('Título de la tarea'),
  description: z.string().describe('Descripción detallada de la tarea'),
  estimatedTime: z.number().describe('Tiempo estimado para completar la tarea en horas'),
  priority: z.enum(['Baja', 'Media', 'Alta', 'Urgente']).describe('Prioridad de la tarea'),
  category: z.string().describe('Categoría o tipo de tarea (por ejemplo: diseño, desarrollo, revisión, etc.)'),
  dependencies: z.array(z.string()).describe('IDs de tareas de las que depende esta tarea'),
});

const GenerateProjectTasksOutputSchema = z.object({
  taskSuggestions: z.array(TaskSuggestionSchema).describe('Lista de tareas sugeridas para el proyecto'),
  summary: z.string().describe('Resumen de las tareas sugeridas y su relación con el proyecto')
});

export type GenerateProjectTasksOutput = z.infer<typeof GenerateProjectTasksOutputSchema>;
export type TaskSuggestion = z.infer<typeof TaskSuggestionSchema>;

export async function generateProjectTasks(
  input: GenerateProjectTasksInput
): Promise<GenerateProjectTasksOutput> {
  return generateProjectTasksFlow(input);
}

// --- PROMPT ---
const prompt = ai.definePrompt({
  name: 'generateProjectTasksPrompt',
  input: { schema: GenerateProjectTasksInputSchema },
  output: { schema: GenerateProjectTasksOutputSchema },
  prompt: `Eres un experto en gestión de proyectos. Basándote en la descripción del proyecto, genera una lista de tareas específicas, relevantes y prácticas que serían necesarias para completar el proyecto con éxito. Considera la información del cliente y el presupuesto si está disponible.

Nombre del proyecto: {{{ projectName }}}

Descripción del proyecto:
{{{ projectDescription }}}

Información del cliente:
{{{ clientInfo }}}

Información del presupuesto/factura:
{{{ budgetInfo }}}

Tareas existentes (si las hay):
{{{ existingTasks }}}

Genera una lista de tareas sugeridas, cada una con título, descripción, tiempo estimado, prioridad, categoría y dependencias. Asegúrate de que las tareas estén relacionadas directamente con los objetivos del proyecto y sean realistas en cuanto a tiempo y recursos. Responde ÚNICAMENTE con el formato JSON requerido.`,
});

// --- FLUJO ---
const generateProjectTasksFlow = ai.defineFlow(
  {
    name: 'generateProjectTasksFlow',
    inputSchema: GenerateProjectTasksInputSchema,
    outputSchema: GenerateProjectTasksOutputSchema,
  },
  async (input: GenerateProjectTasksInput) => {
    try {
      const { output } = await prompt(input, {
        model: googleAI.model('gemini-2.5-flash-lite'),
      });

      const parsed = GenerateProjectTasksOutputSchema.safeParse(output);

      if (!parsed.success) {
        console.error('Error de Zod en generateProjectTasks:', parsed.error);
        throw new Error('La IA ha devuelto tareas con formato inesperado.');
      }

      return parsed.data;
    } catch (error) {
      console.error(`Error en generateProjectTasksFlow:`, error);
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`No se pudieron generar las tareas del proyecto. Error: ${message}`);
    }
  }
);

// Exportar también el flow para que pueda ser importado
export { generateProjectTasksFlow };