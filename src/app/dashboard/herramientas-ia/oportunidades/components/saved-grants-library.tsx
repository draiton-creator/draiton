'use client';

import { useState, useEffect, useContext } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { 
  Filter, 
  Grid3X3, 
  List,
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  Euro,
  MapPin
} from 'lucide-react';
import { GrantCard } from './grant-card';
import { getGrantsByUser, SavedGrant } from '@/lib/firestore/saved-grants';
import { AuthContext } from '@/context/auth-context';

export function SavedGrantsLibrary() {
  const { user } = useContext(AuthContext);
  const [grants, setGrants] = useState<SavedGrant[]>([]);
  const [filteredGrants, setFilteredGrants] = useState<SavedGrant[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState({
    status: [] as string[],
    type: [] as string[],
    source: [] as string[],
    search: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGrants = async () => {
      if (!user) return;
      
      try {
        const userGrants = await getGrantsByUser(user.uid);
        setGrants(userGrants);
        setFilteredGrants(userGrants);
      } catch (error) {
        console.error('Error loading saved grants:', error);
      } finally {
        setLoading(false);
      }
    };

    loadGrants();
  }, [user]);

  useEffect(() => {
    let result = [...grants];
    
    // Aplicar filtro de búsqueda
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(grant => 
        grant.title.toLowerCase().includes(searchLower) ||
        grant.summary.toLowerCase().includes(searchLower) ||
        grant.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }
    
    // Aplicar filtro de estado
    if (filters.status.length > 0) {
      result = result.filter(grant => filters.status.includes(grant.status));
    }
    
    // Aplicar filtro de tipo
    if (filters.type.length > 0) {
      result = result.filter(grant => filters.type.includes(grant.type));
    }
    
    // Aplicar filtro de fuente
    if (filters.source.length > 0) {
      result = result.filter(grant => filters.source.includes(grant.source));
    }
    
    setFilteredGrants(result);
  }, [filters, grants]);

  const handleFilterChange = (filterType: keyof typeof filters, value: string) => {
    setFilters(prev => {
      const currentValues = [...prev[filterType]] as string[];
      const index = currentValues.indexOf(value);
      
      if (index >= 0) {
        currentValues.splice(index, 1);
      } else {
        currentValues.push(value);
      }
      
      return {
        ...prev,
        [filterType]: currentValues
      };
    });
  };

  const clearFilters = () => {
    setFilters({
      status: [],
      type: [],
      source: [],
      search: ''
    });
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'to_review': return 'bg-gray-100 text-gray-800';
      case 'preparing': return 'bg-yellow-100 text-yellow-800';
      case 'submitted': return 'bg-blue-100 text-blue-800';
      case 'under_evaluation': return 'bg-indigo-100 text-indigo-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch(type) {
      case 'grant': return 'bg-green-100 text-green-800';
      case 'tender': return 'bg-blue-100 text-blue-800';
      case 'loan': return 'bg-yellow-100 text-yellow-800';
      case 'tax_benefit': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSourceColor = (source: string) => {
    switch(source) {
      case 'bdns': return 'bg-blue-100 text-blue-800';
      case 'placsp': return 'bg-green-100 text-green-800';
      case 'ted': return 'bg-purple-100 text-purple-800';
      case 'regional': return 'bg-red-100 text-red-800';
      case 'local': return 'bg-indigo-100 text-indigo-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Biblioteca de Ayudas</h2>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Input
              placeholder="Buscar ayudas..."
              value={filters.search}
              onChange={(e) => setFilters({...filters, search: e.target.value})}
              className="pl-9"
            />
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="shrink-0"
          >
            Limpiar
          </Button>
          
          <div className="flex border rounded-md p-1 bg-background">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('grid')}
              className={viewMode === 'grid' ? 'bg-accent' : ''}
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' ? 'bg-accent' : ''}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Filtros visuales */}
      <div className="flex flex-wrap gap-2">
        {filters.status.map(status => (
          <Badge 
            key={status} 
            variant="secondary" 
            className="cursor-pointer"
            onClick={() => handleFilterChange('status', status)}
          >
            {status === 'to_review' && 'Por revisar'}
            {status === 'preparing' && 'Preparando'}
            {status === 'submitted' && 'Solicitada'}
            {status === 'under_evaluation' && 'En evaluación'}
            {status === 'approved' && 'Aprobada'}
            {status === 'rejected' && 'Rechazada'}
            <XCircle className="h-3 w-3 ml-1" />
          </Badge>
        ))}
        
        {filters.type.map(type => (
          <Badge 
            key={type} 
            variant="secondary" 
            className="cursor-pointer"
            onClick={() => handleFilterChange('type', type)}
          >
            {type === 'grant' && 'Subvención'}
            {type === 'tender' && 'Licitación'}
            {type === 'loan' && 'Préstamo'}
            {type === 'tax_benefit' && 'Beneficio Fiscal'}
            <XCircle className="h-3 w-3 ml-1" />
          </Badge>
        ))}
        
        {filters.source.map(source => (
          <Badge 
            key={source} 
            variant="secondary" 
            className="cursor-pointer"
            onClick={() => handleFilterChange('source', source)}
          >
            {source.toUpperCase()}
            <XCircle className="h-3 w-3 ml-1" />
          </Badge>
        ))}
      </div>

      {/* Contador de resultados */}
      <div className="text-sm text-muted-foreground">
        Mostrando {filteredGrants.length} de {grants.length} ayudas guardadas
      </div>

      {/* Vista de resultados */}
      {filteredGrants.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No hay ayudas guardadas</h3>
            <p className="text-muted-foreground">
              {grants.length === 0 
                ? 'Aún no has guardado ninguna ayuda. Ve a la pestaña "Buscar" para encontrar ayudas y guárdalas aquí.'
                : 'No hay ayudas que coincidan con los filtros seleccionados.'
              }
            </p>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGrants.map(grant => (
            <GrantCard
              key={grant.id}
              title={grant.title}
              summary={grant.summary}
              sourceLink={grant.sourceLink}
              source={grant.source}
              deadline={grant.deadline?.toISOString()}
              amount=""
              type={grant.type}
              saved={true}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGrants.map(grant => (
            <Card key={grant.id}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">{grant.title}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{grant.summary}</p>
                    
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Badge className={getStatusColor(grant.status)}>
                        {grant.status === 'to_review' && 'Por revisar'}
                        {grant.status === 'preparing' && 'Preparando'}
                        {grant.status === 'submitted' && 'Solicitada'}
                        {grant.status === 'under_evaluation' && 'En evaluación'}
                        {grant.status === 'approved' && 'Aprobada'}
                        {grant.status === 'rejected' && 'Rechazada'}
                      </Badge>
                      
                      <Badge variant="secondary" className={getTypeColor(grant.type)}>
                        {grant.type === 'grant' && 'Subvención'}
                        {grant.type === 'tender' && 'Licitación'}
                        {grant.type === 'loan' && 'Préstamo'}
                        {grant.type === 'tax_benefit' && 'Beneficio Fiscal'}
                      </Badge>
                      
                      <Badge variant="secondary" className={getSourceColor(grant.source)}>
                        <MapPin className="h-3 w-3 mr-1" />
                        {grant.source.toUpperCase()}
                      </Badge>
                      
                      {grant.deadline && (
                        <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                          <Clock className="h-3 w-3 mr-1" />
                          {grant.deadline.toLocaleDateString('es-ES')}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => window.open(grant.sourceLink, '_blank')}
                    className="ml-4 shrink-0"
                  >
                    Ver
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {grant.notes && (
                  <div className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                    <strong>Notas:</strong> {grant.notes}
                  </div>
                )}
                
                {grant.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {grant.tags.map((tag, index) => (
                      <Badge key={index} variant="outline">{tag}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}