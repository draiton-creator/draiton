'use client';

import { Users, Clock, CalendarDays, FileBadge, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Image from 'next/image';

export function FeaturesHRSection() {
    return (
        <section className="py-24 bg-white overflow-hidden">
            <div className="container mx-auto px-4">

                <div className="flex flex-col lg:flex-row items-center gap-16 lg:gap-24">

                    {/* Visual */}
                    <div className="flex-1 relative w-full">
                        <div className="relative aspect-square max-w-xl mx-auto lg:mx-0">
                            {/* Background blob */}
                            <div className="absolute inset-0 bg-blue-100 rounded-full blur-3xl opacity-50 transform scale-90" />

                            {/* Main UI Card */}
                            <motion.div
                                initial={{ opacity: 0, x: -50 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.7 }}
                                className="relative z-10 bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 overflow-hidden h-full flex flex-col"
                            >
                                <div className="bg-gray-50 border-b border-gray-100 p-6 flex justify-between items-center">
                                    <div className="flex items-center gap-4">
                                        <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">DG</div>
                                        <div>
                                            <div className="font-bold text-gray-900">Diego Gómez</div>
                                            <div className="text-sm text-gray-500">Desarrollador Senior</div>
                                        </div>
                                    </div>
                                    <div className="text-green-600 bg-green-50 px-3 py-1 rounded-full text-xs font-bold border border-green-100">Activo ahora</div>
                                </div>

                                <div className="p-8 space-y-8 flex-1">
                                    {/* Stats */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-50">
                                            <div className="text-blue-600 mb-2"><Clock className="h-5 w-5" /></div>
                                            <div className="text-2xl font-bold text-gray-900">38.5h</div>
                                            <div className="text-xs text-gray-500">Esta semana</div>
                                        </div>
                                        <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-50">
                                            <div className="text-purple-600 mb-2"><CalendarDays className="h-5 w-5" /></div>
                                            <div className="text-2xl font-bold text-gray-900">22 días</div>
                                            <div className="text-xs text-gray-500">Vacaciones restantes</div>
                                        </div>
                                    </div>

                                    {/* Payroll Preview */}
                                    <div className="border border-gray-100 rounded-2xl p-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer">
                                        <div className="flex items-center gap-4">
                                            <div className="bg-red-50 p-3 rounded-xl text-red-600">
                                                <FileBadge className="h-6 w-6" />
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-900">Nómina Enero 2024</div>
                                                <div className="text-xs text-gray-500">PDF • 1.2 MB</div>
                                            </div>
                                        </div>
                                        <div className="text-blue-600 font-medium text-sm">Descargar</div>
                                    </div>
                                </div>
                            </motion.div>

                            {/* Floating Element */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{ delay: 0.3 }}
                                className="absolute -right-8 bottom-12 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 z-20 flex items-center gap-3 animate-bounce-slow"
                            >
                                <div className="bg-green-100 p-2 rounded-lg text-green-600"><CheckCircle2 className="h-5 w-5" /></div>
                                <div>
                                    <div className="text-xs text-gray-500">Solicitud</div>
                                    <div className="font-bold text-gray-900 text-sm">Vacaciones Aprobadas</div>
                                </div>
                            </motion.div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 space-y-8">
                        <div>
                            <div className="inline-block px-4 py-1.5 rounded-full bg-blue-50 text-blue-700 font-medium text-sm mb-6 uppercase tracking-wider">
                                Suite de RRHH
                            </div>
                            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6">Gestiona talento, <br />no papeles.</h2>
                            <p className="text-lg text-gray-600 leading-relaxed">
                                Desde el fichaje diario hasta la distribución de nóminas. Draiton centraliza toda la relación con tus empleados en un portal seguro que cumple con la normativa laboral.
                            </p>
                        </div>

                        <div className="space-y-6">
                            <div className="flex gap-4">
                                <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                                    <Clock className="h-6 w-6" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">Control Horario</h3>
                                    <p className="text-gray-600">Fichaje digital multidispositivo con geolocalización. Registro automático de pausas y horas extra.</p>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <div className="h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                                    <CalendarDays className="h-6 w-6" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">Gestor de Ausencias</h3>
                                    <p className="text-gray-600">Calendario de equipo visual. Aprueba o rechaza solicitudes de vacaciones y bajas en un clic.</p>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                                    <Users className="h-6 w-6" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">Portal del Empleado</h3>
                                    <p className="text-gray-600">Cada empleado tiene su app para gestionar sus datos, firmar documentos y descargar nóminas.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
