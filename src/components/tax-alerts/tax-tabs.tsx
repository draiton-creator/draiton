'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Bell, Settings, FileText, Calculator, FileSpreadsheet, Sparkles } from 'lucide-react';
import { TaxAlertsCalendar } from '@/components/tax-alerts/tax-alerts-calendar';
import { TaxDeadlinesOverview } from '@/components/tax-alerts/tax-deadlines-overview';
import { TaxNotifications } from '@/components/tax-alerts/tax-notifications';
import { TaxAlertsSettings } from '@/components/tax-alerts/tax-alerts-settings';
import { TaxReportsExporter } from '@/components/tax-alerts/tax-reports-exporter';
import { TaxAssistantGenerator } from '@/components/tax-alerts/tax-assistant-generator';
import { TaxAlert } from '@/components/tax-alerts/types';

interface TaxTabsProps {
  alerts: TaxAlert[];
  onAlertsUpdate: () => void;
  userId: string;
}

export function TaxTabs({ alerts, onAlertsUpdate, userId }: TaxTabsProps) {
  return (
    <Tabs defaultValue="plantillas" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="plantillas">Generador de Plantillas</TabsTrigger>
        <TabsTrigger value="alarmas">Alarmas de Impuestos</TabsTrigger>
      </TabsList>
      <TabsContent value="plantillas" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Previsión de Impuestos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-muted-foreground" />
                  Previsión de Impuestos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-10 text-muted-foreground">
                  <Calculator className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Funcionalidad de cálculo de previsiones fiscales</p>
                  <p className="text-sm mt-1">Esta sección mostrará cálculos de impuestos previstos</p>
                </div>
              </CardContent>
            </Card>

            {/* Modelos Tributarios */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
                  Modelos Tributarios
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-10 text-muted-foreground">
                  <FileSpreadsheet className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Selección y generación de modelos tributarios</p>
                  <p className="text-sm mt-1">Aquí podrás crear y gestionar tus modelos fiscales</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Asistente IA Fiscal */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Asistente IA Fiscal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-10 text-muted-foreground">
                  <Sparkles className="h-12 w-12 mx-auto mb-3 opacity-50 text-primary" />
                  <p>Asistente de IA para consultas fiscales</p>
                  <p className="text-sm mt-1">Haz preguntas sobre impuestos y obtén respuestas inteligentes</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </TabsContent>
      <TabsContent value="alarmas" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Calendario de Alertas */}
            <Card className="h-[500px]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  Calendario de Vencimientos
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[400px]">
                <TaxAlertsCalendar alerts={alerts} />
              </CardContent>
            </Card>

            {/* Próximos Vencimientos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                  Próximos Vencimientos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TaxDeadlinesOverview alerts={alerts} />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Notificaciones Fiscales */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                  Notificaciones Fiscales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TaxNotifications alerts={alerts} />
              </CardContent>
            </Card>

            {/* Configuración de Alertas */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-muted-foreground" />
                  Configuración de Alertas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TaxAlertsSettings alerts={alerts} onAlertsUpdate={onAlertsUpdate} />
              </CardContent>
            </Card>

            {/* Exportar Informes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  Exportar Informes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TaxReportsExporter alerts={alerts} />
              </CardContent>
            </Card>

            {/* Generador de Alertas con IA */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Generar Alertas con IA
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TaxAssistantGenerator userId={userId} onAlertsAdded={() => {
                  // Actualizar las alertas después de añadir nuevas
                  onAlertsUpdate();
                }} />
              </CardContent>
            </Card>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}