'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Loader2, Upload } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateExtensionFormSchema, type CreateExtensionForm } from '@/lib/schemas/extensions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import type { Extension } from '@/lib/schemas/extensions';

async function uploadExtension(formData: FormData): Promise<any> {
    const response = await fetch('/api/admin/extensions', {
        method: 'POST',
        body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || 'Error desconocido al subir la extensión');
    }
    return result;
}

async function updateExtension(id: string, data: any) {
    const response = await fetch(`/api/admin/extensions?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || 'Error desconocido al actualizar la extensión');
    }
    return result;
}


export function AddExtensionDialog({ onExtensionAdded, extension, children }: { onExtensionAdded: () => void, extension?: Extension, children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  
  const isEditMode = !!extension;

  const form = useForm<CreateExtensionForm>({
    resolver: zodResolver(CreateExtensionFormSchema),
    defaultValues: {
      isComingSoon: false,
    }
  });
  
  useEffect(() => {
    if (isEditMode && extension) {
      form.reset({
        name: extension.name,
        version: extension.version,
        description: extension.description || '',
        author: extension.author || '',
        type: extension.type,
        price: extension.price?.toString() || "0",
        benefits: extension.benefits ? (Array.isArray(extension.benefits) ? extension.benefits.join(', ') : String(extension.benefits)) : '',
        compatibility: extension.compatibility ? (Array.isArray(extension.compatibility) ? extension.compatibility.join(', ') : String(extension.compatibility)) : '',
        installationInstructions: extension.installationInstructions || '',
        isComingSoon: extension.isComingSoon || false,
        category: extension.category || '',
      });
    } else {
        form.reset({
          name: '', version: '1.0.0', description: '', author: '', type: 'free', price: "0",
          benefits: '', compatibility: '', installationInstructions: '', isComingSoon: false, category: '',
        });
    }
  }, [open, isEditMode, extension, form]);


  const { register, handleSubmit, formState: { errors }, watch, control } = form;
  const extensionType = watch('type');
  const isComingSoon = watch('isComingSoon');

  // TODO: Fetch categories from Firestore
  const [categories, setCategories] = useState(['Facturación', 'Contabilidad', 'Marketing', 'Productividad']);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  // TODO: Fetch from Firestore
  const [priceUnits, setPriceUnits] = useState([
    { value: 'monthly', label: 'Mensual' },
    { value: 'yearly', label: 'Anual' },
    { value: 'per_employee_monthly', label: 'Mensual por Empleado' },
    { value: 'per_employee_yearly', label: 'Anual por Empleado' },
    { value: 'per_user', label: 'Por Usuario' },
    { value: 'one_time', label: 'Pago Único' },
  ]);
  const [showAddPriceUnit, setShowAddPriceUnit] = useState(false);
  const [newPriceUnit, setNewPriceUnit] = useState({ value: '', label: '' });

  const handleAddCategory = () => {
    if (newCategory && !categories.includes(newCategory)) {
        // TODO: Save to Firestore
        setCategories(prev => [...prev, newCategory]);
        form.setValue('category', newCategory);
    }
    setNewCategory('');
    setShowAddCategory(false);
  }

  const handleAddPriceUnit = () => {
    if (newPriceUnit.value && newPriceUnit.label && !priceUnits.find(p => p.value === newPriceUnit.value)) {
      // TODO: Save to Firestore
      setPriceUnits(prev => [...prev, newPriceUnit]);
      form.setValue('priceUnit', newPriceUnit.value as any);
    }
    setNewPriceUnit({ value: '', label: '' });
    setShowAddPriceUnit(false);
  }

  const onSubmit = async (data: CreateExtensionForm) => {
    setIsSubmitting(true);
    try {
        if (isEditMode && extension) {
            // Modo Edición
            await updateExtension(extension.id, data);
            toast({ title: 'Éxito', description: 'Extensión actualizada correctamente.' });
        } else {
            // Modo Creación
            const formData = new FormData();
            
            const iconFile = (document.getElementById('icon') as HTMLInputElement).files?.[0];
            if (iconFile) {
              formData.append('icon', iconFile);
            } else {
              toast({ variant: 'destructive', title: 'Error', description: 'Por favor, selecciona un icono para la extensión.' });
              setIsSubmitting(false);
              return;
            }

            // Si no es "Próximamente", el paquete es obligatorio
            if (!data.isComingSoon) {
                const packageFile = (document.getElementById('package') as HTMLInputElement).files?.[0];

                if (!packageFile) {
                    toast({ variant: 'destructive', title: 'Error', description: 'Por favor, selecciona un paquete para la extensión.' });
                    setIsSubmitting(false);
                    return;
                }
                formData.append('package', packageFile);
            }
            
            // Append all other form data
            Object.entries(data).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    formData.append(key, String(value));
                }
            });

            await uploadExtension(formData);
            toast({ title: 'Éxito', description: 'Extensión creada correctamente.' });
        }
        
        onExtensionAdded();
        setOpen(false);
    } catch (error: any) {
        console.error(error);
        toast({ variant: 'destructive', title: 'Hubo un error', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Editar Extensión' : 'Añadir Nueva Extensión'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Modifica los detalles de la extensión.' : 'Completa los detalles y sube los archivos para añadir una nueva extensión.'}
          </DialogDescription>
        </DialogHeader>
        <form id="extension-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4 flex-grow overflow-y-auto pr-6 -mr-6">
          <div className="flex items-center space-x-2">
            <Controller
              control={control}
              name="isComingSoon"
              render={({ field }) => (
                <Switch
                  id="isComingSoon"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Label htmlFor="isComingSoon">Marcar como "Próximamente"</Label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre</Label>
              <Input id="name" {...register('name')} />
              {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="version">Versión (ej: 1.0.0)</Label>
              <Input id="version" {...register('version')} />
              {errors.version && <p className="text-red-500 text-sm">{errors.version.message}</p>}
            </div>
          </div>
           <div className="space-y-2">
              <Label>Categoría</Label>
              <div className="flex items-center gap-2">
                <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                            <SelectTrigger><SelectValue placeholder="Selecciona una categoría" /></SelectTrigger>
                            <SelectContent>
                                {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )}
                />
                 <Dialog open={showAddCategory} onOpenChange={setShowAddCategory}>
                    <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="icon" onClick={() => setShowAddCategory(true)}><Plus className="h-4 w-4" /></Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                        <DialogTitle>Añadir Nueva Categoría</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <Label htmlFor="new-category">Nombre de la Categoría</Label>
                            <Input id="new-category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowAddCategory(false)}>Cancelar</Button>
                            <Button type="button" onClick={handleAddCategory}>Añadir</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
              </div>
            </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label>Tipo</Label>
                <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="free">Gratis</SelectItem>
                                <SelectItem value="paid">De pago</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                />
            </div>
            {extensionType === 'paid' && (
                <div className="space-y-2">
                    <Label htmlFor="price">Precio (€)</Label>
                    <Input id="price" type="number" step="0.01" {...register('price')} />
                    {errors.price && <p className="text-red-500 text-sm">{errors.price.message}</p>}
                </div>
            )}
            </div>
             {extensionType === 'paid' && (
              <div className="space-y-2">
                  <Label>Unidad de Precio</Label>
                  <div className="flex items-center gap-2">
                    <Controller
                        control={control}
                        name="priceUnit"
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                                <SelectTrigger><SelectValue placeholder="Selecciona la unidad" /></SelectTrigger>
                                <SelectContent>
                                    {priceUnits.map(unit => <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        )}
                    />
                    <Dialog open={showAddPriceUnit} onOpenChange={setShowAddPriceUnit}>
                        <DialogTrigger asChild>
                            <Button type="button" variant="outline" size="icon" onClick={() => setShowAddPriceUnit(true)}><Plus className="h-4 w-4" /></Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                            <DialogTitle>Añadir Nueva Unidad de Precio</DialogTitle>
                            </DialogHeader>
                            <div className="grid grid-cols-2 gap-4 py-4">
                                <div className="space-y-2">
                                  <Label htmlFor="new-price-unit-value">Valor (ej: per_project)</Label>
                                  <Input id="new-price-unit-value" value={newPriceUnit.value} onChange={(e) => setNewPriceUnit(prev => ({...prev, value: e.target.value}))} />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="new-price-unit-label">Etiqueta (ej: Por Proyecto)</Label>
                                  <Input id="new-price-unit-label" value={newPriceUnit.label} onChange={(e) => setNewPriceUnit(prev => ({...prev, label: e.target.value}))} />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setShowAddPriceUnit(false)}>Cancelar</Button>
                                <Button type="button" onClick={handleAddPriceUnit}>Añadir</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                  </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="author">Autor</Label>
              <Input id="author" {...register('author')} />
              {errors.author && <p className="text-red-500 text-sm">{errors.author.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea id="description" {...register('description')} />
              {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="benefits">Beneficios (separados por comas)</Label>
              <Textarea id="benefits" {...register('benefits')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="compatibility">Compatibilidad (separados por comas)</Label>
              <Textarea id="compatibility" {...register('compatibility')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="installationInstructions">Instrucciones de Instalación</Label>
              <Textarea id="installationInstructions" {...register('installationInstructions')} />
            </div>

            <div className="grid grid-cols-1 gap-4 pt-4 border-t">
              <div className="space-y-2">
                <Label htmlFor="icon">Icono (PNG, JPG)</Label>
                <Input id="icon" type="file" accept="image/png, image/jpeg" />
              </div>
              {!isComingSoon && (
                <div className="space-y-2">
                  <Label htmlFor="package">Paquete (.zip)</Label>
                  <Input id="package" type="file" accept=".zip" />
                </div>
              )}
            </div>
          </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button type="submit" form="extension-form" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Subiendo...
              </>
            ) : 'Guardar Cambios'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

