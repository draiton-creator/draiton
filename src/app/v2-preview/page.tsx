'use client';

import { useState, useEffect } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
    ArrowRight,
    CheckCircle2,
    BarChart3,
    Users,
    Zap,
    Globe2,
    ShieldCheck,
    Laptop,
    Smartphone,
    Sparkles,
    Search,
    FileText,
    CreditCard,
    Menu,
    X,
    Bot,
    Megaphone,
    Briefcase,
    Calculator,
    LayoutDashboard,
    Check,
    BrainCircuit,
    Facebook,
    Instagram,
    Linkedin,
    Twitter
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';

// --- DATA ---

const FEATURES = [
    {
        category: "Gestión Integral",
        title: "Facturación & Finanzas",
        description: "Control total de tus ingresos y gastos. Factura electrónica (Veri*factu ready), conciliación bancaria y predicciones de flujo de caja.",
        icon: Calculator,
        color: "text-blue-600",
        bg: "bg-blue-50",
        items: ["Facturas recurrentes", "Presupuestos a Factura", "Escaneo de gastos (OCR)", "Impuestos automáticos"]
    },
    {
        category: "Crecimiento",
        title: "CRM & Ventas",
        description: "Convierte leads en clientes. Gestiona tu pipeline de ventas, automatiza seguimientos y centraliza toda la comunicación.",
        icon: Users,
        color: "text-purple-600",
        bg: "bg-purple-50",
        items: ["Pipeline Kanban", "Seguimiento de emails", "Base de datos de contactos", "Scoring de clientes"]
    },
    {
        category: "Productividad",
        title: "Proyectos & Tareas",
        description: "Mantén a tu equipo alineado. Gestión de proyectos estilo Kanban/Gantt, control de tiempos y asignación de recursos.",
        icon: Briefcase,
        color: "text-green-600",
        bg: "bg-green-50",
        items: ["Tableros Kanban", "Time Tracking", "Gestión documental", "Colaboración en tiempo real"]
    },
    {
        category: "Inteligencia Artificial",
        title: "Draiton AI Suite",
        description: "Tu copiloto empresarial. Genera contenido de marketing, analiza documentos legales y responde correos automáticamente.",
        icon: BrainCircuit,
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        items: ["Asistente de Marketing", "Análisis de contratos", "Chatbot inteligente", "Generación de ideas"]
    },
    {
        category: "Equipo",
        title: "RRHH & Empleados",
        description: "Gestiona tu activo más importante. Portal del empleado, control de fichajes, ausencias y gestión de nóminas.",
        icon: Users,
        color: "text-pink-600",
        bg: "bg-pink-50",
        items: ["Portal del Empleado", "Fichaje digital", "Calendario de vacaciones", "Gestión de gastos"]
    },
    {
        category: "Expansión",
        title: "Marketing & Automatización",
        description: "Haz crecer tu marca. Herramientas de email marketing, gestión de redes sociales y automatización de procesos.",
        icon: Megaphone,
        color: "text-orange-600",
        bg: "bg-orange-50",
        items: ["Automatizaciones", "Gestión de Redes Sociales", "Email Marketing", "Generador de Landing Pages"]
    }
];

const freeFeatures = [
    'Panel de control principal',
    'Gestión de Documentos (5/mes)',
    'Gestión de Gastos (5/mes)',
    'Gestión de Contactos (10)',
    'Gestión de Proyectos (1)',
    'Asistente IA (Consultas básicas)',
];

const proFeatures = [
    'Todo lo del plan Gratis',
    'Documentos, Gastos y Contactos Ilimitados',
    'Gestión de facturas con Verifactu',
    'Proyectos Ilimitados',
    'Marketing IA (Emails, Posts Redes Sociales)',
    'Web IA (Creación y análisis de sitios web)',
    'Automatizaciones y Conexiones con apps',
    'Buscador IA de ayudas y clientes',
    'Importación IA (Facturas y Gastos)',
];

const enterpriseFeatures = [
    'Todo lo del plan Pro',
    'Gestión de Empleados (hasta 5)',
    'Gestión y generación de Nóminas',
    'Control Horario (Fichajes)',
    'Analíticas Avanzadas e Informes',
    'Soporte prioritario 24/7',
];

const pricingData = {
    mensual: {
        pro: 9.95,
        empresa: 58,
    },
    anual: {
        pro: 4.95,
        empresa: 29,
    }
};

const legalLinks = [
    { href: "/politica-de-privacidad", label: "Política de Privacidad" },
    { href: "/politica-de-cookies", label: "Política de Cookies" },
    { href: "/condiciones-de-uso", label: "Condiciones de Uso" },
];

const accessLinks = [
    { href: "/register", label: "Crear Cuenta" },
    { href: "/login", label: "Iniciar Sesión" },
    { href: "/#pricing", label: "Tarifas de Precios" },
    { href: "/noticias", label: "Noticias" },
];

const featureLinks = [
    { href: "/caracteristicas", label: "Características" },
    { href: "/control-horario", label: "Control Horario" },
    { href: "/herramientas-ia/marketing", label: "Marketing y Redes Sociales" },
    { href: "/herramientas-ia/oportunidades", label: "Buscador de Oportunidades" },
    { href: "/herramientas-ia/asistente-fiscal", label: "Asistente Fiscal" },
    { href: "/herramientas-ia/gestor-web", label: "Gestor y Analizador Web" },
    { href: "/herramientas-ia/digitalizacion", label: "Digitalización Inteligente" },
];

const helpLinks = [
    { href: "/soporte", label: "Soporte" },
    { href: "/centro-de-ayuda", label: "Centro de Ayuda" },
    { href: "/preguntas-frecuentes", label: "Preguntas Frecuentes" },
    { href: "/tutoriales-video", label: "Tutoriales en Video" },
];

// --- COMPONENTS ---

const Navbar = () => {
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <nav className={cn(
            "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
            scrolled ? "bg-white/90 backdrop-blur-md border-b border-gray-200 py-4 shadow-sm" : "bg-transparent py-6"
        )}>
            <div className="container mx-auto px-6 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2">
                    <Image
                        src="https://firebasestorage.googleapis.com/v0/b/emprende-total.firebasestorage.app/o/logo1.jpg?alt=media&token=a1592962-ac39-48cb-8cc1-55d21909329e"
                        alt="Draiton Logo"
                        width={32}
                        height={32}
                        className="h-8 w-auto"
                    />
                    <span className="text-xl font-bold text-gray-900 tracking-tight">Draiton</span>
                </Link>

                <div className="hidden lg:flex items-center gap-8">
                    <Link href="/caracteristicas" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">Características</Link>
                    <Link href="/herramientas-ia/marketing" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">Herramientas IA</Link>
                    <Link href="#pricing" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">Precios</Link>
                    <Link href="/control-horario" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">Control Horario</Link>
                </div>

                <div className="hidden lg:flex items-center gap-4">
                    <Link href="/login">
                        <Button variant="ghost" className="text-gray-600 hover:text-blue-600 hover:bg-blue-50/50">
                            Iniciar Sesión
                        </Button>
                    </Link>
                    <Link href="/seleccionar-plan">
                        <Button className="bg-black text-white hover:bg-gray-800 rounded-full px-6 font-medium shadow-lg shadow-black/10 transition-all hover:scale-105">
                            Empezar Gratis
                        </Button>
                    </Link>
                </div>

                <button className="lg:hidden text-gray-900" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                    {mobileMenuOpen ? <X /> : <Menu />}
                </button>
            </div>

            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="lg:hidden bg-white border-b border-gray-100 overflow-hidden"
                    >
                        <div className="flex flex-col p-6 gap-4">
                            <Link href="/caracteristicas" className="text-lg font-medium text-gray-900">Características</Link>
                            <Link href="/herramientas-ia/marketing" className="text-lg font-medium text-gray-900">Herramientas IA</Link>
                            <Link href="#pricing" className="text-lg font-medium text-gray-900">Precios</Link>
                            <div className="flex flex-col gap-3 mt-4">
                                <Link href="/login" className="w-full">
                                    <Button variant="outline" className="w-full">Iniciar Sesión</Button>
                                </Link>
                                <Link href="/seleccionar-plan" className="w-full">
                                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">Empezar Gratis</Button>
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
};

const Hero = () => {
    // ... (Same Hero as before) ...
    const { scrollY } = useScroll();
    const y1 = useTransform(scrollY, [0, 500], [0, 200]);
    const y2 = useTransform(scrollY, [0, 500], [0, -150]);

    return (
        <section className="relative min-h-[110vh] flex items-center justify-center pt-32 pb-20 overflow-hidden bg-white">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none"></div>

            <motion.div style={{ y: y1 }} className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-100/40 rounded-full blur-[120px] -z-10 mix-blend-multiply" />
            <motion.div style={{ y: y2 }} className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-100/40 rounded-full blur-[100px] -z-10 mix-blend-multiply" />

            <div className="container relative z-10 px-6 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-sm font-medium text-blue-700 mb-8 shadow-sm"
                >
                    <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse"></span>
                    Novedad: Draiton AI 2.0 ya está aquí
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="text-6xl md:text-8xl font-bold tracking-tight text-gray-900 mb-8 leading-[1.1]"
                >
                    Todo tu negocio.<br />
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 animate-gradient-x">
                        En una sola pestaña.
                    </span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto mb-12 leading-relaxed font-light"
                >
                    Deja de saltar entre aplicaciones. Draiton unifica facturación, CRM, proyectos, RRHH y marketing en una plataforma elegante impulsada por IA.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                >
                    <Link href="/seleccionar-plan">
                        <Button size="lg" className="h-14 px-10 rounded-full bg-black text-white hover:bg-gray-800 text-lg font-medium shadow-xl shadow-black/10 transition-all hover:scale-105">
                            Empezar gratis
                            <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                    </Link>
                    <Link href="/caracteristicas">
                        <Button size="lg" variant="outline" className="h-14 px-10 rounded-full border-gray-200 text-gray-700 hover:bg-gray-50 text-lg font-medium transition-all hover:scale-105 bg-white shadow-sm">
                            <Zap className="mr-2 h-5 w-5 text-yellow-500" />
                            Ver todas las funciones
                        </Button>
                    </Link>
                </motion.div>

                {/* Dashboard Showcase */}
                <motion.div
                    initial={{ opacity: 0, y: 100, rotateX: 15 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    transition={{ duration: 1, delay: 0.5, type: "spring", stiffness: 50 }}
                    className="mt-20 mx-auto max-w-[1200px] relative perspective-2000"
                >
                    <div className="absolute -inset-4 bg-gradient-to-r from-blue-500 to-purple-500 rounded-[2rem] blur-2xl opacity-10"></div>
                    <div className="rounded-[1.5rem] bg-white border border-gray-200 shadow-2xl overflow-hidden relative group">
                        <div className="h-12 border-b border-gray-100 bg-gray-50/50 flex items-center px-6 gap-2">
                            <div className="flex gap-2">
                                <div className="h-3 w-3 rounded-full bg-red-400/80"></div>
                                <div className="h-3 w-3 rounded-full bg-yellow-400/80"></div>
                                <div className="h-3 w-3 rounded-full bg-green-400/80"></div>
                            </div>
                            <div className="ml-4 flex-1 h-6 bg-white rounded-md border border-gray-200/50 shadow-sm max-w-md mx-auto flex items-center justify-center text-[10px] text-gray-400">
                                draiton.app/dashboard/overview
                            </div>
                        </div>
                        {/* Mockup Body Content - Abstract Representation of App */}
                        <div className="p-8 bg-white grid grid-cols-12 gap-8 min-h-[600px]">
                            {/* Sidebar Mockup */}
                            <div className="col-span-2 hidden md:flex flex-col gap-6 border-r border-gray-100 pr-6">
                                <div className="h-8 w-8 rounded-lg bg-blue-600 mb-4"></div>
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <div className="h-5 w-5 rounded bg-gray-100"></div>
                                        <div className="h-3 w-24 rounded bg-gray-100"></div>
                                    </div>
                                ))}
                                <div className="mt-auto p-4 rounded-xl bg-gradient-to-br from-gray-900 to-black text-white">
                                    <div className="h-8 w-8 rounded-full bg-white/20 mb-2"></div>
                                    <div className="h-2 w-16 bg-white/20 rounded mb-1"></div>
                                    <div className="h-2 w-10 bg-white/20 rounded"></div>
                                </div>
                            </div>

                            {/* Main Dashboard Area */}
                            <div className="col-span-12 md:col-span-10 grid grid-cols-4 gap-6 content-start">
                                {/* Header */}
                                <div className="col-span-4 flex justify-between items-center mb-4">
                                    <div>
                                        <div className="h-8 w-48 bg-gray-100 rounded-lg mb-2"></div>
                                        <div className="h-4 w-32 bg-gray-50 rounded-lg"></div>
                                    </div>
                                    <div className="flex gap-3">
                                        <div className="h-10 w-10 rounded-full bg-gray-100"></div>
                                        <div className="h-10 w-32 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold shadow-lg">Nueva Factura +</div>
                                    </div>
                                </div>

                                {/* KPI Cards */}
                                {[
                                    { color: "bg-blue-500", label: "Ingresos Totales", value: "€124,500" },
                                    { color: "bg-purple-500", label: "Clientes Activos", value: "1,204" },
                                    { color: "bg-green-500", label: "Proyectos", value: "45 Activos" },
                                    { color: "bg-orange-500", label: "ROI Marketing", value: "+24%" }
                                ].map((card, i) => (
                                    <div key={i} className="col-span-2 lg:col-span-1 h-32 rounded-2xl border border-gray-100 p-5 shadow-sm bg-white hover:shadow-md transition-shadow relative overflow-hidden group/card">
                                        <div className={cn("absolute top-0 right-0 p-3 opacity-10 rounded-bl-2xl transition-all group-hover/card:scale-150", card.color)}>
                                            <div className="h-16 w-16 bg-current rounded-full" />
                                        </div>
                                        <div className="relative z-10 flex flex-col justify-between h-full">
                                            <div className="h-4 w-24 bg-gray-100 rounded-md"></div>
                                            <div className="text-2xl font-bold text-gray-900">{card.value}</div>
                                            <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                                                <div className={cn("h-full w-[70%]", card.color.replace('bg-', 'bg-opacity-80 bg-'))}></div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* Big Chart */}
                                <div className="col-span-4 lg:col-span-3 h-80 rounded-2xl border border-gray-100 p-6 shadow-sm bg-white mt-4 relative overflow-hidden">
                                    <div className="flex justify-between items-center mb-8">
                                        <div className="h-5 w-32 bg-gray-100 rounded"></div>
                                        <div className="h-8 w-24 bg-gray-50 rounded-lg border border-gray-100"></div>
                                    </div>
                                    <div className="flex items-end justify-between h-52 gap-2 px-2">
                                        {[30, 45, 35, 60, 50, 75, 55, 80, 70, 90, 85, 95, 80, 70, 85, 100].map((h, i) => (
                                            <motion.div
                                                initial={{ height: 0 }}
                                                whileInView={{ height: `${h}%` }}
                                                transition={{ duration: 0.8, delay: i * 0.05 }}
                                                key={i}
                                                className="w-full bg-gradient-to-t from-blue-500 to-indigo-500 rounded-t-sm opacity-80 hover:opacity-100"
                                            ></motion.div>
                                        ))}
                                    </div>
                                </div>

                                {/* Right Side List */}
                                <div className="col-span-4 lg:col-span-1 mt-4 space-y-4">
                                    <div className="h-80 rounded-2xl border border-gray-100 p-5 shadow-sm bg-gray-50/50">
                                        <div className="font-semibold text-gray-900 mb-4">Actividad Reciente</div>
                                        {[...Array(5)].map((_, i) => (
                                            <div key={i} className="flex items-center gap-3 mb-4 last:mb-0">
                                                <div className="h-8 w-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-[10px]">AI</div>
                                                <div className="flex-1">
                                                    <div className="h-3 w-16 bg-gray-200 rounded mb-1"></div>
                                                    <div className="h-2 w-10 bg-gray-100 rounded"></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}

const IntegrationMarquee = () => {
    return (
        <section className="py-20 bg-white border-y border-gray-100 overflow-hidden">
            <div className="container mx-auto px-6 text-center mb-10">
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-widest">Se integra con tus herramientas favoritas</p>
            </div>

            <div className="relative flex overflow-x-hidden group">
                <div className="animate-marquee whitespace-nowrap flex gap-16 items-center">
                    {['Stripe', 'Google Drive', 'Slack', 'Gmail', 'Outlook', 'Zoom', 'Dropbox', 'HubSpot', 'Salesforce', 'Shopify', 'WooCommerce'].map((name, i) => (
                        <span key={i} className="text-2xl font-bold text-gray-300 hover:text-gray-900 transition-colors mx-4 cursor-default select-none flex items-center gap-2">
                            <span className="h-8 w-8 bg-gray-100 rounded-lg"></span> {name}
                        </span>
                    ))}
                </div>
                <div className="absolute top-0 animate-marquee2 whitespace-nowrap flex gap-16 items-center">
                    {['Stripe', 'Google Drive', 'Slack', 'Gmail', 'Outlook', 'Zoom', 'Dropbox', 'HubSpot', 'Salesforce', 'Shopify', 'WooCommerce'].map((name, i) => (
                        <span key={`dup-${i}`} className="text-2xl font-bold text-gray-300 hover:text-gray-900 transition-colors mx-4 cursor-default select-none flex items-center gap-2">
                            <span className="h-8 w-8 bg-gray-100 rounded-lg"></span> {name}
                        </span>
                    ))}
                </div>
            </div>
        </section>
    )
}

const FeatureSection = () => {
    // ... (Same Features as before)
    return (
        <section className="py-32 bg-gray-50" id="features">
            <div className="container mx-auto px-6">
                <div className="text-center max-w-3xl mx-auto mb-20">
                    <h2 className="text-indigo-600 font-semibold tracking-wide uppercase text-sm mb-4">Ecosistema Completo</h2>
                    <h3 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Una suite poderosa.<br />Infinitas posibilidades.</h3>
                    <p className="text-xl text-gray-600">
                        Hemos desglosado cada aspecto de la gestión empresarial y lo hemos reconstruido para que sea más rápido, inteligente y conectado.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {FEATURES.map((feature, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            whileHover={{ y: -5 }}
                            viewport={{ once: true }}
                            className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 hover:shadow-xl hover:border-blue-100 transition-all group"
                        >
                            <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", feature.bg)}>
                                <feature.icon className={cn("h-7 w-7", feature.color)} />
                            </div>
                            <div className="mb-4">
                                <span className={cn("text-xs font-bold px-2 py-1 rounded bg-gray-100 text-gray-600", feature.bg.replace('bg-', 'bg-opacity-50 text-'))}>
                                    {feature.category}
                                </span>
                            </div>
                            <h4 className="text-2xl font-bold text-gray-900 mb-3">{feature.title}</h4>
                            <p className="text-gray-600 mb-6 leading-relaxed">
                                {feature.description}
                            </p>
                            <ul className="space-y-3">
                                {feature.items.map((item, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                                        <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

const AIShowcase = () => {
    // ... (Same AI Showcase as before)
    return (
        <section className="py-32 bg-black text-white overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none mix-blend-overlay"></div>
            <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-indigo-900/40 to-transparent"></div>

            <div className="container mx-auto px-6 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-sm mb-6">
                            <Sparkles className="h-4 w-4" />
                            Draiton Intelligence™
                        </div>
                        <h2 className="text-4xl md:text-6xl font-bold mb-6">La IA que trabaja<br />mientras tú duermes.</h2>
                        <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                            No es solo un chat. Nuestra IA está profundamente integrada en tu negocio. Detecta anomalías financieras, redacta correos de venta personalizados y clasifica documentos automáticamente.
                        </p>

                        <div className="space-y-6">
                            {[
                                { title: "Análisis Financiero Predictivo", desc: "La IA anticipa problemas de flujo de caja antes de que ocurran." },
                                { title: "Extracción Automática de Datos", desc: "Sube una foto de una factura y la IA rellenará todos los campos." },
                                { title: "Asistente Legal & Marketing", desc: "Genera contratos o copy para redes sociales en segundos." }
                            ].map((item, i) => (
                                <div key={i} className="flex gap-4">
                                    <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center shrink-0 border border-white/10">
                                        <Bot className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-white text-lg">{item.title}</h4>
                                        <p className="text-gray-400">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 blur-3xl opacity-20 rounded-full"></div>
                        <div className="relative bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 shadow-2xl">
                            {/* Chat Interface Mockup */}
                            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-3 w-3 rounded-full bg-green-500"></div>
                                    <span className="font-medium">Asistente Draiton</span>
                                </div>
                                <div className="text-gray-500"><Sparkles className="h-5 w-5" /></div>
                            </div>
                            <div className="space-y-4 font-mono text-sm">
                                <div className="flex gap-3">
                                    <div className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center">You</div>
                                    <div className="bg-gray-800 p-3 rounded-2xl rounded-tl-none text-gray-300">
                                        Analiza mis gastos de este mes y compáralos con el anterior.
                                    </div>
                                </div>
                                <div className="flex gap-3 flex-row-reverse">
                                    <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center"><Bot className="h-4 w-4" /></div>
                                    <div className="bg-indigo-900/30 border border-indigo-500/30 p-4 rounded-2xl rounded-tr-none text-indigo-100 max-w-[90%]">
                                        <p className="mb-2">He analizado tus 142 transacciones. Aquí tienes el resumen:</p>
                                        <ul className="list-disc list-inside space-y-1 text-indigo-200 mb-3">
                                            <li>Gastos totales: <strong>€12,450</strong> (+4% vs mes anterior)</li>
                                            <li>Categoría principal: <strong>Marketing</strong> (€4,200)</li>
                                            <li>Anomalía detectada: Suscripción duplicada a Adobe CC.</li>
                                        </ul>
                                        <Button size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white border-0">Ver informe completo</Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

const NewPricingSection = () => {
    const [billingCycle, setBillingCycle] = useState<'anual' | 'mensual'>('anual');

    return (
        <section id="pricing" className="py-32 bg-gradient-to-b from-white to-gray-50 relative overflow-hidden">

            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="container mx-auto px-6 relative z-10">
                <div className="text-center max-w-4xl mx-auto mb-16">
                    <Badge variant="outline" className="mb-4 text-blue-600 border-blue-200 bg-blue-50 px-4 py-1 text-sm uppercase tracking-wide">
                        Precios transparentes
                    </Badge>
                    <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Precios claros y sin sorpresas.</h2>
                    <p className="text-xl text-gray-600 mb-8">
                        Elige el plan que mejor se adapte al momento de tu negocio. Cancela cuando quieras.
                    </p>

                    <div className="flex items-center justify-center gap-4 bg-white p-2 rounded-full shadow-sm border border-gray-100 inline-flex mx-auto">
                        <span className={cn("text-sm font-medium px-4 py-2 rounded-full cursor-pointer transition-all", billingCycle === 'mensual' ? 'bg-gray-100 text-gray-900' : 'text-gray-500')} onClick={() => setBillingCycle('mensual')}>
                            Pago Mensual
                        </span>
                        <Switch checked={billingCycle === 'anual'} onCheckedChange={(checked) => setBillingCycle(checked ? 'anual' : 'mensual')} />
                        <span className={cn("text-sm font-medium px-4 py-2 rounded-full cursor-pointer transition-all", billingCycle === 'anual' ? 'bg-black text-white shadow-md' : 'text-gray-500')} onClick={() => setBillingCycle('anual')}>
                            Pago Anual <span className="text-xs ml-1 text-green-300 font-bold">-50%</span>
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    {/* Free Plan */}
                    <motion.div
                        whileHover={{ y: -10 }}
                        className="rounded-3xl p-8 bg-white border border-gray-100 shadow-xl shadow-gray-200/50 relative overflow-hidden flex flex-col h-full"
                    >
                        <div className="mb-6">
                            <h3 className="text-2xl font-bold text-gray-900">Gratis</h3>
                            <p className="text-gray-500 text-sm mt-2">Perfecto para empezar y explorar.</p>
                        </div>
                        <div className="mb-6">
                            <div className="text-5xl font-bold text-gray-900">0€<span className="text-lg font-normal text-gray-400">/mes</span></div>
                        </div>
                        <ul className="space-y-4 mb-8 flex-1">
                            {freeFeatures.map((feature, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                                    <div className="h-5 w-5 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                                        <Check className="h-3 w-3 text-gray-600" />
                                    </div>
                                    {feature}
                                </li>
                            ))}
                        </ul>
                        <Link href="/seleccionar-plan">
                            <Button variant="outline" className="w-full h-12 rounded-xl border-gray-200 hover:bg-gray-50">
                                Comenzar Gratis
                            </Button>
                        </Link>
                    </motion.div>

                    {/* Pro Plan */}
                    <motion.div
                        initial={{ scale: 0.95 }}
                        whileInView={{ scale: 1 }}
                        viewport={{ once: true }}
                        whileHover={{ y: -10 }}
                        className="rounded-3xl p-8 bg-gray-900 text-white shadow-2xl relative overflow-hidden flex flex-col h-full ring-4 ring-blue-500/20"
                    >
                        <div className="absolute top-0 right-0 p-4">
                            <Badge className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white border-0">Más Popular</Badge>
                        </div>
                        <div className="mb-6">
                            <h3 className="text-2xl font-bold text-white">Pro (Autónomo)</h3>
                            <p className="text-gray-400 text-sm mt-2">Para profesionales que van en serio.</p>
                        </div>
                        <div className="mb-6">
                            <div className="text-5xl font-bold text-white">{pricingData[billingCycle].pro.toLocaleString('es-ES')}€<span className="text-lg font-normal text-gray-500">/mes</span></div>
                            {billingCycle === 'anual' && <p className="text-emerald-400 text-sm mt-1 font-medium">Ahorras un 50% con pago anual</p>}
                        </div>
                        <ul className="space-y-4 mb-8 flex-1">
                            {proFeatures.map((feature, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm text-gray-300">
                                    <div className="h-5 w-5 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                                        <Check className="h-3 w-3 text-blue-400" />
                                    </div>
                                    {feature}
                                </li>
                            ))}
                        </ul>
                        <Link href="/seleccionar-plan">
                            <Button className="w-full h-12 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white border-0 shadow-lg shadow-blue-500/25">
                                Elegir Plan Pro
                            </Button>
                        </Link>
                    </motion.div>

                    {/* Enterprise Plan */}
                    <motion.div
                        whileHover={{ y: -10 }}
                        className="rounded-3xl p-8 bg-white border border-gray-100 shadow-xl shadow-gray-200/50 relative overflow-hidden flex flex-col h-full"
                    >
                        <div className="mb-6">
                            <h3 className="text-2xl font-bold text-gray-900">Empresa</h3>
                            <p className="text-gray-500 text-sm mt-2">Máxima potencia y colaboración.</p>
                        </div>
                        <div className="mb-6">
                            <div className="text-5xl font-bold text-gray-900">{pricingData[billingCycle].empresa.toLocaleString('es-ES')}€<span className="text-lg font-normal text-gray-400">/mes</span></div>
                        </div>
                        <ul className="space-y-4 mb-8 flex-1">
                            {enterpriseFeatures.map((feature, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                                    <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                                        <Check className="h-3 w-3 text-green-600" />
                                    </div>
                                    {feature}
                                </li>
                            ))}
                        </ul>
                        <Link href="/seleccionar-plan">
                            <Button variant="outline" className="w-full h-12 rounded-xl border-gray-200 hover:bg-gray-50">
                                Elegir Plan Empresa
                            </Button>
                        </Link>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

const FinalCTA = () => (
    <section className="py-32 bg-white relative overflow-hidden">
        <div className="container mx-auto px-6 relative z-10">
            <div className="bg-black rounded-[3rem] p-12 md:p-24 text-center overflow-hidden relative">
                {/* Decorative background elements */}
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-gray-800/50 via-black to-black"></div>
                <div className="absolute -top-24 -left-24 w-64 h-64 bg-blue-600 rounded-full blur-[100px] opacity-50"></div>
                <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-purple-600 rounded-full blur-[100px] opacity-50"></div>

                <div className="relative z-10 max-w-3xl mx-auto">
                    <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">Empieza a construir el futuro de tu empresa hoy.</h2>
                    <p className="text-xl text-gray-400 mb-10">
                        Únete a la nueva generación de emprendedores que eligen Draiton para escalar sin límites.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link href="/seleccionar-plan">
                            <Button size="lg" className="h-16 px-12 text-xl bg-white text-black hover:bg-gray-100 border-none rounded-full transition-transform hover:scale-105">
                                Crear Cuenta Gratis
                            </Button>
                        </Link>
                        <Link href="/caracteristicas">
                            <Button size="lg" variant="outline" className="h-16 px-12 text-xl border-white/20 text-white hover:bg-white/10 rounded-full transition-transform hover:scale-105">
                                Explorar Funciones
                            </Button>
                        </Link>
                    </div>
                    <p className="mt-8 text-sm text-gray-500">Sin tarjeta de crédito. 14 días de prueba Premium incluidos.</p>
                </div>
            </div>
        </div>
    </section>
);

const ExactFooter = () => (
    <footer className="border-t bg-white">
        <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
                <div className="space-y-4">
                    <Link href="/" className="flex items-center space-x-2">
                        <Image src="https://firebasestorage.googleapis.com/v0/b/emprende-total.firebasestorage.app/o/logo1.jpg?alt=media&token=a1592962-ac39-48cb-8cc1-55d21909329e" alt="Draiton Logo" width={110} height={40} className="h-8 w-auto" />
                    </Link>
                    <p className="text-sm text-gray-500">
                        Tu centro de operaciones para autónomos y pequeñas empresas.
                    </p>
                    <div className="flex space-x-4">
                        <Link href="#" className="text-gray-400 hover:text-gray-900 transition-colors">
                            <Facebook className="h-5 w-5" />
                        </Link>
                        <Link href="#" className="text-gray-400 hover:text-gray-900 transition-colors">
                            <Instagram className="h-5 w-5" />
                        </Link>
                        <Link href="#" className="text-gray-400 hover:text-gray-900 transition-colors">
                            <Linkedin className="h-5 w-5" />
                        </Link>
                        <Link href="#" className="text-gray-400 hover:text-gray-900 transition-colors">
                            <Twitter className="h-5 w-5" />
                        </Link>
                    </div>
                </div>
                <div className="md:col-span-1 lg:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Funcionalidades</h3>
                        <ul className="mt-4 space-y-2">
                            {featureLinks.map(link => (
                                <li key={link.href}>
                                    <Link href={link.href} className="text-sm text-gray-500 hover:text-gray-900">{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Acceso Rápido</h3>
                        <ul className="mt-4 space-y-2">
                            {accessLinks.map(link => (
                                <li key={link.href}>
                                    <Link href={link.href} className="text-sm text-gray-500 hover:text-gray-900">{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Ayuda</h3>
                        <ul className="mt-4 space-y-2">
                            {helpLinks.map(link => (
                                <li key={link.href}>
                                    <Link href={link.href} className="text-sm text-gray-500 hover:text-gray-900">{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Legal</h3>
                        <ul className="mt-4 space-y-2">
                            {legalLinks.map(link => (
                                <li key={link.href}>
                                    <Link href={link.href} className="text-sm text-gray-500 hover:text-gray-900">{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
            <div className="mt-8 border-t border-gray-100 pt-8">
                <p className="text-center text-sm text-gray-400">
                    © {new Date().getFullYear()} Draiton. Todos los derechos reservados. Aplicación creada por Diego Gómez Marín.
                </p>
            </div>
        </div>
    </footer>
);

export default function V2PreviewPage() {
    return (
        <div className="min-h-screen bg-white text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
            <Navbar />
            <Hero />
            <IntegrationMarquee />
            <FeatureSection />
            <NewPricingSection />
            <AIShowcase />
            <FinalCTA />
            <ExactFooter />
        </div>
    );
}
