
'use client';

import { useContext, useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Upload, Image as ImageIcon, Loader2, Save, Trash2, BookOpen, ChevronDown, FileUp, ShieldCheck, AlertTriangle, Calendar, Plus, X, Sparkles, Check, Hash, Building2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { cn } from '@/lib/utils';
import type { CompanySettings, Address, Holiday, HolidayType, InvoiceSeries } from '@/lib/firebase/user-settings-actions';
import Image from 'next/image';
import { uploadCompanyLogo } from '@/lib/firebase/storage-actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { provincias } from '@/lib/provincias';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ConvenioFinder } from './convenio-finder';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';



const SPANISH_NATIONAL_HOLIDAYS: Holiday[] = [
    // 2026
    { name: 'Año Nuevo', date: '2026-01-01', type: 'national' },
    { name: 'Epifanía del Señor', date: '2026-01-06', type: 'national' },
    { name: 'Viernes Santo', date: '2026-04-03', type: 'national' },
    { name: 'Día del Trabajo', date: '2026-05-01', type: 'national' },
    { name: 'Asunción de la Virgen', date: '2026-08-15', type: 'national' },
    { name: 'Fiesta Nacional de España', date: '2026-10-12', type: 'national' },
    { name: 'Todos los Santos', date: '2026-11-01', type: 'national' },
    { name: 'Día de la Constitución Española', date: '2026-12-06', type: 'national' },
    { name: 'Inmaculada Concepción', date: '2026-12-08', type: 'national' },
    { name: 'Natividad del Señor', date: '2026-12-25', type: 'national' },
    // 2027
    { name: 'Año Nuevo', date: '2027-01-01', type: 'national' },
    { name: 'Epifanía del Señor', date: '2027-01-06', type: 'national' },
    { name: 'Viernes Santo', date: '2027-03-26', type: 'national' },
    { name: 'Día del Trabajo', date: '2027-05-01', type: 'national' },
    { name: 'Asunción de la Virgen', date: '2027-08-15', type: 'national' },
    { name: 'Fiesta Nacional de España', date: '2027-10-12', type: 'national' },
    { name: 'Todos los Santos', date: '2027-11-01', type: 'national' },
    { name: 'Día de la Constitución Española', date: '2027-12-06', type: 'national' },
    { name: 'Inmaculada Concepción', date: '2027-12-08', type: 'national' },
    { name: 'Natividad del Señor', date: '2027-12-25', type: 'national' },
];

export function EmpresaSettings() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const convenioFileRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [logoPreview, setLogoPreview] = useState(user?.company?.logoUrl || null);
    const [convenio, setConvenio] = useState(user?.company?.convenio || '');
    const [convenioFileName, setConvenioFileName] = useState('');
    const [verifactuByDefault, setVerifactuByDefault] = useState(user?.company?.verifactuByDefault || false);
    const [showVerifactuConfirm, setShowVerifactuConfirm] = useState(false);
    const [showVerifactiMandate, setShowVerifactiMandate] = useState(false);
    const [verifactiActivating, setVerifactiActivating] = useState(false);
    const [mandateAccepted, setMandateAccepted] = useState(false);

    // Holidays State
    const [holidays, setHolidays] = useState<Holiday[]>(user?.company?.holidays || []);
    const [newHolidayName, setNewHolidayName] = useState('');
    const [newHolidayDate, setNewHolidayDate] = useState('');
    const [newHolidayType, setNewHolidayType] = useState<HolidayType>('national');
    const [showAISuggestions, setShowAISuggestions] = useState(false);
    const [selectedAIHolidays, setSelectedAIHolidays] = useState<number[]>([]);
    const [isSearchingAI, setIsSearchingAI] = useState(false);

    // Invoice Series State
    const [invoiceSeries, setInvoiceSeries] = useState<NonNullable<CompanySettings['invoiceSeries']>>(
        user?.company?.invoiceSeries || {
            factura: [{ id: Date.now().toString(), name: 'Principal', prefix: 'FACT', nextNumber: 1, useYear: true, isDefault: true }],
            presupuesto: [{ id: Date.now().toString(), name: 'Principal', prefix: 'PRES', nextNumber: 1, useYear: true, isDefault: true }],
            'nota-credito': [{ id: Date.now().toString(), name: 'Principal', prefix: 'NC', nextNumber: 1, useYear: true, isDefault: true }],
            recurrente: [{ id: Date.now().toString(), name: 'Principal', prefix: 'RECU', nextNumber: 1, useYear: true, isDefault: true }]
        }
    );

    // Estado para controlar si se usan series múltiples
    const [multiSeriesEnabled, setMultiSeriesEnabled] = useState(false);

    // Efecto para determinar si están habilitadas las series múltiples
    useEffect(() => {
        // Verificar si alguna serie tiene múltiples entradas para determinar si está habilitado
        const hasMultipleSeries = Object.values(invoiceSeries).some(
            (seriesArray: any) => Array.isArray(seriesArray) && seriesArray.length > 1
        );
        setMultiSeriesEnabled(hasMultipleSeries);
    }, [invoiceSeries]);


    const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSaving(true);

        if (!user) {
            toast({
                variant: 'destructive',
                title: 'Error de autenticación',
                description: 'No se pudo encontrar al usuario. Por favor, inicia sesión de nuevo.',
            });
            setIsSaving(false);
            return;
        }

        const formData = new FormData(event.currentTarget);

        const addressData: Address = {
            addressLine1: formData.get('addressLine1') as string,
            addressLine2: formData.get('addressLine2') as string,
            city: formData.get('city') as string,
            province: formData.get('province') as string,
            postalCode: formData.get('postalCode') as string,
            country: formData.get('country') as string,
        }

        const companyData: CompanySettings = {
            name: formData.get('companyName') as string,
            cif: formData.get('companyCif') as string,
            address: addressData,
            brandColor: formData.get('brandColor') as string,
            iban: formData.get('companyIban') as string,
            logoUrl: logoPreview || '',
            convenio: convenio,
            verifactuByDefault,
            phone: formData.get('companyPhone') as string,
            terminos: user.company?.terminos || '', // Persist existing terminos
            holidays: holidays,
            invoiceSeries: invoiceSeries
        };

        try {
            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, {
                company: companyData,
            });

            toast({
                title: 'Configuración guardada',
                description: 'Los detalles de tu empresa han sido actualizados.',
            });
        } catch (error) {
            console.error("Error al actualizar la configuración de la empresa:", error);
            toast({
                variant: 'destructive',
                title: 'Error al guardar',
                description: 'No se pudo guardar la configuración. Revisa los permisos de Firestore.',
            });
        } finally {
            setIsSaving(false);
        }
    };

    const triggerFileSelect = () => fileInputRef.current?.click();

    const handleLogoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsUploading(true);
        try {
            const downloadURL = await uploadCompanyLogo(user.uid, file);
            setLogoPreview(downloadURL);

            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, {
                'company.logoUrl': downloadURL,
            });

            toast({
                title: 'Logo Subido',
                description: 'El logo de tu empresa ha sido actualizado.',
            });
        } catch (error) {
            console.error('Error al subir el logo:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'No se pudo subir la imagen. Inténtalo de nuevo.',
            });
        } finally {
            setIsUploading(false);
        }
    };

    const handleSelectConvenio = (convenioTitle: string) => {
        setConvenio(convenioTitle);
        toast({
            title: 'Convenio Seleccionado',
            description: 'El convenio se ha asignado. Guarda los cambios para confirmarlo.',
        });
    }

    const handleConvenioFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setConvenioFileName(file.name);
            // Aquí iría la lógica para subir el archivo.
            // Por ahora, solo mostramos una notificación.
            toast({
                title: 'Archivo Seleccionado',
                description: `Has seleccionado "${file.name}". Guarda los cambios para subirlo. (Funcionalidad de subida pendiente)`,
            });
        }
    }

    const handleVerifactuToggle = (checked: boolean) => {
        if (checked) {
            setShowVerifactuConfirm(true);
        } else {
            setVerifactuByDefault(false);
            toast({
                title: 'Veri*factu por Defecto Desactivado',
                description: 'Deberás activar Veri*factu manualmente en cada factura.',
            });
        }
    };

    const confirmVerifactuDefault = () => {
        setVerifactuByDefault(true);
        setShowVerifactuConfirm(false);
        toast({
            title: 'Veri*factu por Defecto Activado',
            description: 'Las nuevas facturas se crearán con Veri*factu activado.'
        });
    };

    const verifactiStatus = user?.verifactiStatus || 'inactive';
    const canActivateVerifacti = (user?.role === 'pro' || user?.role === 'empresa') &&
        (user?.subscriptionStatus === 'active' || user?.subscriptionStatus === 'trialing');

    const handleActivateVerifacti = async () => {
        if (!mandateAccepted || !user?.uid) return;
        setVerifactiActivating(true);
        try {
            const response = await fetch('/api/verifactu/activate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.uid,
                    acceptMandate: true,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || data.error || 'Error al activar Verifactu');
            }
            toast({
                title: 'Verifactu Activado',
                description: 'Ya puedes emitir facturas con registro Verifactu.',
            });
            setShowVerifactiMandate(false);
            setTimeout(() => window.location.reload(), 1500);
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'No se pudo activar Verifactu.',
            });
        } finally {
            setVerifactiActivating(false);
        }
    };


    const addHoliday = () => {
        if (!newHolidayName || !newHolidayDate) {
            toast({
                variant: 'destructive',
                title: 'Faltan datos',
                description: 'Por favor, introduce un nombre y una fecha para el festivo.',
            });
            return;
        }

        const newHoliday: Holiday = {
            name: newHolidayName,
            date: newHolidayDate,
            type: newHolidayType
        };

        setHolidays([...holidays, newHoliday]);
        setNewHolidayName('');
        setNewHolidayDate('');
        // Keep type for continued entry if desired, or reset
    };

    const removeHoliday = (index: number) => {
        const updatedHolidays = [...holidays];
        updatedHolidays.splice(index, 1);
        setHolidays(updatedHolidays);
    };

    // Función para obtener el prefijo por defecto según el tipo de documento
    const getDefaultPrefix = (type: keyof typeof invoiceSeries) => {
        const prefixMap = {
            factura: 'FACT',
            presupuesto: 'PRES',
            'nota-credito': 'NC',
            recurrente: 'RECU',
        };
        return prefixMap[type];
    };

    // Función para añadir una nueva serie
    const addNewSeries = (type: keyof typeof invoiceSeries) => {
        const newSeriesId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const newSeries = {
            id: newSeriesId,
            name: `Nueva Serie ${(invoiceSeries[type] as any[])?.length ? (invoiceSeries[type] as any[]).length + 1 : 1}`,
            prefix: getDefaultPrefix(type),
            nextNumber: 1,
            useYear: true,
            isDefault: false
        };

        setInvoiceSeries(prev => {
            // Asegurar que prev[type] sea un array antes de hacer spread
            const currentSeries = prev[type];
            const seriesArray = Array.isArray(currentSeries) ? currentSeries : (currentSeries ? [currentSeries] : []);

            return {
                ...prev,
                [type]: [...seriesArray, newSeries]
            };
        });
    };

    // Función para actualizar una propiedad específica de una serie
    const updateSeriesProperty = (type: keyof typeof invoiceSeries, index: number, property: keyof InvoiceSeries, value: any) => {
        setInvoiceSeries(prev => {
            // Asegurar que prev[type] sea un array antes de hacer spread
            const currentSeries = prev[type];
            const seriesArray = Array.isArray(currentSeries) ? currentSeries : (currentSeries ? [currentSeries] : []);
            const updatedSeries = [...seriesArray];

            updatedSeries[index] = {
                ...updatedSeries[index],
                [property]: value
            };
            return {
                ...prev,
                [type]: updatedSeries
            };
        });
    };

    // Función para establecer una serie como predeterminada
    const handleSetDefaultSeries = (type: keyof typeof invoiceSeries, index: number) => {
        setInvoiceSeries(prev => {
            // Asegurar que prev[type] sea un array antes de hacer spread
            const currentSeries = prev[type];
            const seriesArray = Array.isArray(currentSeries) ? currentSeries : (currentSeries ? [currentSeries] : []);
            const updatedSeries = [...seriesArray];

            // Desmarcar todas como predeterminadas
            updatedSeries.forEach(s => s.isDefault = false);
            // Marcar la seleccionada como predeterminada
            updatedSeries[index].isDefault = true;
            return {
                ...prev,
                [type]: updatedSeries
            };
        });
    };

    // Función para eliminar una serie
    const deleteSeries = (type: keyof typeof invoiceSeries, index: number) => {
        setInvoiceSeries(prev => {
            // Asegurar que prev[type] sea un array antes de hacer spread
            const currentSeries = prev[type];
            const seriesArray = Array.isArray(currentSeries) ? currentSeries : (currentSeries ? [currentSeries] : []);
            const updatedSeries = [...seriesArray];

            // No permitir eliminar la última serie
            if (updatedSeries.length <= 1) {
                toast({
                    variant: 'destructive',
                    title: 'No se puede eliminar la serie',
                    description: 'Debe mantener al menos una serie de numeración por tipo de documento.',
                });
                return prev;
            }

            // Si la serie que se va a eliminar es la predeterminada,
            // establecer la primera como predeterminada
            if (updatedSeries[index].isDefault) {
                const otherSeriesIndex = index === 0 ? 1 : 0;
                updatedSeries[otherSeriesIndex].isDefault = true;
            }

            updatedSeries.splice(index, 1);
            return {
                ...prev,
                [type]: updatedSeries
            };
        });
    };

    const getSeriesExample = (type: keyof typeof invoiceSeries) => {
        const seriesArray = invoiceSeries[type] as any[];
        if (!seriesArray || seriesArray.length === 0) return '';

        // Buscar la serie por defecto o tomar la primera
        const series = seriesArray.find((s: any) => s.isDefault) || seriesArray[0];
        if (!series) return '';

        const yearPart = series.useYear ? `-${new Date().getFullYear()}-` : '-';
        const numPart = series.nextNumber.toString().padStart(3, '0');
        return `${series.prefix}${yearPart}${numPart}`;
    };

    const handleAISuggest = () => {
        setIsSearchingAI(true);
        // Simulate "AI" thinking
        setTimeout(() => {
            setIsSearchingAI(false);
            setShowAISuggestions(true);
            // Pre-select holidays that are not already in the list
            const existingDates = new Set(holidays.map(h => h.date));
            const newSelection = SPANISH_NATIONAL_HOLIDAYS
                .map((h, i) => existingDates.has(h.date) ? -1 : i)
                .filter(i => i !== -1);
            setSelectedAIHolidays(newSelection);
        }, 800);
    };

    const toggleAIHoliday = (index: number) => {
        if (selectedAIHolidays.includes(index)) {
            setSelectedAIHolidays(selectedAIHolidays.filter(i => i !== index));
        } else {
            setSelectedAIHolidays([...selectedAIHolidays, index]);
        }
    };

    const importAIHolidays = () => {
        const toImport = SPANISH_NATIONAL_HOLIDAYS.filter((_, i) => selectedAIHolidays.includes(i));

        // Filter out those that already exist to avoid duplicates
        const existingDates = new Set(holidays.map(h => h.date));
        const finalToImport = toImport.filter(h => !existingDates.has(h.date));

        if (finalToImport.length === 0) {
            toast({
                title: 'Nada que importar',
                description: 'Todos los festivos seleccionados ya están en tu lista.',
            });
        } else {
            setHolidays([...holidays, ...finalToImport]);
            toast({
                title: 'Festivos Importados',
                description: `Se han añadido ${finalToImport.length} festivos nacionales.`,
            });
        }
        setShowAISuggestions(false);
        setSelectedAIHolidays([]);
    };

    const getHolidayTypeLabel = (type: HolidayType) => {
        switch (type) {
            case 'national': return 'Nacional';
            case 'regional': return 'Autonómico';
            case 'local': return 'Local';
            default: return type;
        }
    }

    const getHolidayTypeBadgeVariant = (type: HolidayType) => {
        switch (type) {
            case 'national': return 'default';
            case 'regional': return 'secondary';
            case 'local': return 'outline';
            default: return 'secondary';
        }
    }

    const companyData = user?.company;
    const addressData = user?.company?.address;

    return (
        <>
            <AlertDialog open={showVerifactuConfirm} onOpenChange={setShowVerifactuConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-yellow-500" />
                            Activar Veri*factu por Defecto
                        </AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="space-y-4 pt-2">
                                <p>Al activar esta opción, todas las nuevas facturas que crees se emitirán bajo el sistema <strong>Veri\*factu</strong> de forma predeterminada.</p>
                                <ul className="list-disc list-inside text-sm space-y-2">
                                    <li>Esto implica que cada factura será registrada fiscalmente y enviada a la Agencia Tributaria.</li>
                                    <li>Una factura Veri\*factu <strong>no puede ser modificada ni eliminada</strong> tras su emisión.</li>
                                    <li>Aún podrás desactivar Veri\*factu en una factura individual antes de guardarla.</li>
                                </ul>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmVerifactuDefault}>
                            Entendido, activar por defecto
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Dialog open={showVerifactiMandate} onOpenChange={setShowVerifactiMandate}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5 text-primary" />
                            Mandato de Activación de Verifactu
                        </DialogTitle>
                        <DialogDescription>
                            Revisa el siguiente mandato. Para activar Verifactu debes aceptar todas las cláusulas.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto pr-6 -mr-6">
                        <div className="space-y-4 py-4 pr-2">
                            <div className="rounded-lg border p-4 space-y-3 max-h-[50vh] overflow-y-auto">
                                <p className="text-sm font-semibold">Mandato de autorización para uso de Verifactu/TicketBai</p>
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">1. Autorización de uso de Verifactu/TicketBai</p>
                                        <p className="text-xs text-muted-foreground">El cliente autoriza a Draiton, como encargado del tratamiento, a utilizar el sistema Verifactu (o TicketBai según corresponda) en su nombre, mediante la plataforma Verifacti, para el envío de registros de facturación a la AEAT o Hacienda Foral correspondiente. Esta autorización se limita al envío técnico de los registros generados por el cliente en la aplicación Draiton.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">2. Responsabilidad sobre los datos fiscales</p>
                                        <p className="text-xs text-muted-foreground">El cliente, como responsable del tratamiento y emisor de las facturas, es único responsable de la veracidad y corrección de los datos fiscales. Draiton no se hace responsable de errores derivados de datos incorrectos ni de las consecuencias fiscales o sancionadoras que de ello pudieran derivarse.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">3. Exención de responsabilidad por fallos de terceros</p>
                                        <p className="text-xs text-muted-foreground">Draiton no se hace responsable de fallos en Verifacti o AEAT. No obstante, Draiton sí será responsable de errores producidos exclusivamente por fallos en su propio software, limitándose a la corrección del error y reenvío del registro afectado.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">4. Limitación de responsabilidad por indisponibilidad</p>
                                        <p className="text-xs text-muted-foreground">Draiton no garantiza disponibilidad ininterrumpida. La responsabilidad por indisponibilidad se limita al importe de la suscripción mensual del mes de la incidencia. No se responsabiliza de daños indirectos, excepto dolo o negligencia grave.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">5. Coste y facturación</p>
                                        <p className="text-xs text-muted-foreground">La activación está incluida en el plan contratado. Si el cliente deja de mantener suscripción activa, el servicio se desactivará automáticamente sin afectar a facturas ya registradas.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">6. Protección de datos personales (RGPD/LOPDGDD)</p>
                                        <p className="text-xs text-muted-foreground">El cliente es responsable del tratamiento de datos de terceros en sus facturas. Draiton actúa como encargado del tratamiento para el envío a la AEAT. Los datos se tratan para cumplimiento de obligaciones legales. Draiton almacena metadatos (estado, QR, hash) pero no el contenido completo de facturas más allá del necesario para el envío.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">7. Conservación de registros</p>
                                        <p className="text-xs text-muted-foreground">Los registros enviados a la AEAT son conservados por Verifacti y la administración tributaria durante los plazos legalmente establecidos. Draiton conserva metadatos durante la vigencia de la suscripción y el plazo legal exigible.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">8. Revocación</p>
                                        <p className="text-xs text-muted-foreground">El cliente puede revocar esta autorización en cualquier momento desde la configuración o contactando con soporte. La revocación no afecta a facturas ya emitidas, que mantienen su validez legal.</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted-foreground">9. Legislación aplicable y jurisdicción</p>
                                        <p className="text-xs text-muted-foreground">El presente mandato se rige por la legislación española. Para consumidores, jurisdicción del domicilio del cliente. Para empresarios o profesionales, jurisdicción de los tribunales del domicilio social de Draiton.</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    id="mandate-accept"
                                    checked={mandateAccepted}
                                    onChange={(e) => setMandateAccepted(e.target.checked)}
                                    className="mt-1"
                                />
                                <Label htmlFor="mandate-accept" className="text-sm font-medium cursor-pointer">
                                    He leído y acepto el mandato de activación de Verifactu
                                </Label>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={() => setShowVerifactiMandate(false)} disabled={verifactiActivating}>
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={handleActivateVerifacti}
                            disabled={!mandateAccepted || verifactiActivating}
                        >
                            {verifactiActivating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            Acepto y activo Verifactu
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
            <Card>
                <input type="file" ref={fileInputRef} onChange={handleLogoChange} className="hidden" accept="image/png, image/jpeg, image/webp" />
                <input type="file" ref={convenioFileRef} onChange={handleConvenioFileChange} className="hidden" accept=".pdf" />
                <CardHeader>
                    <CardTitle>{user?.role === 'pro' ? 'Configuración de Autónomo' : 'Configuración de la Empresa'}</CardTitle>
                    <CardDescription>{user?.role === 'pro' ? 'Configura los detalles de autónomo, marca y plantillas de facturas.' : 'Configura los detalles de tu empresa, marca y plantillas de facturas.'}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSave} className="space-y-8">
                        {/* Company Details Section */}
                        <Collapsible>
                            <CollapsibleTrigger className="flex w-full justify-between items-center text-lg font-medium">
                                <div className="flex items-center gap-2">
                                    <Building2 className="h-5 w-5" />
                                    Datos Fiscales
                                </div>
                                <ChevronDown className="h-5 w-5 transition-transform data-[state=open]:rotate-180" />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-4 space-y-4">
                                <p className="text-sm text-muted-foreground">Esta información aparecerá en tus facturas y presupuestos.</p>
                                <div className="space-y-2">
                                    <Label htmlFor="companyName">Nombre de la Empresa / Autónomo</Label>
                                    <Input id="companyName" name="companyName" placeholder="Tu Empresa S.L." defaultValue={companyData?.name} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="companyCif">CIF / NIF</Label>
                                    <Input id="companyCif" name="companyCif" placeholder="B12345678" defaultValue={companyData?.cif} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Dirección Fiscal</Label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <Input name="addressLine1" placeholder="Dirección, línea 1" defaultValue={addressData?.addressLine1} />
                                        <Input name="addressLine2" placeholder="Línea 2 (opcional)" defaultValue={addressData?.addressLine2} />
                                        <Input name="city" placeholder="Ciudad" defaultValue={addressData?.city} />
                                        <Input name="postalCode" placeholder="Código Postal" defaultValue={addressData?.postalCode} />
                                        <Select name="province" defaultValue={addressData?.province}>
                                            <SelectTrigger><SelectValue placeholder="Provincia" /></SelectTrigger>
                                            <SelectContent>
                                                {provincias.provincias.map(p => <SelectItem key={p.codigo} value={p.nombre}>{p.nombre}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <Input name="country" placeholder="País" defaultValue={addressData?.country || 'España'} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="companyPhone">Teléfono de la Empresa</Label>
                                    <Input id="companyPhone" name="companyPhone" placeholder="+34 912 345 678" defaultValue={companyData?.phone || ''} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="companyIban">Número de cuenta (IBAN)</Label>
                                    <Input id="companyIban" name="companyIban" placeholder="ES00 0000 0000 0000 0000 0000" defaultValue={companyData?.iban} />
                                </div>
                                <div className="space-y-4 rounded-lg border p-4">
                                    <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                            <Label className="text-base font-medium flex items-center gap-2">
                                                <ShieldCheck className="h-5 w-5 text-primary" />
                                                Verifactu / TicketBai
                                            </Label>
                                            <p className="text-sm text-muted-foreground">
                                                Sistema de facturación electrónica obligatoria para Hacienda.
                                            </p>
                                        </div>
                                        <Badge variant={verifactiStatus === 'active' ? 'default' : verifactiStatus === 'suspended' ? 'destructive' : verifactiStatus === 'pending_mandate' ? 'secondary' : 'outline'}>
                                            {verifactiStatus === 'active' ? 'Activo' : verifactiStatus === 'suspended' ? 'Suspendido' : verifactiStatus === 'pending_mandate' ? 'Pendiente' : 'Inactivo'}
                                        </Badge>
                                    </div>

                                    {verifactiStatus !== 'active' && (
                                        <>
                                            {canActivateVerifacti ? (
                                                <Button
                                                    type="button"
                                                    variant="default"
                                                    className="w-full"
                                                    onClick={() => setShowVerifactiMandate(true)}
                                                    disabled={!companyData?.cif || !companyData?.name}
                                                >
                                                    <ShieldCheck className="h-4 w-4 mr-2" />
                                                    Activar Verifactu
                                                </Button>
                                            ) : (
                                                <p className="text-sm text-muted-foreground text-center py-2">
                                                    Requiere plan Pro o Empresa con suscripción activa.
                                                </p>
                                            )}
                                            {(!companyData?.cif || !companyData?.name) && canActivateVerifacti && (
                                                <p className="text-xs text-amber-600 text-center">
                                                    Guarda tus datos fiscales primero (no olvides pulsar el botón Guardar) y luego podrás activar Verifactu.
                                                </p>
                                            )}
                                        </>
                                    )}

                                    {verifactiStatus === 'active' && (
                                        <div className="flex items-center justify-between pt-2 border-t">
                                            <div className="space-y-0.5">
                                                <Label htmlFor="verifactu-default" className="text-sm font-medium">
                                                    Veri*factu por Defecto
                                                </Label>
                                                <p className="text-xs text-muted-foreground">
                                                    {verifactuByDefault ? 'Las nuevas facturas se crearán como Verifactu.' : 'Activa Verifactu factura a factura.'}
                                                </p>
                                            </div>
                                            <Switch id="verifactu-default" checked={verifactuByDefault} onCheckedChange={handleVerifactuToggle} />
                                        </div>
                                    )}

                                    {verifactiStatus === 'active' && (
                                        <div className="pt-2 border-t space-y-3">
                                            <div className="space-y-0.5">
                                                <p className="text-sm font-medium">Modelo de Representación</p>
                                                <p className="text-xs text-muted-foreground">
                                                    Necesario para producción. Descarga el PDF, fírmalo digitalmente y súbelo.
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant={
                                                    user?.verifactiRepresentacionStatus === 'signed' ? 'default' :
                                                    user?.verifactiRepresentacionStatus === 'pending' ? 'secondary' :
                                                    user?.verifactiRepresentacionStatus === 'rejected' ? 'destructive' : 'outline'
                                                }>
                                                    {user?.verifactiRepresentacionStatus === 'signed' ? 'Firmado' :
                                                     user?.verifactiRepresentacionStatus === 'pending' ? 'Pendiente' :
                                                     user?.verifactiRepresentacionStatus === 'rejected' ? 'Rechazado' : 'Sin firmar'}
                                                </Badge>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={async () => {
                                                        try {
                                                            const response = await fetch('/api/verifactu/representacion/generar', {
                                                                method: 'POST',
                                                                headers: { 'Content-Type': 'application/json' },
                                                                body: JSON.stringify({ userId: user?.uid }),
                                                            });
                                                            if (!response.ok) {
                                                                const data = await response.json();
                                                                throw new Error(data.error || 'Error al generar PDF');
                                                            }
                                                            const blob = await response.blob();
                                                            const url = window.URL.createObjectURL(blob);
                                                            const a = document.createElement('a');
                                                            a.href = url;
                                                            a.download = `modelo-representacion.pdf`;
                                                            a.click();
                                                            window.URL.revokeObjectURL(url);
                                                            toast({ title: 'PDF Descargado', description: 'Fírmalo digitalmente y súbelo abajo.' });
                                                        } catch (error: any) {
                                                            toast({ variant: 'destructive', title: 'Error', description: error.message });
                                                        }
                                                    }}
                                                >
                                                    <FileUp className="h-4 w-4 mr-2" />
                                                    Descargar PDF
                                                </Button>
                                            </div>
                                            {user?.verifactiRepresentacionStatus !== 'signed' && (
                                                <div className="space-y-2">
                                                    <Label htmlFor="representacion-file" className="text-xs">Subir PDF firmado</Label>
                                                    <Input
                                                        id="representacion-file"
                                                        type="file"
                                                        accept=".pdf"
                                                        onChange={async (e) => {
                                                            const file = e.target.files?.[0];
                                                            if (!file || !user?.uid) return;
                                                            try {
                                                                const formData = new FormData();
                                                                formData.append('userId', user.uid);
                                                                formData.append('file', file);
                                                                const response = await fetch('/api/verifactu/representacion/enviar', {
                                                                    method: 'POST',
                                                                    body: formData,
                                                                });
                                                                const data = await response.json();
                                                                if (!response.ok) throw new Error(data.error || 'Error');
                                                                toast({ title: 'Modelo Enviado', description: 'Tu modelo firmado ha sido enviado a Verifacti.' });
                                                                setTimeout(() => window.location.reload(), 1500);
                                                            } catch (error: any) {
                                                                toast({ variant: 'destructive', title: 'Error', description: error.message });
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {verifactiStatus === 'suspended' && (
                                        <p className="text-sm text-destructive text-center py-2">
                                            Tu suscripción está inactiva. Reanuda tu suscripción para volver a emitir facturas Verifactu.
                                        </p>
                                    )}
                                </div>
                            </CollapsibleContent>
                        </Collapsible>

                        <Separator />

                        <Collapsible>
                            <CollapsibleTrigger
                                className={cn("flex w-full justify-between items-center text-lg font-medium", user?.role === 'pro' ? "opacity-50" : "")}
                                onClick={(e) => {
                                    if (user?.role === 'pro') {
                                        e.preventDefault();
                                        // Redirigir a la pestaña de suscripciones
                                        const currentUrl = window.location.href;
                                        const url = new URL(currentUrl);
                                        url.searchParams.set('tab', 'suscripcion');
                                        window.location.href = url.toString();
                                    }
                                }}
                                disabled={user?.role === 'pro'}
                            >
                                <div className="flex items-center gap-2">
                                    <BookOpen className="h-5 w-5" />
                                    Convenio Colectivo {user?.role === 'pro' && <span className="ml-2 text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">Solo para empresas, autónomos con trabajadores o autónomos inactivos (aumenta plan)</span>}
                                </div>
                                <ChevronDown className="h-5 w-5 transition-transform data-[state=open]:rotate-180" />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-4 space-y-4">
                                <div className="space-y-2">
                                    <Label>Convenio Actual Seleccionado</Label>
                                    <Input value={convenio || 'Ninguno seleccionado'} readOnly className={cn("bg-muted", user?.role === 'pro' ? "opacity-50" : "")} />
                                </div>
                                <ConvenioFinder onSelect={handleSelectConvenio} disabled={user?.role === 'pro'} />
                                <div className="relative my-4">
                                    <div className="absolute inset-0 flex items-center">
                                        <span className="w-full border-t" />
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-card px-2 text-muted-foreground">O</span>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Subir Convenio Manualmente</Label>
                                    <Button variant="outline" type="button" onClick={() => convenioFileRef.current?.click()} className="w-full" disabled={user?.role === 'pro'}>
                                        <FileUp className="mr-2 h-4 w-4" />
                                        Subir PDF del convenio
                                    </Button>
                                    {convenioFileName && <p className="text-sm text-muted-foreground">Archivo seleccionado: {convenioFileName}</p>}
                                </div>
                            </CollapsibleContent>
                        </Collapsible>

                        <Separator />

                        {/* Holiday Section */}
                        <Collapsible>
                            <CollapsibleTrigger className="flex w-full justify-between items-center text-lg font-medium">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-5 w-5" />
                                    Calendario Laboral / Festivos
                                </div>
                                <ChevronDown className="h-5 w-5 transition-transform data-[state=open]:rotate-180" />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-4 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <p className="text-sm text-muted-foreground">Configura los días festivos que aplicarán a todos los empleados como días no laborables.</p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="border-primary/50 hover:border-primary text-primary flex items-center gap-2"
                                        onClick={handleAISuggest}
                                        disabled={isSearchingAI}
                                    >
                                        {isSearchingAI ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Sparkles className="h-4 w-4" />
                                        )}
                                        Sugerir Festivos con IA
                                    </Button>
                                </div>

                                {showAISuggestions && (
                                    <div className="p-4 border border-primary/20 bg-primary/5 rounded-lg space-y-4 animate-in fade-in slide-in-from-top-2">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-medium flex items-center gap-2">
                                                <Sparkles className="h-4 w-4 text-primary" />
                                                Sugerencias de Festivos Nacionales de España
                                            </h4>
                                            <Button variant="ghost" size="sm" onClick={() => setShowAISuggestions(false)}>
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-2">
                                            {SPANISH_NATIONAL_HOLIDAYS.map((holiday, i) => (
                                                <div
                                                    key={i}
                                                    className={cn(
                                                        "flex items-center justify-between p-2 rounded border cursor-pointer transition-colors",
                                                        selectedAIHolidays.includes(i) ? "bg-primary/10 border-primary/50" : "bg-background hover:bg-muted"
                                                    )}
                                                    onClick={() => toggleAIHoliday(i)}
                                                >
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-medium">{holiday.name}</span>
                                                        <span className="text-[10px] text-muted-foreground">{new Date(holiday.date).toLocaleDateString()}</span>
                                                    </div>
                                                    {selectedAIHolidays.includes(i) && <Check className="h-4 w-4 text-primary" />}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="sm" onClick={() => setShowAISuggestions(false)}>Cancelar</Button>
                                            <Button size="sm" onClick={importAIHolidays} disabled={selectedAIHolidays.length === 0}>
                                                Importar {selectedAIHolidays.length} festivos
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                                    <div className="space-y-2 md:col-span-2">
                                        <Label>Nombre del Festivo</Label>
                                        <Input
                                            placeholder="Ej. Año Nuevo"
                                            value={newHolidayName}
                                            onChange={(e) => setNewHolidayName(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Fecha</Label>
                                        <Input
                                            type="date"
                                            value={newHolidayDate}
                                            onChange={(e) => setNewHolidayDate(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Tipo</Label>
                                        <Select value={newHolidayType} onValueChange={(v) => setNewHolidayType(v as HolidayType)}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="national">Nacional</SelectItem>
                                                <SelectItem value="regional">Autonómico</SelectItem>
                                                <SelectItem value="local">Local</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <Button type="button" onClick={addHoliday} variant="secondary" className="w-full md:w-auto">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Añadir Festivo
                                </Button>

                                <div className="space-y-2 mt-4">
                                    <Label>Festivos Configurados</Label>
                                    {holidays.length === 0 && (
                                        <p className="text-sm text-muted-foreground italic">No hay festivos configurados.</p>
                                    )}
                                    <div className="grid grid-cols-1 gap-2">
                                        {holidays.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((holiday, index) => (
                                            <div key={index} className="flex items-center justify-between p-3 border rounded-md bg-card">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{holiday.name}</span>
                                                        <span className="text-xs text-muted-foreground">{new Date(holiday.date).toLocaleDateString()}</span>
                                                    </div>
                                                    <Badge variant={getHolidayTypeBadgeVariant(holiday.type)}>{getHolidayTypeLabel(holiday.type)}</Badge>
                                                </div>
                                                <Button type="button" variant="ghost" size="sm" onClick={() => removeHoliday(index)} className="text-muted-foreground hover:text-destructive">
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CollapsibleContent>
                        </Collapsible>

                        <Separator />

                        {/* Series Section */}
                        <Collapsible>
                            <CollapsibleTrigger className="flex w-full justify-between items-center text-lg font-medium">
                                <div className="flex items-center gap-2">
                                    <Hash className="h-5 w-5" />
                                    Series de Numeración
                                </div>
                                <ChevronDown className="h-5 w-5 transition-transform data-[state=open]:rotate-180" />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-4 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <Label htmlFor="multi-series" className="text-base font-medium">Series Múltiples</Label>
                                        <p className="text-sm text-muted-foreground">Activa para crear múltiples series de numeración por tipo de documento</p>
                                    </div>
                                    <Switch id="multi-series" checked={multiSeriesEnabled} onCheckedChange={setMultiSeriesEnabled} />
                                </div>

                                <p className="text-sm text-muted-foreground">Personaliza los prefijos y el número de inicio para tus documentos comerciales.</p>

                                <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-md flex gap-2">
                                    <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0" />
                                    <p className="text-xs text-yellow-700">
                                        <strong>Importante:</strong> Cambiar el prefijo o numeración puede afectar a la correlatividad legal de tus facturas. Asegúrate de seguir una secuencia lógica, especialmente si usas Veri*factu.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-6">
                                    {(Object.entries({
                                        factura: 'Facturas',
                                        presupuesto: 'Presupuestos',
                                        'nota-credito': 'Notas de Crédito',
                                        recurrente: 'Facturas Recurrentes'
                                    }) as [keyof typeof invoiceSeries, string][]).map(([key, label]) => {
                                        // Obtener la serie y asegurar que sea un array
                                        let seriesArray = invoiceSeries[key];

                                        // Validación defensiva: Si no es un array o está vacío, crear uno por defecto
                                        if (!Array.isArray(seriesArray)) {
                                            // Si es un objeto, convertirlo a array
                                            if (seriesArray && typeof seriesArray === 'object') {
                                                seriesArray = [seriesArray];
                                            } else {
                                                // Si es undefined o null, crear array por defecto
                                                seriesArray = [{
                                                    id: Date.now().toString(),
                                                    name: 'Principal',
                                                    prefix: getDefaultPrefix(key),
                                                    nextNumber: 1,
                                                    useYear: true,
                                                    isDefault: true
                                                }];
                                            }
                                        } else if (seriesArray.length === 0) {
                                            // Si es un array vacío, agregar una serie por defecto
                                            seriesArray = [{
                                                id: Date.now().toString(),
                                                name: 'Principal',
                                                prefix: getDefaultPrefix(key),
                                                nextNumber: 1,
                                                useYear: true,
                                                isDefault: true
                                            }];
                                        }

                                        return (
                                            <div key={key} className="space-y-4 p-4 border rounded-lg bg-card/50">
                                                <div className="flex justify-between items-center">
                                                    <h4 className="font-medium">{label}</h4>
                                                </div>

                                                <div className="space-y-4">
                                                    {seriesArray.map((series: any, index: number) => (
                                                        <div key={`${key}-${series.id}`} className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-4 border rounded-md bg-background">
                                                            <div className="space-y-2 sm:col-span-3">
                                                                <Label className="text-xs">Nombre de la Serie</Label>
                                                                <Input
                                                                    value={series.name}
                                                                    onChange={e => updateSeriesProperty(key, index, 'name', e.target.value)}
                                                                    placeholder="Ej: IVA 21%, Formación 0%"
                                                                />
                                                            </div>
                                                            <div className="space-y-2 sm:col-span-3">
                                                                <Label className="text-xs">Prefijo</Label>
                                                                <Input
                                                                    value={series.prefix}
                                                                    onChange={e => updateSeriesProperty(key, index, 'prefix', e.target.value.toUpperCase())}
                                                                    placeholder="EJ: FACT"
                                                                />
                                                            </div>
                                                            <div className="space-y-2 sm:col-span-2">
                                                                <Label className="text-xs">Próximo Número</Label>
                                                                <Input
                                                                    type="number"
                                                                    value={series.nextNumber}
                                                                    onChange={e => updateSeriesProperty(key, index, 'nextNumber', parseInt(e.target.value) || 1)}
                                                                    min="1"
                                                                />
                                                            </div>
                                                            <div className="space-y-2 flex flex-col justify-end sm:col-span-1">
                                                                <div className="flex items-center space-x-2 pt-5">
                                                                    <Switch
                                                                        id={`use-year-${key}-${index}`}
                                                                        checked={series.useYear}
                                                                        onCheckedChange={checked => updateSeriesProperty(key, index, 'useYear', checked)}
                                                                    />
                                                                    <Label htmlFor={`use-year-${key}-${index}`} className="text-xs cursor-pointer">Año</Label>
                                                                </div>
                                                            </div>
                                                            <div className="space-y-2 flex flex-col justify-end sm:col-span-1">
                                                                <div className="flex items-center space-x-2 pt-5">
                                                                    <Switch
                                                                        id={`is-default-${key}-${index}`}
                                                                        checked={series.isDefault}
                                                                        onCheckedChange={checked => handleSetDefaultSeries(key, index)}
                                                                    />
                                                                    <Label htmlFor={`is-default-${key}-${index}`} className="text-xs cursor-pointer">Predet.</Label>
                                                                </div>
                                                            </div>
                                                            <div className="space-y-2 flex flex-col justify-end sm:col-span-2">
                                                                <div className="flex items-center space-x-2 pt-5">
                                                                    {seriesArray.length > 1 && (
                                                                        <Button
                                                                            type="button"
                                                                            variant="outline"
                                                                            size="icon"
                                                                            onClick={() => deleteSeries(key, index)}
                                                                            className="h-8 w-8"
                                                                        >
                                                                            <Trash2 className="h-4 w-4 text-destructive" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => addNewSeries(key)}
                                                        className="w-full"
                                                        disabled={!multiSeriesEnabled}
                                                    >
                                                        <Plus className="h-4 w-4 mr-2" />
                                                        Añadir Nueva Serie
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </CollapsibleContent>
                        </Collapsible>

                        <Separator />

                        {/* Branding Section */}
                        <div className="space-y-4">
                            <h3 className="font-medium text-lg">Branding para Facturas</h3>
                            <p className="text-sm text-muted-foreground">Personaliza el aspecto de tus documentos.</p>
                            <div className="flex items-center gap-6">
                                <div className="w-24 h-24 bg-muted rounded-md flex items-center justify-center relative overflow-hidden">
                                    {isUploading ? (
                                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                                    ) : logoPreview ? (
                                        <Image src={logoPreview} alt="Logo de la empresa" fill className="object-contain" />
                                    ) : (
                                        <ImageIcon className="h-10 w-10 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <p className="font-medium">Logo de la Empresa</p>
                                    <p className="text-xs text-muted-foreground">Sube un archivo PNG, JPG o WEBP (max 2MB).</p>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" type="button" onClick={triggerFileSelect} disabled={isUploading}>
                                            <Upload className="h-4 w-4 mr-2" />
                                            {logoPreview ? 'Cambiar Logo' : 'Subir Logo'}
                                        </Button>
                                        {logoPreview && (
                                            <Button size="sm" variant="ghost" type="button" className="text-destructive" onClick={() => setLogoPreview(null)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2 max-w-xs">
                                <Label htmlFor="brandColor">Color de Marca</Label>
                                <div className="flex items-center gap-2">
                                    <Input type="color" id="brandColor" name="brandColor" defaultValue={companyData?.brandColor || "#7EC8E3"} className="w-12 h-10 p-1" />
                                    <Input id="brandColorHex" name="brandColorHex" defaultValue={companyData?.brandColor || "#7EC8E3"} />
                                </div>
                                <p className="text-xs text-muted-foreground">Este color se usará en los títulos de tus facturas.</p>
                            </div>
                        </div>

                        <Separator />

                        <div className="flex justify-start">
                            <Button type="submit" disabled={isSaving || isUploading}>
                                {isSaving ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Guardando...
                                    </>
                                ) : (
                                    <>
                                        <Save className="mr-2 h-4 w-4" />
                                        Guardar Cambios
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}
