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
  Users,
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
  Upload,
  Download,
  Database,
  FileSpreadsheet,
  FileText,
  Globe,
  Server,
  RefreshCw,
  Lock,
  Shield as ShieldIcon
} from 'lucide-react';
import Link from 'next/link';

export default function ImportarClientesGuide() {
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
                <Users className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Importación de Clientes</h1>
                <p className="text-sm text-gray-600">Migra tus contactos desde otros sistemas de forma segura</p>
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
              <Users className="h-4 w-4 mr-1" />
              Clientes
            </Badge>
            <Badge variant="outline" className="border-green-200 text-green-700">
              <Star className="h-4 w-4 mr-1" />
              Esencial
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Importar Clientes desde Otros Sistemas
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Aprende a migrar tus contactos, clientes y proveedores desde otros sistemas de gestión 
            a Draiton de forma segura y sin perder datos.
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
                  <p className="text-gray-500 text-sm">Contactos Importados</p>
                  <p className="text-2xl font-bold text-gray-800">12.4K</p>
                </div>
                <div className="p-3 bg-amber-100 rounded-lg">
                  <Users className="h-6 w-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Sistemas Compatibles</p>
                  <p className="text-2xl font-bold text-gray-800">18</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Globe className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Formatos Soportados</p>
                  <p className="text-2xl font-bold text-gray-800">8</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <FileSpreadsheet className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Tiempo Promedio</p>
                  <p className="text-2xl font-bold text-gray-800">15 min</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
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
                <Upload className="h-4 w-4" />
                <span>Importación</span>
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
                    <span>Introducción a la Importación de Clientes</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">¿Qué es la Importación de Clientes?</h3>
                      <p className="text-gray-700 mb-4">
                        La importación de clientes es el proceso de transferir tus contactos, clientes y proveedores 
                        desde otros sistemas de gestión a Draiton, manteniendo la integridad de los datos y 
                        asegurando una transición sin problemas.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Migración segura de datos existentes</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Compatibilidad con múltiples formatos</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Validación y limpieza de datos</p>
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
                          <ShieldIcon className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Seguridad garantizada:</strong> Tus datos están protegidos durante toda la migración</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <BarChart3 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Ahorro de tiempo:</strong> Importa miles de contactos en minutos</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Zap className="h-5 w-5 text-purple-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Integración perfecta:</strong> Tus datos se adaptan al sistema de Draiton</span>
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
                    <Upload className="h-6 w-6 text-amber-600" />
                    <span>Guía de Importación Paso a Paso</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">1</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Prepara tus Datos</h3>
                        <p className="text-gray-700 mb-3">
                          Exporta tus contactos desde el sistema actual en uno de los formatos compatibles.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <p className="text-sm text-gray-600">Formatos admitidos: CSV, Excel (.xlsx), vCard (.vcf), JSON</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">2</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Accede al Panel de Importación</h3>
                        <p className="text-gray-700 mb-3">
                          Navega a la sección de contactos y selecciona la opción de importar.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                            <h4 className="font-medium text-amber-900 mb-2">Ruta de Acceso</h4>
                            <p className="text-sm text-amber-800">CRM → Contactos → Importar</p>
                          </div>
                          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                            <h4 className="font-medium text-blue-900 mb-2">Requisitos</h4>
                            <p className="text-sm text-blue-800">Permiso de administrador o CRM</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">3</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Sube y Valida tu Archivo</h3>
                        <p className="text-gray-700 mb-3">
                          Selecciona tu archivo y nuestro sistema validará la estructura de los datos.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-green-100 text-green-800">CSV</Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Excel</Badge>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800">vCard</Badge>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800">JSON</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">4</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Mapea los Campos</h3>
                        <p className="text-gray-700 mb-3">
                          Asocia las columnas de tu archivo con los campos correspondientes en Draiton.
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Nombre → Nombre</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Mapeado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Email → Correo Electrónico</span>
                            <Badge variant="outline" className="border-green-200 text-green-700">Mapeado</Badge>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span>Teléfono → Teléfono</span>
                            <Badge variant="outline" className="border-red-200 text-red-700">Pendiente</Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">5</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">Completa la Importación</h3>
                        <p className="text-gray-700 mb-3">
                          Revisa los datos y confirma la importación para transferir tus contactos a Draiton.
                        </p>
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <RefreshCw className="h-5 w-5 text-blue-500" />
                            <span className="text-sm">Progreso: 100%</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-5 w-5 text-green-500" />
                            <span className="text-sm">Completado</span>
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
                          <Database className="h-6 w-6 text-amber-600" />
                        </div>
                        <CardTitle className="text-lg">Mapeo Inteligente</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Nuestro sistema reconoce automáticamente los campos comunes y sugiere mapeos inteligentes.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Automático</Badge>
                          <Badge variant="outline">IA</Badge>
                          <Badge variant="outline">Preciso</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-green-100 rounded-lg w-fit mb-3">
                          <Shield className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-lg">Validación de Datos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Verifica la integridad y calidad de tus datos antes de la importación.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Email</Badge>
                          <Badge variant="outline">Teléfono</Badge>
                          <Badge variant="outline">DNI/CIF</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="p-3 bg-blue-100 rounded-lg w-fit mb-3">
                          <Server className="h-6 w-6 text-blue-600" />
                        </div>
                        <CardTitle className="text-lg">Sincronización Continua</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-3">
                          Mantén tus contactos actualizados con integraciones en tiempo real.
                        </p>
                        <div className="flex space-x-2">
                          <Badge variant="outline">API</Badge>
                          <Badge variant="outline">Webhook</Badge>
                          <Badge variant="outline">Automático</Badge>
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
                  <AccordionTrigger>¿Qué formatos de archivo son compatibles?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Compatible con los formatos más comunes: CSV (valores separados por comas), 
                      Excel (.xlsx), vCard (.vcf) y JSON. También ofrecemos conectores específicos 
                      para las principales plataformas CRM como Salesforce, HubSpot, Zoho CRM, 
                      y sistemas de contabilidad como ContaPlus, Abanq, y otros.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Es seguro importar mis datos?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, la seguridad es nuestra prioridad. Todos los datos se transfieren mediante 
                      conexiones cifradas (SSL/TLS) y se almacenan con cifrado AES-256. Además, 
                      puedes revisar y validar todos los datos antes de confirmar la importación. 
                      Tus datos nunca se comparten con terceros y cumplimos con el RGPD.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Puedo importar datos de múltiples sistemas?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Absolutamente. Puedes importar datos de diferentes sistemas y consolidarlos 
                      en una única base de datos en Draiton. Nuestro sistema detecta y fusiona 
                      duplicados automáticamente, asegurando la integridad de tus contactos.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Qué pasa si tengo un archivo muy grande?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700 mb-3">
                      Nuestro sistema está preparado para manejar archivos grandes:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>Límite recomendado: 10,000 contactos por archivo</li>
                      <li>Procesamiento en segundo plano para archivos grandes</li>
                      <li>Posibilidad de importar por lotes</li>
                      <li>Notificaciones cuando la importación esté completa</li>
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
          <h2 className="text-2xl md:text-3xl font-bold mb-4">¿Listo para migrar tus contactos?</h2>
          <p className="text-amber-100 mb-6 max-w-2xl mx-auto">
            Comienza a disfrutar de una gestión de clientes unificada y eficiente con Draiton. 
            Importa tus contactos desde otros sistemas de forma segura y sin complicaciones.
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
                <p className="text-gray-600 text-sm">Emite facturas electrónicas con Verifactu</p>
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