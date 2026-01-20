'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { es } from 'date-fns/locale';
import { format, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { Calendar as CalendarIcon, AlertTriangle, Plus, Bell } from 'lucide-react';
import { TaxAlert } from '@/components/tax-alerts/types';
import { createTaxAlert } from '@/lib/tax-alerts-manager';
import { toast } from '@/hooks/use-toast';

interface TaxCalendarViewProps {
    alerts: TaxAlert[];
    userId: string;
}

interface TaxEvent {
    date: Date;
    title: string;
    description: string;
    type: 'impuesto' | 'declaracion' | 'importante';
}

export function TaxCalendarView({ alerts, userId }: TaxCalendarViewProps) {
    const [date, setDate] = useState<Date | undefined>(new Date());
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    // Estado para nueva alerta manual
    const [newAlertName, setNewAlertName] = useState('');
    const [newAlertDate, setNewAlertDate] = useState<Date | undefined>(new Date());

    // Mapear alertas a eventos visuales
    const events: TaxEvent[] = alerts.map(alert => ({
        date: alert.dueDate,
        title: `${alert.modelName} (${alert.taxModel})`,
        description: `Vencimiento del modelo ${alert.modelName}`,
        type: 'impuesto'
    }));

    // Función para encontrar eventos en un día específico
    const getEventsForDay = (day: Date) => {
        return events.filter(event => isSameDay(event.date, day));
    };

    const selectedDayEvents = date ? getEventsForDay(date) : [];

    // Próximos eventos (los siguientes 4 a partir de hoy)
    const upcomingEvents = events
        .filter(e => e.date >= new Date())
        .sort((a, b) => a.date.getTime() - b.date.getTime())
        .slice(0, 4);

    const handleCreateAlert = async () => {
        if (!newAlertName || !newAlertDate || !userId) return;

        try {
            await createTaxAlert({
                userId: userId,
                taxModel: 'Personalizado',
                modelName: newAlertName,
                dueDate: newAlertDate,
                frequency: 'census', // Usamos 'census' como aproximación a puntual/otros si no hay 'punctual'
                status: 'pending',
                reminderDays: [3],
                notificationChannels: { email: false, push: true, dashboard: true }
            });

            toast({
                title: "Alerta creada",
                description: `Se ha programado "${newAlertName}" para el ${format(newAlertDate, 'PPP', { locale: es })}.`
            });
            setIsCreateDialogOpen(false);
            setNewAlertName('');
        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "No se pudo crear la alerta en la base de datos.",
                variant: "destructive"
            });
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
            <Card className="lg:col-span-8 flex flex-col h-full border-0 sm:border shadow-none sm:shadow-sm">
                <CardHeader className="px-0 sm:px-6 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Calendario Fiscal</CardTitle>
                        <CardDescription>Consulta tus obligaciones y planifica tus pagos</CardDescription>
                    </div>
                    <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm" className="hidden sm:flex">
                                <Plus className="mr-2 h-4 w-4" />
                                Añadir Alerta
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Crear Alerta Personalizada</DialogTitle>
                                <DialogDescription>Añade un recordatorio manual a tu calendario fiscal.</DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="name" className="text-right">Nombre</Label>
                                    <Input id="name" value={newAlertName} onChange={(e) => setNewAlertName(e.target.value)} className="col-span-3" placeholder="Ej: Pago Seguridad Social" />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label className="text-right">Fecha</Label>
                                    <div className="col-span-3">
                                        <Calendar
                                            mode="single"
                                            selected={newAlertDate}
                                            onSelect={setNewAlertDate}
                                            className="rounded-md border"
                                        />
                                    </div>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button onClick={handleCreateAlert}>Guardar Alerta</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </CardHeader>
                <CardContent className="flex-1 flex justify-center p-0 sm:p-6">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        className="rounded-md border p-4 w-full max-w-full"
                        classNames={{
                            month: "space-y-4 w-full",
                            table: "w-full border-collapse space-y-1",
                            head_row: "flex w-full",
                            row: "flex w-full mt-2",
                            head_cell: "text-muted-foreground rounded-md w-full font-normal text-[0.8rem]",
                            cell: "h-9 w-full text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                            day: "h-9 w-full p-0 font-normal aria-selected:opacity-100 hover:bg-accent hover:text-accent-foreground rounded-md transition-colors",
                            day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                            day_today: "bg-accent text-accent-foreground font-bold",
                        }}
                        locale={es}
                        components={{
                            DayContent: (props) => {
                                const dayEvents = getEventsForDay(props.date);
                                const hasEvents = dayEvents.length > 0;

                                if (!hasEvents) {
                                    return <div className="relative w-full h-full flex items-center justify-center">{props.date.getDate()}</div>;
                                }

                                return (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <div className="relative w-full h-full flex items-center justify-center cursor-pointer font-bold text-primary">
                                                    {props.date.getDate()}
                                                    <div className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-red-500" />
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent className="p-0 border-none bg-transparent shadow-none">
                                                <div className="w-64 bg-popover text-popover-foreground rounded-md border shadow-md p-3">
                                                    <div className="font-semibold text-xs mb-2 flex items-center gap-1.5 border-b pb-1">
                                                        <CalendarIcon className="h-3 w-3" />
                                                        {format(props.date, 'PPP', { locale: es })}
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        {dayEvents.map((e, index) => (
                                                            <div key={index} className="text-[10px] bg-muted/80 p-1.5 rounded border-l-2 border-primary">
                                                                <div className="font-medium truncate">{e.title}</div>
                                                                <div className="text-muted-foreground truncate">{e.description}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )
                            }
                        }}
                    />
                </CardContent>
            </Card>

            <div className="lg:col-span-4 space-y-6">
                <Card className="h-full flex flex-col bg-muted/30">
                    <CardHeader>
                        <CardTitle className="text-base">Eventos del Día</CardTitle>
                        <CardDescription>
                            {date ? format(date, "d 'de' MMMM, yyyy", { locale: es }) : 'Selecciona una fecha'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                        {selectedDayEvents.length > 0 ? (
                            <div className="space-y-4">
                                {selectedDayEvents.map((event, i) => (
                                    <div key={i} className="p-4 rounded-lg bg-background border shadow-sm border-l-4 border-l-primary">
                                        <div className="flex justify-between items-start mb-2">
                                            <h4 className="font-semibold">{event.title}</h4>
                                            <Badge variant="destructive" className="text-[10px] px-1 py-0 h-5">
                                                IMPUESTO
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-muted-foreground">{event.description}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground p-6">
                                <CalendarIcon className="h-10 w-10 mb-2 opacity-20" />
                                <p>No hay eventos fiscales para este día.</p>
                                <Button variant="link" size="sm" onClick={() => setIsCreateDialogOpen(true)}>
                                    <Plus className="mr-1 h-3 w-3" />
                                    Añadir recordatorio
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card className="lg:col-span-12 bg-gradient-to-r from-amber-500/10 to-transparent border-amber-500/20">
                <CardHeader className="pb-3">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500">
                        <AlertTriangle className="h-5 w-5" />
                        <CardTitle className="text-base">Próximos Vencimientos Importantes</CardTitle>
                    </div>
                </CardHeader>
                <CardContent>
                    {upcomingEvents.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {upcomingEvents.map((event, i) => (
                                <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-background/60 border backdrop-blur-sm">
                                    <div className="flex flex-col items-center justify-center bg-muted rounded-md h-12 w-12 min-w-[3rem] text-xs font-semibold">
                                        <span className="text-muted-foreground uppercase">{format(event.date, 'MMM', { locale: es })}</span>
                                        <span className="text-lg text-foreground">{format(event.date, 'd')}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-medium text-sm line-clamp-1" title={event.title}>{event.title}</p>
                                        <p className="text-xs text-muted-foreground line-clamp-1">
                                            {Math.ceil((event.date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) > 0
                                                ? `En ${Math.ceil((event.date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} días`
                                                : 'Hoy'}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">No hay vencimientos próximos registrados.</p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
