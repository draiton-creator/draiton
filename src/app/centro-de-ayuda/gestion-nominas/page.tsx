'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Header } from '@/components/landing/header';
import { Footer } from '@/components/landing/footer';
import {
  Calculator,
  User,
  Calendar,
  CheckCircle,
  AlertCircle,
  BookOpen,
  FileText,
  Star,
  ArrowRight,
  Shield,
  Zap,
  Target,
  Lightbulb,
  Monitor,
  DollarSign,
  BarChart3,
  TrendingUp,
  MessageCircle,
  Headphones
} from 'lucide-react';
import Link from 'next/link';

export default function NominaGuide() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-teal-50 to-cyan-50">
      <Header />
      {/* Custom Page Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg">
                <Calculator className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Gestión de Nóminas</h1>
                <p className="text-sm text-gray-600">Gestiona eficientemente las nóminas de tu equipo</p>
              </div>
            </div>
            <Link href="/centro-de-ayuda">
              <Button variant="outline" className="flex items-center space-x-2">
                <ArrowRight className="h-4 w-4 rotate-180" />
                <span>Volver al Centro de Ayuda</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center space-x-2 mb-4">
            <Badge variant="secondary" className="bg-gradient-to-r from-green-100 to-teal-100 text-green-800">
              <Calculator className="h-4 w-4 mr-1" />
              Gestión de Nóminas
            </Badge>
            <Badge variant="outline" className="border-green-200 text-green-700">
              <Star className="h-4 w-4 mr-1" />
              Esencial
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Gestión de Nóminas para Empresas
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende cómo calcular, generar y gestionar nóminas de forma eficiente y cumpliendo con la legislación laboral vigente.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild className="bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white px-8 py-3">
              <Link href="/tutoriales-video">
                <FileText className="h-5 w-5 mr-2" />
                Ver Tutorial en Video
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Empleados</p>
                  <p className="text-2xl font-bold text-gray-800">87</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <User className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Nóminas Mensuales</p>
                  <p className="text-2xl font-bold text-gray-800">2.6K</p>
                </div>
                <div className="p-3 bg-teal-100 rounded-lg">
                  <DollarSign className="h-6 w-6 text-teal-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Ahorro Tiempo</p>
                  <p className="text-2xl font-bold text-gray-800">75%</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Target className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Cumplimiento</p>
                  <p className="text-2xl font-bold text-gray-800">100%</p>
                </div>
                <div className="p-3 bg-orange-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        {isMounted ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
            <TabsList className="grid w-full grid-cols-4 mb-8 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-green-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="setup" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-green-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <FileText className="h-4 w-4" />
                <span>Configuración</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-green-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Zap className="h-4 w-4" />
                <span>Características</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-green-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircle className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-green-600" />
                    <span>Introducción a la Gestión de Nóminas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué es la Gestión de Nóminas?</h3>
                      <p className="text-gray-700 mb-4">
                        La gestión de nóminas es el proceso de cálculo, elaboración y pago de los salarios de los empleados, 
                        incluyendo deducciones fiscales, cotizaciones sociales y otros conceptos retributivos.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Cálculo automático de nóminas</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Cumplimiento legal y normativo</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Generación de informes y estadísticas</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-lg p-6 border border-green-100">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Lightbulb className="h-5 w-5 text-yellow-500 mr-2" />
                        Beneficios Clave
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start space-x-3">
                          <Shield className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Cumplimiento legal:</strong> Cumple con la legislación laboral y fiscal</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-teal-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Reducción de errores:</strong> Automatiza cálculos complejos</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Ahorro de tiempo:</strong> Procesa nóminas en minutos</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="setup" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <FileText className="h-6 w-6 text-green-600" />
                    <span>Guía de Configuración Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Agrega tus Empleados</h3>
                        <p className="text-gray-700 mb-3">
                          Registra a todos tus empleados con sus datos personales, contrato y condiciones laborales.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Ruta: Dashboard → Recursos Humanos → Empleados → Nuevo Empleado</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Configura Conceptos Salariales</h3>
                        <p className="text-gray-700 mb-3">
                          Define los conceptos que se incluirán en las nóminas: salario base, complementos, pagas extras, etc.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                            <h4 className="font-medium text-green-900 mb-2">Percepciones</h4>
                            <p className="text-sm text-green-800">Salario base, complementos, horas extras</p>
                          </div>
                          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                            <h4 className="font-medium text-red-900 mb-2">Deducciones</h4>
                            <p className="text-sm text-red-800">IRPF, Seguridad Social, préstamos</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Define Períodos de Liquidación</h3>
                        <p className="text-gray-700 mb-3">
                          Establece los períodos en los que se generarán las nóminas (mensual, quincenal, etc.).
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-green-100 text-green-800">Mensual</Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Quincenal</Badge>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">Semestral</Badge>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800">Anual</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Personaliza Plantillas</h3>
                        <p className="text-gray-700 mb-3">
                          Crea plantillas de nómina personalizadas según las necesidades de tu empresa.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Diseño personalizado</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Activado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Firmas electrónicas</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Activado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Envío automático</span>
                            <Badge variant="outline" className="border-red-200 text-red-700">Desactivado</Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="features" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <Zap className="h-6 w-6 text-green-600" />
                    <span>Características Avanzadas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-green-100 rounded-lg w-fit mb-3">
                          <DollarSign className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-lg">Cálculo Automático</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Calcula automáticamente nóminas con todas las retenciones y cotizaciones aplicables.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">IRPF</Badge>
                          <Badge variant="outline">SS</Badge>
                          <Badge variant="outline">Paga Extra</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-teal-100 rounded-lg w-fit mb-3">
                          <Calendar className="h-6 w-6 text-teal-600" />
                        </div>
                        <CardTitle className="text-lg">Control de Asistencia</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Integra el control de asistencia con la generación de nóminas para cálculos precisos.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Horas</Badge>
                          <Badge variant="outline">Vacaciones</Badge>
                          <Badge variant="outline">Permisos</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-blue-100 rounded-lg w-fit mb-3">
                          <BarChart3 className="h-6 w-6 text-blue-600" />
                        </div>
                        <CardTitle className="text-lg">Informes Avanzados</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Genera informes detallados sobre costes salariales, evolución histórica y tendencias.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">PDF</Badge>
                          <Badge variant="outline">Excel</Badge>
                          <Badge variant="outline">Gráficos</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faq" className="space-y-8">
              <Accordion type="single" collapsible className="w-full space-y-4">
                <AccordionItem value="item-1">
                  <AccordionTrigger>¿Cómo se calculan las nóminas en Draiton?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Nuestro sistema de cálculo de nóminas aplica automáticamente las últimas tablas de IRPF y cotizaciones 
                      de la Seguridad Social. Simplemente introduces los datos del empleado y el sistema realiza los cálculos 
                      conforme a la legislación vigente.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Es seguro el tratamiento de datos personales?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, cumplimos con el Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica de Protección 
                      de Datos (LOPD). Todos los datos sensibles se almacenan con encriptación de nivel bancario y solo 
                      pueden ser accedidos por personal autorizado.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Puedo integrar la gestión de nóminas con otros sistemas?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, ofrecemos APIs y conectores para integrarse con sistemas de contabilidad, recursos humanos y 
                      banca electrónica. También puedes exportar nóminas en múltiples formatos para facilitar la integración 
                      con otros softwares.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Qué documentos se generan con cada nómina?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700 mb-3">
                      Por cada nómina generada, se crea:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>Recibo de nómina firmado electrónicamente</li>
                      <li>Justificante de cotizaciones a la Seguridad Social</li>
                      <li>Declaración resumida para la AEAT</li>
                      <li>Resumen de gastos para la empresa</li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="mb-12 p-8 bg-gray-50 rounded-xl">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-200 rounded w-1/4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        )}

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">¿Listo para automatizar la gestión de nóminas?</h2>
          <p className="text-green-100 mb-6 max-w-2xl mx-auto">
            Comienza a gestionar eficientemente las nóminas de tu equipo con nuestro sistema 
            que cumple con toda la legislación vigente.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-green-600 hover:bg-gray-100 px-8 py-3">
              <Link href="/seleccionar-plan">
                <User className="h-5 w-5 mr-2" />
                Probar Gratis
              </Link>
            </Button>
            <Button size="lg" asChild className="bg-teal-500 text-white hover:bg-teal-600 px-8 py-3">
              <Link href="/soporte">
                <Headphones className="h-5 w-5 mr-2" />
                Soporte
              </Link>
            </Button>
          </div>
        </div>

        {/* Related Articles */}
        <div className="mb-12">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Artículos Relacionados</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/facturacion-electronica'}>
              <CardContent className="p-6">
                <div className="p-3 bg-blue-100 rounded-lg w-fit mb-4">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="font-semibold mb-2">Facturación Electrónica</h4>
                <p className="text-gray-600 text-sm">Aprende a emitir facturas electrónicas</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/configurar-control-horario-empleados'}>
              <CardContent className="p-6">
                <div className="p-3 bg-purple-100 rounded-lg w-fit mb-4">
                  <Calendar className="h-6 w-6 text-purple-600" />
                </div>
                <h4 className="font-semibold mb-2">Control Horario</h4>
                <p className="text-gray-600 text-sm">Gestiona las horas de trabajo de tu equipo</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/proteger-datos'}>
              <CardContent className="p-6">
                <div className="p-3 bg-yellow-100 rounded-lg w-fit mb-4">
                  <Shield className="h-6 w-6 text-yellow-600" />
                </div>
                <h4 className="font-semibold mb-2">Cumplimiento Legal</h4>
                <p className="text-gray-600 text-sm">Obligaciones legales para autónomos y empresas</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}