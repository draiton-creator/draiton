'use server';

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
  // Simulación de la función del servidor para evitar problemas de compilación
  // En producción, esta función llamaría a la IA para generar ideas

  try {
    // Simular respuesta con datos de ejemplo
    const mockIdeas: Idea[] = [
      {
        title: "Plataforma de Consultoría Online",
        description: "Servicio de consultoría personalizada para pequeñas empresas en áreas como marketing digital, finanzas y operaciones.",
        targetAudience: "Pequeñas empresas que necesitan asesoramiento experto sin contratar personal interno.",
        firstSteps: "Desarrollar sitio web, crear perfiles en redes sociales profesionales, establecer asociaciones con expertos."
      },
      {
        title: "App de Gestión de Tareas para Freelancers",
        description: "Aplicación móvil que combina gestión de tiempo, facturación y seguimiento de proyectos para trabajadores independientes.",
        targetAudience: "Freelancers y autónomos que necesitan organizar su trabajo y clientes.",
        firstSteps: "Realizar encuestas a freelancers, desarrollar MVP, probar con grupo reducido de usuarios."
      }
    ];

    return { ideas: mockIdeas, error: null };
  } catch (e: any) {
    console.error(e);
    return { ideas: null, error: `Error simulado: ${e.message}` };
  }
}