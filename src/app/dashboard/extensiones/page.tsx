'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GridIcon, RowsIcon } from 'lucide-react';

interface Extension {
  id: string;
  name: string;
  description: string;
  type: 'free' | 'paid';
  price?: number;
  priceUnit?: string;
  category: string;
  icon: string;
  status: 'installed' | 'available' | 'coming-soon';
  installationInstructions: string;
  benefits: string[];
  compatibility: string[];
  active: boolean; // Para extensiones instaladas
}

export default function ExtensionesPage() {
  const [availableExtensions] = useState<Extension[]>([
    {
      id: 'turnos-trabajo',
      name: 'Gestor de Turnos de Trabajo',
      description: 'Organiza y gestiona turnos de trabajo para tu equipo de forma eficiente',
      type: 'paid',
      price: 9.99,
      priceUnit: 'mensual',
      category: 'Productividad',
      icon: '📅',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Instale el plugin en su panel de control y configure los turnos disponibles para su equipo. Conecte su calendario y empiece a asignar turnos a sus empleados.',
      benefits: [
        'Gestión de turnos automatizada',
        'Notificaciones en tiempo real',
        'Integración con calendario'
      ],
      compatibility: ['Dashboard', 'Móvil', 'Web']
    },
    {
      id: 'prestashop-integration',
      name: 'Integración con PrestaShop',
      description: 'Conecta tu tienda PrestaShop con Draiton para sincronizar pedidos y clientes',
      type: 'paid',
      price: 19.99,
      priceUnit: 'instalación',
      category: 'E-commerce',
      icon: '🛒',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Siga las instrucciones para instalar el módulo PrestaShop y conectarlo con su cuenta Draiton. Necesitará credenciales API de ambas plataformas.',
      benefits: [
        'Sincronización automática de pedidos',
        'Gestión unificada de clientes',
        'Control de inventario en tiempo real'
      ],
      compatibility: ['PrestaShop 1.7+', 'PrestaShop 8.x']
    },
    {
      id: 'woocommerce-integration',
      name: 'Integración con WooCommerce',
      description: 'Integra Draiton con tu tienda WooCommerce para gestionar productos y pedidos',
      type: 'paid',
      price: 14.99,
      priceUnit: 'instalación',
      category: 'E-commerce',
      icon: '🛍️',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Instale el plugin WooCommerce y autorice la conexión con su cuenta Draiton. Configure los campos de sincronización según sus necesidades.',
      benefits: [
        'Sincronización de productos',
        'Gestión de inventario en tiempo real',
        'Automatización de pedidos'
      ],
      compatibility: ['WooCommerce', 'WordPress 5.0+']
    },
    {
      id: 'shopify-integration',
      name: 'Integración con Shopify',
      description: 'Conecta tu tienda Shopify con Draiton para sincronizar productos y clientes',
      type: 'paid',
      price: 24.99,
      priceUnit: 'instalación',
      category: 'E-commerce',
      icon: '📦',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Obtenga sus credenciales API de Shopify y conéctelas a Draiton. Configure las reglas de sincronización según sus preferencias.',
      benefits: [
        'Sincronización bidireccional',
        'Gestión centralizada de inventario',
        'Automatización de procesos'
      ],
      compatibility: ['Shopify', 'API Shopify']
    },
    {
      id: 'wix-integration',
      name: 'Integración con Wix',
      description: 'Integra Draiton con tu sitio Wix para gestionar clientes y pedidos',
      type: 'paid',
      price: 12.99,
      priceUnit: 'instalación',
      category: 'CMS',
      icon: '🖥️',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Utilice el conector Wix para establecer la conexión con Draiton. Configure los campos de datos que desea sincronizar.',
      benefits: [
        'Integración sin código',
        'Sincronización de contactos',
        'Gestión de pedidos'
      ],
      compatibility: ['Wix', 'Wix Stores']
    },
    {
      id: 'asana-import',
      name: 'Importador de Proyectos Asana',
      description: 'Importa fácilmente proyectos y tareas desde Asana a tu sistema',
      type: 'paid',
      price: 0.99,
      priceUnit: 'por proyecto',
      category: 'Productividad',
      icon: '📋',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Conecte su cuenta de Asana y seleccione los proyectos que desea importar. El proceso es automático y seguro.',
      benefits: [
        'Importación masiva de proyectos',
        'Conservación de estructura',
        'Sincronización de tareas',
        '0.99€ por proyecto importado'
      ],
      compatibility: ['Asana', 'Sistema de proyectos Draiton']
    },
    {
      id: 'trello-import',
      name: 'Importador de Proyectos Trello',
      description: 'Importa tableros y tareas desde Trello a tu sistema de gestión',
      type: 'paid',
      price: 0.99,
      priceUnit: 'por tablero',
      category: 'Productividad',
      icon: '📊',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Autorice el acceso a su cuenta de Trello y seleccione los tableros que desea importar. El proceso conserva la estructura original.',
      benefits: [
        'Importación de tableros completos',
        'Mantenimiento de etiquetas y listas',
        'Conservación de comentarios',
        '0.99€ por tablero importado'
      ],
      compatibility: ['Trello', 'Sistema de proyectos Draiton']
    },
    {
      id: 'wordpress-integration',
      name: 'Integración con WordPress',
      description: 'Integra Draiton con tu sitio WordPress para gestionar clientes y proyectos',
      type: 'paid',
      price: 14.99,
      priceUnit: 'instalación',
      category: 'CMS',
      icon: '🌐',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Instale el plugin WordPress y autorice la conexión con su cuenta Draiton. Configure los campos de sincronización según sus necesidades.',
      benefits: [
        'Sincronización de usuarios',
        'Formularios de contacto integrados',
        'Gestión de proyectos desde WordPress'
      ],
      compatibility: ['WordPress 5.0+', 'WooCommerce']
    },
    {
      id: 'maxiva-import',
      name: 'Importador Maxiva Empleados',
      description: 'Importa fácilmente empleados desde Maxiva a tu sistema de nóminas',
      type: 'paid',
      price: 1,
      priceUnit: 'por empleado',
      category: 'RRHH',
      icon: '👥',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Conecte su cuenta Maxiva y seleccione los empleados que desea importar. Se cobrará 1€ por cada empleado importado. El proceso es automático y seguro.',
      benefits: [
        'Importación masiva de empleados',
        'Sincronización de datos laborales',
        'Cálculo automático de nóminas',
        '1€ por empleado importado'
      ],
      compatibility: ['Maxiva', 'Sistema de nóminas Draiton']
    },
    {
      id: 'wallet',
      name: 'Billetera Digital',
      description: 'Gestiona pagos electrónicos y transferencias dentro de la plataforma',
      type: 'paid',
      price: 4.99,
      priceUnit: 'mensual',
      category: 'Finanzas',
      icon: '💳',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Habilite la billetera digital en su perfil y verifique su identidad para comenzar a usarla. Conecte su cuenta bancaria para recibir transferencias.',
      benefits: [
        'Transferencias internas',
        'Pago de servicios',
        'Historial de transacciones',
        'Tarjeta virtual'
      ],
      compatibility: ['Dashboard', 'Móvil', 'Web']
    },
    {
      id: 'tpv-virtual',
      name: 'TPV Virtual',
      description: 'Acepta pagos con tarjeta directamente desde tu panel de control',
      type: 'paid',
      price: 2.5,
      priceUnit: '% por transacción',
      category: 'Pagos',
      icon: '💰',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Configure su TPV virtual con un proveedor de pagos y habilite las opciones de cobro. Personalice los métodos de pago y configure las notificaciones.',
      benefits: [
        'Cobros con tarjeta',
        'Facturación automática',
        'Integración con contabilidad',
        '2.5% por transacción'
      ],
      compatibility: ['Stripe', 'PayPal', 'Redsys']
    },
    {
      id: 'backup-manager',
      name: 'Gestor de Copias de Seguridad',
      description: 'Automatiza copias de seguridad de tus datos empresariales',
      type: 'free',
      category: 'Utilidades',
      icon: '💾',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Active la función de copias de seguridad y configure la frecuencia deseada. Seleccione qué datos desea respaldar y dónde almacenarlos.',
      benefits: [
        'Copias automáticas',
        'Almacenamiento en la nube',
        'Restauración fácil',
        'Versionado de datos'
      ],
      compatibility: ['Todos los planes']
    },
    {
      id: 'analytics-dashboard',
      name: 'Panel de Analytics Avanzado',
      description: 'Visualiza métricas detalladas sobre tu negocio y clientes',
      type: 'free',
      category: 'Analytics',
      icon: '📊',
      status: 'coming-soon',
      active: false,
      installationInstructions: 'Conecte sus fuentes de datos y personalice su panel de analytics. Configure alertas y notificaciones para métricas clave.',
      benefits: [
        'Gráficos personalizables',
        'Alertas inteligentes',
        'Exportación de datos',
        'Comparativas históricas'
      ],
      compatibility: ['Dashboard', 'Web']
    }
  ]);

  const [installedExtensions, setInstalledExtensions] = useState<Extension[]>([
    {
      id: 'fichajes',
      name: 'Gestión de Fichajes',
      description: 'Controla y gestiona los horarios de entrada y salida de tus empleados',
      type: 'free',
      category: 'RRHH',
      icon: '⏱️',
      status: 'installed',
      active: true,
      installationInstructions: 'Esta extensión está integrada en el sistema. Accede a través del menú de RRHH.',
      benefits: [
        'Control de horarios',
        'Reportes automáticos',
        'Integración con nóminas'
      ],
      compatibility: ['Dashboard', 'Móvil']
    },
    {
      id: 'proyectos-tareas',
      name: 'Proyectos y Tareas',
      description: 'Gestiona proyectos y tareas de forma eficiente con herramientas avanzadas',
      type: 'free',
      category: 'Productividad',
      icon: '✅',
      status: 'installed',
      active: true,
      installationInstructions: 'Esta extensión está integrada en el sistema. Accede a través del menú de Operaciones.',
      benefits: [
        'Gestión de proyectos',
        'Asignación de tareas',
        'Seguimiento de progreso'
      ],
      compatibility: ['Dashboard', 'Web']
    },
    {
      id: 'verifactu',
      name: 'Verifactu',
      description: 'Sistema de facturación electrónica y gestión de documentos fiscales',
      type: 'paid',
      price: 19.99,
      priceUnit: 'mensual',
      category: 'Finanzas',
      icon: '📄',
      status: 'installed',
      active: false, // Inicialmente desactivada
      installationInstructions: 'Esta extensión requiere configuración de certificados y permisos fiscales.',
      benefits: [
        'Facturación electrónica',
        'Cumplimiento fiscal',
        'Integración con contabilidad'
      ],
      compatibility: ['Dashboard', 'API AEAT']
    }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'free' | 'paid' | 'coming-soon'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [installedSearchTerm, setInstalledSearchTerm] = useState('');
  const [installedFilterType, setInstalledFilterType] = useState<'all' | 'free' | 'paid'>('all');
  const [installedFilterCategory, setInstalledFilterCategory] = useState('all');
  const [selectedExtension, setSelectedExtension] = useState<Extension | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid'); // Para extensiones instaladas
  const [exploreViewMode, setExploreViewMode] = useState<'grid' | 'list'>('grid'); // Para explorar extensiones

  // Obtener categorías únicas para el filtro
  const categories = Array.from(new Set(availableExtensions.map(ext => ext.category)));

  // Filtrar extensiones disponibles según los criterios
  const filteredAvailableExtensions = availableExtensions.filter(ext => {
    const matchesSearch = ext.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          ext.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || ext.type === filterType || 
                       (filterType === 'coming-soon' && ext.status === 'coming-soon');
    const matchesCategory = filterCategory === 'all' || ext.category === filterCategory;
    
    return matchesSearch && matchesType && matchesCategory;
  });

  // Filtrar extensiones instaladas según los criterios
  const filteredInstalledExtensions = installedExtensions.filter(ext => {
    const matchesSearch = ext.name.toLowerCase().includes(installedSearchTerm.toLowerCase()) || 
                          ext.description.toLowerCase().includes(installedSearchTerm.toLowerCase());
    const matchesType = installedFilterType === 'all' || ext.type === installedFilterType;
    const matchesCategory = installedFilterCategory === 'all' || ext.category === installedFilterCategory;
    
    return matchesSearch && matchesType && matchesCategory;
  });

  const handleInstallExtension = (id: string) => {
    // En una implementación real, aquí se haría la llamada al servidor
    console.log(`Installing extension: ${id}`);
  };

  const toggleExtensionActivation = (id: string) => {
    setInstalledExtensions(prev => 
      prev.map(ext => 
        ext.id === id ? { ...ext, active: !ext.active } : ext
      )
    );
  };

  const openExtensionDetails = (extension: Extension) => {
    setSelectedExtension(extension);
  };

  const closeExtensionDetails = () => {
    setSelectedExtension(null);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Extensiones</h1>
        <p className="text-muted-foreground">
          Amplía la funcionalidad de tu panel con nuestras extensiones premium. 
          Instala solo las que necesitas y paga por lo que usas.
        </p>
      </div>

      <Tabs defaultValue="explore" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="explore">Explorar Extensiones</TabsTrigger>
          <TabsTrigger value="installed">Extensiones Instaladas</TabsTrigger>
        </TabsList>
        
        {/* Pestaña de Explorar Extensiones */}
        <TabsContent value="explore" className="mt-4">
          {/* Barra de búsqueda y filtros para explorar extensiones */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <div className="md:col-span-2">
              <Input
                placeholder="Buscar extensiones..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={filterType} onValueChange={(value: 'all' | 'free' | 'paid' | 'coming-soon') => setFilterType(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                <SelectItem value="free">Gratis</SelectItem>
                <SelectItem value="paid">De pago</SelectItem>
                <SelectItem value="coming-soon">Próximamente</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button
                variant={exploreViewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setExploreViewMode('grid')}
              >
                <GridIcon className="h-4 w-4 mr-2" />
                Cuadrícula
              </Button>
              <Button
                variant={exploreViewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setExploreViewMode('list')}
              >
                <RowsIcon className="h-4 w-4 mr-2" />
                Lista
              </Button>
            </div>
          </div>

          {exploreViewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAvailableExtensions.map((extension) => (
                <Card key={extension.id} className="overflow-hidden transition-all hover:shadow-lg">
                  <div className={`h-2 ${extension.type === 'free' ? 'bg-green-500' : 'bg-purple-500'}`} />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="text-3xl">{extension.icon}</div>
                      <div className="flex gap-2">
                        <Badge variant={extension.type === 'free' ? 'default' : 'destructive'}>
                          {extension.type === 'free' ? 'Gratis' : 'Pago'}
                        </Badge>
                        {extension.status === 'coming-soon' && (
                          <Badge variant="secondary">Próximamente</Badge>
                        )}
                      </div>
                    </div>
                    <CardTitle className="mt-2">{extension.name}</CardTitle>
                    <CardDescription>{extension.category}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{extension.description}</p>
                    {extension.type === 'paid' && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex items-baseline justify-between">
                          <span className="text-sm text-muted-foreground">Precio:</span>
                          <span className="text-lg font-bold text-primary">
                            {extension.price}{extension.priceUnit ? ` € ${extension.priceUnit}` : ' €'}
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex gap-2">
                    <Button 
                      className="flex-1" 
                      onClick={() => handleInstallExtension(extension.id)}
                      variant={extension.status === 'installed' ? 'outline' : 'default'}
                      disabled={extension.status === 'coming-soon'}
                    >
                      {extension.status === 'coming-soon' ? 'Próximamente' : 
                       extension.status === 'installed' ? 'Desinstalar' : 'Instalar'}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => openExtensionDetails(extension)}
                    >
                      Detalles
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAvailableExtensions.map((extension) => (
                    <TableRow key={extension.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{extension.icon}</span>
                          {extension.name}
                        </div>
                      </TableCell>
                      <TableCell>{extension.category}</TableCell>
                      <TableCell>
                        <Badge variant={extension.type === 'free' ? 'default' : 'destructive'}>
                          {extension.type === 'free' ? 'Gratis' : 'Pago'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {extension.status === 'coming-soon' ? 'Próximamente' : 'Disponible'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {extension.type === 'paid' ? (
                          `${extension.price}€ ${extension.priceUnit ? `/ ${extension.priceUnit}` : ''}`
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            size="sm"
                            onClick={() => handleInstallExtension(extension.id)}
                            variant={extension.status === 'installed' ? 'outline' : 'default'}
                            disabled={extension.status === 'coming-soon'}
                          >
                            {extension.status === 'coming-soon' ? 'Próximamente' : 
                             extension.status === 'installed' ? 'Desinstalar' : 'Instalar'}
                          </Button>
                          <Button 
                            size="sm"
                            variant="outline" 
                            onClick={() => openExtensionDetails(extension)}
                          >
                            Ver
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Mensaje cuando no hay resultados */}
          {filteredAvailableExtensions.length === 0 && (
            <div className="text-center py-12">
              <h3 className="text-lg font-medium">No se encontraron extensiones</h3>
              <p className="text-muted-foreground mt-1">
                Intenta cambiar tus filtros de búsqueda
              </p>
            </div>
          )}
        </TabsContent>
        
        {/* Pestaña de Extensiones Instaladas */}
        <TabsContent value="installed" className="mt-4">
          {/* Barra de búsqueda y filtros para extensiones instaladas */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <div className="md:col-span-2">
              <Input
                placeholder="Buscar extensiones instaladas..."
                value={installedSearchTerm}
                onChange={(e) => setInstalledSearchTerm(e.target.value)}
              />
            </div>
            <Select value={installedFilterType} onValueChange={(value: 'all' | 'free' | 'paid') => setInstalledFilterType(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                <SelectItem value="free">Gratis</SelectItem>
                <SelectItem value="paid">De pago</SelectItem>
              </SelectContent>
            </Select>
            <Select value={installedFilterCategory} onValueChange={setInstalledFilterCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <GridIcon className="h-4 w-4 mr-2" />
                Cuadrícula
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <RowsIcon className="h-4 w-4 mr-2" />
                Lista
              </Button>
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-6">Extensiones Instaladas</h2>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInstalledExtensions.map((extension) => (
                <Card key={extension.id} className="overflow-hidden transition-all hover:shadow-lg">
                  <div className={`h-2 ${extension.type === 'free' ? 'bg-green-500' : 'bg-purple-500'}`} />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="text-3xl">{extension.icon}</div>
                      <div className="flex gap-2">
                        <Badge variant={extension.type === 'free' ? 'default' : 'destructive'}>
                          {extension.type === 'free' ? 'Gratis' : 'Pago'}
                        </Badge>
                        <Badge variant={extension.active ? 'default' : 'outline'}>
                          {extension.active ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="mt-2">{extension.name}</CardTitle>
                    <CardDescription>{extension.category}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{extension.description}</p>
                    {extension.type === 'paid' && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex items-baseline justify-between">
                          <span className="text-sm text-muted-foreground">Precio:</span>
                          <span className="text-lg font-bold text-primary">
                            {extension.price}{extension.priceUnit ? ` € ${extension.priceUnit}` : ' €'}
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex gap-2">
                    <Button 
                      className="flex-1" 
                      onClick={() => toggleExtensionActivation(extension.id)}
                      variant={extension.active ? 'outline' : 'default'}
                    >
                      {extension.active ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => openExtensionDetails(extension)}
                    >
                      Detalles
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInstalledExtensions.map((extension) => (
                    <TableRow key={extension.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{extension.icon}</span>
                          {extension.name}
                        </div>
                      </TableCell>
                      <TableCell>{extension.category}</TableCell>
                      <TableCell>
                        <Badge variant={extension.type === 'free' ? 'default' : 'destructive'}>
                          {extension.type === 'free' ? 'Gratis' : 'Pago'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={extension.active ? 'default' : 'outline'}>
                          {extension.active ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {extension.type === 'paid' ? (
                          `${extension.price}€ ${extension.priceUnit ? `/ ${extension.priceUnit}` : ''}`
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            size="sm"
                            onClick={() => toggleExtensionActivation(extension.id)}
                            variant={extension.active ? 'outline' : 'default'}
                          >
                            {extension.active ? 'Desactivar' : 'Activar'}
                          </Button>
                          <Button 
                            size="sm"
                            variant="outline" 
                            onClick={() => openExtensionDetails(extension)}
                          >
                            Ver
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Mensaje cuando no hay resultados en extensiones instaladas */}
          {filteredInstalledExtensions.length === 0 && (
            <div className="text-center py-12">
              <h3 className="text-lg font-medium">No se encontraron extensiones instaladas</h3>
              <p className="text-muted-foreground mt-1">
                Intenta cambiar tus filtros de búsqueda
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal de detalles con pestañas */}
      {selectedExtension && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold">{selectedExtension.name}</h3>
              <Button variant="outline" onClick={closeExtensionDetails} className="h-8 w-8 p-0">
                ✕
              </Button>
            </div>
            
            <Tabs defaultValue="info" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="info">Información</TabsTrigger>
                <TabsTrigger value="installation">Instalación</TabsTrigger>
              </TabsList>
              <TabsContent value="info" className="mt-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold">Descripción</h4>
                    <p className="text-muted-foreground">{selectedExtension.description}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold">Categoría</h4>
                    <p>{selectedExtension.category}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold">Tipo</h4>
                    <p>{selectedExtension.type === 'free' ? 'Gratis' : 'De pago'}</p>
                  </div>
                  
                  {selectedExtension.type === 'paid' && (
                    <div>
                      <h4 className="font-semibold">Precio</h4>
                      <p>
                        {selectedExtension.price}€ {selectedExtension.priceUnit ? `por ${selectedExtension.priceUnit}` : ''}
                      </p>
                      {(selectedExtension.id === 'maxiva-import' || selectedExtension.id === 'asana-import' || selectedExtension.id === 'trello-import') && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Pago único de {selectedExtension.price}€ por cada {selectedExtension.priceUnit}
                        </p>
                      )}
                    </div>
                  )}
                  
                  <div>
                    <h4 className="font-semibold">Beneficios</h4>
                    <ul className="list-disc pl-5 mt-1">
                      {selectedExtension.benefits.map((benefit, idx) => (
                        <li key={idx}>{benefit}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold">Compatibilidad</h4>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {selectedExtension.compatibility.map((comp, idx) => (
                        <Badge key={idx} variant="secondary">{comp}</Badge>
                      ))}
                    </div>
                  </div>
                  
                  {selectedExtension.status === 'coming-soon' && (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <p className="text-yellow-800 font-medium">⚠️ Esta extensión estará disponible próximamente</p>
                    </div>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="installation" className="mt-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold">Instrucciones de Instalación</h4>
                    <p className="text-muted-foreground">{selectedExtension.installationInstructions}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold">Pasos para Instalar</h4>
                    <ol className="list-decimal pl-5 mt-1 space-y-2">
                      <li>Descarga la extensión desde el botón de instalación</li>
                      <li>Sigue las instrucciones específicas para tu plataforma</li>
                      <li>Configura los parámetros necesarios</li>
                      <li>¡Listo! La extensión estará disponible en tu panel</li>
                    </ol>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold">Requisitos</h4>
                    <p className="text-muted-foreground">Compatible con las versiones más recientes de la plataforma.</p>
                  </div>
                  
                  {selectedExtension.status === 'coming-soon' && (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <p className="text-yellow-800 font-medium">⚠️ Esta extensión estará disponible próximamente</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
            
            <div className="flex gap-2 mt-6">
              {selectedExtension.status !== 'coming-soon' && (
                <Button 
                  className="flex-1" 
                  onClick={() => {
                    if (selectedExtension.status === 'installed') {
                      toggleExtensionActivation(selectedExtension.id);
                    } else {
                      handleInstallExtension(selectedExtension.id);
                    }
                    closeExtensionDetails();
                  }}
                  variant={selectedExtension.status === 'installed' ? 
                    (selectedExtension.active ? 'outline' : 'default') : 'default'}
                >
                  {selectedExtension.status === 'installed' ? 
                    (selectedExtension.active ? 'Desactivar' : 'Activar') : 
                    'Instalar'}
                  </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}