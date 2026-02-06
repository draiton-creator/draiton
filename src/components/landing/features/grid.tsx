'use client';

import {
    FileText,
    Calculator,
    Users,
    KanbanSquare,
    Box,
    FolderOpen,
    ArrowUpRight,
    PieChart,
    Wallet,
    ShieldCheck,
    Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';

const features = [
    {
        title: 'Facturación Inteligente',
        description: 'Crea facturas, presupuestos y proformas en segundos. La IA detecta conceptos recurrentes y automatiza tus envíos.',
        icon: FileText,
        color: 'blue',
        size: 'large', // 2x2
        image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=2936&auto=format&fit=crop',
        ai: true
    },
    {
        title: 'Veri*factu & Hacienda',
        description: 'Cumple automáticamente con la Ley Antifraude y la Ley Crea y Crece. Envío inmediato de registros a la AEAT sin que tengas que hacer nada.',
        icon: ShieldCheck,
        color: 'emerald',
        size: 'tall', // 1x2,
        badge: 'Obligatorio 2025'
    },
    {
        title: 'CRM con IA',
        description: 'No solo guarda contactos. Nuestra IA analiza tus emails para sugerirte cuándo y cómo cerrar una venta.',
        icon: Users,
        color: 'purple',
        size: 'small', // 1x1
        ai: true
    },
    {
        title: 'Proyectos',
        description: 'Gestión Kanban y diagrama de Gantt integrados con facturación.',
        icon: KanbanSquare,
        color: 'orange',
        size: 'small', // 1x1
    },
    {
        title: 'Tesorería Predictiva',
        description: 'Conecta tus bancos y prevé tu flujo de caja a 30, 60 y 90 días vista gracias al aprendizaje automático.',
        icon: Wallet,
        color: 'indigo',
        size: 'wide', // 2x1
        ai: true
    },
    {
        title: 'Documentos Cloud',
        description: 'Almacenamiento ilimitado y firma digital legal. Extrae datos de PDFs con OCR inteligente.',
        icon: FolderOpen,
        color: 'gray',
        size: 'small',
        ai: true
    },
    {
        title: 'Inventario',
        description: 'Control de stock multialmacén con avisos de rotura.',
        icon: Box,
        color: 'rose',
        size: 'small'
    }
];

export function FeaturesGrid() {
    return (
        <section className="py-24 bg-gray-50">
            <div className="container mx-auto px-4">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-medium mb-6">
                        <ShieldCheck className="h-4 w-4" /> Adaptado a la Ley Antifraude y Crea y Crece
                    </div>
                    <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">Un sistema operativo completo</h2>
                    <p className="text-xl text-gray-500">No necesitas 10 suscripciones diferentes. Draiton tiene todo lo que necesitas para operar tu negocio de principio a fin, potenciado por Inteligencia Artificial.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 auto-rows-[280px] gap-6">
                    {features.map((feature, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.1 }}
                            className={`group relative overflow-hidden rounded-[2rem] bg-white border border-gray-100 shadow-xl shadow-gray-200/50 p-8 flex flex-col justify-between hover:shadow-2xl hover:shadow-blue-900/5 transition-all duration-500 hover:-translate-y-1
                    ${feature.size === 'large' ? 'md:col-span-2 md:row-span-2' : ''}
                    ${feature.size === 'tall' ? 'md:col-span-1 md:row-span-2' : ''}
                    ${feature.size === 'wide' ? 'md:col-span-2' : ''}
                 `}
                        >
                            {/* Background Gradient Hover */}
                            <div className={`absolute inset-0 bg-gradient-to-br from-${feature.color}-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

                            {/* Content */}
                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-6">
                                    <div className={`h-12 w-12 rounded-2xl bg-${feature.color}-50 flex items-center justify-center text-${feature.color}-600 group-hover:scale-110 transition-transform duration-500`}>
                                        <feature.icon className="h-6 w-6" />
                                    </div>
                                    {feature.ai && (
                                        <div className="bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-sm">
                                            <Sparkles className="h-3 w-3" /> IA
                                        </div>
                                    )}
                                    {feature.badge && (
                                        <div className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-1 rounded-full shadow-sm border border-red-200">
                                            {feature.badge}
                                        </div>
                                    )}
                                </div>

                                <h3 className="text-2xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                                <p className="text-gray-500 group-hover:text-gray-600 transition-colors leading-relaxed">{feature.description}</p>
                            </div>

                            {/* Visual Elements for Large Cards */}
                            {feature.size === 'large' && (
                                <div className="absolute right-0 bottom-0 w-3/4 h-3/4 translate-x-12 translate-y-12 rounded-tl-[2rem] overflow-hidden shadow-2xl border border-gray-100 group-hover:translate-x-8 group-hover:translate-y-8 transition-transform duration-500">
                                    <img src={feature.image} alt={feature.title} className="w-full h-full object-cover" />
                                    {/* AI Overlay Mockup */}
                                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md p-3 rounded-xl shadow-lg border border-white/50 text-xs font-medium text-gray-600 flex items-center gap-2">
                                        <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                                        Factura recurrente generada
                                    </div>
                                </div>
                            )}

                            {/* Arrow Icon */}
                            <div className="absolute top-8 right-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -translate-x-2 group-hover:translate-x-0">
                                <ArrowUpRight className="h-6 w-6 text-gray-400" />
                            </div>

                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
