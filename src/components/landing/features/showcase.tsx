'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Calculator, BarChart3, Bell, Check, Send } from 'lucide-react';

const showcases = [
    {
        id: 'invoicing',
        label: 'Facturación Inteligente',
        icon: FileText,
        color: 'blue',
        content: {
            title: 'Crea, envía y cobra. Así de fácil.',
            description: 'El motor de facturación más potente del mercado. Crea facturas recurrentes, rectificativas y presupuestos que se convierten en facturas con un clic.',
            features: ['Personalización total de plantillas', 'Facturación recurrente automática', 'Gestión de divisas y multi-idioma', 'Recordatorios de pago automáticos'],
            visual: (
                <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 h-full flex flex-col">
                    <div className="flex justify-between items-start border-b border-gray-100 pb-6 mb-6">
                        <div className="space-y-2">
                            <div className="h-8 w-32 bg-gray-900 rounded-lg"></div>
                            <div className="h-4 w-48 bg-gray-100 rounded"></div>
                        </div>
                        <div className="text-right">
                            <div className="text-3xl font-bold text-gray-900">1.250,00€</div>
                            <div className="text-green-600 font-medium text-sm bg-green-50 px-2 py-1 rounded inline-block mt-1">Pendiente de pago</div>
                        </div>
                    </div>
                    <div className="space-y-4 flex-1">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex justify-between items-center py-2">
                                <div className="h-4 w-1/2 bg-gray-100 rounded"></div>
                                <div className="h-4 w-20 bg-gray-100 rounded"></div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-6 pt-6 border-t border-gray-100 flex gap-4">
                        <button className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2">
                            <Send className="h-4 w-4" /> Enviar ahora
                        </button>
                    </div>
                </div>
            )
        }
    },
    {
        id: 'taxes',
        label: 'Impuestos Automáticos',
        icon: Calculator,
        color: 'emerald',
        content: {
            title: 'Tus modelos tributarios, listos',
            description: 'Draiton rellena automáticamente los modelos 303, 111, 115 y más a partir de tu facturación. Sin errores manuales y siempre al día con Hacienda.',
            features: ['Cálculo de IVA e IRPF en tiempo real', 'Generación de ficheros para la AEAT', 'Avisos de fechas de presentación', 'Libros registro oficiales'],
            visual: (
                <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 h-full">
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                            <div className="text-emerald-800 text-sm font-medium mb-1">IVA a pagar (Trimestre actual)</div>
                            <div className="text-2xl font-bold text-emerald-600">4.250€</div>
                        </div>
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                            <div className="text-blue-800 text-sm font-medium mb-1">IRPF retenido</div>
                            <div className="text-2xl font-bold text-blue-600">850€</div>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 bg-white rounded shadow-sm flex items-center justify-center font-bold text-gray-700">303</div>
                                <span className="font-medium text-gray-900">Autoliquidación IVA</span>
                            </div>
                            <span className="text-green-600 text-sm font-medium flex items-center gap-1"><Check className="h-3 w-3" /> Completo</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 bg-white rounded shadow-sm flex items-center justify-center font-bold text-gray-700">111</div>
                                <span className="font-medium text-gray-900">Retenciones IRPF</span>
                            </div>
                            <span className="text-green-600 text-sm font-medium flex items-center gap-1"><Check className="h-3 w-3" /> Completo</span>
                        </div>
                    </div>
                </div>
            )
        }
    },
    {
        id: 'crm',
        label: 'CRM & Ventas',
        icon: BarChart3,
        color: 'purple',
        content: {
            title: 'Convierte oportunidades en clientes',
            description: 'Un CRM integrado directamente con tu facturación. Gestiona tu pipeline, envía presupuestos y haz seguimiento de cada interacción comercial.',
            features: ['Vista Kanban de oportunidades', 'Historial completo de clientes', 'Presupuestos a facturas en 1 clic', 'Segmentación avanzada'],
            visual: (
                <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 h-full flex gap-4 overflow-hidden">
                    {/* Kanban Columns */}
                    <div className="w-1/3 bg-gray-50 rounded-xl p-3 space-y-3">
                        <div className="text-xs font-bold text-gray-500 uppercase">Nuevo Lead</div>
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100">
                            <div className="h-2 w-12 bg-purple-100 rounded mb-2"></div>
                            <div className="h-3 w-3/4 bg-gray-200 rounded mb-1"></div>
                            <div className="h-3 w-1/2 bg-gray-100 rounded"></div>
                        </div>
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 opacity-60">
                            <div className="h-3 w-3/4 bg-gray-200 rounded mb-1"></div>
                        </div>
                    </div>
                    <div className="w-1/3 bg-gray-50 rounded-xl p-3 space-y-3">
                        <div className="text-xs font-bold text-gray-500 uppercase">Negociación</div>
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 border-l-4 border-l-purple-500">
                            <div className="h-2 w-12 bg-orange-100 rounded mb-2"></div>
                            <div className="h-3 w-full bg-gray-200 rounded mb-1"></div>
                            <div className="flex justify-between mt-2">
                                <div className="h-4 w-4 rounded-full bg-gray-200"></div>
                                <div className="text-xs font-bold text-gray-900">5.000€</div>
                            </div>
                        </div>
                    </div>
                    <div className="w-1/3 bg-gray-50 rounded-xl p-3 space-y-3">
                        <div className="text-xs font-bold text-gray-500 uppercase">Ganado</div>
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 bg-green-50/50">
                            <span className="text-green-600 text-xs font-bold flex items-center gap-1"><Check className="h-3 w-3" /> Facturado</span>
                        </div>
                    </div>
                </div>
            )
        }
    }
];

export function FeaturesShowcase() {
    const [activeTab, setActiveTab] = useState('invoicing');
    const activeShowcase = showcases.find(s => s.id === activeTab) || showcases[0];

    return (
        <section className="py-24 bg-white relative overflow-hidden">
            {/* Decorative Background */}
            <div className="absolute right-0 top-1/4 w-1/2 h-1/2 bg-gradient-to-l from-blue-50 to-transparent opacity-50 pointer-events-none rounded-l-full blur-3xl" />

            <div className="container mx-auto px-4 relative z-10">
                <div className="flex flex-col lg:flex-row gap-16 items-start">

                    {/* Left: Navigation */}
                    <div className="w-full lg:w-1/3 space-y-4">
                        <h3 className="text-2xl font-bold text-gray-900 mb-8 px-4">Profundiza en las herramientas clave</h3>
                        {showcases.map((showcase) => (
                            <button
                                key={showcase.id}
                                onClick={() => setActiveTab(showcase.id)}
                                className={`w-full text-left p-6 rounded-2xl transition-all duration-300 flex items-center gap-4 ${activeTab === showcase.id
                                        ? `bg-white shadow-xl shadow-gray-200/50 border border-${showcase.color}-100 scale-105`
                                        : 'hover:bg-gray-50 border border-transparent'
                                    }`}
                            >
                                <div className={`h-12 w-12 rounded-xl flex items-center justify-center transition-colors ${activeTab === showcase.id
                                        ? `bg-${showcase.color}-50 text-${showcase.color}-600`
                                        : 'bg-gray-100 text-gray-400'
                                    }`}>
                                    <showcase.icon className="h-6 w-6" />
                                </div>
                                <div>
                                    <div className={`font-bold text-lg ${activeTab === showcase.id ? 'text-gray-900' : 'text-gray-500'}`}>
                                        {showcase.label}
                                    </div>
                                    {activeTab === showcase.id && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            className="text-sm text-gray-500 mt-1"
                                        >
                                            Ver detalles
                                        </motion.div>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Right: Content & Visual */}
                    <div className="w-full lg:w-2/3">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.3 }}
                                className="bg-gray-50 rounded-[2.5rem] p-8 md:p-12 border border-gray-100"
                            >
                                <div className="grid md:grid-cols-2 gap-12 items-center">
                                    <div className="space-y-6">
                                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900">{activeShowcase.content.title}</h2>
                                        <p className="text-lg text-gray-600 leading-relaxed">{activeShowcase.content.description}</p>
                                        <ul className="space-y-3 pt-4">
                                            {activeShowcase.content.features.map((feature, idx) => (
                                                <li key={idx} className="flex items-start gap-3 text-gray-600">
                                                    <div className={`h-5 w-5 rounded-full bg-${activeShowcase.color}-100 flex items-center justify-center mt-0.5 shrink-0`}>
                                                        <Check className={`h-3 w-3 text-${activeShowcase.color}-600`} />
                                                    </div>
                                                    {feature}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="relative h-[400px]">
                                        {activeShowcase.content.visual}
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                </div>
            </div>
        </section>
    );
}
