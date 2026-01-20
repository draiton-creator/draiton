'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Clock, AlertTriangle } from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';

interface TaxDeadlinesOverviewProps {
  alerts: TaxAlert[];
}

export function TaxDeadlinesOverview({ alerts }: TaxDeadlinesOverviewProps) {
  // Ordenar alertas por fecha de vencimiento
  const sortedAlerts = [...alerts].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  
  // Separar alertas por estado (próximas, vencidas, etc.)
  const today = new Date();
  const upcomingAlerts = sortedAlerts.filter(alert => alert.dueDate >= today);
  const overdueAlerts = sortedAlerts.filter(alert => alert.dueDate < today);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Próximos Vencimientos</CardTitle>
          <Calendar className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        {overdueAlerts.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <h3 className="text-sm font-medium text-red-500">Vencimientos Pendientes</h3>
            </div>
            <div className="space-y-3">
              {overdueAlerts.map(alert => (
                <div key={alert.id} className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-md">
                  <div>
                    <p className="font-medium text-red-700">{alert.modelName}</p>
                    <p className="text-xs text-red-500">Venció el {format(alert.dueDate, 'dd/MM/yyyy', { locale: es })}</p>
                  </div>
                  <Badge variant="destructive" className="text-xs">VENCIDO</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-medium">Próximos Vencimientos</h3>
          </div>
          {upcomingAlerts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No hay vencimientos próximos</p>
          ) : (
            <div className="space-y-3">
              {upcomingAlerts.map(alert => {
                // Calcular días restantes
                const daysRemaining = Math.ceil((alert.dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                
                let badgeVariant: "default" | "secondary" | "destructive" | "outline" | null = "default";
                if (daysRemaining <= 7) {
                  badgeVariant = "destructive"; // Menos de una semana
                } else if (daysRemaining <= 30) {
                  badgeVariant = "secondary"; // Menos de un mes
                }
                
                return (
                  <div key={alert.id} className="flex items-center justify-between p-3 border rounded-md hover:bg-muted/50 transition-colors">
                    <div>
                      <p className="font-medium">{alert.modelName}</p>
                      <p className="text-xs text-muted-foreground">Vence el {format(alert.dueDate, 'dd/MM/yyyy', { locale: es })}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={badgeVariant} className="text-xs">
                        {daysRemaining > 0 ? `${daysRemaining} días` : 'Hoy'}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {alert.frequency === 'monthly' ? 'Mensual' : 
                         alert.frequency === 'quarterly' ? 'Trimestral' : 
                         alert.frequency === 'annual' ? 'Anual' : 'Censal'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}