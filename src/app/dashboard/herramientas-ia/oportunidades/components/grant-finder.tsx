'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Building, 
  Users, 
  MapPin, 
  FileText, 
  Euro, 
  Calendar,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { GrantCard } from './grant-card';

interface Grant {
  id: string;
  title: string;
  summary: string;
  sourceLink: string;
  source?: string;
  deadline?: string;
  amount?: string;
  type?: 'grant' | 'tender' | 'loan' | 'tax_benefit';
}

export function GrantFinder() {
  const [formData, setFormData] = useState({
    businessSector: '',
    businessLocation: '',
    employeeCount: 1,
    businessDescription: ''
  });
  const [results, setResults] = useState<Grant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      // Simulación de la búsqueda de ayudas
      // En la implementación real, aquí se llamaría al flujo de IA
      setTimeout(() => {
        const mockResults: Grant[] = [
          {
            id: '1',
            title: 'Ayudas para Digitalización de PYMES 2024',
            summary: 'Subvención para la transformación digital de pequeñas y medianas empresas con hasta el 70% de cofinanciación.',
            sourceLink: 'https://www.infosubvenciones.es',
            source: 'bdns',
            deadline: '2024-06-30',
            amount: 'Hasta 100.000€',
            type: 'grant'
          },
          {
            id: '2',
            title: 'Líneas ICO Empresas y Emprendedores',
            summary: 'Líneas de financiación para empresas y emprendedores con condiciones ventajosas.',
            sourceLink: 'https://www.ico.es',
            source: 'ico',
            deadline: 'Permanente',
            amount: 'Hasta 1.200.000€',
            type: 'loan'
          },
          {
            id: '3',
            title: 'Convocatoria CDTI Retos Colaboración 2024',
            summary: 'Financiación para proyectos de investigación industrial y desarrollo experimental.',
            sourceLink: 'https://citicdenegocios.enaire.es',
            source: 'cdti',
            deadline: '2024-05-15',
            amount: 'Hasta 2.000.000€',
            type: 'grant'
          }
        ];
        
        setResults(mockResults);
        setLoading(false);
      }, 1500);
    } catch (err) {
      setError('Error al buscar ayudas. Por favor, inténtelo de nuevo.');
      setLoading(false);
      console.error(err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'employeeCount' ? parseInt(value) || 1 : value
    }));
  };

  return (
    <div className="space-y-8">
      <Card className="bg-white dark:bg-gray-800/50 border-none shadow-xl rounded-[32px] overflow-hidden">
        <CardHeader className="p-8 pb-4">
          <CardTitle className="text-2xl">Encuentra Ayudas y Subvenciones</CardTitle>
          <p className="text-muted-foreground">
            Rellena los datos de tu negocio para recibir recomendaciones personalizadas
          </p>
        </CardHeader>
        <CardContent className="p-8 pt-4">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="businessSector" className="text-sm font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  Sector de Actividad
                </label>
                <Input
                  id="businessSector"
                  name="businessSector"
                  value={formData.businessSector}
                  onChange={handleChange}
                  placeholder="Ej: Tecnología, Hostelería, Manufactura..."
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label htmlFor="businessLocation" className="text-sm font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Ubicación
                </label>
                <Input
                  id="businessLocation"
                  name="businessLocation"
                  value={formData.businessLocation}
                  onChange={handleChange}
                  placeholder="Ej: Madrid, Barcelona, País Vasco..."
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label htmlFor="employeeCount" className="text-sm font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Número de Empleados
                </label>
                <Input
                  id="employeeCount"
                  name="employeeCount"
                  type="number"
                  min="1"
                  value={formData.employeeCount}
                  onChange={handleChange}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label htmlFor="businessDescription" className="text-sm font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Descripción del Negocio
                </label>
                <Textarea
                  id="businessDescription"
                  name="businessDescription"
                  value={formData.businessDescription}
                  onChange={handleChange}
                  placeholder="Describe brevemente tu negocio, actividad principal y objetivos..."
                  rows={3}
                  required
                />
              </div>
            </div>
            
            <div className="flex justify-end">
              <Button 
                type="submit" 
                size="lg" 
                className="rounded-xl font-bold gap-2 h-12 px-8 shadow-lg shadow-primary/20 w-full md:w-auto"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Buscando Ayudas...
                  </>
                ) : (
                  <>
                    <Search className="h-5 w-5" />
                    Encontrar Ayudas
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && (
        <Card className="bg-destructive/10 border-destructive">
          <CardContent className="p-6 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {results.length > 0 && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold">Resultados Encontrados</h3>
            <Badge variant="secondary">{results.length} ayudas encontradas</Badge>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {results.map(grant => (
              <GrantCard
                key={grant.id}
                title={grant.title}
                summary={grant.summary}
                sourceLink={grant.sourceLink}
                source={grant.source}
                deadline={grant.deadline}
                amount={grant.amount}
                type={grant.type}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}