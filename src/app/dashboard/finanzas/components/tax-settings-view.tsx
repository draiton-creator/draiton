'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, User, Save, BellRing, Sparkles } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { TaxAssistantGenerator } from '@/components/tax-alerts/tax-assistant-generator';
import { TaxAlert } from '@/components/tax-alerts/types';

interface TaxSettingsViewProps {
    isEmpresa: boolean;
    onTypeChange: (value: boolean) => void;
    userId: string;
    onAlertsAdded: (alerts: TaxAlert[]) => void;
}

export function TaxSettingsView({ isEmpresa, onTypeChange, userId, onAlertsAdded }: TaxSettingsViewProps) {
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [fiscalYear, setFiscalYear] = useState('2026');

    const handleSave = () => {
        toast({
            title: "Configuración guardada",
            description: "Tus preferencias fiscales se han actualizado correctamente."
        })
    }

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle>Perfil Fiscal</CardTitle>
                    <CardDescription>Define tu tipología para adaptar los modelos y el calendario.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div
                            className={`relative flex flex-col items-center gap-4 p-6 rounded-xl border-2 cursor-pointer transition-all hover:bg-accent/50 ${!isEmpresa ? 'border-primary bg-primary/5' : 'border-muted'}`}
                            onClick={() => onTypeChange(false)}
                        >
                            <div className="h-12 w-12 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                                <User className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                            </div>
                            <div className="text-center">
                                <h3 className="font-semibold text-lg">Autónomo</h3>
                                <p className="text-sm text-muted-foreground mt-1">Estimación Directa o Módulos (IRPF)</p>
                            </div>
                            {!isEmpresa && <div className="absolute top-4 right-4 h-3 w-3 bg-primary rounded-full animate-pulse" />}
                        </div>

                        <div
                            className={`relative flex flex-col items-center gap-4 p-6 rounded-xl border-2 cursor-pointer transition-all hover:bg-accent/50 ${isEmpresa ? 'border-primary bg-primary/5' : 'border-muted'}`}
                            onClick={() => onTypeChange(true)}
                        >
                            <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="text-center">
                                <h3 className="font-semibold text-lg">Empresa / Sociedad</h3>
                                <p className="text-sm text-muted-foreground mt-1">Impuesto de Sociedades (IS)</p>
                            </div>
                            {isEmpresa && <div className="absolute top-4 right-4 h-3 w-3 bg-primary rounded-full animate-pulse" />}
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                        <h3 className="text-sm font-medium">Datos de Presentación</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label>Año Fiscal por defecto</Label>
                                <Select value={fiscalYear} onValueChange={setFiscalYear}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="2026">2026</SelectItem>
                                        <SelectItem value="2025">2025</SelectItem>
                                        <SelectItem value="2024">2024</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Régimen de IVA</Label>
                                <Select defaultValue="general">
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="general">Régimen General</SelectItem>
                                        <SelectItem value="recargo">Recargo de Equivalencia</SelectItem>
                                        <SelectItem value="exento">Exento</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Asistente IA Integrado */}
            <div className="space-y-2">
                <Label className="text-lg font-semibold flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-indigo-500" />
                    Asistente de Configuración IA
                </Label>
                <TaxAssistantGenerator
                    userId={userId}
                    onAlertsAdded={onAlertsAdded}
                />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BellRing className="h-5 w-5" />
                        Alertas y Notificaciones
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base">Avisos de Vencimiento</Label>
                            <p className="text-sm text-muted-foreground">Recibir alertas 5 días antes de cada impuesto</p>
                        </div>
                        <Switch checked={notificationsEnabled} onCheckedChange={setNotificationsEnabled} />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button className="w-full sm:w-auto ml-auto" onClick={handleSave}>
                        <Save className="mr-2 h-4 w-4" />
                        Guardar Preferencias
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
