'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GridIcon, RowsIcon, Loader2 } from 'lucide-react';

interface Extension {
  id: string;
  name: string;
  description: string;
  type: 'free' | 'paid';
  price?: number;
  priceUnit?: string;
  category: string;
  icon?: string;
  status: 'installed' | 'available' | 'coming-soon';
  installationInstructions?: string; // Hago opcional porque las de la API no las tienen por ahora
  benefits?: string[];
  compatibility?: string[];
  active: boolean; // Para extensiones instaladas
  isDynamic?: boolean;
  iconUrl?: string;
  version?: string;
  author?: string;
}

// Módulos fijos que simulan estar instalados
const staticInstalledModules: Extension[] = [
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
      benefits: ['Control de horarios', 'Reportes automáticos', 'Integración con nóminas'],
      compatibility: ['Dashboard', 'Móvil'],
      isDynamic: false,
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
      benefits: ['Gestión de proyectos', 'Asignación de tareas', 'Seguimiento de progreso'],
      compatibility: ['Dashboard', 'Web'],
      isDynamic: false,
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
      active: false,
      installationInstructions: 'Esta extensión requiere configuración de certificados y permisos fiscales.',
      benefits: ['Facturación electrónica', 'Cumplimiento fiscal', 'Integración con contabilidad'],
      compatibility: ['Dashboard', 'API AEAT'],
      isDynamic: false,
    }
];


export default function ExtensionesPage() {
  const [availableExtensions, setAvailableExtensions] = useState<Extension[]>([]);
  const [installedExtensions, setInstalledExtensions] = useState<Extension[]>(staticInstalledModules);
  const [loadingAvailable, setLoadingAvailable] = useState(true);
  const [loadingInstalled, setLoadingInstalled] = useState(true);

  const fetchAllExtensions = useCallback(async () => {
    setLoadingAvailable(true);
    setLoadingInstalled(true);
    try {
      // Fetch available extensions
      const availableRes = await fetch('/api/extensions', { cache: 'no-store' });
      if (!availableRes.ok) throw new Error('Failed to fetch available extensions');
      const availableData = await availableRes.json();
      const dynamicAvailable = Array.isArray(availableData) ? availableData.map((ext: any) => ({
        ...ext, 
        type: ext.type || 'free', 
        status: 'available', 
        isDynamic: true,
        benefits: ext.benefits || [],
        compatibility: ext.compatibility || [],
        installationInstructions: ext.installationInstructions || 'No hay instrucciones de instalación disponibles.',
      })) : [];
      setAvailableExtensions(dynamicAvailable);

      // Fetch installed extensions for user
      const installedRes = await fetch('/api/user/extensions', { cache: 'no-store' });
      if (!installedRes.ok) throw new Error('Failed to fetch installed extensions');
      const installedData = await installedRes.json();
      
      const dynamicInstalled = Array.isArray(installedData) ? installedData.map((inst: any) => {
          const catalogExt = dynamicAvailable.find((e: any) => e.id === inst.extensionId);
          return {
              ...catalogExt,
              id: inst.extensionId,
              status: 'installed',
              active: inst.enabled,
              isDynamic: true,
              benefits: catalogExt?.benefits || [],
              compatibility: catalogExt?.compatibility || [],
              installationInstructions: catalogExt?.installationInstructions || 'No hay instrucciones de instalación disponibles.'
          };
      }).filter(Boolean) : [];

      setInstalledExtensions([...staticInstalledModules, ...dynamicInstalled]);

    } catch (error) {
      console.error("Error fetching extensions:", error);
    } finally {
      setLoadingAvailable(false);
      setLoadingInstalled(false);
    }
  }, []); // El array vacío asegura que la función no se recree en cada render

  useEffect(() => {
    fetchAllExtensions();
  }, [fetchAllExtensions]);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'free' | 'paid' | 'coming-soon'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [installedSearchTerm, setInstalledSearchTerm] = useState('');
  const [installedFilterType, setInstalledFilterType] = useState<'all' | 'free' | 'paid'>('all');
  const [installedFilterCategory, setInstalledFilterCategory] = useState('all');
  const [selectedExtension, setSelectedExtension] = useState<Extension | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid'); // Para extensiones instaladas
  const [exploreViewMode, setExploreViewMode] = useState<'grid' | 'list'>('grid'); // Para explorar extensiones
  
  // Combina las disponibles originales con las nuevas de la API
  const allAvailableExtensions = [
    // Aquí puedes mantener las que tenías como 'coming-soon' si quieres
    ...availableExtensions
  ];

  // Obtener categorías únicas para el filtro
  const categories = Array.from(new Set(allAvailableExtensions.map(ext => ext.category)));
  const installedCategories = Array.from(new Set(installedExtensions.map(ext => ext.category)));

  // Filtrar extensiones disponibles según los criterios
  const filteredAvailableExtensions = allAvailableExtensions.filter(ext => {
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

  const handleInstallExtension = async (id: string) => {
    try {
      const response = await fetch('/api/user/extensions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ extensionId: id }),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to install');
      }
      alert('Extensión instalada con éxito.');
      fetchAllExtensions();
    } catch (error: any) {
      console.error(error);
      alert(`Error al instalar la extensión: ${error.message}`);
    }
  };

  const handleUninstallExtension = async (id: string) => {
    if (!confirm('¿Seguro que quieres desinstalar esta extensión?')) return;
    try {
      const response = await fetch(`/api/user/extensions?id=${id}`, { method: 'DELETE' });
       if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to uninstall');
      }
      alert('Extensión desinstalada con éxito.');
      fetchAllExtensions();
    } catch (error: any) {
      console.error(error);
      alert(`Error al desinstalar la extensión: ${error.message}`);
    }
  };

  const toggleExtensionActivation = async (id: string) => {
    const extension = installedExtensions.find(e => e.id === id);
    if (!extension || !extension.isDynamic) {
        alert("La activación/desactivación de módulos integrados no está disponible.");
        return;
    }
     try {
        const response = await fetch('/api/user/extensions', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ extensionId: id, enabled: !extension.active }),
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to toggle activation');
        }
        alert(`Extensión ${!extension.active ? 'activada' : 'desactivada'}.`);
        fetchAllExtensions();
    } catch (error: any) {
        console.error(error);
        alert(`Error al cambiar el estado de la extensión: ${error.message}`);
    }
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

          {loadingAvailable ? (
            <div className="flex justify-center items-center h-64 col-span-full">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : exploreViewMode === 'grid' ? (
            <div key="available-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAvailableExtensions.map((extension) => (
                <Card key={extension.id} className="overflow-hidden transition-all hover:shadow-lg flex flex-col">
                  <div className={`h-2 ${extension.type === 'free' ? 'bg-green-500' : 'bg-purple-500'}`} />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      {extension.iconUrl ? <img src={extension.iconUrl} alt={extension.name} className="w-12 h-12 rounded-md" /> : <div className="text-3xl">{extension.icon}</div>}
                      <Badge variant="secondary">{extension.category}</Badge>
                    </div>
                    <CardTitle className="pt-2">{extension.name}</CardTitle>
                    <CardDescription>{extension.version ? `v${extension.version}` : 'Integrado'}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-muted-foreground text-sm">{extension.description}</p>
                     {extension.type === 'paid' && extension.price && (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-lg font-bold text-primary">{extension.price}€</p>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex gap-2 mt-auto">
                    <Button 
                      className="flex-1" 
                      onClick={() => handleInstallExtension(extension.id)}
                      disabled={!extension.isDynamic}
                    >
                      Instalar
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
            <div key="available-list" className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Versión</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAvailableExtensions.map((extension) => (
                    <TableRow key={extension.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {extension.iconUrl ? <img src={extension.iconUrl} alt={extension.name} className="w-8 h-8 rounded-md" /> : <span className="text-xl">{extension.icon}</span>}
                          {extension.name}
                        </div>
                      </TableCell>
                      <TableCell>{extension.category}</TableCell>
                      <TableCell>{extension.version || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            size="sm"
                            onClick={() => handleInstallExtension(extension.id)}
                            disabled={!extension.isDynamic}
                          >
                            Instalar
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
            <Select value={installedFilterType} onValueChange={(value: any) => setInstalledFilterType(value)}>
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
                {installedCategories.map(category => (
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

          {loadingInstalled ? (
            <div className="flex justify-center items-center h-64 col-span-full">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInstalledExtensions.map((extension) => (
                <Card key={extension.id} className="overflow-hidden transition-all hover:shadow-lg flex flex-col">
                  <div className={`h-2 ${extension.type === 'free' ? 'bg-green-500' : 'bg-purple-500'}`} />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                       {extension.iconUrl ? <img src={extension.iconUrl} alt={extension.name} className="w-12 h-12 rounded-md" /> : <div className="text-3xl">{extension.icon}</div>}
                      <Badge variant={extension.active ? 'default' : 'outline'}>
                        {extension.active ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{extension.name}</CardTitle>
                    <CardDescription>{extension.category}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-muted-foreground">{extension.description}</p>
                  </CardContent>
                  <CardFooter className="grid grid-cols-2 gap-2 mt-auto">
                    <Button 
                      onClick={() => toggleExtensionActivation(extension.id)}
                      variant={extension.active ? 'outline' : 'default'}
                    >
                      {extension.active ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button 
                      variant="destructive"
                      onClick={() => handleUninstallExtension(extension.id)}
                      disabled={!extension.isDynamic}
                    >
                      Desinstalar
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
                    <TableHead>Estado</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInstalledExtensions.map((extension) => (
                    <TableRow key={extension.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {extension.iconUrl ? <img src={extension.iconUrl} alt={extension.name} className="w-8 h-8 rounded-md" /> : <span className="text-xl">{extension.icon}</span>}
                          {extension.name}
                        </div>
                      </TableCell>
                      <TableCell>{extension.category}</TableCell>
                      <TableCell>
                        <Badge variant={extension.active ? 'default' : 'outline'}>
                          {extension.active ? 'Activa' : 'Inactiva'}
                        </Badge>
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
                            variant="destructive"
                            onClick={() => handleUninstallExtension(extension.id)}
                            disabled={!extension.isDynamic}
                          >
                            Desinstalar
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
          {filteredInstalledExtensions.length === 0 && !loadingInstalled && (
            <div className="text-center py-12">
              <h3 className="text-lg font-medium">No se encontraron extensiones instaladas</h3>
              <p className="text-muted-foreground mt-1">
                Intenta cambiar tus filtros de búsqueda o explora nuevas extensiones.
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
                    {selectedExtension.benefits && selectedExtension.benefits.length > 0 ? (
                      <ul className="list-disc pl-5 mt-1">
                        {selectedExtension.benefits.map((benefit, idx) => (
                          <li key={idx}>{benefit}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground">No hay beneficios listados.</p>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="font-semibold">Compatibilidad</h4>
                    {selectedExtension.compatibility && selectedExtension.compatibility.length > 0 ? (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {selectedExtension.compatibility.map((comp, idx) => (
                          <Badge key={idx} variant="secondary">{comp}</Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No hay información de compatibilidad.</p>
                    )}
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