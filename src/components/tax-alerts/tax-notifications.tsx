'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, Calendar, AlertTriangle } from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';
import { getTodaysReminders, getNotificationMessage, getNotificationType } from '@/lib/tax-reminders-scheduler';

interface TaxNotificationsProps {
  alerts: TaxAlert[];
}

export function TaxNotifications({ alerts }: TaxNotificationsProps) {
  const [todaysReminders, setTodaysReminders] = useState<TaxAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const reminders = getTodaysReminders(alerts);
      setTodaysReminders(reminders);
    } catch (error) {
      console.error('Error al calcular recordatorios:', error);
    } finally {
      setLoading(false);
    }
  }, [alerts]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-muted-foreground" />
            Notificaciones Fiscales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">Cargando notificaciones...</p>
        </CardContent>
      </Card>
    );
  }

  if (todaysReminders.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-muted-foreground" />
            Notificaciones Fiscales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">No hay recordatorios ni vencimientos para hoy</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-muted-foreground" />
            Notificaciones Fiscales
          </CardTitle>
          <Badge variant="secondary">{todaysReminders.length} alerta(s)</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {todaysReminders.map(alert => {
            const notificationType = getNotificationType(alert);
            const message = getNotificationMessage(alert);
            
            return (
              <div 
                key={alert.id} 
                className={`p-4 rounded-lg border ${
                  notificationType === 'due_date' 
                    ? 'bg-red-50 border-red-200' 
                    : 'bg-blue-50 border-blue-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {notificationType === 'due_date' ? (
                    <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  ) : (
                    <Calendar className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">
                        {alert.modelName} ({alert.taxModel})
                      </h4>
                      <Badge 
                        variant={notificationType === 'due_date' ? 'destructive' : 'default'}
                        className="text-xs"
                      >
                        {notificationType === 'due_date' ? 'VENCIMIENTO' : 'RECORDATORIO'}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Fecha de vencimiento: {alert.dueDate.toLocaleDateString('es-ES')}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export { TaxNotifications };