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
  FileText,
  User,
  Calendar,
  CheckCircle,
  AlertCircle,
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
  MessageCircle,
  Headphones,
  Receipt,
  CreditCard,
  Globe
} from 'lucide-react';
import Link from 'next/link';

export default function FacturacionElectronicaGuide() {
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
                <FileText className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Facturación Electrónica</h1>
                <p className="text-sm text-gray-600">Emite y gestiona facturas electrónicas con Verifactu</p>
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
              <FileText className="h-4 w-4 mr-1" />
              Facturación Electrónica
            </Badge>
            <Badge variant="outline" className="border-amber-200 text-amber-700">
              <Star className="h-4 w-4 mr-1" />
              Obligatorio
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Facturación Electrónica con Verifactu
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende a emitir facturas electrónicas que cumplan con la legislación vigente y se integren con el sistema Verifactu de la AEAT.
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
                  <p className="text-gray-500 text-sm">Facturas Emitidas</p>
                  <p className="text-2xl font-bold text-gray-800">12.4K</p>
                </div>
                <div className="p-3 bg-amber-100 rounded-lg">
                  <FileText className="h-6 w-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Clientes</p>
                  <p className="text-2xl font-bold text-gray-800">847</p>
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
                  <p className="text-gray-500 text-sm">Con Verifactu</p>
                  <p className="text-2xl font-bold text-gray-800">92%</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Shield className="h-6 w-6 text-blue-600" />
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
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="setup" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <FileText className="h-4 w-4" />
                <span>Configuración</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Zap className="h-4 w-4" />
                <span>Características</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircle className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-amber-600" />
                    <span>Introducción a la Facturación Electrónica</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué es la Facturación Electrónica?</h3>
                      <p className="text-gray-700 mb-4">
                        La facturación electrónica es la emisión, envío y recepción de facturas en formato electrónico, 
                        con validez legal plena y cumplimiento de los requisitos establecidos por la Administración Tributaria.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Documentos con firma electrónica</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Validez legal ante la AEAT</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Integración con Verifactu</p>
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
                          <span><strong>Cumplimiento legal:</strong> Cumple con la Ley 25/2013 y RD 1619/2012</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-orange-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Mayor eficiencia:</strong> Automatiza procesos y reduce errores</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Ahorro de costes:</strong> Reduce papel, impresión y envío físico</span>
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
                    <FileText className="h-6 w-6 text-amber-600" />
                    <span>Guía de Configuración Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Configura tu Perfil Fiscal</h3>
                        <p className="text-gray-700 mb-3">
                          Asegúrate de que tus datos fiscales estén completos y actualizados en la configuración de tu perfil.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Ruta: Perfil → Configuración → Datos Fiscales</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Activa Verifactu</h3>
                        <p className="text-gray-700 mb-3">
                          Habilita la integración con Verifactu para enviar automáticamente tus facturas electrónicas.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                            <h4 className="font-medium text-amber-900 mb-2">Opción Automática</h4>
                            <p className="text-sm text-amber-800">Todas las facturas se envían a Verifactu</p>
                          </div>
                          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                            <h4 className="font-medium text-blue-900 mb-2">Opción Manual</h4>
                            <p className="text-sm text-blue-800">Seleccionar facturas individualmente</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Crea tu Primera Factura</h3>
                        <p className="text-gray-700 mb-3">
                          Genera tu primera factura electrónica con todos los campos obligatorios cumplimentados.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-amber-100 text-amber-800">Cliente</Badge>
                          <Badge variant="secondary" className="bg-green-100 text-green-800">Productos</Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Impuestos</Badge>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">Verifactu</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Envía y Verifica</h3>
                        <p className="text-gray-700 mb-3">
                          Envía la factura electrónica y verifica su correcto registro en el sistema Verifactu.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Generar factura</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Completado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Enviar a Verifactu</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Completado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Obtener código QR</span>
                            <Badge variant="outline" className="border-red-200 text-red-700">Pendiente</Badge>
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
                          <Shield className="h-6 w-6 text-amber-600" />
                        </div>
                        <CardTitle className="text-lg">Verifactu</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Integra tu sistema con el servicio oficial de la AEAT para el registro de facturación electrónica.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">AEAT</Badge>
                          <Badge variant="outline">Legal</Badge>
                          <Badge variant="outline">Seguro</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-green-100 rounded-lg w-fit mb-3">
                          <Receipt className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-lg">Extractor IA</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Sube facturas en PDF o imagen y la IA extraerá automáticamente todos los datos.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">IA</Badge>
                          <Badge variant="outline">Automático</Badge>
                          <Badge variant="outline">Preciso</Badge>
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
                          Genera informes detallados sobre facturación, impuestos y cumplimiento fiscal.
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
                  <AccordionTrigger>¿Qué es Verifactu y por qué es importante?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Verifactu es el sistema de la Agencia Estatal de Administración Tributaria (AEAT) para la lectura, 
                      validación y custodia de facturas electrónicas. Es importante porque garantiza la autenticidad, 
                      integridad y conservación de las facturas electrónicas, cumpliendo con los requisitos legales 
                      establecidos en la Ley 25/2013 y el Real Decreto 1619/2012.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Es obligatoria la facturación electrónica?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      La facturación electrónica es obligatoria para determinadas operaciones según la normativa vigente. 
                      Desde el 1 de enero de 2024, todas las facturas entre empresas y profesionales deben emitirse 
                      en formato electrónico y registrarse en sistemas como Verifactu. Las administraciones públicas 
                      ya exigían facturación electrónica desde 2014.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Cómo puedo integrar mi sistema con Verifactu?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Nuestro sistema ofrece integración directa con Verifactu a través de API. Simplemente activa la opción 
                      en la configuración de facturación y todas tus facturas electrónicas se enviarán automáticamente 
                      al sistema de la AEAT. También puedes enviar facturas individualmente o en lotes según tus necesidades.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Qué ventajas tiene usar Verifactu con Draiton?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700 mb-3">
                      Las principales ventajas son:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>Cumplimiento automático con la legislación vigente</li>
                      <li>Generación de códigos QR para verificar autenticidad</li>
                      <li>Registro inmediato en el sistema de la AEAT</li>
                      <li>Reducción de errores y mejora de la trazabilidad</li>
                      <li>Integración con otros módulos de gestión fiscal</li>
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
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">¿Listo para emitir facturas electrónicas?</h2>
          <p className="text-amber-100 mb-6 max-w-2xl mx-auto">
            Comienza a emitir facturas electrónicas que cumplan con toda la legislación vigente 
            y se integren con el sistema Verifactu de la AEAT.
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
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/gestion-nominas'}>
              <CardContent className="p-6">
                <div className="p-3 bg-blue-100 rounded-lg w-fit mb-4">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="font-semibold mb-2">Gestión de Nóminas</h4>
                <p className="text-gray-600 text-sm">Aprende a calcular nóminas de forma eficiente</p>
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
                <div className="p-3 bg-green-100 rounded-lg w-fit mb-4">
                  <Shield className="h-6 w-6 text-green-600" />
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