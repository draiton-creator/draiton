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
  Shield,
  User,
  Calendar,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Play,
  Star,
  ArrowRight,
  Shield as ShieldIcon,
  Zap,
  Target,
  Lightbulb,
  Monitor,
  BarChart3,
  TrendingUp,
  MessageCircle as MessageCircleIcon,
  Headphones,
  Lock,
  Eye,
  Key,
  Server,
  Database,
  Fingerprint,
  Network,
  Cloud,
  HardDrive,
  File,
  Pencil,
  Trash2,
  Scale
} from 'lucide-react';
import Link from 'next/link';

export default function ProtegerDatosGuide() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />
      {/* Custom Page Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-slate-600 to-blue-600 rounded-lg">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Guía de Seguridad de Datos</h1>
                <p className="text-sm text-gray-600">Protegemos tu información con los más altos estándares</p>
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
            <Badge variant="secondary" className="bg-gradient-to-r from-slate-100 to-blue-100 text-slate-800">
              <Shield className="h-4 w-4 mr-1" />
              Seguridad de Datos
            </Badge>
            <Badge variant="outline" className="border-emerald-200 text-emerald-700">
              <Star className="h-4 w-4 mr-1" />
              Confianza
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Proteger tus Datos en Draiton
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Descubre cómo protegemos tu información con los más altos estándares de seguridad, 
            privacidad y cumplimiento legal para que puedas gestionar tu negocio con total tranquilidad.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild className="bg-gradient-to-r from-slate-700 to-blue-700 hover:from-slate-800 hover:to-blue-800 text-white px-8 py-3">
              <Link href="/politica-de-privacidad">
                <Eye className="h-5 w-5 mr-2" />
                Política de Privacidad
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
                  <p className="text-gray-500 text-sm">Nivel de Seguridad</p>
                  <p className="text-2xl font-bold text-gray-800">AES-256</p>
                </div>
                <div className="p-3 bg-slate-100 rounded-lg">
                  <Lock className="h-6 w-6 text-slate-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Centro de Datos</p>
                  <p className="text-2xl font-bold text-gray-800">EU</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Server className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Copias de Seguridad</p>
                  <p className="text-2xl font-bold text-gray-800">Diarias</p>
                </div>
                <div className="p-3 bg-emerald-100 rounded-lg">
                  <HardDrive className="h-6 w-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white text-gray-700 border border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Cumplimiento</p>
                  <p className="text-2xl font-bold text-gray-800">RGPD</p>
                </div>
                <div className="p-3 bg-violet-100 rounded-lg">
                  <ShieldIcon className="h-6 w-6 text-violet-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        {isMounted ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
            <TabsList className="grid w-full grid-cols-4 mb-8 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="overview" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-slate-600 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Monitor className="h-4 w-4" />
                <span>Resumen</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-slate-600 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <ShieldIcon className="h-4 w-4" />
                <span>Seguridad</span>
              </TabsTrigger>
              <TabsTrigger value="privacy" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-slate-600 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <Eye className="h-4 w-4" />
                <span>Privacidad</span>
              </TabsTrigger>
              <TabsTrigger value="faq" className="flex items-center space-x-2 bg-white text-gray-700 data-[state=active]:bg-slate-600 data-[state=active]:text-white data-[state=active]:shadow-sm py-2 rounded-md">
                <MessageCircleIcon className="h-4 w-4" />
                <span>FAQ</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <BookOpen className="h-6 w-6 text-slate-600" />
                    <span>Compromiso con la Seguridad de Datos</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Nuestro Compromiso con tu Seguridad</h3>
                      <p className="text-gray-700 mb-4">
                        En Draiton, entendemos que tus datos son tu activo más valioso. Por eso, hemos construido 
                        nuestra plataforma con los más altos estándares de seguridad y privacidad para proteger 
                        tu información empresarial y personal.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Protección de datos desde el diseño</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Transparencia total en el tratamiento de datos</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <p>Cumplimiento normativo continuo</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-lg p-6 border border-slate-100">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Lightbulb className="h-5 w-5 text-yellow-500 mr-2" />
                        Nuestros Principios de Seguridad
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start space-x-3">
                          <ShieldIcon className="h-5 w-5 text-slate-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Protección por defecto:</strong> Tus datos están cifrados en reposo y en tránsito</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Key className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Control de acceso:</strong> Autenticación multifactor y gestión de permisos</span>
                        </li>
                        <li className="flex items-start space-x-3">
                          <Database className="h-5 w-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span><strong>Disponibilidad:</strong> 99.9% de tiempo de actividad garantizado</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <ShieldIcon className="h-6 w-6 text-slate-600" />
                    <span>Medidas de Seguridad Técnica</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center">
                          <Lock className="h-5 w-5 text-slate-600 mr-2" />
                          Cifrado y Protección
                        </h3>
                        <div className="space-y-4">
                          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <h4 className="font-medium text-slate-900 mb-2">Cifrado AES-256</h4>
                            <p className="text-sm text-slate-700">Todos tus datos están cifrados con el estándar más seguro del sector</p>
                          </div>
                          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <h4 className="font-medium text-blue-900 mb-2">HTTPS/TLS</h4>
                            <p className="text-sm text-blue-800">Toda la comunicación está protegida con encriptación de grado militar</p>
                          </div>
                          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                            <h4 className="font-medium text-emerald-900 mb-2">Autenticación Multifactor</h4>
                            <p className="text-sm text-emerald-800">Protección adicional para acceder a tu cuenta</p>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center">
                          <Server className="h-5 w-5 text-slate-600 mr-2" />
                          Infraestructura Segura
                        </h3>
                        <div className="space-y-4">
                          <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
                            <h4 className="font-medium text-violet-900 mb-2">Centros de Datos EU</h4>
                            <p className="text-sm text-violet-800">Tus datos se alojan en centros certificados en la UE</p>
                          </div>
                          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                            <h4 className="font-medium text-amber-900 mb-2">Copias de Seguridad</h4>
                            <p className="text-sm text-amber-800">Respaldo diario con recuperación automática</p>
                          </div>
                          <div className="p-4 bg-rose-50 rounded-lg border border-rose-200">
                            <h4 className="font-medium text-rose-900 mb-2">Firewalls Avanzados</h4>
                            <p className="text-sm text-rose-800">Protección contra amenazas cibernéticas</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl p-8 text-white">
                      <h3 className="text-xl font-bold mb-4 flex items-center">
                        <Fingerprint className="h-6 w-6 text-blue-400 mr-3" />
                        Auditorías de Seguridad
                      </h3>
                      <p className="text-slate-200 mb-4">
                        Realizamos auditorías de seguridad internas y externas cada trimestre para garantizar 
                        que nuestros sistemas cumplen con los estándares más exigentes de la industria.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-slate-700/50 rounded-lg p-4">
                          <h4 className="font-semibold mb-2">Pentesting</h4>
                          <p className="text-sm text-slate-300">Pruebas de penetración por expertos certificados</p>
                        </div>
                        <div className="bg-slate-700/50 rounded-lg p-4">
                          <h4 className="font-semibold mb-2">Monitoreo 24/7</h4>
                          <p className="text-sm text-slate-300">Sistema de detección de intrusiones</p>
                        </div>
                        <div className="bg-slate-700/50 rounded-lg p-4">
                          <h4 className="font-semibold mb-2">Certificaciones</h4>
                          <p className="text-sm text-slate-300">ISO 27001 y SOC 2 Type II</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="privacy" className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <Eye className="h-6 w-6 text-slate-600" />
                    <span>Políticas de Privacidad</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div>
                        <h3 className="text-lg font-semibold mb-4">Control Total sobre tus Datos</h3>
                        <p className="text-gray-700 mb-4">
                          En Draiton, tú tienes el control absoluto sobre tus datos. Puedes acceder, 
                          modificar, exportar o eliminar tu información en cualquier momento.
                        </p>
                        
                        <div className="space-y-4">
                          <div className="flex items-start space-x-4">
                            <div className="p-2 bg-blue-100 rounded-lg mt-1">
                              <User className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900">Derecho de Acceso</h4>
                              <p className="text-sm text-gray-600">Consulta todos tus datos personales en cualquier momento</p>
                            </div>
                          </div>
                          
                          <div className="flex items-start space-x-4">
                            <div className="p-2 bg-green-100 rounded-lg mt-1">
                              <Pencil className="h-4 w-4 text-green-600" />
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900">Derecho de Rectificación</h4>
                              <p className="text-sm text-gray-600">Corrige cualquier dato inexacto o incompleto</p>
                            </div>
                          </div>
                          
                          <div className="flex items-start space-x-4">
                            <div className="p-2 bg-purple-100 rounded-lg mt-1">
                              <Trash2 className="h-4 w-4 text-purple-600" />
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900">Derecho de Supresión</h4>
                              <p className="text-sm text-gray-600">Elimina tus datos de forma permanente</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-100">
                        <h3 className="text-lg font-semibold mb-4">Transparencia en el Tratamiento de Datos</h3>
                        <ul className="space-y-3">
                          <li className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span><strong>Finalidad clara:</strong> Solo usamos tus datos para proporcionar nuestros servicios</span>
                          </li>
                          <li className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span><strong>Minimización:</strong> Solo recopilamos los datos estrictamente necesarios</span>
                          </li>
                          <li className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span><strong>Conservación limitada:</strong> Tus datos se eliminan cuando ya no son necesarios</span>
                          </li>
                          <li className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span><strong>Protección contra terceros:</strong> No vendemos ni compartimos tus datos</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <Card className="bg-slate-50 border-slate-200">
                      <CardHeader>
                        <CardTitle className="text-lg">Cumplimiento Legal</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="text-center">
                            <div className="p-3 bg-blue-100 rounded-full w-fit mx-auto mb-3">
                              <ShieldIcon className="h-6 w-6 text-blue-600" />
                            </div>
                            <h4 className="font-semibold mb-2">RGPD</h4>
                            <p className="text-sm text-gray-600">Reglamento General de Protección de Datos</p>
                          </div>
                          
                          <div className="text-center">
                            <div className="p-3 bg-emerald-100 rounded-full w-fit mx-auto mb-3">
                              <File className="h-6 w-6 text-emerald-600" />
                            </div>
                            <h4 className="font-semibold mb-2">LOPDGDD</h4>
                            <p className="text-sm text-gray-600">Ley Orgánica de Protección de Datos</p>
                          </div>
                          
                          <div className="text-center">
                            <div className="p-3 bg-purple-100 rounded-full w-fit mx-auto mb-3">
                              <Scale className="h-6 w-6 text-purple-600" />
                            </div>
                            <h4 className="font-semibold mb-2">CCAA</h4>
                            <p className="text-sm text-gray-600">Normativas autonómicas aplicables</p>
                          </div>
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
                  <AccordionTrigger>¿Dónde se almacenan mis datos?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Tus datos se almacenan en centros de datos certificados ubicados en la Unión Europea, 
                      cumpliendo con las normativas más estrictas de protección de datos. Utilizamos servidores 
                      de última generación con redundancia y medidas de seguridad física y lógica avanzadas.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2">
                  <AccordionTrigger>¿Quién tiene acceso a mis datos?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Solo tú tienes acceso completo a tus datos. El personal de Draiton solo puede acceder a 
                      tus datos bajo circunstancias muy específicas y controladas, como para proporcionar soporte 
                      técnico o cumplir con obligaciones legales. Todos nuestros empleados firman acuerdos de 
                      confidencialidad y se les aplica el principio de mínimo privilegio.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3">
                  <AccordionTrigger>¿Cómo se protegen mis datos durante la transferencia?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Utilizamos conexiones HTTPS/TLS con cifrado de extremo a extremo para todas las 
                      comunicaciones entre tu dispositivo y nuestros servidores. Además, implementamos 
                      autenticación multifactor y validación de certificados para garantizar que solo 
                      tú puedas acceder a tu información.
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4">
                  <AccordionTrigger>¿Puedo exportar o eliminar mis datos?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-700">
                      Sí, tienes derecho a solicitar la portabilidad de tus datos en cualquier momento. 
                      Puedes descargar una copia completa de tu información en formatos estándar como 
                      CSV, PDF o JSON. También puedes solicitar la eliminación permanente de tus datos 
                      a través de tu panel de control o contactando con nuestro equipo de soporte.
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
        <div className="bg-gradient-to-r from-slate-700 to-blue-700 rounded-2xl p-8 text-white text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Confía en la seguridad de Draiton</h2>
          <p className="text-slate-100 mb-6 max-w-2xl mx-auto">
            Nuestra plataforma cumple con los más altos estándares de seguridad y privacidad. 
            Tus datos están protegidos con tecnología de vanguardia y prácticas de seguridad certificadas.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-slate-700 hover:bg-gray-100 px-8 py-3">
              <Link href="/seleccionar-plan">
                <User className="h-5 w-5 mr-2" />
                Probar Gratis
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/10 px-8 py-3">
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
                  <File className="h-6 w-6 text-blue-600" />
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
                <p className="text-gray-600 text-sm">Crea contenido seguro y personalizado con IA</p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href='/centro-de-ayuda/configurar-control-horario-empleados'}>
              <CardContent className="p-6">
                <div className="p-3 bg-amber-100 rounded-lg w-fit mb-4">
                  <Calendar className="h-6 w-6 text-amber-600" />
                </div>
                <h4 className="font-semibold mb-2">Control Horario</h4>
                <p className="text-gray-600 text-sm">Gestiona datos de empleados con privacidad garantizada</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}