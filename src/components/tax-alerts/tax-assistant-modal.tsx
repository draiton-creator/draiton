'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Sparkles,
  Calendar,
  CheckCircle,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';

interface TaxAssistantModalProps {
  userId: string;
  onAlertsAdded: (alerts: TaxAlert[]) => void;
}

interface TaxModelOption {
  id: string;
  modelCode: string;
  modelName: string;
  description: string;
  targetAudience: string;
  dueDate: Date;
  frequency: 'monthly' | 'quarterly' | 'annual' | 'census';
  selected: boolean;
}

interface TaxAssistantModalProps {
  userId: string;
  userRole: 'autonomo' | 'empresa'; // Añadir el rol del usuario
  onAlertsAdded: (alerts: TaxAlert[]) => void;
}

export function TaxAssistantModal({ userId, userRole, onAlertsAdded }: TaxAssistantModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState<TaxModelOption[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());

  const loadTaxModels = async (userRole: 'autonomo' | 'empresa') => {
    setIsLoading(true);

    try {
      // Simular una llamada a IA para obtener los modelos fiscales recomendados
      // En una implementación real, aquí se haría la llamada a la IA
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simular tiempo de procesamiento

      // Datos simulados basados en el calendario oficial de la Agencia Tributaria
      // Dependiendo del rol del usuario (autónomo o empresa), se mostrarán modelos diferentes

      let mockModels: TaxModelOption[] = [];

      if (userRole === 'empresa') {
        // Modelos recomendados para empresas
        mockModels = [
          {
            id: 'model-303',
            modelCode: '303',
            modelName: 'Modelo 303 - IVA (Llevanza de Libros)',
            description: 'Presentación del IVA correspondiente al periodo declarado',
            targetAudience: 'Empresas sujetas al régimen general del IVA',
            dueDate: new Date(year, 3, 20), // Abril 20
            frequency: 'quarterly' as const,
            selected: true
          },
          {
            id: 'model-347',
            modelCode: '347',
            modelName: 'Modelo 347 - Operaciones con terceros',
            description: 'Declaración anual de operaciones con terceros superiores a 3.005,06€',
            targetAudience: 'Empresas que superen el umbral de operaciones',
            dueDate: new Date(year + 1, 0, 30), // Enero 30 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-390',
            modelCode: '390',
            modelName: 'Modelo 390 - Resumen anual IVA',
            description: 'Declaración resumen anual del IVA (Libro_registro_inventario_bienes_acreditativos)',
            targetAudience: 'Empresas sujetas al régimen general del IVA',
            dueDate: new Date(year + 1, 0, 30), // Enero 30 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-111',
            modelCode: '111',
            modelName: 'Modelo 111 - Retenciones e ingresos a cuenta',
            description: 'Declaración de retenciones e ingresos a cuenta del IRPF y otros tributos',
            targetAudience: 'Empresas que practican retenciones',
            dueDate: new Date(year, 3, 20), // Abril 20
            frequency: 'quarterly' as const,
            selected: true
          },
          {
            id: 'model-190',
            modelCode: '190',
            modelName: 'Modelo 190 - Resumen anual retenciones e ingresos a cuenta',
            description: 'Declaración resumen anual de retenciones e ingresos a cuenta del IRPF',
            targetAudience: 'Empresas que practican retenciones',
            dueDate: new Date(year + 1, 0, 30), // Enero 30 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-216',
            modelCode: '216',
            modelName: 'Modelo 216 - Impuesto sobre Sociedades',
            description: 'Declaración del Impuesto sobre Sociedades para sociedades mercantiles',
            targetAudience: 'Sociedades mercantiles y entidades jurídicas',
            dueDate: new Date(year + 1, 6, 25), // Julio 25 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-036',
            modelCode: '036',
            modelName: 'Modelo 036 - Altas/Cambios/Bajas censales',
            description: 'Solicitud de alta, modificación o baja en el censo de obligados tributarios',
            targetAudience: 'Toda empresa que inicie o cese su actividad',
            dueDate: new Date(), // Fecha variable según circunstancias
            frequency: 'census' as const,
            selected: false
          }
        ];
      } else {
        // Modelos recomendados para autónomos
        mockModels = [
          {
            id: 'model-303',
            modelCode: '303',
            modelName: 'Modelo 303 - IVA (Llevanza de Libros)',
            description: 'Presentación del IVA correspondiente al periodo declarado',
            targetAudience: 'Autónomos sujetos al régimen general del IVA',
            dueDate: new Date(year, 3, 20), // Abril 20
            frequency: 'quarterly' as const,
            selected: true
          },
          {
            id: 'model-130',
            modelCode: '130',
            modelName: 'Modelo 130 - IRPF (Estimación Directa)',
            description: 'Declaración del IRPF correspondiente al régimen de estimación directa',
            targetAudience: 'Autónomos en régimen de estimación directa',
            dueDate: new Date(year, 3, 20), // Abril 20
            frequency: 'quarterly' as const,
            selected: true
          },
          {
            id: 'model-111',
            modelCode: '111',
            modelName: 'Modelo 111 - Retenciones e ingresos a cuenta',
            description: 'Declaración de retenciones e ingresos a cuenta del IRPF y otros tributos',
            targetAudience: 'Autónomos que practican retenciones',
            dueDate: new Date(year, 3, 20), // Abril 20
            frequency: 'quarterly' as const,
            selected: true
          },
          {
            id: 'model-347',
            modelCode: '347',
            modelName: 'Modelo 347 - Operaciones con terceros',
            description: 'Declaración anual de operaciones con terceros superiores a 3.005,06€',
            targetAudience: 'Autónomos que superen el umbral de operaciones',
            dueDate: new Date(year + 1, 0, 30), // Enero 30 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-390',
            modelCode: '390',
            modelName: 'Modelo 390 - Resumen anual IVA',
            description: 'Declaración resumen anual del IVA (Libro_registro_inventario_bienes_acreditativos)',
            targetAudience: 'Autónomos sujetos al régimen general del IVA',
            dueDate: new Date(year + 1, 0, 30), // Enero 30 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-190',
            modelCode: '190',
            modelName: 'Modelo 190 - Resumen anual retenciones e ingresos a cuenta',
            description: 'Declaración resumen anual de retenciones e ingresos a cuenta del IRPF',
            targetAudience: 'Autónomos que practican retenciones',
            dueDate: new Date(year + 1, 0, 30), // Enero 30 del año siguiente
            frequency: 'annual' as const,
            selected: true
          },
          {
            id: 'model-036',
            modelCode: '036',
            modelName: 'Modelo 036 - Altas/Cambios/Bajas censales',
            description: 'Solicitud de alta, modificación o baja en el censo de obligados tributarios',
            targetAudience: 'Autónomos que inician o cesan su actividad',
            dueDate: new Date(), // Fecha variable según circunstancias
            frequency: 'census' as const,
            selected: false
          }
        ];
      }

      setModels(mockModels);
    } catch (error) {
      console.error('Error al cargar modelos fiscales:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean, userRole: 'autonomo' | 'empresa') => {
    setIsOpen(open);
    if (open) {
      loadTaxModels(userRole);
    }
  };

  const handleModelToggle = (id: string) => {
    setModels(prev => 
      prev.map(model => 
        model.id === id ? { ...model, selected: !model.selected } : model
      )
    );
  };

  const handleSelectAll = () => {
    setModels(prev => prev.map(model => ({ ...model, selected: true })));
  };

  const handleDeselectAll = () => {
    setModels(prev => prev.map(model => ({ ...model, selected: false })));
  };

  const handleAddAlerts = () => {
    const selectedModels = models.filter(model => model.selected);
    
    const newAlerts: TaxAlert[] = selectedModels.map(model => ({
      id: `ia-${model.id}-${Date.now()}`,
      userId,
      taxModel: model.modelCode,
      modelName: model.modelName,
      dueDate: model.dueDate,
      frequency: model.frequency,
      status: 'pending',
      reminderDays: [7, 3, 1],
      notificationChannels: {
        email: true,
        push: true,
        dashboard: true
      },
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    onAlertsAdded(newAlerts);
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => handleOpenChange(open, userRole)}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <Sparkles className="mr-2 h-4 w-4" />
          Agregar con IA
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Asistente de Alertas Fiscales
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Año fiscal: {year}</h3>
              <p className="text-sm text-muted-foreground">Seleccione los modelos que desea incluir en su calendario fiscal</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleSelectAll}>
                Seleccionar todas
              </Button>
              <Button variant="outline" size="sm" onClick={handleDeselectAll}>
                Deseleccionar todas
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <p className="text-center text-muted-foreground">
                Consultando el calendario oficial de la Agencia Tributaria...
              </p>
              <p className="text-center text-sm text-muted-foreground mt-2">
                Buscando vencimientos para el año {year}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {models.map((model) => (
                <div
                  key={model.id}
                  className={`p-4 rounded-lg border transition-colors ${
                    model.selected
                      ? 'bg-blue-50 border-blue-200'
                      : 'bg-muted/30 border-border'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <Checkbox
                      id={model.id}
                      checked={model.selected}
                      onCheckedChange={() => handleModelToggle(model.id)}
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <Label
                          htmlFor={model.id}
                          className="text-base font-semibold cursor-pointer"
                        >
                          {model.modelCode} - {model.modelName}
                        </Label>
                        <Badge variant="outline" className="text-xs">
                          {model.frequency === 'monthly' ? 'Mensual' :
                           model.frequency === 'quarterly' ? 'Trimestral' :
                           model.frequency === 'annual' ? 'Anual' : 'Censal'}
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mt-2">
                        {model.description}
                      </p>

                      <div className="flex flex-wrap gap-4 mt-3 text-sm">
                        <div>
                          <span className="font-medium">Dirigido a: </span>
                          <span>{model.targetAudience}</span>
                        </div>

                        <div>
                          <span className="font-medium">Vence: </span>
                          <span>{model.dueDate.toLocaleDateString('es-ES')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="flex gap-3">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAddAlerts} disabled={isLoading || models.every(m => !m.selected)}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Agregar {models.filter(m => m.selected).length} alertas
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}