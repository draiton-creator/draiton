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
  MessageCircle,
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
  Instagram,
  Facebook,
  Twitter,
  Linkedin,
  Mail,
  Image,
  Sparkles
} from 'lucide-react';
import Link from 'next/link';

export default function MarketingRedesSocialesGuide() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      <Header />
      {/* Custom Page Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Marketing con IA</h1>
                <p className="text-sm text-gray-600">Crea contenido impactante para redes sociales con IA</p>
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
            <Badge variant="secondary" className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-800">
              <MessageCircle className="h-4 w-4 mr-1" />
              Marketing con IA
            </Badge>
            <Badge variant="outline" className="border-purple-200 text-purple-700">
              <Star className="h-4 w-4 mr-1" />
              Estratégico
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Creación de Contenido para Redes Sociales con IA
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende a generar contenido atractivo y optimizado para redes sociales usando inteligencia artificial, 
            aumentando tu alcance y engagement de forma automática.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3">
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
                  <p className="text-gray-500 text-sm">Publicaciones</p>
                  <p className="text-2xl font-bold text-gray-800">3.2K</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <MessageCircleIcon className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Plataformas</p>
                  <p className="text-2xl font-bold text-gray-800">6</p>
                </div>
                <div className="p-3 bg-pink-100 rounded-lg">
                  <User className="h-6 w-6 text-pink-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Engagement</p>
                  <p className="text-2xl font-bold text-gray-800">42%</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Ahorro Tiempo</p>
                  <p className="text-2xl font-bold text-gray-800">78%</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <Zap className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        {isMounted ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
            <TabsList className="grid w-full grid-cols-4 mb-8 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-purple-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="setup" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-purple-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircle className="h-4 w-4" />
                <span>Configuración</span>
              </TabsTrigger>
              <TabsTrigger value="features" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-purple-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Zap className="h-4 w-4" />
                <span>Características</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-purple-500 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircleIcon className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-purple-600" />
                    <span>Introducción al Marketing con IA</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué es el Marketing con IA?</h3>
                      <p className="text-gray-700 mb-4">
                        El marketing con IA utiliza inteligencia artificial para crear, optimizar y distribuir contenido 
                        de manera más efectiva en redes sociales. Permite personalizar mensajes, predecir tendencias 
                        y automatizar campañas para maximizar el impacto.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Generación automática de contenido</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Optimización de horarios de publicación</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Análisis predictivo de engagement</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-6 border border-purple-100">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Lightbulb className="h-5 w-5 text-yellow-500 mr-2" />
                        Beneficios Clave
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start space-x-3">
                          <Shield className="h-5 w-5 text-purple-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Consistencia de marca:</strong> Mantiene el tono y estilo uniforme</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-pink-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Mayor eficiencia:</strong> Crea contenido en segundos en lugar de horas</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Escalabilidad:</strong> Multiplica tu presencia en redes sin esfuerzo adicional</span>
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
                    <MessageCircle className="h-6 w-6 text-purple-600" />
                    <span>Guía de Configuración Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Define tu Identidad de Marca</h3>
                        <p className="text-gray-700 mb-3">
                          Establece el tono, estilo y objetivos de tu contenido para que la IA pueda generar publicaciones coherentes.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Ruta: Dashboard → Marketing → Identidad de Marca</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Conecta tus Redes Sociales</h3>
                        <p className="text-gray-700 mb-3">
                          Integra tus cuentas de Instagram, Facebook, LinkedIn, Twitter y otras plataformas para publicar automáticamente.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                            <h4 className="font-medium text-purple-900 mb-2">Plataformas Disponibles</h4>
                            <div className="flex space-x-2">
                              <Instagram className="h-5 w-5 text-pink-500" />
                              <Facebook className="h-5 w-5 text-blue-500" />
                              <Linkedin className="h-5 w-5 text-blue-700" />
                              <Twitter className="h-5 w-5 text-blue-400" />
                            </div>
                          </div>
                          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                            <h4 className="font-medium text-green-900 mb-2">Autenticación</h4>
                            <p className="text-sm text-green-800">OAuth seguro con tokens de acceso</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Crea tu Primera Campaña</h3>
                        <p className="text-gray-700 mb-3">
                          Genera contenido para una campaña específica con objetivos claros y audiencia definida.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">Objetivo</Badge>
                          <Badge variant="secondary" className="bg-green-100 text-green-800">Audiencia</Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Tono</Badge>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800">Frecuencia</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Programa y Publica</h3>
                        <p className="text-gray-700 mb-3">
                          Programa tus publicaciones en los mejores horarios y deja que la IA optimice la distribución.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Generar contenido</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Completado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Optimizar para cada plataforma</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Completado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Programar publicación</span>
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
                    <Zap className="h-6 w-6 text-purple-600" />
                    <span>Características Avanzadas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-purple-100 rounded-lg w-fit mb-3">
                          <Sparkles className="h-6 w-6 text-purple-600" />
                        </div>
                        <CardTitle className="text-lg">Generador de Contenido</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Crea publicaciones únicas y atractivas para cada plataforma social usando IA generativa.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">IA</Badge>
                          <Badge variant="outline">Creativo</Badge>
                          <Badge variant="outline">Personalizado</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-pink-100 rounded-lg w-fit mb-3">
                          <Image className="h-6 w-6 text-pink-600" />
                        </div>
                        <CardTitle className="text-lg">Generador de Imágenes</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Crea imágenes y visuales impactantes para acompañar tus publicaciones de redes sociales.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Visual</Badge>
                          <Badge variant="outline">IA</Badge>
                          <Badge variant="outline">Marca</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-blue-100 rounded-lg w-fit mb-3">
                          <BarChart3 className="h-6 w-6 text-blue-600" />
                        </div>
                        <CardTitle className="text-lg">Análisis de Rendimiento</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Mide el impacto de tus campañas con métricas detalladas y sugerencias de mejora.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Analytics</Badge>
                          <Badge variant="outline">IA</Badge>
                          <Badge variant="outline">Predictivo</Badge>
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
                  <AccordionTrigger>¿Cómo personaliza la IA el contenido para mi marca?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Nuestro sistema de IA aprende de tu identidad de marca, tono de voz, estilo visual y objetivos de marketing. 
                      Puedes proporcionar ejemplos de contenido exitoso, definir palabras clave específicas de tu industria y 
                      establecer directrices de estilo que la IA seguirá para generar contenido coherente con tu marca.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Qué plataformas sociales son compatibles?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Actualmente soportamos integración con Instagram, Facebook, LinkedIn, Twitter/X, TikTok y Pinterest. 
                      La IA adapta automáticamente el formato, longitud y estilo del contenido para optimizarlo en cada plataforma. 
                      También ofrecemos soporte para blogs y newsletters por email.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Puedo revisar el contenido antes de publicarlo?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, ofrecemos un flujo de aprobación completo donde puedes revisar, editar y aprobar cada publicación generada 
                      por IA antes de que se publique. También puedes programar publicaciones para revisiones manuales posteriores 
                      o configurar reglas de aprobación automática para contenido que cumpla ciertos criterios.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Cómo se asegura la originalidad del contenido generado?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700 mb-3">
                      Implementamos múltiples capas de control para garantizar originalidad:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>Detector de plagio integrado que verifica originalidad antes de publicar</li>
                      <li>Modelos de IA entrenados específicamente para crear contenido único</li>
                      <li>Base de datos de contenido previamente generado para evitar repeticiones</li>
                      <li>Capacidad para incluir referencias y atribuciones cuando sea necesario</li>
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
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">¿Listo para revolucionar tu marketing?</h2>
          <p className="text-purple-100 mb-6 max-w-2xl mx-auto">
            Comienza a crear contenido impactante para redes sociales con la potencia de la inteligencia artificial, 
            aumentando tu alcance y engagement de forma automática.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-purple-600 hover:bg-gray-100 px-8 py-3">
              <Link href="/seleccionar-plan">
                <User className="h-5 w-5 mr-2" />
                Probar Gratis
              </Link>
            </Button>
            <Button size="lg" asChild className="bg-purple-500 text-white hover:bg-purple-600 px-8 py-3">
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
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/campanas-email-marketing'}>
              <CardContent className="p-6">
                <div className="p-3 bg-blue-100 rounded-lg w-fit mb-4">
                  <Mail className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="font-semibold mb-2">Campañas de Email</h4>
                <p className="text-gray-600 text-sm">Automatiza tus campañas de email marketing</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/facturacion-electronica'}>
              <CardContent className="p-6">
                <div className="p-3 bg-green-100 rounded-lg w-fit mb-4">
                  <MessageCircle className="h-6 w-6 text-green-600" />
                </div>
                <h4 className="font-semibold mb-2">Facturación Electrónica</h4>
                <p className="text-gray-600 text-sm">Emite facturas electrónicas con Verifactu</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/configurar-control-horario-empleados'}>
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