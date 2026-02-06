'use client';

import { EXTENSIONS_DATA } from '@/lib/extensions-data';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, ArrowLeft, Star, Shield, Zap, Box, ShoppingCart, Globe, Download, Play, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import React from 'react';

export default function ExtensionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = React.use(params);

    if (!slug) return <div className="min-h-screen flex items-center justify-center">Cargando...</div>;

    const extension = EXTENSIONS_DATA.find(e => e.slug === slug);

    if (!extension) {
        notFound();
    }

    const Icon = extension.icon;

    return (
        <div className="bg-gray-50 min-h-screen pb-20">
            {/* Headers / Breadcrumbs */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-6 h-16 flex items-center text-sm text-gray-500">
                    <Link href="/extensiones" className="hover:text-blue-600 flex items-center gap-1 transition-colors">
                        <ArrowLeft className="h-4 w-4" /> Volver al Marketplace
                    </Link>
                    <span className="mx-2">/</span>
                    <span className="text-gray-900 font-medium">{extension.name}</span>
                </div>
            </div>

            <main className="container mx-auto px-6 py-10">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

                    {/* Left Column: Main Content */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="lg:col-span-2 space-y-8"
                    >
                        {/* Header Card */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl shadow-gray-100/50 flex flex-col md:flex-row gap-6 items-start">
                            <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                                <Icon className="h-10 w-10" />
                            </div>
                            <div className="flex-1">
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-200 border-0">{extension.category}</Badge>
                                    {extension.tags?.map((tag, i) => (
                                        <Badge key={i} variant="outline" className="border-yellow-200 bg-yellow-50 text-yellow-700">{tag}</Badge>
                                    ))}
                                </div>
                                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{extension.name}</h1>
                                <p className="text-lg text-gray-600 leading-relaxed">{extension.description}</p>
                            </div>
                        </div>

                        {/* Description & Benefits */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Información detallada</h2>
                            <p className="text-gray-600 mb-8 leading-relaxed text-lg">
                                {extension.longDescription}
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                        <Star className="h-5 w-5 text-yellow-500" /> Beneficios clave
                                    </h3>
                                    <ul className="space-y-3">
                                        {extension.benefits.map((benefit, i) => (
                                            <li key={i} className="flex items-start gap-3 text-gray-600">
                                                <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                                                    <Check className="h-3 w-3 text-green-600" />
                                                </div>
                                                {benefit}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                        <Zap className="h-5 w-5 text-blue-500" /> Funcionalidades
                                    </h3>
                                    <ul className="space-y-3">
                                        {extension.features.map((feature, i) => (
                                            <li key={i} className="flex items-start gap-3 text-gray-600">
                                                <div className="h-5 w-5 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                                                    <Check className="h-3 w-3 text-blue-600" />
                                                </div>
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Screenshots / Media Placeholder (Optional) */}
                        <div className="bg-gray-100 rounded-3xl h-64 flex items-center justify-center border-2 border-dashed border-gray-300 text-gray-400">
                            <div className="text-center">
                                <Box className="h-10 w-10 mx-auto mb-2 opacity-50" />
                                <span>Capturas de pantalla y demo próximamente</span>
                            </div>
                        </div>
                    </motion.div>

                    {/* Right Column: Sidebar */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="space-y-6"
                    >
                        {/* CTA Card */}
                        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xl shadow-gray-200/50 sticky top-24">
                            <div className="mb-6 pb-6 border-b border-gray-100">
                                <span className="text-gray-500 text-sm font-medium">Precio</span>
                                <div className="flex items-end gap-2 mt-1">
                                    <span className="text-4xl font-bold text-gray-900">
                                        {extension.price === 'Gratis' || extension.price === 'Incluido' ? extension.price : `${extension.price}€`}
                                    </span>
                                    {extension.priceUnit && (
                                        <span className="text-gray-500 mb-1">{extension.priceUnit}</span>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-3 mb-6">
                                <Link href="/seleccionar-plan">
                                    <Button className="w-full h-12 text-lg font-medium bg-black hover:bg-gray-800 text-white shadow-lg shadow-black/10">
                                        {extension.price === 'Gratis' || extension.price === 'Incluido' ? 'Activar Gratis' : 'Comprar Ahora'}
                                    </Button>
                                </Link>
                                <Button variant="outline" className="w-full h-12 text-lg border-gray-200">
                                    Contactar Ventas
                                </Button>
                            </div>

                            <div className="space-y-4">
                                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-green-500" /> Compatibilidad
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {extension.compatibility.map((comp, i) => (
                                        <Badge key={i} variant="secondary" className="bg-gray-100 text-gray-600 font-normal">
                                            {comp}
                                        </Badge>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-gray-100 bg-gray-50/50 -m-6 p-6 rounded-b-3xl">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                        <MessageSquare className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="font-medium text-gray-900">¿Necesitas ayuda?</div>
                                        <div className="text-sm text-gray-500">Nuestro equipo te asesora</div>
                                    </div>
                                </div>
                                <div className="text-sm text-gray-500">
                                    Si tienes dudas sobre esta integración, <a href="#" className="text-blue-600 font-medium hover:underline">agenda una llamada</a> con un experto.
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </main>
        </div>
    );
}
