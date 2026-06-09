
'use client';

import { useState, useTransition, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { Expense } from './page';

interface EditExpenseFormProps {
  onClose: () => void;
  expense: Expense;
}

export function EditExpenseForm({ onClose, expense }: EditExpenseFormProps) {
  const { toast } = useToast();
  const [isSaving, startTransition] = useTransition();

  const [date, setDate] = useState<Date | undefined>(expense.fecha);
  const [category, setCategory] = useState<string>(expense.categoria);
  const [proveedor, setProveedor] = useState(expense.proveedor);
  const [descripcion, setDescripcion] = useState(expense.descripcion);
  const [importe, setImporte] = useState(String(expense.importe));
  const [impuestos, setImpuestos] = useState(String(expense.impuestos || '0')); // Nuevo campo para impuestos
  const [porcentajeIva, setPorcentajeIva] = useState<string>(() => {
    // Calcular el porcentaje de IVA basado en el importe y los impuestos
    if (expense.impuestos !== undefined && expense.importe > 0) {
      const calculatedPercentage = (expense.impuestos / expense.importe) * 100;
      // Redondear a entero si no tiene decimales significativos
      return calculatedPercentage % 1 === 0 ? calculatedPercentage.toFixed(0) : calculatedPercentage.toFixed(2);
    }
    return '21'; // Valor por defecto
  }); // Porcentaje de IVA
  const [impuestosManual, setImpuestosManual] = useState<boolean>(expense.impuestos !== undefined); // Bandera para saber si el valor fue introducido manualmente
  const [porcentajeIvaManual, setPorcentajeIvaManual] = useState<boolean>(expense.impuestos !== undefined); // Bandera para saber si el porcentaje de IVA fue introducido manualmente
  const [metodoPago, setMetodoPago] = useState(expense.metodoPago);
  const [numeroFactura, setNumeroFactura] = useState<string>(expense.numeroFactura || '');

  useEffect(() => {
    setDate(expense.fecha);
    setCategory(expense.categoria);
    setProveedor(expense.proveedor);
    setDescripcion(expense.descripcion);
    setImporte(String(expense.importe));
    setImpuestos(String(expense.impuestos || '0')); // Inicializar también el campo de impuestos
    setPorcentajeIva(() => {
      // Calcular el porcentaje de IVA basado en el importe y los impuestos
      if (expense.impuestos !== undefined && expense.importe > 0) {
        const calculatedPercentage = (expense.impuestos / expense.importe) * 100;
        // Redondear a entero si no tiene decimales significativos
        return calculatedPercentage % 1 === 0 ? calculatedPercentage.toFixed(0) : calculatedPercentage.toFixed(2);
      }
      return '21'; // Valor por defecto
    });
    setImpuestosManual(expense.impuestos !== undefined); // Inicializar la bandera
    setPorcentajeIvaManual(expense.impuestos !== undefined); // Inicializar la bandera
    setMetodoPago(expense.metodoPago);
    setNumeroFactura(expense.numeroFactura || '');
  }, [expense]);

  // Calcular impuestos basados en el porcentaje de IVA cuando cambia el importe y no hay impuestos definidos manualmente
  useEffect(() => {
    if (importe && !impuestosManual) {
      const numericImporte = parseFloat(importe);
      const numericPorcentaje = parseFloat(porcentajeIva);
      if (!isNaN(numericImporte) && !isNaN(numericPorcentaje)) {
        const calculatedTax = (numericImporte * (numericPorcentaje / 100)).toFixed(2);
        setImpuestos(calculatedTax);
      }
    }
  }, [importe, porcentajeIva, impuestosManual]);

  // Función para manejar el cambio en el campo de impuestos
  const handleImpuestosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setImpuestos(value);
    // Si el usuario introduce un valor manualmente, activar la bandera
    if (value !== '') {
      setImpuestosManual(true);
    } else {
      setImpuestosManual(false);
    }
  };

  // Función para manejar el cambio en el campo de porcentaje de IVA
  const handlePorcentajeIvaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPorcentajeIva(value);
    // Si el usuario introduce un valor manualmente, activar la bandera
    if (value !== '') {
      setPorcentajeIvaManual(true);
    } else {
      setPorcentajeIvaManual(false);
    }

    // Recalcular impuestos basados en el nuevo porcentaje
    if (importe) {
      const numericImporte = parseFloat(importe);
      const numericPorcentaje = parseFloat(value);
      if (!isNaN(numericImporte) && !isNaN(numericPorcentaje)) {
        const calculatedTax = (numericImporte * (numericPorcentaje / 100)).toFixed(2);
        setImpuestos(calculatedTax);
        setImpuestosManual(true); // Marcar impuestos como introducidos manualmente al cambiar el porcentaje
      }
    }
  };

  const handleUpdate = () => {
    startTransition(async () => {
        if (!date || !category || !proveedor || !importe || !metodoPago) {
            toast({ variant: 'destructive', title: 'Campos requeridos' });
            return;
        }

        const expenseRef = doc(db, "expenses", expense.id);
        const updatedData: {
            fecha: Date;
            categoria: string;
            proveedor: string;
            descripcion: string;
            importe: number;
            impuestos: number;
            metodoPago: string;
            numeroFactura?: string | null;
        } = {
            fecha: date,
            categoria: category,
            proveedor: proveedor,
            descripcion: descripcion,
            importe: parseFloat(importe),
            impuestos: parseFloat(impuestos || '0'), // Añadir el campo de impuestos
            metodoPago: metodoPago,
        };

        // Añadir el número de factura si existe
        if (numeroFactura.trim() !== '') {
            updatedData.numeroFactura = numeroFactura.trim();
        } else {
            // Si el campo está vacío, eliminarlo del documento
            updatedData.numeroFactura = null;
        }

        try {
            await updateDoc(expenseRef, updatedData);
            toast({ title: 'Gasto Actualizado', description: 'El gasto ha sido actualizado correctamente.' });
            onClose();
        } catch (error) {
            console.error("Error al actualizar gasto: ", error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar el gasto.' });
        }
    });
  };

  return (
    <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="space-y-2">
            <Label htmlFor="edit-date">Fecha *</Label>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP", {locale: es}) : <span>Elige una fecha</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      initialFocus
                      // Añadir estilos personalizados para mejorar la presentación
                      classNames={{
                        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                        month: "space-y-4",
                        caption: "flex justify-between items-center",
                        caption_label: "text-sm font-medium",
                        nav: "space-x-1 flex items-center",
                        nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                        nav_button_previous: "",
                        nav_button_next: "",
                        table: "w-full border-collapse",
                        head_row: "flex",
                        head_cell: "w-9 font-normal text-[0.8rem]",
                        row: "flex w-full mt-2",
                        cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                        day: "relative h-9 w-9 p-0 text-sm",
                        day_range_end: "day-range-end",
                        day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                        day_today: "bg-accent text-accent-foreground",
                        day_outside: "day-outside text-muted-foreground opacity-50",
                        day_disabled: "text-muted-foreground opacity-50",
                        day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                        day_hidden: "invisible",
                      }}
                    />
                </PopoverContent>
            </Popover>
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-category">Categoría *</Label>
            <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue placeholder="Selecciona una categoría" /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="Software">Software</SelectItem>
                    <SelectItem value="Oficina">Oficina</SelectItem>
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Viajes">Viajes</SelectItem>
                    <SelectItem value="Suministros">Suministros</SelectItem>
                    <SelectItem value="Otros">Otros</SelectItem>
                </SelectContent>
            </Select>
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-proveedor">Proveedor *</Label>
            <Input id="edit-proveedor" value={proveedor} onChange={(e) => setProveedor(e.target.value)} />
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-descripcion">Descripción</Label>
            <Textarea id="edit-descripcion" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-numero-factura">Número de Factura</Label>
            <Input
                id="edit-numero-factura"
                value={numeroFactura}
                onChange={(e) => setNumeroFactura(e.target.value)}
                placeholder="Número de factura del proveedor (opcional)"
            />
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-importe">Importe (€) *</Label>
            <Input id="edit-importe" type="number" value={importe} onChange={(e) => setImporte(e.target.value)} />
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-porcentaje-iva">IVA (%)</Label>
            <Input id="edit-porcentaje-iva" type="number" value={porcentajeIva} onChange={handlePorcentajeIvaChange} />
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-impuestos">Impuestos (€)</Label>
            <Input id="edit-impuestos" type="number" value={impuestos} onChange={handleImpuestosChange} readOnly />
        </div>
        <div className="space-y-2">
            <Label htmlFor="edit-metodo-pago">Método de Pago *</Label>
            <Select value={metodoPago} onValueChange={setMetodoPago}>
                <SelectTrigger><SelectValue placeholder="Selecciona un método" /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="Tarjeta de Crédito">Tarjeta de Crédito</SelectItem>
                    <SelectItem value="Tarjeta de Débito">Tarjeta de Débito</SelectItem>
                    <SelectItem value="Efectivo">Efectivo</SelectItem>
                    <SelectItem value="Transferencia">Transferencia</SelectItem>
                    <SelectItem value="Paypal">Paypal</SelectItem>
                </SelectContent>
            </Select>
        </div>
        <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancelar</Button>
            <Button onClick={handleUpdate} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Cambios
            </Button>
        </div>
    </div>
  );
}
