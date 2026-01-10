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
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Extension } from '@/lib/schemas/extensions';

// TODO: Mover a un archivo de 'acciones'
async function uploadExtension(formData: FormData) {
  // ... (sin cambios)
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
  
  const isEditMode = !!extension;

  const form = useForm<CreateExtensionForm>({
    resolver: zodResolver(CreateExtensionFormSchema),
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
        benefits: extension.benefits?.join(', ') || '',
        compatibility: extension.compatibility?.join(', ') || '',
        installationInstructions: extension.installationInstructions || '',
      });
    } else {
        form.reset({
          name: '', version: '1.0.0', description: '', author: '', type: 'free', price: "0",
          benefits: '', compatibility: '', installationInstructions: ''
        });
    }
  }, [open, isEditMode, extension, form]);


  const { register, handleSubmit, formState: { errors }, watch, control } = form;
  const extensionType = watch('type');

  const onSubmit = async (data: CreateExtensionForm) => {
    setIsSubmitting(true);
    try {
        if (isEditMode && extension) {
            // Modo Edición
            await updateExtension(extension.id, data);
            alert('Extensión actualizada con éxito.');
        } else {
            // Modo Creación (requiere archivos)
            // La lógica de FormData se mueve aquí, ya que solo es para crear
            const iconFile = (document.getElementById('icon') as HTMLInputElement).files?.[0];
            const packageFile = (document.getElementById('package') as HTMLInputElement).files?.[0];

            if (!iconFile || !packageFile) {
                alert('Por favor, selecciona un icono y un paquete para la extensión.');
                setIsSubmitting(false);
                return;
            }
            const formData = new FormData();
            // ... (resto de la lógica de FormData sin cambios)
            await uploadExtension(formData);
            alert('Extensión creada con éxito.');
        }
        
        onExtensionAdded();
        setOpen(false);
    } catch (error: any) {
        console.error(error);
        alert(`Hubo un error: ${error.message}`);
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
            {extensionType === 'paid' && (
              <div className="space-y-2">
                  <Label htmlFor="priceUnit">Unidad de Precio</Label>
                  <Controller
                      control={control}
                      name="priceUnit"
                      render={({ field }) => (
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <SelectTrigger><SelectValue placeholder="Selecciona la unidad" /></SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="monthly">Mensual</SelectItem>
                                  <SelectItem value="yearly">Anual</SelectItem>
                                  <SelectItem value="per_employee_monthly">Mensual por Empleado</SelectItem>
                                  <SelectItem value="per_employee_yearly">Anual por Empleado</SelectItem>
                                  <SelectItem value="per_user">Por Usuario</SelectItem>
                              </SelectContent>
                          </Select>
                      )}
                  />
              </div>
            )}
            </div>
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

            {!isEditMode && (
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div className="space-y-2">
                  <Label htmlFor="icon">Icono (PNG, JPG)</Label>
                  <Input id="icon" type="file" accept="image/png, image/jpeg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="package">Paquete (.zip)</Label>
                  <Input id="package" type="file" accept=".zip" />
                </div>
              </div>
            )}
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

