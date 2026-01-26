import { NextRequest } from 'next/server'; 
import { generateBusinessIdeasAction } from '../../../dashboard/herramientas-ia/oportunidades/actions'; 
 
export async function POST(request: NextRequest) { 
  try { 
    const body = await request.json(); 
    const { sector, skills, interests } = body; 
 
    const result = await generateBusinessIdeasAction({ 
      sector, 
      skills, 
      interests 
    }); 
 
    return new Response(JSON.stringify(result), { 
      status: 200, 
      headers: { 
        'Content-Type': 'application/json', 
      }, 
    }); 
  } catch (error) { 
    console.error('Error generating business ideas:', error); 
    return new Response( 
      JSON.stringify({ ideas: null, error: 'Error interno del servidor' }), 
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json', 
        }, 
      } 
    ); 
  } 
} 
