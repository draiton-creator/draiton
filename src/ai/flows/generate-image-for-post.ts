'use server';

/**
 * @fileOverview Flujo de Genkit para generar una imagen para una publicación.
 * Lógica corregida: 1. Genera un prompt detallado. 2. Usa el prompt para generar una imagen real.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { defineImagenModel } from '@genkit-ai/googleai/imagen';
import { z } from 'genkit';

// --- ESQUEMAS ---

// Input para el flujo completo
const GenerateImageForPostInputSchema = z.object({
  postContent: z.string().describe('El contenido completo de la publicación para la que se necesita la imagen.'),
  stylePreferences: z.string().optional().describe('Preferencias de estilo para la imagen (ej. "minimalista", "vintage").'),
  aspectRatio: z.enum(['16:9', '1:1', '4:3', '9:16']).optional().describe('Relación de aspecto deseada.'),
});
export type GenerateImageForPostInput = z.infer<typeof GenerateImageForPostInputSchema>;

// Esquema de salida final
const GenerateImageForPostOutputSchema = z.object({
  imageUrl: z.string().describe('La URL de la imagen generada, en formato de datos (base64).'),
});
export type GenerateImageForPostOutput = z.infer<typeof GenerateImageForPostOutputSchema>;


// Esquema para el paso intermedio: generar un prompt de imagen
const ImagePromptSchema = z.object({
  imagePrompt: z.string().describe('Un prompt detallado para un generador de imágenes de IA que capte la esencia del contenido.'),
});

// --- PROMPT PARA CREAR EL PROMPT DE IMAGEN ---
const generateImagePrompt = ai.definePrompt({
  name: 'generateImagePrompt',
  input: { schema: GenerateImageForPostInputSchema },
  output: { schema: ImagePromptSchema },
  prompt: `Eres un director de arte experto en prompts para IA de generación de imágenes. Tu tarea es crear un prompt de imagen detallado y creativo para la siguiente publicación.

**Contenido de la Publicación:**
{{{postContent}}}

**Preferencias de Estilo (Opcional):**
{{{stylePreferences}}}

**Tu Objetivo:**
Genera un 'imagePrompt' que describa vívidamente la escena o el concepto visual que mejor represente el contenido. El prompt debe ser en inglés, detallado y rico en adjetivos para guiar a una IA generativa (como Imagen 2 o Midjourney) a crear una imagen de alta calidad. No incluyas la relación de aspecto en el prompt.

Responde ÚNICAMENTE con el formato JSON requerido.`,
});

// --- FUNCIÓN DE SERVIDOR PÚBLICA ---
export async function generateImageForPost(input: GenerateImageForPostInput): Promise<GenerateImageForPostOutput> {
  return generateImageForPostFlow(input);
}


// --- FLUJO PRINCIPAL (RECONSTRUIDO) ---
const generateImageForPostFlow = ai.defineFlow(
  {
    name: 'generateImageForPostFlow',
    inputSchema: GenerateImageForPostInputSchema,
    outputSchema: GenerateImageForPostOutputSchema,
  },
  async (input) => {
    try {
      // PASO 1: Generar un prompt de imagen de alta calidad.
      const promptResult = await generateImagePrompt(input, {
        model: googleAI.model('gemini-2.5-flash-lite'),
      });
      const detailedPrompt = promptResult.output?.imagePrompt;

      if (!detailedPrompt) {
        throw new Error('No se pudo generar el prompt de imagen detallado.');
      }
      
      console.log(`Generated Image Prompt: ${detailedPrompt}`);

      // PASO 2: Generar imagen usando la API de Pollinations.ai
      console.log(`Generando imagen con Pollinations.ai con prompt: ${detailedPrompt}`);

      let imageUrl: string;
      try {
        // Llamar a la API de Pollinations para generar la imagen
        const pollinationsImageUrl = await generateImageWithPollinations(detailedPrompt, input.aspectRatio);
        imageUrl = pollinationsImageUrl;
      } catch (imageError) {
        console.error("Error al generar imagen con Pollinations:", imageError);
        // Si falla la generación con Pollinations, usar imagen de placeholder como fallback
        console.log("Usando imagen de placeholder como fallback");
        imageUrl = `https://placehold.co/600x400?text=${encodeURIComponent(detailedPrompt.substring(0, 30) + '...')}`;
      }

      // Devolvemos la URL de la imagen en formato de datos (base64)
      return { imageUrl };

    } catch (error) {
      console.error(`Error en generateImageForPostFlow:`, error);
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`No se pudo generar la imagen. Error: ${message}`);
    }
  }
);

/**
 * Genera una imagen usando la API de Pollinations.ai
 * @param prompt El prompt para generar la imagen
 * @param aspectRatio La relación de aspecto deseada
 * @returns La URL de la imagen generada
 */
async function generateImageWithPollinations(prompt: string, aspectRatio?: string): Promise<string> {
  // Configurar la relación de aspecto
  const width = aspectRatio === '9:16' ? 576 :
                aspectRatio === '16:9' ? 1024 :
                aspectRatio === '4:3' ? 768 :
                aspectRatio === '3:4' ? 576 : 768; // Valor por defecto 1:1

  const height = aspectRatio === '9:16' ? 1024 :
                 aspectRatio === '16:9' ? 576 :
                 aspectRatio === '4:3' ? 576 :
                 aspectRatio === '3:4' ? 768 : 768; // Valor por defecto 1:1

  // Construir la URL de la API de Pollinations
  const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&seed=${Math.floor(Math.random() * 10000)}&nologo=true`;

  try {
    // Hacer la solicitud a la API de Pollinations
    const response = await fetch(pollinationsUrl);

    if (!response.ok) {
      throw new Error(`Error en la API de Pollinations: ${response.status} ${response.statusText}`);
    }

    // La API de Pollinations devuelve directamente la imagen, no un JSON
    // Devolvemos la URL de la imagen generada
    return pollinationsUrl;
  } catch (error) {
    console.error("Error al generar imagen con Pollinations:", error);
    throw error;
  }
}
