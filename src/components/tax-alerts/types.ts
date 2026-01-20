export type TaxAlert = {
  id: string;
  userId: string;
  taxModel: string;
  modelName: string;
  dueDate: Date;
  frequency: 'monthly' | 'quarterly' | 'annual' | 'census';
  status: 'pending' | 'sent' | 'completed';
  reminderDays: number[]; // Días antes del vencimiento para enviar recordatorios
  notificationChannels: {
    email: boolean;
    push: boolean;
    dashboard: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
};