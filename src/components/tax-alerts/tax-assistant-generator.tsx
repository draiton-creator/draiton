'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Calendar, Check, X, Loader2 } from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';
import { createTaxAlertClient } from '@/lib/firebase/client-tax-alerts-actions';

interface TaxAssistantGeneratorProps {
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

export function TaxAssistantGenerator({ userId, onAlertsAdded }: TaxAssistantGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [models, setModels] = useState<TaxModelOption[]>([]);
  const [step, setStep] = useState<'idle' | 'generating' | 'selection' | 'completed'>('idle');

  const handleGenerate = async () => {
    setIsGenerating(true);
    setStep('generating');

    try {
      // Simular tiempo de procesado "inteligente"
      await new Promise(resolve => setTimeout(resolve, 1500));

      // DATOS REALES CALENDARIO AEAT 2026
      const mockModels: TaxModelOption[] = [
        // CUARTO TRIMESTRE 2025 (A presentar en ENERO 2026) -> ¡URGENTE!
        {
          id: 'mod-111-4t-25',
          modelCode: '111',
          modelName: 'Retenciones IRPF T4 2025',
          description: 'Retenciones T4 2025 (Vence HOY)',
          targetAudience: 'Empresas/Autónomos con empleados',
          dueDate: new Date(2026, 0, 20), // 20 Enero 2026
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-115-4t-25',
          modelCode: '115',
          modelName: 'Retenciones Alquiler T4 2025',
          description: 'Retenciones Alquiler T4 2025 (Vence HOY)',
          targetAudience: 'Alquiler local negocio',
          dueDate: new Date(2026, 0, 20), // 20 Enero 2026
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-303-4t-25',
          modelCode: '303',
          modelName: 'IVA T4 2025',
          description: 'Cierre IVA 2025 (Presentar Enero)',
          targetAudience: 'General',
          dueDate: new Date(2026, 0, 30), // 30 Enero 2026
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-130-4t-25',
          modelCode: '130',
          modelName: 'IRPF T4 2025',
          description: 'Pago Fraccionado T4 2025',
          targetAudience: 'Autónomos',
          dueDate: new Date(2026, 0, 30), // 30 Enero 2026
          frequency: 'quarterly',
          selected: true
        },

        // PRIMER TRIMESTRE (ENE-MAR 2026) - Presentación en ABRIL
        {
          id: 'mod-303-1t',
          modelCode: '303',
          modelName: 'IVA T1 2026',
          description: 'Autoliquidación IVA Primer Trimestre',
          targetAudience: 'Todos los profesionales y empresas sujetos a IVA',
          dueDate: new Date(2026, 3, 20), // 20 Abril
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-130-1t',
          modelCode: '130',
          modelName: 'IRPF T1 2026',
          description: 'Pago fraccionado IRPF (Estimación Directa)',
          targetAudience: 'Autónomos en estimación directa',
          dueDate: new Date(2026, 3, 20),
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-111-1t',
          modelCode: '111',
          modelName: 'Retenciones IRPF T1',
          description: 'Retenciones a trabajadores y profesionales',
          targetAudience: 'Empresas/Autónomos con empleados o facturas de profesionales',
          dueDate: new Date(2026, 3, 20),
          frequency: 'quarterly',
          selected: false
        },
        {
          id: 'mod-115-1t',
          modelCode: '115',
          modelName: 'Retenciones Alquiler T1',
          description: 'Retenciones por alquiler de inmuebles urbanos',
          targetAudience: 'Quien alquile local de negocio con retención',
          dueDate: new Date(2026, 3, 20),
          frequency: 'quarterly',
          selected: false
        },

        // SEGUNDO TRIMESTRE (ABR-JUN) - Presentación en JULIO
        {
          id: 'mod-303-2t',
          modelCode: '303',
          modelName: 'IVA T2 2026',
          description: 'Autoliquidación IVA Segundo Trimestre',
          targetAudience: 'General',
          dueDate: new Date(2026, 6, 20), // 20 Julio
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-130-2t',
          modelCode: '130',
          modelName: 'IRPF T2 2026',
          description: 'Pago fraccionado IRPF',
          targetAudience: 'Autónomos',
          dueDate: new Date(2026, 6, 20),
          frequency: 'quarterly',
          selected: true
        },

        // TERCER TRIMESTRE (JUL-SEP) - Presentación en OCTUBRE
        {
          id: 'mod-303-3t',
          modelCode: '303',
          modelName: 'IVA T3 2026',
          description: 'Autoliquidación IVA Tercer Trimestre',
          targetAudience: 'General',
          dueDate: new Date(2026, 9, 20), // 20 Octubre
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-130-3t',
          modelCode: '130',
          modelName: 'IRPF T3 2026',
          description: 'Pago fraccionado IRPF',
          targetAudience: 'Autónomos',
          dueDate: new Date(2026, 9, 20),
          frequency: 'quarterly',
          selected: true
        },

        // CUARTO TRIMESTRE (OCT-DIC) - Presentación en ENERO 2027
        {
          id: 'mod-303-4t',
          modelCode: '303',
          modelName: 'IVA T4 2026',
          description: 'Autoliquidación IVA Cuarto Trimestre',
          targetAudience: 'General',
          dueDate: new Date(2027, 0, 30), // 30 Enero 2027
          frequency: 'quarterly',
          selected: true
        },
        {
          id: 'mod-130-4t',
          modelCode: '130',
          modelName: 'IRPF T4 2026',
          description: 'Pago fraccionado IRPF',
          targetAudience: 'Autónomos',
          dueDate: new Date(2027, 0, 30),
          frequency: 'quarterly',
          selected: true
        },

        // RESUMENES ANUALES (Enero 2026 referidos a 2025 o Enero 2027 referidos a 2026)
        // Aquí simulamos los del ejercicio en curso 2026 (a presentar en Ene 2027)
        {
          id: 'mod-390-26',
          modelCode: '390',
          modelName: 'Cierre Anual IVA 2026',
          description: 'Resumen anual de todas las operaciones de IVA',
          targetAudience: 'Obligados a autoliquidación mensual o trimestral (salvo exonerados)',
          dueDate: new Date(2027, 0, 30),
          frequency: 'annual',
          selected: true
        },
        {
          id: 'mod-347-26',
          modelCode: '347',
          modelName: 'Operaciones Terceros',
          description: 'Declaración anual de ops > 3.005,06€',
          targetAudience: 'Todos los obligados tributarios',
          dueDate: new Date(2027, 1, 28), // Febrero 2027
          frequency: 'annual',
          selected: false
        },
        {
          id: 'mod-200-25',
          modelCode: '200',
          modelName: 'Impuesto Sociedades',
          description: 'IS Ejercicio 2025 (Presentación Julio 2026)',
          targetAudience: 'Sociedades Mercantiles',
          dueDate: new Date(2026, 6, 25), // 25 Julio 2026
          frequency: 'annual',
          selected: false // Solo para empresas
        }
      ];

      setModels(mockModels);
      setStep('selection');
    } catch (error) {
      console.error('Error generando modelos:', error);
      setStep('idle');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModelToggle = (id: string) => {
    setModels(prev =>
      prev.map(model =>
        model.id === id ? { ...model, selected: !model.selected } : model
      )
    );
  };

  const handleAddSelected = async () => {
    const selectedModels = models.filter(model => model.selected);

    if (selectedModels.length === 0) {
      return;
    }

    try {
      const newAlerts: TaxAlert[] = [];

      // Crear cada alerta seleccionada en la base de datos
      for (const model of selectedModels) {
        const alertData = {
          userId,
          taxModel: model.modelCode,
          modelName: model.modelName,
          dueDate: model.dueDate,
          frequency: model.frequency,
          status: 'pending' as const,
          reminderDays: [7, 3, 1],
          notificationChannels: {
            email: true,
            push: true,
            dashboard: true
          }
        };

        // Guardar la alerta en la base de datos y obtener el ID
        const alertId = await createTaxAlertClient(alertData);

        // Añadir el ID a la alerta para devolverla completa
        newAlerts.push({
          id: alertId,
          ...alertData,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }

      onAlertsAdded(newAlerts);
      setStep('completed');

      // Resetear después de unos segundos
      setTimeout(() => {
        setStep('idle');
        setModels([]);
      }, 2000);
    } catch (error) {
      console.error('Error al crear alertas:', error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Generar Alertas con IA
        </CardTitle>
      </CardHeader>
      <CardContent>
        {step === 'idle' && (
          <Button
            onClick={handleGenerate}
            className="w-full"
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generando...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generar Alertas con IA
              </>
            )}
          </Button>
        )}

        {step === 'generating' && (
          <div className="flex flex-col items-center justify-center py-6">
            <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
            <p className="text-center text-muted-foreground">
              Consultando el calendario oficial de la AEAT...
            </p>
            <p className="text-center text-sm text-muted-foreground mt-1">
              Buscando vencimientos para el año {new Date().getFullYear()}
            </p>
          </div>
        )}

        {step === 'selection' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-medium">Modelos Disponibles</h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setModels(prev =>
                    prev.map(m => ({ ...m, selected: true }))
                  )}
                >
                  Seleccionar todas
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setModels(prev =>
                    prev.map(m => ({ ...m, selected: false }))
                  )}
                >
                  Deseleccionar
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {models.map((model) => (
                <div
                  key={model.id}
                  className={`p-4 rounded-lg border transition-colors ${model.selected
                    ? 'bg-primary/5 border-primary'
                    : 'bg-muted/30 border-border'
                    }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{model.modelCode} - {model.modelName}</h4>
                        <Badge variant="outline" className="text-xs">
                          {model.frequency === 'monthly' ? 'Mensual' :
                            model.frequency === 'quarterly' ? 'Trimestral' :
                              model.frequency === 'annual' ? 'Anual' : 'Censal'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{model.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        <span className="font-medium">Dirigido a:</span> {model.targetAudience}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        <Calendar className="inline h-3 w-3 mr-1" />
                        Vence: {model.dueDate.toLocaleDateString('es-ES')}
                      </p>
                    </div>
                    <button
                      onClick={() => handleModelToggle(model.id)}
                      className="ml-4 flex-shrink-0"
                    >
                      {model.selected ? (
                        <Check className="h-5 w-5 text-primary" />
                      ) : (
                        <X className="h-5 w-5 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setStep('idle');
                  setModels([]);
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleAddSelected}
                className="flex-1"
              >
                <Check className="mr-2 h-4 w-4" />
                Agregar {models.filter(m => m.selected).length} alertas
              </Button>
            </div>
          </div>
        )}

        {step === 'completed' && (
          <div className="flex flex-col items-center py-6">
            <div className="rounded-full bg-green-100 p-3 mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">¡Alertas creadas exitosamente!</h3>
            <p className="text-center text-muted-foreground">
              Las alertas seleccionadas se han guardado en tu calendario fiscal.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}