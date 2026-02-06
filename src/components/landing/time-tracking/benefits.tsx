'use client';

import { Shield, TrendingUp, Zap, FileJson } from 'lucide-react';

const stats = [
    { value: '40%', label: 'Ahorro de tiempo en gestión RRHH' },
    { value: '100%', label: 'Cumplimiento normativo' },
    { value: '0', label: 'Errores en nóminas' },
    { value: '24/7', label: 'Acceso para empleados' },
];

export function TimeTrackingBenefits() {
    return (
        <section className="py-24 bg-white">
            <div className="container mx-auto px-4">

                {/* Compliance Banner */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-[2.5rem] p-8 md:p-12 text-white mb-24 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl -ml-16 -mb-16 pointer-events-none" />

                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-12 justify-between">
                        <div className="max-w-2xl">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 border border-white/20 text-white text-sm font-medium mb-6">
                                <Shield className="h-4 w-4" /> Normativa Española 2024
                            </div>
                            <h2 className="text-3xl md:text-4xl font-bold mb-6">Evita multas y cumple la ley sin esfuerzo</h2>
                            <p className="text-blue-100 text-lg leading-relaxed mb-8">
                                El control horario es obligatorio para todas las empresas en España. Draiton genera automáticamente los informes requeridos ante una inspección de trabajo, garantiza la inalterabilidad de los registros y guarda los datos durante 4 años.
                            </p>
                            <div className="flex flex-wrap gap-4">
                                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm">
                                    <FileJson className="h-5 w-5 text-blue-200" /> Exportación a Excel/PDF
                                </div>
                                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm">
                                    <Shield className="h-5 w-5 text-blue-200" /> Custodia Digital
                                </div>
                            </div>
                        </div>
                        {/* Visual element for compliance */}
                        <div className="bg-white text-gray-900 p-6 rounded-2xl shadow-2xl max-w-sm w-full transform rotate-3 hover:rotate-0 transition-transform duration-500">
                            <div className="border-b border-gray-100 pb-4 mb-4 flex justify-between items-center">
                                <span className="font-bold">Informe Inspección</span>
                                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">Oficial</span>
                            </div>
                            <div className="space-y-3">
                                <div className="h-2 bg-gray-100 rounded w-3/4" />
                                <div className="h-2 bg-gray-100 rounded w-full" />
                                <div className="h-2 bg-gray-100 rounded w-5/6" />
                                <div className="h-2 bg-gray-100 rounded w-1/2" />
                            </div>
                            <div className="mt-6 flex items-center justify-between">
                                <div className="flex -space-x-2">
                                    <div className="h-8 w-8 rounded-full bg-blue-100 border-2 border-white" />
                                    <div className="h-8 w-8 rounded-full bg-green-100 border-2 border-white" />
                                </div>
                                <div className="text-green-600 font-bold text-sm flex items-center gap-1">
                                    <Shield className="h-4 w-4" /> Validado
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 border-b border-gray-100 pb-20">
                    {stats.map((stat, idx) => (
                        <div key={idx} className="text-center">
                            <div className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">{stat.value}</div>
                            <div className="text-gray-500 font-medium">{stat.label}</div>
                        </div>
                    ))}
                </div>

                {/* Additional Benefits */}
                <div className="grid md:grid-cols-3 gap-12 pt-20">
                    <div className="space-y-4">
                        <div className="h-12 w-12 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
                            <Zap className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">Rápida Implementación</h3>
                        <p className="text-gray-600">Configura turnos, horarios y empleados en minutos. Importa tus datos desde Excel y empieza hoy mismo.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                            <TrendingUp className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">Analítica de RRHH</h3>
                        <p className="text-gray-600">Detecta patrones de absentismo, horas extra y retrasos. Toma decisiones basadas en datos reales.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
                            <Shield className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">Seguridad Grado Bancario</h3>
                        <p className="text-gray-600">Tus datos están encriptados y protegidos con copias de seguridad diarias. Cumplimiento RGPD total.</p>
                    </div>
                </div>

            </div>
        </section>
    );
}
