
'use client';

import { useContext, useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Upload, Image as ImageIcon, Loader2, Save, Trash2, BookOpen, ChevronDown, FileUp, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { CompanySettings, Address } from '@/lib/firebase/user-settings-actions';
import Image from 'next/image';
import { uploadCompanyLogo } from '@/lib/firebase/storage-actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { provincias } from '@/lib/provincias';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ConvenioFinder } from './convenio-finder';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';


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
            terminos: user.company?.terminos || '' // Persist existing terminos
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
    <Card>
      <input type="file" ref={fileInputRef} onChange={handleLogoChange} className="hidden" accept="image/png, image/jpeg, image/webp" />
      <input type="file" ref={convenioFileRef} onChange={handleConvenioFileChange} className="hidden" accept=".pdf" />
      <CardHeader>
        <CardTitle>Configuración de la Empresa</CardTitle>
        <CardDescription>Configura los detalles de tu empresa, marca y plantillas de facturas.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-8">
            {/* Company Details Section */}
            <div className="space-y-4">
                <h3 className="font-medium text-lg">Datos Fiscales</h3>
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
                    <Input id="companyIban" name="companyIban" placeholder="ES00 0000 0000 0000 0000 0000" defaultValue={companyData?.iban}/>
                </div>
                 <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label htmlFor="verifactu-default" className="text-base font-medium flex items-center gap-2">
                                <ShieldCheck className="h-5 w-5 text-primary" />
                                Veri*factu por Defecto
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                {verifactuByDefault ? 'Activado: Las nuevas facturas se crearán como Verifactu.' : 'Desactivado: Deberás activar Verifactu factura a factura.'}
                            </p>
                        </div>
                        <Switch id="verifactu-default" checked={verifactuByDefault} onCheckedChange={handleVerifactuToggle} />
                    </div>
                 </div>
            </div>
            
            <Separator />

             <Collapsible>
                <CollapsibleTrigger className="flex w-full justify-between items-center text-lg font-medium">
                    <div className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5" />
                        Convenio Colectivo
                    </div>
                    <ChevronDown className="h-5 w-5 transition-transform data-[state=open]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Convenio Actual Seleccionado</Label>
                        <Input value={convenio || 'Ninguno seleccionado'} readOnly className="bg-muted" />
                    </div>
                    <ConvenioFinder onSelect={handleSelectConvenio} />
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
                        <Button variant="outline" type="button" onClick={() => convenioFileRef.current?.click()} className="w-full">
                           <FileUp className="mr-2 h-4 w-4"/> 
                           Subir PDF del convenio
                        </Button>
                        {convenioFileName && <p className="text-sm text-muted-foreground">Archivo seleccionado: {convenioFileName}</p>}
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
                                <Upload className="h-4 w-4 mr-2"/>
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
                         <Input type="color" id="brandColor" name="brandColor" defaultValue={companyData?.brandColor || "#7EC8E3"} className="w-12 h-10 p-1"/>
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
