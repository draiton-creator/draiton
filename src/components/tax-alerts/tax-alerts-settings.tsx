'use client';

import { useState, useEffect, useContext } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { AuthContext } from '@/context/auth-context';
import {
  getUserTaxAlertsClient,
  createTaxAlertClient,
  updateTaxAlertClient,
  deleteTaxAlertClient
} from '@/lib/firebase/client-tax-alerts-actions';
import { TaxAlert } from '@/components/tax-alerts/types';
import { Plus, Trash2, Settings } from 'lucide-react';
import { TaxAssistantModal } from './tax-assistant-modal';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';

interface TaxAlertsSettingsProps {
  alerts: TaxAlert[];
  onAlertsUpdate: () => void;
}

export function TaxAlertsSettings({ alerts, onAlertsUpdate }: TaxAlertsSettingsProps) {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    enabledModels: ['303', '130', '111', '347'],
    defaultAlertDays: [7, 3, 1],
    notificationChannels: {
      email: true,
      push: true,
      dashboard: true
    }
  });

  const [reminderConfig, setReminderConfig] = useState({
    daysBefore: [7, 3, 1] as number[],
    channels: {
      email: true,
      push: true,
      dashboard: true
    }
  });

  const [newAlert, setNewAlert] = useState({
    taxModel: '',
    modelName: '',
    dueDate: new Date(),
    frequency: 'quarterly' as 'monthly' | 'quarterly' | 'annual' | 'census'
  });

  const handleSaveSettings = async () => {
    if (!user) return;

    try {
      // Actualizar la configuración del usuario en Firestore
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        taxAlertPreferences: {
          enabledModels: settings.enabledModels,
          defaultAlertDays: settings.defaultAlertDays,
          notificationChannels: settings.notificationChannels
        }
      });

      toast({
        title: 'Configuración guardada',
        description: 'Tus preferencias de alertas fiscales han sido actualizadas correctamente.'
      });
    } catch (error) {
      console.error('Error al guardar configuración:', error);
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: 'No se pudo guardar la configuración. Por favor, inténtalo de nuevo.'
      });
    }
  };

  const handleAddAlert = async () => {
    if (!user || !newAlert.taxModel || !newAlert.modelName) return;

    try {
      const alertData = {
        userId: user.uid,
        taxModel: newAlert.taxModel,
        modelName: newAlert.modelName,
        dueDate: newAlert.dueDate,
        frequency: newAlert.frequency,
        status: 'pending' as const,
        reminderDays: reminderConfig.daysBefore,
        notificationChannels: reminderConfig.channels
      };

      await createTaxAlertClient(alertData);
      onAlertsUpdate(); // Actualizar la lista de alertas

      // Resetear el formulario
      setNewAlert({
        taxModel: '',
        modelName: '',
        dueDate: new Date(),
        frequency: 'quarterly'
      });
    } catch (error) {
      console.error('Error al crear alerta:', error);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    try {
      await deleteTaxAlertClient(alertId);
      onAlertsUpdate(); // Actualizar la lista de alertas
    } catch (error) {
      console.error('Error al eliminar alerta:', error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Configuración de Alertas</CardTitle>
          <Settings className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="text-sm font-medium mb-3">Modelos Activos</h3>
          <div className="flex flex-wrap gap-2">
            {['303', '130', '111', '347', '390', '190', '036', '037'].map(model => (
              <Badge
                key={model}
                variant={settings.enabledModels.includes(model) ? "default" : "secondary"}
                className="cursor-pointer"
              >
                {model}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium mb-3">Canales de Notificación</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="email-notif">Correo Electrónico</Label>
              <Switch
                id="email-notif"
                checked={settings.notificationChannels.email}
                onCheckedChange={(checked) => setSettings(prev => ({
                  ...prev,
                  notificationChannels: { ...prev.notificationChannels, email: checked }
                }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="push-notif">Notificaciones Push</Label>
              <Switch
                id="push-notif"
                checked={settings.notificationChannels.push}
                onCheckedChange={(checked) => setSettings(prev => ({
                  ...prev,
                  notificationChannels: { ...prev.notificationChannels, push: checked }
                }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="dashboard-notif">Panel de Control</Label>
              <Switch
                id="dashboard-notif"
                checked={settings.notificationChannels.dashboard}
                onCheckedChange={(checked) => setSettings(prev => ({
                  ...prev,
                  notificationChannels: { ...prev.notificationChannels, dashboard: checked }
                }))}
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium mb-3">Agregar Nueva Alerta</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
            <input
              type="text"
              placeholder="Modelo (ej. 303)"
              value={newAlert.taxModel}
              onChange={(e) => setNewAlert({...newAlert, taxModel: e.target.value})}
              className="col-span-1 px-3 py-2 border rounded-md text-sm"
            />
            <input
              type="text"
              placeholder="Nombre (ej. IVA Trimestral)"
              value={newAlert.modelName}
              onChange={(e) => setNewAlert({...newAlert, modelName: e.target.value})}
              className="col-span-1 px-3 py-2 border rounded-md text-sm"
            />
            <div className="col-span-1">
              <input
                type="date"
                value={newAlert.dueDate ? newAlert.dueDate.toISOString().split('T')[0] : ''}
                onChange={(e) => setNewAlert({...newAlert, dueDate: new Date(e.target.value)})}
                className="w-full px-3 py-2 border rounded-md text-sm"
              />
            </div>
            <select
              value={newAlert.frequency}
              onChange={(e) => setNewAlert({...newAlert, frequency: e.target.value as any})}
              className="col-span-1 px-3 py-2 border rounded-md text-sm"
            >
              <option value="monthly">Mensual</option>
              <option value="quarterly">Trimestral</option>
              <option value="annual">Anual</option>
              <option value="census">Censal</option>
            </select>
            <Button size="sm" onClick={handleAddAlert}>
              <Plus className="h-4 w-4 mr-1" />
              Agregar
            </Button>
          </div>

          <div className="mt-2">
            <TaxAssistantModal
              userId={user?.uid || 'unknown'}
              userRole={String(user?.role) === 'autonomo' ? 'autonomo' : 'empresa'}
              onAlertsAdded={(newAlerts) => {
                // Añadir las nuevas alertas a la lista existente
                onAlertsUpdate();
              }}
            />
          </div>

          <div className="mt-4 p-3 border rounded-md bg-muted/30">
            <h4 className="text-xs font-medium mb-2">Configuración de Recordatorios</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Días antes del vencimiento</Label>
                <div className="flex gap-1 mt-1">
                  {[1, 3, 5, 7, 14].map(day => (
                    <Button
                      key={day}
                      type="button"
                      size="sm"
                      variant={reminderConfig.daysBefore.includes(day) ? "default" : "outline"}
                      onClick={() => {
                        if (reminderConfig.daysBefore.includes(day)) {
                          setReminderConfig(prev => ({
                            ...prev,
                            daysBefore: prev.daysBefore.filter(d => d !== day)
                          }));
                        } else {
                          setReminderConfig(prev => ({
                            ...prev,
                            daysBefore: [...prev.daysBefore, day].sort((a, b) => b - a)
                          }));
                        }
                      }}
                      className="h-8 w-8 p-0 text-xs"
                    >
                      {day}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs">Canales de notificación</Label>
                <div className="flex gap-4 mt-1">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="email-channel"
                      checked={reminderConfig.channels.email}
                      onCheckedChange={(checked) => setReminderConfig(prev => ({
                        ...prev,
                        channels: { ...prev.channels, email: checked }
                      }))}
                    />
                    <Label htmlFor="email-channel" className="text-xs">Email</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="push-channel"
                      checked={reminderConfig.channels.push}
                      onCheckedChange={(checked) => setReminderConfig(prev => ({
                        ...prev,
                        channels: { ...prev.channels, push: checked }
                      }))}
                    />
                    <Label htmlFor="push-channel" className="text-xs">Push</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="dashboard-channel"
                      checked={reminderConfig.channels.dashboard}
                      onCheckedChange={(checked) => setReminderConfig(prev => ({
                        ...prev,
                        channels: { ...prev.channels, dashboard: checked }
                      }))}
                    />
                    <Label htmlFor="dashboard-channel" className="text-xs">Panel</Label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium mb-3">Alertas Programadas</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {alerts.map(alert => (
              <div key={alert.id} className="flex items-center justify-between p-2 border rounded-md">
                <div>
                  <span className="font-medium">{alert.modelName}</span>
                  <span className="text-xs text-muted-foreground ml-2">({alert.taxModel})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {alert.dueDate.toLocaleDateString('es-ES')}
                  </span>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeleteAlert(alert.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Button onClick={handleSaveSettings} className="w-full">
          Guardar Configuración
        </Button>
      </CardContent>
    </Card>
  );
}