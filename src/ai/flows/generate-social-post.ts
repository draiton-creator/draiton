'use server';

/**
 * @fileOverview Flujo de Genkit para generar publicaciones para redes sociales.
 * (Versión final corregida, robusta y en español)
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'genkit';

// --- ESQUEMAS (Descripciones en español) ---

const GenerateSocialPostInputSchema = z.object({
  targetAudience: z.string().describe('Descripción del público al que se dirige la publicación.'),
  platform: z.enum(['Facebook', 'Instagram', 'Twitter', 'LinkedIn']).describe('La plataforma de red social objetivo.'),
  campaignObjective: z.string().describe('El objetivo de la campaña (ej. aumentar interacción, promocionar producto, generar leads).'),
  keyInformation: z.string().describe('Información clave o mensaje principal que debe contener la publicación.'),
  tone: z.string().describe('Tono deseado para la publicación (ej. "formal", "divertido", "inspirador").'),
});
export type GenerateSocialPostInput = z.infer<typeof GenerateSocialPostInputSchema>;

const GenerateSocialPostOutputSchema = z.object({
  postContent: z.string().describe('El texto completo de la publicación para la red social.'),
  hashtags: z.array(z.string()).describe('Una lista de hashtags relevantes para la publicación.'),
  callToAction: z.string().describe('Una llamada a la acción clara para el usuario (ej. "Visita nuestro perfil", "Compra ahora").'),
});
export type GenerateSocialPostOutput = z.infer<typeof GenerateSocialPostOutputSchema>;

export async function generateSocialPost(input: GenerateSocialPostInput): Promise<GenerateSocialPostOutput> {
  return generateSocialPostFlow(input);
}

// --- PROMPT (Instrucciones en español, el modelo se añade en el flow) ---
const prompt = ai.definePrompt({
  name: 'generateSocialPostPrompt',
  input: { schema: GenerateSocialPostInputSchema },
  output: { schema: GenerateSocialPostOutputSchema },
  prompt: `Eres un copywriter experto en marketing digital y un community manager de una agencia creativa. Tu tarea es generar una publicación excepcional y lista para usar.

**Público Objetivo:** {{{targetAudience}}}
**Plataforma:** {{{platform}}}
**Objetivo de la Campaña:** {{{campaignObjective}}}
**Información Clave a Incluir:** {{{keyInformation}}}
**Tono Deseado:** {{{tone}}}

**Instrucciones Detalladas:**
1.  **Contenido Atractivo ('postContent'):** Escribe un texto que no solo informe, sino que conecte emocionalmente con el público. Usa un lenguaje persuasivo, haz preguntas para fomentar la interacción y estructura el texto en párrafos cortos y fáciles de leer. **Es crucial que incorpores emojis de forma natural** para aumentar el atractivo visual y transmitir emoción.
2.  **Hashtags Estratégicos ('hashtags'):** Genera una lista de 5 a 7 hashtags que sean una mezcla de populares y de nicho para maximizar el alcance y la relevancia.
3.  **Llamada a la Acción Clara ('callToAction'):** Finaliza con una llamada a la acción (CTA) que sea directa, clara y que motive al usuario a realizar la acción deseada (ej. "¡Comenta tu opinión!", "Visita el enlace en nuestra bio.", "¡No te lo pierdas!").

Genera el 'postContent', la lista de 'hashtags' y la 'callToAction'. Responde SIEMPRE en español y ÚNICAMENTE con el formato JSON requerido.`,
});

// --- FLUJO CORREGIDO Y ROBUSTO ---
const generateSocialPostFlow = ai.defineFlow(
  {
    name: 'generateSocialPostFlow',
    inputSchema: GenerateSocialPostInputSchema,
    outputSchema: GenerateSocialPostOutputSchema,
  },
  async (input: GenerateSocialPostInput) => { // Añadimos tipo a input
    try {
      // 1. Llamamos al prompt especificando el modelo
      const { output } = await prompt(input, {
        model: googleAI.model('gemini-2.5-flash'), // Modelo cambiado a gemini-2.5
      });

      // 2. Validamos la salida con safeParse
      const parsed = GenerateSocialPostOutputSchema.safeParse(output);

      if (!parsed.success) {
        // Error en español
        console.error('Error de Zod en generateSocialPost:', parsed.error);
        throw new Error('La IA ha devuelto la publicación con formato inesperado.');
      }
      
      return parsed.data; // Devolvemos los datos validados

    } catch (error) {
      // 3. Capturamos cualquier error y lo devolvemos en español
      console.error(`Error en generateSocialPostFlow:`, error);
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`No se pudo generar la publicación social. Error: ${message}`);
    }
  }
);
