'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Zap, Layers, Globe } from 'lucide-react';
import { motion } from 'framer-motion';

export function FeaturesHero() {
    return (
        <section className="relative overflow-hidden bg-white pt-20 pb-20 lg:pt-32 lg:pb-32">
            {/* Background Elements */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl pointer-events-none">
                <div className="absolute top-20 left-10 w-72 h-72 bg-purple-300/20 rounded-full blur-[100px]" />
                <div className="absolute top-40 right-10 w-96 h-96 bg-blue-300/20 rounded-full blur-[100px]" />
            </div>

            <div className="container mx-auto px-4 relative z-10 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-sm font-medium mb-8 shadow-sm">
                        <span className="flex h-2 w-2 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        La plataforma impulsada por IA para tu negocio
                    </div>

                    <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-gray-900 mb-8 max-w-5xl mx-auto leading-[1.1]">
                        Gestiona cada aspecto de tu empresa <br className="hidden md:block" />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600">
                            con Inteligencia Artificial
                        </span>
                    </h1>

                    <p className="text-xl text-gray-500 mb-10 max-w-3xl mx-auto leading-relaxed">
                        Facturación, contabilidad, RRHH y Marketing en una sola plataforma. Draiton usa IA para automatizarlo todo: desde redactar posts para redes hasta presentar tus impuestos con Veri*factu.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
                        <Button size="lg" className="h-14 px-8 text-lg rounded-full bg-black hover:bg-gray-800 text-white shadow-xl shadow-black/10 transition-all hover:-translate-y-1" asChild>
                            <Link href="/seleccionar-plan">
                                Empezar Gratis <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                        </Button>
                        <Button variant="outline" size="lg" className="h-14 px-8 text-lg rounded-full border-gray-200 hover:bg-gray-50 text-gray-700">
                            Ver Demo Interactiva
                        </Button>
                    </div>

                    {/* Floating Icons/Badges */}
                    <div className="relative max-w-5xl mx-auto h-[400px] md:h-[500px]">
                        {/* Main Dashboard Preview (Abstract) */}
                        <motion.div
                            initial={{ opacity: 0, y: 40 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                            className="absolute inset-x-0 top-0 bottom-0 bg-gradient-to-b from-gray-100 to-white border border-gray-200 rounded-t-3xl shadow-2xl overflow-hidden"
                        >
                            <div className="absolute top-0 inset-x-0 h-12 bg-white border-b border-gray-100 flex items-center px-4 gap-2">
                                <div className="h-3 w-3 rounded-full bg-red-400"></div>
                                <div className="h-3 w-3 rounded-full bg-yellow-400"></div>
                                <div className="h-3 w-3 rounded-full bg-green-400"></div>
                            </div>
                            <div className="p-8 mt-12 grid grid-cols-12 gap-6 h-full opacity-60">
                                <div className="col-span-3 bg-white rounded-xl shadow-sm h-full"></div>
                                <div className="col-span-9 space-y-6">
                                    <div className="flex gap-6 h-1/3">
                                        <div className="flex-1 bg-white rounded-xl shadow-sm"></div>
                                        <div className="flex-1 bg-white rounded-xl shadow-sm"></div>
                                        <div className="flex-1 bg-white rounded-xl shadow-sm"></div>
                                    </div>
                                    <div className="h-2/3 bg-white rounded-xl shadow-sm"></div>
                                </div>
                            </div>

                            {/* Overlay Gradient */}
                            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/50 to-transparent z-10"></div>
                        </motion.div>

                        {/* Floating Feature cards */}
                        <motion.div
                            initial={{ opacity: 0, x: -50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6, delay: 0.4 }}
                            className="absolute left-4 md:-left-12 top-20 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-4 z-20 animate-bounce-slow"
                        >
                            <div className="bg-blue-100 p-3 rounded-xl">
                                <Zap className="h-6 w-6 text-blue-600" />
                            </div>
                            <div className="text-left">
                                <div className="font-bold text-gray-900">Automatización IA</div>
                                <div className="text-sm text-gray-500">Ahorra 20h/semana</div>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6, delay: 0.5 }}
                            className="absolute right-4 md:-right-12 top-40 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-4 z-20 animate-bounce-reverse-slow"
                        >
                            <div className="bg-purple-100 p-3 rounded-xl">
                                <Layers className="h-6 w-6 text-purple-600" />
                            </div>
                            <div className="text-left">
                                <div className="font-bold text-gray-900">10+ Módulos</div>
                                <div className="text-sm text-gray-500">Todo integrado</div>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 50 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.6 }}
                            className="absolute left-1/2 -translate-x-1/2 bottom-20 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-4 z-20"
                        >
                            <div className="bg-green-100 p-3 rounded-xl">
                                <Globe className="h-6 w-6 text-green-600" />
                            </div>
                            <div className="text-left">
                                <div className="font-bold text-gray-900">Desde cualquier lugar</div>
                                <div className="text-sm text-gray-500">Acceso nube 100%</div>
                            </div>
                        </motion.div>

                    </div>

                </motion.div>
            </div>
        </section>
    );
}
