'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Calendar, CheckCircle, AlertTriangle } from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';
import { generateOfficialTaxAlerts } from '@/lib/tax-calendar-generator';

interface TaxAlertsGeneratorProps {
  onAlertsGenerated: (alerts: TaxAlert[]) => void;
  currentAlerts: TaxAlert[];
}

export function TaxAlertsGenerator({ onAlertsGenerated, currentAlerts }: TaxAlertsGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModels, setSelectedModels] = useState<string[]>(['303', '130', '111', '347']);
  const [verificationStep, setVerificationStep] = useState<'idle' | 'generated' | 'verified'>('idle');

  const handleGenerate = async () => {
    setIsGenerating(true);
    setVerificationStep('idle');
    
    try {
      // Simular una llamada a IA para generar alertas basadas en el calendario oficial
      // En una implementación real, aquí se haría la llamada a la IA
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simular tiempo de procesamiento
      
      // Generar alertas basadas en el calendario oficial de impuestos
      const mockUserId = 'mock-user-id'; // En una implementación real, se usaría el ID del usuario
      const officialAlerts = generateOfficialTaxAlerts(mockUserId, selectedModels);
      
      // Filtrar duplicados con las alertas existentes
      // En una implementación real, usaríamos filterDuplicateAlerts
      const uniqueAlerts = officialAlerts.filter(newAlert => 
        !currentAlerts.some(existing => 
          existing.taxModel === newAlert.taxModel && 
          existing.dueDate.getTime() === newAlert.dueDate.getTime()
        )
      );
      
      onAlertsGenerated(uniqueAlerts);
      setVerificationStep('generated');
    } catch (error) {
      console.error('Error al generar alertas:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleVerify = () => {
    setVerificationStep('verified');
    // Aquí se confirmaría la adición de las alertas al sistema
  };

  const handleModelToggle = (model: string) => {
    setSelectedModels(prev => 
      prev.includes(model) 
        ? prev.filter(m => m !== model) 
        : [...prev, model]
    );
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
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium mb-2">Modelos Tributarios</h3>
            <div className="flex flex-wrap gap-2">
              {['303', '130', '111', '347', '390', '190', '036', '037'].map(model => (
                <Badge
                  key={model}
                  variant={selectedModels.includes(model) ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => handleModelToggle(model)}
                >
                  {model}
                </Badge>
              ))}
            </div>
          </div>

          <Button 
            onClick={handleGenerate} 
            disabled={isGenerating || verificationStep === 'verified'}
            className="w-full"
          >
            {isGenerating ? (
              <>
                <AlertTriangle className="mr-2 h-4 w-4 animate-spin" />
                Generando...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generar Alertas con IA
              </>
            )}
          </Button>

          {verificationStep === 'generated' && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-blue-900">Alertas Generadas</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Se han generado {selectedModels.length} alertas basadas en el calendario oficial de impuestos.
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" onClick={handleVerify}>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Verificar y Añadir
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => setVerificationStep('idle')}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {verificationStep === 'verified' && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-md">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-green-900">¡Alertas Verificadas!</h4>
                  <p className="text-sm text-green-700">
                    Las nuevas alertas se han añadido a tu calendario fiscal.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}