'use client';

import { useState } from 'react';
import Link from 'next/link';
import { EXTENSIONS_DATA, Extension } from '@/lib/extensions-data';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Filter, ShoppingBag, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ExtensionesPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');

    const categories = Array.from(new Set(EXTENSIONS_DATA.map(ext => ext.category)));

    const filteredExtensions = EXTENSIONS_DATA.filter(ext => {
        const matchesSearch = ext.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            ext.description.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || ext.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'E-commerce':
                return {
                    bg: 'bg-blue-50',
                    border: 'border-blue-200',
                    text: 'text-blue-600',
                    badge: 'bg-blue-100 text-blue-700 hover:bg-blue-200',
                    gradient: 'from-blue-50 to-indigo-50',
                    hoverRing: 'group-hover:ring-blue-200'
                };
            case 'RRHH':
                return {
                    bg: 'bg-green-50',
                    border: 'border-green-200',
                    text: 'text-green-600',
                    badge: 'bg-green-100 text-green-700 hover:bg-green-200',
                    gradient: 'from-green-50 to-emerald-50',
                    hoverRing: 'group-hover:ring-green-200'
                };
            case 'Finanzas':
                return {
                    bg: 'bg-emerald-50',
                    border: 'border-emerald-200',
                    text: 'text-emerald-700',
                    badge: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200',
                    gradient: 'from-emerald-50 to-teal-50',
                    hoverRing: 'group-hover:ring-emerald-200'
                };
            case 'Productividad':
                return {
                    bg: 'bg-orange-50',
                    border: 'border-orange-200',
                    text: 'text-orange-600',
                    badge: 'bg-orange-100 text-orange-700 hover:bg-orange-200',
                    gradient: 'from-orange-50 to-amber-50',
                    hoverRing: 'group-hover:ring-orange-200'
                };
            case 'Marketing':
                return {
                    bg: 'bg-purple-50',
                    border: 'border-purple-200',
                    text: 'text-purple-600',
                    badge: 'bg-purple-100 text-purple-700 hover:bg-purple-200',
                    gradient: 'from-purple-50 to-pink-50',
                    hoverRing: 'group-hover:ring-purple-200'
                };
            case 'Ventas':
                return {
                    bg: 'bg-rose-50',
                    border: 'border-rose-200',
                    text: 'text-rose-600',
                    badge: 'bg-rose-100 text-rose-700 hover:bg-rose-200',
                    gradient: 'from-rose-50 to-red-50',
                    hoverRing: 'group-hover:ring-rose-200'
                };
            default:
                return {
                    bg: 'bg-gray-50',
                    border: 'border-gray-200',
                    text: 'text-gray-600',
                    badge: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                    gradient: 'from-gray-50 to-slate-50',
                    hoverRing: 'group-hover:ring-gray-200'
                };
        }
    };

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Hero Section - Keeping unchanged */}
            <section className="bg-black text-white py-20 relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none mix-blend-overlay"></div>
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none"></div>

                <div className="container mx-auto px-6 relative z-10 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <Badge variant="outline" className="mb-6 text-blue-300 border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-sm uppercase tracking-wider backdrop-blur-sm">
                            Draiton Marketplace
                        </Badge>
                        <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
                            Potencia tu negocio con <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">Extensiones</span>
                        </h1>
                        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
                            Descubre cientos de integraciones y módulos adicionales para personalizar Draiton a la medida de tu empresa.
                        </p>
                    </motion.div>
                </div>
            </section>

            {/* Filters & Search - Keeping unchanged */}
            <section className="container mx-auto px-6 -mt-8 relative z-20 mb-12">
                <div className="bg-white rounded-2xl p-6 shadow-xl shadow-gray-200/50 border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative flex-1 w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input
                            placeholder="Buscar extensiones, integraciones..."
                            className="pl-10 h-12 bg-gray-50 border-gray-200 focus:bg-white transition-all text-lg"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="w-full md:w-64">
                        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                            <SelectTrigger className="h-12 bg-gray-50 border-gray-200">
                                <div className="flex items-center gap-2 text-gray-600">
                                    <Filter className="h-4 w-4" />
                                    <SelectValue placeholder="Categoría" />
                                </div>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas las categorías</SelectItem>
                                {categories.map(cat => (
                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </section>

            {/* Grid */}
            <section className="container mx-auto px-6 pb-20">
                <AnimatePresence>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {filteredExtensions.map((ext, idx) => {
                            const colors = getCategoryColor(ext.category);
                            return (
                                <motion.div
                                    key={ext.id}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: idx * 0.05 }}
                                    layout
                                >
                                    <Link href={`/extensiones/${ext.slug}`}>
                                        <Card className={`h-full hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 ${colors.border} bg-white group cursor-pointer overflow-hidden flex flex-col ring-1 ring-transparent ${colors.hoverRing}`}>
                                            <CardHeader className="relative p-6 pb-8">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${colors.gradient} ${colors.border} border flex items-center justify-center ${colors.text} group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                                                        <ext.icon className="h-7 w-7" />
                                                    </div>
                                                    <Badge variant="secondary" className={`${colors.badge} border-0`}>{ext.category}</Badge>
                                                </div>
                                                <CardTitle className={`text-xl font-bold group-hover:${colors.text} transition-colors`}>{ext.name}</CardTitle>
                                                <CardDescription className="line-clamp-2 mt-2 text-base">{ext.description}</CardDescription>
                                            </CardHeader>
                                            <CardContent className="px-6 flex-1">
                                                <div className="flex flex-wrap gap-2 mb-4">
                                                    {ext.tags?.map((tag, i) => (
                                                        <Badge key={i} variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </CardContent>
                                            <CardFooter className={`p-6 pt-0 mt-auto border-t border-gray-100 bg-gray-50/50 flex justify-between items-center group-hover:${colors.bg} transition-colors`}>
                                                <div className="font-semibold text-gray-900">
                                                    {ext.price === 'Gratis' || ext.price === 'Incluido' ? (
                                                        <span className={ext.price === 'Incluido' ? 'text-green-600' : 'text-gray-900'}>{ext.price}</span>
                                                    ) : (
                                                        <>
                                                            {ext.price}€<span className="text-sm font-normal text-gray-500">{ext.priceUnit}</span>
                                                        </>
                                                    )}
                                                </div>
                                                <Button variant="ghost" size="sm" className={`${colors.text} hover:${colors.text} hover:bg-white group-hover:translate-x-1 transition-all`}>
                                                    Ver detalles <ArrowRight className="ml-1 h-4 w-4" />
                                                </Button>
                                            </CardFooter>
                                        </Card>
                                    </Link>
                                </motion.div>
                            );
                        })}
                    </div>
                </AnimatePresence>

                {filteredExtensions.length === 0 && (
                    <div className="text-center py-20">
                        <div className="bg-white p-6 rounded-full inline-block mb-4 shadow-sm border border-gray-100">
                            <Search className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No hemos encontrado nada</h3>
                        <p className="text-gray-500">Intenta buscar con otros términos o cambia la categoría.</p>
                    </div>
                )}
            </section>
        </div>
    );
}
