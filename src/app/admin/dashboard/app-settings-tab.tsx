
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Save, AlertTriangle, Send, Loader2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { db } from '@/lib/firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface AppSettings {
  maintenanceMode: boolean;
  allowRegistration: boolean;
}

export function AppSettingsTab() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<AppSettings>({
    maintenanceMode: false,
    allowRegistration: true
  });
  const [announcementMessage, setAnnouncementMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const settingsDocRef = doc(db, 'settings', 'app');
        const settingsDoc = await getDoc(settingsDocRef);

        if (settingsDoc.exists()) {
          const data = settingsDoc.data() as AppSettings;
          setSettings({
            maintenanceMode: data.maintenanceMode || false,
            allowRegistration: data.allowRegistration !== false // Valor por defecto es true
          });
        } else {
          // Si no existe el documento, usar valores por defecto
          setSettings({
            maintenanceMode: false,
            allowRegistration: true
          });
        }
      } catch (error) {
        console.error('Error al cargar la configuración:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'No se pudieron cargar los ajustes. Usando valores por defecto.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [toast]);

  const handleSaveSettings = async () => {
    try {
      setSaving(true);
      const settingsDocRef = doc(db, 'settings', 'app');

      await setDoc(settingsDocRef, {
        maintenanceMode: settings.maintenanceMode,
        allowRegistration: settings.allowRegistration,
        updatedAt: new Date()
      });

      toast({
        title: 'Configuración Guardada',
        description: 'Los ajustes generales de la aplicación han sido actualizados.',
      });
    } catch (error) {
      console.error('Error al guardar la configuración:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudieron guardar los ajustes. Inténtalo de nuevo.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendAnnouncement = async () => {
    if (!announcementMessage.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor, escribe un mensaje antes de enviar el anuncio.',
      });
      return;
    }

    try {
      // Enviar solicitud al API para enviar anuncio global
      const response = await fetch('/api/admin/send-announcement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: announcementMessage }),
      });

      if (response.ok) {
        toast({
          title: 'Anuncio Enviado',
          description: 'El anuncio ha sido enviado a todos los usuarios.',
        });
        setAnnouncementMessage(''); // Limpiar el campo después de enviar
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al enviar el anuncio');
      }
    } catch (error: any) {
      console.error('Error al enviar anuncio:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo enviar el anuncio. Inténtalo de nuevo.',
      });
    }
  };

  const handleSettingChange = (setting: keyof AppSettings, value: boolean) => {
    setSettings(prev => ({
      ...prev,
      [setting]: value
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Ajustes Generales de la Aplicación</CardTitle>
                <CardDescription>Controla funciones globales y el estado de la aplicación.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                    <div className="space-y-0.5">
                        <Label htmlFor="maintenance-mode" className="text-base font-medium">Modo Mantenimiento</Label>
                        <p className="text-sm text-muted-foreground">
                            Activa esta opción para mostrar un banner de mantenimiento a todos los usuarios.
                        </p>
                    </div>
                     <Switch
                       id="maintenance-mode"
                       checked={settings.maintenanceMode}
                       onCheckedChange={(checked) => handleSettingChange('maintenanceMode', checked as boolean)}
                     />
                </div>

                 <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                    <div className="space-y-0.5">
                        <Label htmlFor="allow-registration" className="text-base font-medium">Permitir Nuevos Registros</Label>
                        <p className="text-sm text-muted-foreground">
                            Desactiva esta opción para impedir que nuevos usuarios se registren.
                        </p>
                    </div>
                     <Switch
                       id="allow-registration"
                       checked={settings.allowRegistration}
                       onCheckedChange={(checked) => handleSettingChange('allowRegistration', checked as boolean)}
                       defaultChecked
                     />
                </div>
                 <Button onClick={handleSaveSettings} disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Guardando...' : 'Guardar Ajustes'}
                 </Button>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Enviar Anuncio Global</CardTitle>
                <CardDescription>
                    Comunícate con todos los usuarios de la aplicación. El anuncio aparecerá como una notificación tipo toast.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="announcement-message">Mensaje del Anuncio</Label>
                    <Textarea
                      id="announcement-message"
                      placeholder="Ej: La plataforma estará en mantenimiento el domingo a las 2AM."
                      rows={3}
                      value={announcementMessage}
                      onChange={(e) => setAnnouncementMessage(e.target.value)}
                    />
                </div>
                 <Button onClick={handleSendAnnouncement}>
                    <Send className="mr-2 h-4 w-4" />
                    Enviar Anuncio
                 </Button>
            </CardContent>
        </Card>
    </div>
  );
}
