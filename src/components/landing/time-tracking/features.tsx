'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Users, CalendarDays, FileText, Check, ArrowRight, Smartphone, MapPin, Coffee, ShieldCheck } from 'lucide-react';
import Image from 'next/image';

const features = [
    {
        id: 'fichaje',
        label: 'Fichaje Inteligente',
        icon: Clock,
        title: 'Registro de jornada adaptable a tu realidad',
        description: 'Ya sea en la oficina, en teletrabajo o en movilidad. Ofrece a tus empleados la forma más sencilla de registrar su entrada y salida.',
        points: [
            { icon: Smartphone, text: 'App móvil con geolocalización para equipos desplazados' },
            { icon: MapPin, text: 'Restricción por IP para oficinas físicas' },
            { icon: Coffee, text: 'Gestión de pausas y descansos flexible' }
        ],
        image: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=2940&auto=format&fit=crop',
        color: 'blue'
    },
    {
        id: 'portal',
        label: 'Portal del Empleado',
        icon: Users,
        title: 'Autonomía total para tu equipo',
        description: 'Un espacio personal donde cada empleado puede gestionar su información, descargar documentos y comunicarse con la empresa sin correos eternos.',
        points: [
            { icon: FileText, text: 'Acceso a nóminas y certificados 24/7' },
            { icon: Check, text: 'Firma digital de documentos legales' },
            { icon: ShieldCheck, text: 'Cumplimiento RGPD garantizado' }
        ],
        image: 'https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=2940&auto=format&fit=crop',
        color: 'indigo'
    },
    {
        id: 'ausencias',
        label: 'Gestión de Ausencias',
        icon: CalendarDays,
        title: 'Adiós al caos de las vacaciones en Excel',
        description: 'Centraliza las solicitudes de vacaciones, bajas y permisos. Visualiza la disponibilidad del equipo en un calendario unificado y evita solapamientos.',
        points: [
            { icon: Check, text: 'Flujos de aprobación personalizables' },
            { icon: CalendarDays, text: 'Control de saldo de días disponibles en tiempo real' },
            { icon: FileText, text: 'Adjuntado de bajas médicas y justificantes' }
        ],
        image: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2936&auto=format&fit=crop',
        color: 'purple'
    }
];

export function TimeTrackingFeatures() {
    const [activeTab, setActiveTab] = useState('fichaje');

    const activeFeature = features.find(f => f.id === activeTab) || features[0];

    return (
        <section className="py-24 bg-gray-50 relative overflow-hidden">
            <div className="container mx-auto px-4 relative z-10">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">Todo lo que RRHH necesita, en un solo lugar</h2>
                    <p className="text-xl text-gray-500">Simplifica la gestión de personal y centraliza toda la información en una plataforma segura y fácil de usar.</p>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap justify-center gap-4 mb-12">
                    {features.map((feature) => (
                        <button
                            key={feature.id}
                            onClick={() => setActiveTab(feature.id)}
                            className={`flex items-center gap-3 px-6 py-4 rounded-2xl transition-all duration-300 border ${activeTab === feature.id
                                    ? 'bg-white shadow-xl shadow-gray-200/50 border-gray-100 scale-105 text-gray-900'
                                    : 'bg-white/50 border-transparent hover:bg-white hover:border-gray-200 text-gray-500'
                                }`}
                        >
                            <div className={`p-2 rounded-lg ${activeTab === feature.id ? `bg-${feature.color}-50 text-${feature.color}-600` : 'bg-gray-100 text-gray-400'}`}>
                                <feature.icon className="h-5 w-5" />
                            </div>
                            <span className="font-semibold text-lg">{feature.label}</span>
                        </button>
                    ))}
                </div>

                {/* Feature Content */}
                <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-xl shadow-gray-200/50 border border-gray-100">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                            className="grid lg:grid-cols-2 gap-12 items-center"
                        >
                            <div className="space-y-8">
                                <div>
                                    <div className={`inline-block px-4 py-1.5 rounded-full bg-${activeFeature.color}-50 text-${activeFeature.color}-700 font-medium text-sm mb-6 uppercase tracking-wider`}>
                                        {activeFeature.label}
                                    </div>
                                    <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{activeFeature.title}</h3>
                                    <p className="text-lg text-gray-600 leading-relaxed">{activeFeature.description}</p>
                                </div>

                                <div className="space-y-4">
                                    {activeFeature.points.map((point, idx) => (
                                        <div key={idx} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
                                            <div className={`h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-sm text-${activeFeature.color}-600`}>
                                                <point.icon className="h-5 w-5" />
                                            </div>
                                            <span className="font-medium text-gray-900">{point.text}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-4">
                                    <button className={`flex items-center font-semibold text-${activeFeature.color}-600 hover:text-${activeFeature.color}-700 transition-colors`}>
                                        Saber más sobre {activeFeature.label} <ArrowRight className="ml-2 h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl shadow-gray-200 group">
                                <div className={`absolute inset-0 bg-${activeFeature.color}-600/10 mix-blend-overlay z-10`} />
                                <Image
                                    src={activeFeature.image}
                                    alt={activeFeature.title}
                                    fill
                                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                                />

                                {/* Floating UI Elements based on feature */}
                                {activeTab === 'fichaje' && (
                                    <div className="absolute bottom-6 left-6 right-6 bg-white/90 backdrop-blur-md p-4 rounded-xl z-20 border border-white/20 shadow-lg">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                                                <span className="text-sm font-medium text-gray-900">Jornada en curso</span>
                                            </div>
                                            <span className="text-sm font-mono text-gray-500">07:42:31</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </section>
    );
}
