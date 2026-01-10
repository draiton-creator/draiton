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
  Bell,
  User,
  Calendar,
  CheckCircle,
  AlertTriangle,
  BookOpen,
  Play,
  Star,
  ArrowRight,
  Shield,
  Zap,
  Target,
  Lightbulb,
  Monitor,
  BarChart3,
  TrendingUp,
  MessageCircle as MessageCircleIcon,
  Headphones,
  AlertCircle,
  Clock,
  FileText,
  Euro,
  CalendarCheck,
  Mail,
  Smartphone,
  Settings,
  ShieldCheck
} from 'lucide-react';
import Link from 'next/link';

export default function AlertasImpuestosGuide() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50">
      <Header />
      {/* Custom Page Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-amber-500 to-orange-600 rounded-lg">
                <Bell className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Alertas de Impuestos</h1>
                <p className="text-sm text-gray-600">Configura recordatorios y alertas para cumplir con tus obligaciones fiscales</p>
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
            <Badge variant="secondary" className="bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800">
              <Bell className="h-4 w-4 mr-1" />
              Alertas Fiscales
            </Badge>
            <Badge variant="outline" className="border-red-200 text-red-700">
              <Star className="h-4 w-4 mr-1" />
              Importante
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Configurar Alertas de Impuestos
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende a configurar alertas personalizadas para cumplir con tus obligaciones fiscales 
            y nunca perder un plazo importante de declaración o pago de impuestos.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-8 py-3">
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
                  <p className="text-gray-500 text-sm">Alertas Activas</p>
                  <p className="text-2xl font-bold text-gray-800">12</p>
                </div>
                <div className="p-3 bg-amber-100 rounded-lg">
                  <Bell className="h-6 w-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Tipos de Impuestos</p>
                  <p className="text-2xl font-bold text-gray-800">8</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Euro className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Plazos Recordados</p>
                  <p className="text-2xl font-bold text-gray-800">100%</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Multas Evitadas</p>
                  <p className="text-2xl font-bold text-gray-800">€24K</p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        {isMounted ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
            <TabsList className="grid w-full grid-cols-4 mb-8 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="setup" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Settings className="h-4 w-4" />
                <span>Configuración</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Zap className="h-4 w-4" />
                <span>Características</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircleIcon className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-amber-600" />
                    <span>Introducción a las Alertas de Impuestos</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué son las Alertas de Impuestos?</h3>
                      <p className="text-gray-700 mb-4">
                        Las alertas de impuestos son recordatorios automáticos que te notifican sobre fechas importantes 
                        relacionadas con tus obligaciones fiscales, como declaraciones, pagos, vencimientos y presentaciones 
                        de modelos tributarios.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Recordatorios personalizados por tipo de impuesto</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Notificaciones por email, push y dashboard</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Integración con calendario fiscal oficial</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg p-6 border border-amber-100">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Lightbulb className="h-5 w-5 text-yellow-500 mr-2" />
                        Beneficios Clave
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start space-x-3">
                          <Shield className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Evita sanciones:</strong> Nunca pierdas un plazo importante</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Ahorro de tiempo:</strong> Gestión automatizada de obligaciones</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-purple-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Conformidad:</strong> Cumple con la normativa fiscal vigente</span>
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
                    <Settings className="h-6 w-6 text-amber-600" />
                    <span>Guía de Configuración Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Accede al Panel de Alertas</h3>
                        <p className="text-gray-700 mb-3">
                          Navega a la sección de impuestos y selecciona la opción de configurar alertas.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Ruta: Dashboard → Impuestos → Alertas → Configurar</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Selecciona Tipos de Impuestos</h3>
                        <p className="text-gray-700 mb-3">
                          Elige los impuestos para los que deseas recibir alertas.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                            <h4 className="font-medium text-amber-900 mb-2">Impuestos Directos</h4>
                            <ul className="text-sm text-amber-800 space-y-1">
                              <li>• IRPF (Modelo 111)</li>
                              <li>• Impuesto sobre Sociedades</li>
                              <li>• Declaración de la Renta</li>
                            </ul>
                          </div>
                          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                            <h4 className="font-medium text-blue-900 mb-2">Impuestos Indirectos</h4>
                            <ul className="text-sm text-blue-800 space-y-1">
                              <li>• IVA (Modelo 303)</li>
                              <li>• Impuesto de Actividades Económicas</li>
                              <li>• Modelos 347 y 340</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Personaliza las Notificaciones</h3>
                        <p className="text-gray-700 mb-3">
                          Configura cómo, cuándo y qué tipo de notificaciones deseas recibir.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Email</Badge>
                          <Badge variant="secondary" className="bg-green-100 text-green-800">Push</Badge>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">Dashboard</Badge>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800">SMS</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Establece Antelación</h3>
                        <p className="text-gray-700 mb-3">
                          Define con cuántos días de antelación deseas recibir las alertas.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Antelación por defecto</span>
                            <Badge variant="outline" className="border-amber-200 text-amber-700">7 días</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Recordatorios adicionales</span>
                            <Badge variant="outline" className="border-amber-200 text-amber-700">3 y 1 día</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Alertas urgentes</span>
                            <Badge variant="outline" className="border-red-200 text-red-700">12h antes</Badge>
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
                    <Zap className="h-6 w-6 text-amber-600" />
                    <span>Características Avanzadas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-amber-100 rounded-lg w-fit mb-3">
                          <CalendarCheck className="h-6 w-6 text-amber-600" />
                        </div>
                        <CardTitle className="text-lg">Calendario Fiscal</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Visualiza todos los vencimientos fiscales en un calendario integrado con alertas personalizadas.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Visual</Badge>
                          <Badge variant="outline">Personalizable</Badge>
                          <Badge variant="outline">Actualizado</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-green-100 rounded-lg w-fit mb-3">
                          <Mail className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-lg">Notificaciones Inteligentes</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Recibe alertas basadas en tu situación fiscal específica y obligaciones particulares.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">IA</Badge>
                          <Badge variant="outline">Personalizada</Badge>
                          <Badge variant="outline">Proactiva</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-blue-100 rounded-lg w-fit mb-3">
                          <Smartphone className="h-6 w-6 text-blue-600" />
                        </div>
                        <CardTitle className="text-lg">Alertas Push</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Recibe notificaciones directamente en tu dispositivo móvil para no perderte ningún plazo.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">iOS</Badge>
                          <Badge variant="outline">Android</Badge>
                          <Badge variant="outline">Instantánea</Badge>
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
                  <AccordionTrigger>¿Qué tipos de impuestos puedo monitorizar?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Puedes configurar alertas para todos los impuestos principales: IVA (Modelo 303), IRPF (Modelo 111), 
                      Impuesto sobre Sociedades, Declaración de la Renta, Modelos 347 y 340, Impuesto de Actividades Económicas (IAE), 
                      y otros impuestos locales y regionales. La plataforma se actualiza automáticamente con los cambios legislativos.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Puedo personalizar los plazos de las alertas?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, puedes personalizar completamente los plazos de las alertas. Puedes configurar notificaciones 
                      con diferentes antelaciones (por ejemplo, 15, 7 y 1 días antes del vencimiento) y elegir diferentes 
                      canales de notificación para cada tipo de alerta. También puedes establecer horarios específicos 
                      para recibir las notificaciones.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Cómo se actualizan los plazos fiscales?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Nuestro sistema se sincroniza automáticamente con las fechas oficiales publicadas por la Agencia 
                      Tributaria Española y otras administraciones competentes. Las actualizaciones se realizan en tiempo 
                      real y se notifican a todos los usuarios afectados. También puedes recibir alertas sobre cambios 
                      legislativos que puedan afectar a tus obligaciones fiscales.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Es seguro el manejo de mi información fiscal?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      La seguridad de tu información fiscal es nuestra máxima prioridad. Todos los datos se almacenan 
                      con cifrado de grado militar (AES-256), cumplimos con el RGPD y disponemos de certificaciones 
                      de seguridad como ISO 27001. Además, solo personal autorizado con contratos de confidencialidad 
                      tiene acceso restringido a los sistemas que manejan información fiscal.
                    </p>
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
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Configura tus alertas fiscales hoy</h2>
          <p className="text-amber-100 mb-6 max-w-2xl mx-auto">
            Asegúrate de cumplir con todas tus obligaciones fiscales sin preocuparte por fechas límite. 
            Nuestro sistema de alertas te notificará con anticipación para que estés siempre preparado.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-amber-600 hover:bg-gray-100 px-8 py-3">
              <Link href="/seleccionar-plan">
                <User className="h-5 w-5 mr-2" />
                Probar Gratis
              </Link>
            </Button>
            <Button size="lg" asChild className="bg-amber-500 text-white hover:bg-amber-600 px-8 py-3">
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
                <p className="text-gray-600 text-sm">Emite facturas con Verifactu y seguridad certificada</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/marketing-redes-sociales-ia'}>
              <CardContent className="p-6">
                <div className="p-3 bg-emerald-100 rounded-lg w-fit mb-4">
                  <MessageCircleIcon className="h-6 w-6 text-emerald-600" />
                </div>
                <h4 className="font-semibold mb-2">Marketing con IA</h4>
                <p className="text-gray-600 text-sm">Crea contenido para redes sociales con IA</p>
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
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}