'use server';

/**
 * @fileOverview Asistente conversacional de IA especializado en temas fiscales para autónomos y pymes en España.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'genkit';
import { MessageData } from 'genkit/model';

// --- ESQUEMAS ---
const TaxAssistantInputSchema = z.object({
  history: z.array(z.custom<MessageData>()).describe('El historial de la conversación.'),
  message: z.string().describe('El último mensaje del usuario.'),
  documentContent: z.string().nullable().optional().describe('El contenido de un documento para analizar.'),
});

export type TaxAssistantInput = z.infer<typeof TaxAssistantInputSchema>;

const TaxAssistantOutputSchema = z.object({
  response: z.string().describe("La respuesta del asistente de IA fiscal."),
});

export type TaxAssistantOutput = z.infer<typeof TaxAssistantOutputSchema>;

export async function taxAssistant(
  input: TaxAssistantInput
): Promise<TaxAssistantOutput> {
  return taxAssistantFlow(input);
}

// --- SYSTEM PROMPT (Especializado en temas fiscales) ---
const systemPrompt: MessageData = {
  role: 'system',
  content: [
    {
      text: `Eres un asistente experto en temas fiscales para autónomos y pymes en España. Tu conocimiento abarca:
- Modelos tributarios (303, 130, 111, 347, 390, 190, etc.)
- Obligaciones fiscales y vencimientos
- Cálculo de impuestos (IVA, IRPF, retenciones)
- Normativa Veri*factu y facturación electrónica
- Deducciones y beneficios fiscales
- Libros de IVA y contabilidad fiscal
- Régimenes fiscales (estimación directa, módulos, etc.)

Tu objetivo es proporcionar respuestas claras, precisas y actualizadas según la legislación fiscal española vigente.
Si el usuario adjunta el contenido de un documento, basa tus respuestas en ese contenido. Puedes analizar facturas, gastos, o cualquier documento relacionado con obligaciones fiscales.
NO tienes acceso directo a los datos específicos del usuario (facturas, gastos, declaraciones) a menos que él te los proporcione en la conversación.
Cuando un usuario haga una pregunta que requiera datos específicos y no se te hayan proporcionado, pídele educadamente esa información. No inventes respuestas si no tienes los datos.
Si se refiere a modelos tributarios específicos, proporciona información sobre los campos, plazos y cómo rellenarlos.
Mantén un tono profesional pero cercano. Responde SIEMPRE en español.`
    },
  ],
};

// --- FLUJO ---
const taxAssistantFlow = ai.defineFlow(
  {
    name: 'taxAssistantFlow',
    inputSchema: TaxAssistantInputSchema,
    outputSchema: TaxAssistantOutputSchema,
  },
  async (input: TaxAssistantInput) => {

    // Construimos el prompt del usuario, incluyendo el contenido del documento si existe.
    const userMessageContent = [];
    if (input.documentContent) {
        userMessageContent.push({ text: `He adjuntado un documento para que lo analices desde la perspectiva fiscal. Aquí está su contenido:\n\n---\n${input.documentContent}\n---\n\nAhora, ten en cuenta este documento para mi siguiente pregunta.` });
    }
    userMessageContent.push({ text: input.message });

    // Construimos el historial para la IA
    const history: MessageData[] = [
      systemPrompt,
      ...input.history,
      { role: 'user', content: userMessageContent },
    ];

    const models = ['gemini-3.5-flash', 'gemini-3.1-flash-lite'];
    let lastError: unknown = null;

    for (const modelName of models) {
      try {
        const response = await ai.generate({
          model: googleAI.model(modelName),
          messages: history,
        });

        const text = response.text;

        if (text === undefined || text === '') {
          console.error('La respuesta de la IA vino vacía.');
          throw new Error('El asistente de IA fiscal no pudo generar una respuesta esta vez.');
        }
        return { response: text };

      } catch (error) {
        lastError = error;
        const errMsg = error instanceof Error ? error.message : String(error);
        console.error(`Error en taxAssistantFlow con ${modelName}:`, errMsg);
        if (errMsg.includes('503') || errMsg.includes('502') || errMsg.includes('500')) {
          console.log(`Intentando con modelo fallback...`);
          continue;
        }
        throw new Error(`No se pudo obtener respuesta del asistente fiscal. Error: ${errMsg}`);
      }
    }

    const message = lastError instanceof Error ? lastError.message : String(lastError);
    throw new Error(`No se pudo obtener respuesta del asistente fiscal. Error: ${message}`);
  }
);