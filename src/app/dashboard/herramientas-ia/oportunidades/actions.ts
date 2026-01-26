'use server';

import { generateBusinessIdeas, GenerateBusinessIdeasOutput } from '@/ai/flows/generate-business-ideas';

export interface Idea {
  title: string;
  description: string;
  targetAudience: string;
  firstSteps: string;
}

export interface GenerateBusinessIdeasInput {
  sector: string;
  skills: string;
  interests: string;
}

export async function generateBusinessIdeasAction(input: GenerateBusinessIdeasInput): Promise<{ ideas: Idea[] | null; error: string | null }> {
  try {
    const result = await generateBusinessIdeas({ 
      companyData: `Sector: ${input.sector}
Habilidades: ${input.skills}
Intereses: ${input.interests}`
    });
    
    // Transformar el resultado a la interfaz esperada
    const ideas: Idea[] = result.ideas?.map((idea: any) => ({
      title: idea.title || '',
      description: idea.description || '',
      targetAudience: idea.targetAudience || '',
      firstSteps: idea.firstSteps || ''
    })) || [];

    return { ideas, error: null };
  } catch (e: any) {
    console.error(e);
    return { ideas: null, error: `Error de la IA: ${e.message}` };
  }
}