'use client';

import { Sparkles, Mail, Rss, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const features = [
    {
        icon: <Sparkles className="h-8 w-8" />,
        title: "Generación de Contenido con IA",
        description: "¿Atascado sin ideas? Describe tu objetivo y la IA creará textos persuasivos para tus correos y publicaciones.",
        link: "/dashboard/asistente-ia/redactar-contenido"
    },
    {
        icon: <Mail className="h-8 w-8" />,
        title: "Campañas de Email Automatizadas",
        description: "Crea, programa y envía campañas de email marketing. Analiza las tasas de apertura y clics para optimizar tus resultados.",
        link: "/dashboard/asistente-ia/crear-campana"
    },
    {
        icon: <Rss className="h-8 w-8" />,
        title: "Gestión de Redes Sociales",
        description: "Conecta tus perfiles, programa publicaciones con antelación y mantén una presencia activa sin salir de la aplicación.",
        link: "/dashboard/asistente-ia/programar-publicacion"
    }
];

export function MarketingFeatures() {
  return (
    <div className="relative flex flex-col min-h-screen w-full bg-slate-950 text-white overflow-hidden">
      {/* Animated Aurora Background */}
      <div className="aurora-bg animate-aurora" />

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 py-20">
        
        {/* Encabezado Principal */}
        <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl/tight bg-clip-text text-transparent bg-gradient-to-b from-white to-neutral-300">
                Tu Estratega de Marketing Digital, Potenciado por IA
            </h1>
            <p className="mt-6 max-w-2xl mx-auto text-lg text-neutral-300">
                Crea contenido atractivo, automatiza tus campañas de correo y gestiona tus redes sociales desde un único lugar. Draiton es tu copiloto para el crecimiento.
            </p>
        </div>

        {/* Tarjetas de Funcionalidades con Efecto Glassmorphism */}
        <div className="mt-20 w-full max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {features.map((feature, index) => (
                    <div key={index} className="group bg-white/5 rounded-2xl border border-white/10 backdrop-blur-lg transition-all duration-300 ease-in-out overflow-hidden hover:-translate-y-2 hover:shadow-2xl hover:shadow-black/20 hover:border-white/20">
                        <div className="p-8">
                            <div className="text-white w-12 h-12 flex items-center justify-center rounded-xl mb-6 bg-gradient-to-br from-blue-500 to-purple-600">
                                {feature.icon}
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-3">{feature.title}</h3>
                            <p className="text-neutral-300 mb-6">{feature.description}</p>
                            <Button asChild variant="outline" className="bg-transparent text-white border-white/20 group-hover:bg-white group-hover:text-black transition-colors">
                                <Link href={feature.link}>
                                    Empezar ahora <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </main>

      {/* Llamada a la Acción Final */}
      <footer className="relative z-10 py-20 text-center">
            <div className="px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-neutral-300">Convierte Ideas en Resultados</h2>
                    <p className="mt-4 max-w-xl mx-auto text-lg text-neutral-300">
                        Deja que la IA se encargue del trabajo pesado y enfócate en la estrategia. Empieza a crear campañas más efectivas hoy mismo.
                    </p>
                    <div className="mt-8">
                        <Button size="lg" asChild className="bg-white text-black hover:bg-neutral-200">
                            <Link href="/seleccionar-plan">
                                Ver Planes <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </footer>
    </div>
  );
}