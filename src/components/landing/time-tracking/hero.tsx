'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Calendar, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Image from 'next/image';

export function TimeTrackingHero() {
    return (
        <section className="relative overflow-hidden bg-white pt-20 pb-32 lg:pt-32 lg:pb-40">
            {/* Background Blobs */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-[600px] h-[600px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="container mx-auto px-4 relative z-10">
                <div className="flex flex-col lg:flex-row items-center gap-16 lg:gap-24">

                    {/* Text Content */}
                    <div className="flex-1 text-center lg:text-left">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-sm font-medium mb-6">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                </span>
                                Cumple 100% con la Ley de Control Horario
                            </div>

                            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight text-gray-900 mb-6 leading-[1.1]">
                                El Control Horario que tu equipo <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">amará usar</span>.
                            </h1>

                            <p className="text-xl text-gray-500 mb-8 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                                Olvida las hojas de excel. Automatiza fichajes, gestiona vacaciones y centraliza toda la documentación de tus empleados en una plataforma intuitiva y moderna.
                            </p>

                            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
                                <Button size="lg" className="h-14 px-8 text-lg rounded-full bg-black hover:bg-gray-800 text-white shadow-xl shadow-black/10 transition-all hover:-translate-y-1" asChild>
                                    <Link href="/seleccionar-plan">
                                        Empezar Gratis <ArrowRight className="ml-2 h-5 w-5" />
                                    </Link>
                                </Button>
                                <Button variant="outline" size="lg" className="h-14 px-8 text-lg rounded-full border-gray-200 hover:bg-gray-50 text-gray-700">
                                    Ver Demo
                                </Button>
                            </div>

                            <div className="mt-10 flex items-center justify-center lg:justify-start gap-6 text-sm text-gray-500 font-medium">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-green-500" /> Sin tarjetas de crédito
                                </div>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-green-500" /> Cancelación gratuita
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* Visual Content (Mockup) */}
                    <div className="flex-1 relative w-full max-w-lg lg:max-w-none">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.7, delay: 0.2 }}
                            className="relative"
                        >
                            {/* Main Card: Fichaje Timer */}
                            <div className="bg-white rounded-[2rem] shadow-2xl shadow-blue-900/10 border border-gray-100 p-8 relative z-20">
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">Hola, Diego 👋</h3>
                                        <p className="text-gray-500 text-sm">Jornada Intensiva (08:00 - 15:00)</p>
                                    </div>
                                    <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center">
                                        <img src="https://ui-avatars.com/api/?name=Diego+Gomez&background=0D8ABC&color=fff" className="h-10 w-10 rounded-full" alt="User" />
                                    </div>
                                </div>

                                <div className="flex flex-col items-center justify-center py-8">
                                    <div className="w-48 h-48 rounded-full border-8 border-blue-50 flex items-center justify-center relative">
                                        <div className="absolute inset-0 rounded-full border-8 border-blue-500 border-t-transparent animate-spin-slow" style={{ animationDuration: '3s' }}></div>
                                        <div className="text-center">
                                            <span className="block text-4xl font-bold text-gray-900">03:45</span>
                                            <span className="text-sm text-gray-500">Horas trabajadas</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-4 mt-8">
                                    <Button className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 py-6 text-lg rounded-xl">
                                        Pausar
                                    </Button>
                                    <Button className="flex-1 bg-black hover:bg-gray-800 text-white py-6 text-lg rounded-xl shadow-lg shadow-black/20">
                                        Salir
                                    </Button>
                                </div>

                                {/* Floating Element: Location */}
                                <div className="absolute -right-12 top-24 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 hidden md:flex items-center gap-3 animate-bounce-slow">
                                    <div className="bg-green-100 p-2 rounded-lg">
                                        <MapPin className="h-5 w-5 text-green-600" />
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500">Ubicación</div>
                                        <div className="font-semibold text-gray-900 text-sm">Madrid, HQ</div>
                                    </div>
                                </div>

                                {/* Floating Element: Absence Request */}
                                <div className="absolute -left-12 bottom-24 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 hidden md:flex items-center gap-3 animate-bounce-reverse-slow">
                                    <div className="bg-purple-100 p-2 rounded-lg">
                                        <Calendar className="h-5 w-5 text-purple-600" />
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500">Solicitud</div>
                                        <div className="font-semibold text-gray-900 text-sm">Vacaciones Aprobadas</div>
                                    </div>
                                </div>

                            </div>

                            {/* Background Decorative Circle */}
                            <div className="absolute inset-0 bg-blue-600 rounded-[2.5rem] rotate-6 opacity-5 z-10 scale-95 translate-y-4" />
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
}
