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
  Store,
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
  MessageCircle as MessageCircleIcon,
  Headphones,
  ShoppingCart,
  Package,
  CreditCard,
  Globe,
  Box,
  Truck,
  Receipt
} from 'lucide-react';
import Link from 'next/link';

export default function TiendaOnlineGuide() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      <Header />
      {/* Custom Page Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-lg">
                <Store className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Tienda Online</h1>
                <p className="text-sm text-gray-600">Conecta y gestiona tu tienda online con Draiton</p>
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
            <Badge variant="secondary" className="bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-800">
              <Store className="h-4 w-4 mr-1" />
              Tienda Online
            </Badge>
            <Badge variant="outline" className="border-emerald-200 text-emerald-700">
              <Star className="h-4 w-4 mr-1" />
              Esencial
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Conectar tu Tienda Online con Draiton
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende a integrar tu tienda online con Draiton para automatizar la gestión de pedidos, 
            facturación y control de inventario de forma eficiente.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-8 py-3">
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
                  <p className="text-gray-500 text-sm">Pedidos</p>
                  <p className="text-2xl font-bold text-gray-800">2.4K</p>
                </div>
                <div className="p-3 bg-emerald-100 rounded-lg">
                  <ShoppingCart className="h-6 w-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Productos</p>
                  <p className="text-2xl font-bold text-gray-800">847</p>
                </div>
                <div className="p-3 bg-teal-100 rounded-lg">
                  <Package className="h-6 w-6 text-teal-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Ventas</p>
                  <p className="text-2xl font-bold text-gray-800">€124K</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <CreditCard className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Automatización</p>
                  <p className="text-2xl font-bold text-gray-800">98%</p>
                </div>
                <div className="p-3 bg-cyan-100 rounded-lg">
                  <Zap className="h-6 w-6 text-cyan-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        {isMounted ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
            <TabsList className="grid w-full grid-cols-4 mb-8 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="setup" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Box className="h-4 w-4" />
                <span>Configuración</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Zap className="h-4 w-4" />
                <span>Características</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircleIcon className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-emerald-600" />
                    <span>Introducción a la Integración de Tiendas Online</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué es la Integración de Tiendas Online?</h3>
                      <p className="text-gray-700 mb-4">
                        La integración de tu tienda online con Draiton permite sincronizar automáticamente tus pedidos, 
                        productos, clientes y transacciones financieras entre ambas plataformas para una gestión unificada.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Sincronización automática de pedidos</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Actualización en tiempo real de inventario</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Generación automática de facturas</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-6 border border-emerald-100">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Lightbulb className="h-5 w-5 text-yellow-500 mr-2" />
                        Beneficios Clave
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start space-x-3">
                          <Shield className="h-5 w-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Reducción de errores:</strong> Elimina la entrada manual de datos</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-teal-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Ahorro de tiempo:</strong> Automatiza procesos repetitivos</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-cyan-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Visibilidad completa:</strong> Control total de tu negocio</span>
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
                    <Box className="h-6 w-6 text-emerald-600" />
                    <span>Guía de Configuración Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Preparación de tu Tienda Online</h3>
                        <p className="text-gray-700 mb-3">
                          Asegúrate de tener credenciales API disponibles en tu plataforma de comercio electrónico.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Plataformas compatibles: Shopify, WooCommerce, Magento, PrestaShop, etc.</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Conecta tu Tienda a Draiton</h3>
                        <p className="text-gray-700 mb-3">
                          Ingresa a la sección de conexiones y selecciona tu plataforma de comercio electrónico.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                            <h4 className="font-medium text-emerald-900 mb-2">Opción API</h4>
                            <p className="text-sm text-emerald-800">Credenciales de API y URL de tu tienda</p>
                          </div>
                          <div className="bg-teal-50 rounded-lg p-4 border border-teal-200">
                            <h4 className="font-medium text-teal-900 mb-2">Opción Plugin</h4>
                            <p className="text-sm text-teal-800">Instala el plugin de Draiton en tu tienda</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Configura la Sincronización</h3>
                        <p className="text-gray-700 mb-3">
                          Define qué datos quieres sincronizar y con qué frecuencia.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">Pedidos</Badge>
                          <Badge variant="secondary" className="bg-teal-100 text-teal-800">Productos</Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Clientes</Badge>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">Inventario</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Prueba y Verifica</h3>
                        <p className="text-gray-700 mb-3">
                          Realiza una prueba de sincronización y verifica que todos los datos se transfieran correctamente.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Conexión establecida</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Correcto</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Sincronización inicial</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Completado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Actualizaciones automáticas</span>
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
                    <Zap className="h-6 w-6 text-emerald-600" />
                    <span>Características Avanzadas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-emerald-100 rounded-lg w-fit mb-3">
                          <ShoppingCart className="h-6 w-6 text-emerald-600" />
                        </div>
                        <CardTitle className="text-lg">Sincronización de Pedidos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Importa automáticamente todos los pedidos de tu tienda online para su seguimiento y gestión.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Automático</Badge>
                          <Badge variant="outline">Real-time</Badge>
                          <Badge variant="outline">Seguimiento</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-teal-100 rounded-lg w-fit mb-3">
                          <Package className="h-6 w-6 text-teal-600" />
                        </div>
                        <CardTitle className="text-lg">Gestión de Inventario</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Mantiene actualizado el stock entre tu tienda online y tu sistema de gestión.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Stock</Badge>
                          <Badge variant="outline">Alertas</Badge>
                          <Badge variant="outline">Reposición</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-cyan-100 rounded-lg w-fit mb-3">
                          <Receipt className="h-6 w-6 text-cyan-600" />
                        </div>
                        <CardTitle className="text-lg">Facturación Automática</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Genera facturas automáticamente para cada pedido completado en tu tienda online.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Verifactu</Badge>
                          <Badge variant="outline">PDF</Badge>
                          <Badge variant="outline">Envío</Badge>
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
                  <AccordionTrigger>¿Qué plataformas de comercio electrónico son compatibles?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Actualmente soportamos integraciones con las principales plataformas de comercio electrónico 
                      incluyendo Shopify, WooCommerce, Magento, PrestaShop, BigCommerce, Wix Stores y otras. 
                      También ofrecemos APIs abiertas para integraciones personalizadas.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Es segura la conexión entre mi tienda y Draiton?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, utilizamos estándares de seguridad de la industria para proteger tus datos. Todas las 
                      comunicaciones entre tu tienda y Draiton están encriptadas con SSL/TLS. Además, solo 
                      solicitamos los permisos mínimos necesarios para la integración y puedes revocar el acceso 
                      en cualquier momento.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Cómo se sincronizan los productos y precios?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      La sincronización se puede configurar en ambos sentidos o unidireccional según tus necesidades. 
                      Puedes elegir que los cambios en precios o disponibilidad se reflejen automáticamente en tu 
                      tienda online o que solo se lean los datos para fines de control interno. La frecuencia de 
                      sincronización puede configurarse desde cada hora hasta cada minuto.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Qué pasa con los pedidos ya existentes?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700 mb-3">
                      Durante la configuración inicial puedes elegir:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>Sincronizar solo pedidos futuros</li>
                      <li>Importar pedidos históricos (hasta 90 días atrás)</li>
                      <li>Seleccionar rangos de fechas específicos</li>
                      <li>Importar solo pedidos con ciertos estados (completados, pendientes, etc.)</li>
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
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">¿Listo para integrar tu tienda online?</h2>
          <p className="text-emerald-100 mb-6 max-w-2xl mx-auto">
            Conecta tu tienda online con Draiton y automatiza la gestión de pedidos, 
            facturación y control de inventario de forma eficiente.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-emerald-600 hover:bg-gray-100 px-8 py-3">
              <Link href="/seleccionar-plan">
                <User className="h-5 w-5 mr-2" />
                Probar Gratis
              </Link>
            </Button>
            <Button size="lg" asChild className="bg-emerald-500 text-white hover:bg-emerald-600 px-8 py-3">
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
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="p-3 bg-blue-100 rounded-lg w-fit mb-4">
                  <Receipt className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="font-semibold mb-2">Facturación Electrónica</h4>
                <p className="text-gray-600 text-sm">Emite facturas electrónicas con Verifactu</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="p-3 bg-purple-100 rounded-lg w-fit mb-4">
                  <MessageCircleIcon className="h-6 w-6 text-purple-600" />
                </div>
                <h4 className="font-semibold mb-2">Marketing con IA</h4>
                <p className="text-gray-600 text-sm">Crea contenido para redes sociales con IA</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="p-3 bg-amber-100 rounded-lg w-fit mb-4">
                  <Calendar className="h-6 w-6 text-amber-600" />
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