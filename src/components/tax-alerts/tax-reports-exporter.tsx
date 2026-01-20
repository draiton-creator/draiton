'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Download, FileText, FileSpreadsheet, FileJson } from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';
import { 
  exportTaxAlertsToCSV, 
  exportTaxAlertsToJSON, 
  exportTaxAlertsToExcel,
  generateTaxAlertsReport
} from '@/lib/tax-reports-generator';

interface TaxReportsExporterProps {
  alerts: TaxAlert[];
}

export function TaxReportsExporter({ alerts }: TaxReportsExporterProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<string | null>(null);

  const handleExport = async (format: 'csv' | 'json' | 'excel') => {
    setIsExporting(true);
    setExportFormat(format);

    try {
      let content = '';
      let fileName = '';
      let mimeType = '';

      switch (format) {
        case 'csv':
          content = exportTaxAlertsToCSV(alerts);
          fileName = `alertas_fiscales_${new Date().toISOString().split('T')[0]}.csv`;
          mimeType = 'text/csv';
          break;
        case 'json':
          content = exportTaxAlertsToJSON(alerts);
          fileName = `alertas_fiscales_${new Date().toISOString().split('T')[0]}.json`;
          mimeType = 'application/json';
          break;
        case 'excel':
          content = exportTaxAlertsToExcel(alerts);
          fileName = `alertas_fiscales_${new Date().toISOString().split('T')[0]}.xls`;
          mimeType = 'application/vnd.ms-excel';
          break;
        default:
          throw new Error('Formato de exportación no soportado');
      }

      // Crear blob y descargar archivo
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error al exportar:', error);
    } finally {
      setIsExporting(false);
      setExportFormat(null);
    }
  };

  // Calcular estadísticas para mostrar
  const reportData = generateTaxAlertsReport(alerts, 'summary');
  const { statistics } = reportData;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            Exportar Informes
          </CardTitle>
          <Badge variant="outline">{alerts.length} alertas</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Button
              variant="outline"
              onClick={() => handleExport('csv')}
              disabled={isExporting}
              className="flex flex-col items-center justify-center h-20"
            >
              <FileSpreadsheet className="h-6 w-6 mb-2" />
              <span className="text-sm">CSV</span>
              {isExporting && exportFormat === 'csv' && (
                <span className="text-xs text-muted-foreground">Exportando...</span>
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={() => handleExport('excel')}
              disabled={isExporting}
              className="flex flex-col items-center justify-center h-20"
            >
              <FileSpreadsheet className="h-6 w-6 mb-2 text-green-600" />
              <span className="text-sm">Excel</span>
              {isExporting && exportFormat === 'excel' && (
                <span className="text-xs text-muted-foreground">Exportando...</span>
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={() => handleExport('json')}
              disabled={isExporting}
              className="flex flex-col items-center justify-center h-20"
            >
              <FileJson className="h-6 w-6 mb-2 text-orange-600" />
              <span className="text-sm">JSON</span>
              {isExporting && exportFormat === 'json' && (
                <span className="text-xs text-muted-foreground">Exportando...</span>
              )}
            </Button>
          </div>
          
          <div className="pt-4 border-t">
            <h3 className="text-sm font-medium mb-3">Resumen de Alertas</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-xs text-blue-600">Total</p>
                <p className="text-lg font-bold">{statistics.totalAlerts}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-md">
                <p className="text-xs text-green-600">Trimestrales</p>
                <p className="text-lg font-bold">{statistics.quarterlyAlerts}</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-md">
                <p className="text-xs text-purple-600">Anuales</p>
                <p className="text-lg font-bold">{statistics.annualAlerts}</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-md">
                <p className="text-xs text-orange-600">Próximas</p>
                <p className="text-lg font-bold">{statistics.upcomingAlerts}</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}