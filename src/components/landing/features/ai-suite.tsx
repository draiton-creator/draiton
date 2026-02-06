'use client';

import { Sparkles, MessageSquare, Globe, Search, ArrowRight, Wand2 } from 'lucide-react';
import { motion } from 'framer-motion';

export function FeaturesAISuite() {
    return (
        <section className="py-24 bg-black text-white relative overflow-hidden">
            {/* Background Gradients */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-900/30 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-900/30 rounded-full blur-[120px]" />
            </div>

            <div className="container mx-auto px-4 relative z-10">

                <div className="text-center max-w-3xl mx-auto mb-20">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white text-sm font-medium mb-6 backdrop-blur-sm">
                        <Sparkles className="h-4 w-4 text-purple-400" /> Draiton Intelligence
                    </div>
                    <h2 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">Tu equipo invisible de expertos</h2>
                    <p className="text-xl text-gray-400">
                        No solo gestionamos datos. Draiton usa modelos de IA avanzados para trabajar por ti: redactando, analizando y buscando oportunidades.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8">

                    {/* Marketing AI */}
                    <motion.div
                        whileHover={{ y: -5 }}
                        className="bg-zinc-900 rounded-[2rem] p-8 border border-white/10 relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center mb-6 shadow-lg shadow-pink-500/20">
                            <MessageSquare className="h-6 w-6 text-white" />
                        </div>

                        <h3 className="text-2xl font-bold mb-4">Marketing & Redes</h3>
                        <p className="text-gray-400 mb-8 leading-relaxed">
                            Crea calendarios de contenido completos, redacta posts para Instagram/LinkedIn y diseña copys de ventas en segundos.
                        </p>

                        {/* Chat Simulation */}
                        <div className="bg-black/50 rounded-xl p-4 border border-white/10 text-sm space-y-3 font-mono">
                            <div className="text-gray-500">&gt; Escribe un post para LinkedIn sobre la nueva ley...</div>
                            <div className="text-pink-400 typing-effect">
                                "¡Atención empresarios! 📢 La Ley Crea y Crece cambia las reglas del juego..."
                            </div>
                        </div>
                    </motion.div>

                    {/* Web AI */}
                    <motion.div
                        whileHover={{ y: -5 }}
                        className="bg-zinc-900 rounded-[2rem] p-8 border border-white/10 relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
                            <Globe className="h-6 w-6 text-white" />
                        </div>

                        <h3 className="text-2xl font-bold mb-4">Gestor Web IA</h3>
                        <p className="text-gray-400 mb-8 leading-relaxed">
                            Analiza tu web en tiempo real. Detecta errores de SEO, mejora la velocidad y sugiere cambios de contenido para vender más.
                        </p>

                        {/* Visual Element */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white/5 p-3 rounded-lg text-center">
                                <div className="text-green-400 font-bold text-xl">98/100</div>
                                <div className="text-xs text-gray-500">SEO Score</div>
                            </div>
                            <div className="bg-white/5 p-3 rounded-lg text-center">
                                <div className="text-blue-400 font-bold text-xl">+45%</div>
                                <div className="text-xs text-gray-500">Tráfico</div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Grants AI */}
                    <motion.div
                        whileHover={{ y: -5 }}
                        className="bg-zinc-900 rounded-[2rem] p-8 border border-white/10 relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center mb-6 shadow-lg shadow-purple-500/20">
                            <Search className="h-6 w-6 text-white" />
                        </div>

                        <h3 className="text-2xl font-bold mb-4">Buscador de Ayudas</h3>
                        <p className="text-gray-400 mb-8 leading-relaxed">
                            No dejes escapar dinero gratis. Nuestra IA rastrea BOE y boletines locales para avisarte de subvenciones que encajan con tu perfil.
                        </p>

                        <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
                            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-sm text-gray-300">Kit Digital: <span className="text-white font-bold">2.000€</span> disponibles</span>
                        </div>
                    </motion.div>

                </div>

                <div className="mt-16 text-center">
                    <button className="bg-white text-black px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-200 transition-colors inline-flex items-center gap-2">
                        Explorar todas las herramientas IA <ArrowRight className="h-5 w-5" />
                    </button>
                </div>

            </div>
        </section>
    );
}
