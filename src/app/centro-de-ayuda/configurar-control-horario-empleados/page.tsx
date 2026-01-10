'use client';

import { Metadata } from 'next';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Header } from '@/components/landing/header';
import { Footer } from '@/components/landing/footer';
import {
  Clock,
  User,
  Calendar,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Play,
  Users,
  Settings,
  FileText,
  Star,
  ArrowRight,
  Shield,
  Zap,
  Target,
  Lightbulb,
  Monitor,
  Smartphone,
  BarChart3,
  TrendingUp,
  MessageCircle,
  Headphones
} from 'lucide-react';
import Link from 'next/link';

// Definir la metadata como variable global en lugar de exportarla
// Esto se hace así porque no podemos tener metadata exportada en un componente cliente
// La metadata se define en un archivo separado metadata.ts o se maneja de otra manera

export default function ControlHorarioGuide() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header />
      {/* Custom Page Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                <Clock className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Control Horario</h1>
                <p className="text-sm text-gray-600">Gestiona eficientemente el tiempo de tus empleados</p>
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
            <Badge variant="secondary" className="bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800">
              <Clock className="h-4 w-4 mr-1" />
              Control Horario
            </Badge>
            <Badge variant="outline" className="border-green-200 text-green-700">
              <Star className="h-4 w-4 mr-1" />
              Esencial
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Configurar el Control Horario para Empleados
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende cómo implementar un sistema de control horario eficiente que cumpla con la legislación laboral 
            y optimice la productividad de tu equipo.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3">
              <Link href="/tutoriales-video">
                <Play className="h-5 w-5 mr-2" />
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
                  <p className="text-gray-500 text-sm">Empleados Activos</p>
                  <p className="text-2xl font-bold text-gray-800">124</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Horas Controladas</p>
                  <p className="text-2xl font-bold text-gray-800">2.4K</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Proyectos Activos</p>
                  <p className="text-2xl font-bold text-gray-800">18</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Target className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Cumplimiento</p>
                  <p className="text-2xl font-bold text-gray-800">98%</p>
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
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="setup" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Settings className="h-4 w-4" />
                <span>Configuración</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Zap className="h-4 w-4" />
                <span>Características</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircle className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-blue-600" />
                    <span>Introducción al Control Horario</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué es el Control Horario?</h3>
                      <p className="text-gray-700 mb-4">
                        El control horario es un sistema que registra y gestiona las horas de trabajo de los empleados. 
                        Es fundamental para cumplir con la legislación laboral española y para una gestión eficiente de recursos humanos.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Registro preciso de entradas y salidas</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Seguimiento de horas extras y descansos</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Generación de informes y estadísticas</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-6 border border-blue-100">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Lightbulb className="h-5 w-5 text-yellow-500 mr-2" />
                        Beneficios Clave
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start space-x-3">
                          <Shield className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Cumplimiento legal:</strong> Cumple con la Ley de Registro Horario</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Mejora la productividad:</strong> Identifica patrones de trabajo</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-purple-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Automatización:</strong> Reduce tareas administrativas</span>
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
                    <Settings className="h-6 w-6 text-blue-600" />
                    <span>Guía de Configuración Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Accede al Panel de Control</h3>
                        <p className="text-gray-700 mb-3">
                          Inicia sesión en tu cuenta de Draiton y navega al apartado de "Control Horario" en el menú principal.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Ruta: Dashboard → Gestión → Control Horario → Configuración</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Configura las Horas de Trabajo</h3>
                        <p className="text-gray-700 mb-3">
                          Establece las horas de entrada y salida estándar para tu empresa, incluyendo tiempos de descanso.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                            <h4 className="font-medium text-blue-900 mb-2">Horario Estándar</h4>
                            <p className="text-sm text-blue-800">Lunes a Viernes: 9:00 - 18:00</p>
                            <p className="text-sm text-blue-800">Descanso: 13:00 - 14:00</p>
                          </div>
                          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                            <h4 className="font-medium text-green-900 mb-2">Horas Flexibles</h4>
                            <p className="text-sm text-green-800">Entrada: 8:00 - 10:00</p>
                            <p className="text-sm text-green-800">Salida: 17:00 - 19:00</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Agrega a tus Empleados</h3>
                        <p className="text-gray-700 mb-3">
                          Invita a tus empleados al sistema de control horario. Pueden acceder a través de la web o la app móvil.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Web</Badge>
                          <Badge variant="secondary" className="bg-green-100 text-green-800">App Móvil</Badge>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">QR</Badge>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800">Biometría</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Personaliza las Notificaciones</h3>
                        <p className="text-gray-700 mb-3">
                          Configura recordatorios y alertas para mejorar la adherencia al horario.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Recordatorio de entrada</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Activado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Alerta de horas extras</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Activado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Notificación de cierre</span>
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
                    <Zap className="h-6 w-6 text-blue-600" />
                    <span>Características Avanzadas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-blue-100 rounded-lg w-fit mb-3">
                          <Smartphone className="h-6 w-6 text-blue-600" />
                        </div>
                        <CardTitle className="text-lg">App Móvil</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Tus empleados pueden registrar su entrada y salida desde cualquier lugar con la app móvil.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">iOS</Badge>
                          <Badge variant="outline">Android</Badge>
                          <Badge variant="outline">Web</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-green-100 rounded-lg w-fit mb-3">
                          <Calendar className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-lg">Control por Proyectos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Asigna horas de trabajo a proyectos específicos para un seguimiento detallado.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Tareas</Badge>
                          <Badge variant="outline">Proyectos</Badge>
                          <Badge variant="outline">Clientes</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-purple-100 rounded-lg w-fit mb-3">
                          <BarChart3 className="h-6 w-6 text-purple-600" />
                        </div>
                        <CardTitle className="text-lg">Informes Avanzados</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Genera informes detallados sobre productividad, cumplimiento y horas extras.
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
                  <AccordionTrigger>¿Es obligatorio el control horario en España?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, según la Ley 3/2012 de 8 de marzo, es obligatorio para todas las empresas disponer de un sistema 
                      de registro horario que recoja la jornada diaria de los trabajadores. El registro debe ser fiable, 
                      inalterable y accesible tanto para los trabajadores como para la Inspección de Trabajo.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Cómo se garantiza la privacidad de los datos?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Nuestro sistema cumple con el Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica 
                      de Protección de Datos (LOPD). Todos los datos horarios se almacenan de forma segura y cifrada, 
                      y solo pueden ser accedidos por personal autorizado. Los empleados tienen derecho a acceso, 
                      rectificación y supresión de sus datos.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Puedo integrar el control horario con otros sistemas?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, nuestro sistema ofrece APIs y conectores para integrarse con sistemas de nómina, 
                      contabilidad y recursos humanos. También ofrecemos exportaciones en múltiples formatos 
                      para facilitar la integración con otros softwers.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Qué métodos de registro están disponibles?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700 mb-3">
                      Ofrecemos múltiples métodos de registro para adaptarnos a diferentes necesidades:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>Registro web desde cualquier navegador</li>
                      <li>App móvil para iOS y Android</li>
                      <li>Lector de QR para puntos de acceso</li>
                      <li>Biometría (huella digital, reconocimiento facial)</li>
                      <li>Registro por IP para control en oficina</li>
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
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">¿Listo para implementar el control horario?</h2>
          <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
            Comienza a gestionar eficientemente las horas de trabajo de tu equipo con nuestro sistema 
            de control horario que cumple con la legislación vigente.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-3">
              <Link href="/seleccionar-plan">
                <User className="h-5 w-5 mr-2" />
                Probar Gratis
              </Link>
            </Button>
            <Button size="lg" asChild className="bg-blue-500 text-white hover:bg-blue-600 px-8 py-3">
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
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/gestion-nominas'}>
              <CardContent className="p-6">
                <div className="p-3 bg-green-100 rounded-lg w-fit mb-4">
                  <FileText className="h-6 w-6 text-green-600" />
                </div>
                <h4 className="font-semibold mb-2">Gestión de Nóminas</h4>
                <p className="text-gray-600 text-sm">Aprende a calcular nóminas de forma eficiente</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/configurar-control-horario-empleados'}>
              <CardContent className="p-6">
                <div className="p-3 bg-blue-100 rounded-lg w-fit mb-4">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="font-semibold mb-2">Contratación de Empleados</h4>
                <p className="text-gray-600 text-sm">Guía completa sobre contratación laboral</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/proteger-datos'}>
              <CardContent className="p-6">
                <div className="p-3 bg-purple-100 rounded-lg w-fit mb-4">
                  <Shield className="h-6 w-6 text-purple-600" />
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