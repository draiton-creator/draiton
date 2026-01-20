import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { TaxAlert } from './types';

interface TaxAlertsDayDetailsProps {
  date: Date;
  alerts: TaxAlert[];
}

export function TaxAlertsDayDetails({ date, alerts }: TaxAlertsDayDetailsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas del {format(date, 'PPP', { locale: es })}</CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay vencimientos de impuestos para este día.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex justify-between items-center text-sm p-2 rounded-md bg-blue-50 hover:bg-blue-100 cursor-pointer transition-colors"
                >
                  <span className="font-medium text-blue-700">{alert.modelName}</span>
                  <span className="text-xs px-2 py-1 bg-blue-200 text-blue-800 rounded-full">
                    {alert.taxModel}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-4 text-center">
              <p className="text-sm text-muted-foreground">Total de vencimientos</p>
              <p className="text-2xl font-bold">{alerts.length}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}