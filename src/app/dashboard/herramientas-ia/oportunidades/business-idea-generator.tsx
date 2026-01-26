'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Loader2, Lightbulb, UserCheck, Milestone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Idea {
  title: string;
  description: string;
  targetAudience: string;
  firstSteps: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
  },
};

export function BusinessIdeaGenerator() {
  const [sector, setSector] = useState('');
  const [skills, setSkills] = useState('');
  const [interests, setInterests] = useState('');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sector && !skills && !interests) {
        toast({
            variant: "destructive",
            title: "Faltan datos",
            description: "Por favor, introduce al menos un sector, habilidad o interés.",
        });
        return;
    }

    setIsLoading(true);
    
    // Simular respuesta de la API con datos de ejemplo
    setTimeout(() => {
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
      setIdeas(mockIdeas);
      setIsLoading(false);
    }, 2000);
  };

  return (
    <div className="space-y-8">
        <Card className="bg-white dark:bg-gray-800/50 border-none shadow-xl rounded-[32px] overflow-hidden">
            <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">Describe tus Puntos Fuertes</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <label htmlFor="sector" className="text-sm font-semibold text-gray-600 dark:text-gray-300">Sector o Industria</label>
                            <Input id="sector" placeholder="Ej: Tecnología, hostelería, salud..." value={sector} onChange={e => setSector(e.target.value)} className="h-12 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="skills" className="text-sm font-semibold text-gray-600 dark:text-gray-300">Habilidades Clave</label>
                            <Input id="skills" placeholder="Ej: Desarrollo web, marketing digital, cocina..." value={skills} onChange={e => setSkills(e.target.value)} className="h-12 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="interests" className="text-sm font-semibold text-gray-600 dark:text-gray-300">Intereses y Pasiones</label>
                            <Input id="interests" placeholder="Ej: Viajar, sostenibilidad, videojuegos..." value={interests} onChange={e => setInterests(e.target.value)} className="h-12 rounded-xl" />
                        </div>
                    </div>
                     <div className="flex justify-end">
                        <Button type="submit" size="lg" className="rounded-xl font-bold gap-2 h-12 px-8 shadow-lg shadow-primary/20" disabled={isLoading}>
                           {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
                           Generar Ideas
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>

        <AnimatePresence>
            {isLoading && (
                 <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center text-center p-12 space-y-4"
                >
                    <Loader2 className="h-12 w-12 text-primary animate-spin" />
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">Forjando nuevas ideas...</h3>
                    <p className="text-muted-foreground max-w-md">Nuestra IA está analizando tus datos para encontrar las mejores oportunidades de negocio. Esto puede tardar unos segundos.</p>
                </motion.div>
            )}
        </AnimatePresence>

        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8"
        >
            <AnimatePresence>
                {ideas.map((idea, index) => (
                    <motion.div key={index} variants={itemVariants} exit={{ opacity: 0, scale: 0.9 }}>
                        <Card className="h-full bg-white dark:bg-gray-800/50 border-none shadow-lg hover:shadow-2xl hover:shadow-primary/10 rounded-[32px] transition-all duration-300 transform hover:-translate-y-1">
                            <CardHeader className="p-8">
                                <div className="flex items-center gap-4 mb-4">
                                     <div className="p-3 bg-primary/10 rounded-xl">
                                        <Lightbulb className="h-6 w-6 text-primary" />
                                    </div>
                                    <CardTitle className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{idea.title}</CardTitle>
                                </div>
                                <p className="text-sm text-muted-foreground">{idea.description}</p>
                            </CardHeader>
                            <CardContent className="p-8 pt-0 space-y-6">
                                <div className="space-y-3">
                                    <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                        <UserCheck className="h-4 w-4 text-emerald-500" />
                                        Público Objetivo
                                    </h4>
                                    <p className="text-sm text-muted-foreground">{idea.targetAudience}</p>
                                </div>
                                 <div className="space-y-3">
                                    <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                        <Milestone className="h-4 w-4 text-purple-500" />
                                        Primeros Pasos
                                    </h4>
                                    <p className="text-sm text-muted-foreground">{idea.firstSteps}</p>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </AnimatePresence>
        </motion.div>

    </div>
  );
}