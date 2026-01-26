
'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lightbulb, BarChart, Globe, Bot, ArrowRight, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const iconMap = {
  lightbulb: Lightbulb,
  barchart: BarChart,
  globe: Globe,
  bot: Bot,
};

const toolCategories = [
  {
    icon: 'lightbulb',
    title: 'Oportunidades de Negocio',
    description: 'Genera ideas, encuentra ayudas y descubre nuevos clientes potenciales con el poder de la IA.',
    href: '/dashboard/herramientas-ia/oportunidades',
    bgColor: 'bg-blue-500/10',
    textColor: 'text-blue-500',
    borderColor: 'border-blue-500/20'
  },
  {
    icon: 'barchart',
    title: 'Marketing y Redes Sociales',
    description: 'Crea campañas de email, gestiona tus redes sociales y automatiza tu estrategia de marketing.',
    href: '/dashboard/herramientas-ia/marketing',
    bgColor: 'bg-purple-500/10',
    textColor: 'text-purple-500',
    borderColor: 'border-purple-500/20'
  },
  {
    icon: 'globe',
    title: 'Gestión Web IA',
    description: 'Crea, mejora y gestiona tu presencia online. Analiza el SEO y optimiza el contenido de tu web.',
    href: '/dashboard/herramientas-ia/web',
    bgColor: 'bg-emerald-500/10',
    textColor: 'text-emerald-500',
    borderColor: 'border-emerald-500/20'
  },
  {
    icon: 'bot',
    title: 'Asistente Fiscal y de Datos',
    description: 'Tu experto personal para consultas fiscales, análisis de datos y automatización de tareas contables.',
    href: '/dashboard/asistente-ia',
    bgColor: 'bg-amber-500/10',
    textColor: 'text-amber-500',
    borderColor: 'border-amber-500/20'
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 100
    }
  }
};

export default function HerramientasIAHubPage() {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-12"
    >
      <motion.header variants={itemVariants} className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tighter text-gray-900 dark:text-white">
          Centro de Comando IA
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Bienvenido al futuro de la gestión empresarial. Selecciona una categoría para empezar a optimizar, innovar y crecer.
        </p>
      </motion.header>

      <motion.div 
        variants={containerVariants}
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-8"
      >
        {toolCategories.map((category) => {
          const IconComponent = iconMap[category.icon as keyof typeof iconMap];
          return (
            <motion.div key={category.title} variants={itemVariants}>
              <Link href={category.href} passHref>
                <div className={cn(
                  'group relative h-full flex flex-col justify-between p-8 rounded-3xl border-2 transition-all duration-300 ease-in-out overflow-hidden',
                  'hover:shadow-2xl hover:scale-[1.02]',
                  category.bgColor,
                  category.borderColor,
                  `hover:border-${category.textColor.replace('text-', '')}`
                )}>
                    <div className="space-y-4 z-10">
                      <div className={cn("p-3 rounded-xl inline-block", category.bgColor.replace('10', '20'))}>
                          {IconComponent && <IconComponent className={cn("h-7 w-7", category.textColor)} />}
                      </div>
                      <h3 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{category.title}</h3>
                      <p className="text-base text-muted-foreground">{category.description}</p>
                    </div>
                    <div className="mt-6 z-10">
                      <div className={cn(
                          "inline-flex items-center gap-2 text-sm font-bold",
                          category.textColor
                      )}>
                          <span>Empezar ahora</span>
                          <ArrowRight className="h-4 w-4 transform transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                    <div className={cn("absolute -bottom-10 -right-10 opacity-10 group-hover:opacity-20 transition-opacity duration-300", category.textColor)}>
                        <Zap size={128} strokeWidth={1.5} />
                    </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.div variants={itemVariants}>
        <div className="bg-white dark:bg-gray-800/50 p-8 rounded-3xl border border-gray-200 dark:border-gray-800 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-3">
                <h4 className="text-xl font-bold text-gray-900 dark:text-white">¿Necesitas ayuda para empezar?</h4>
                <p className="text-muted-foreground max-w-lg">Nuestro asistente inteligente puede guiarte sobre qué herramienta usar según tus objetivos. Pruébalo ahora.</p>
            </div>
            <Button size="lg" className="rounded-xl" asChild>
                <Link href="/dashboard/asistente-ia">
                    Preguntar al Asistente
                    <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </div>
      </motion.div>

    </motion.div>
  );
}
