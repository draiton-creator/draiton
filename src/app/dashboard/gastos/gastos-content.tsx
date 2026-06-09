
'use client';

import { useState, useMemo, useEffect, useContext, useCallback } from 'react';
import type { DateRange } from "react-day-picker";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { PlusCircle, MoreHorizontal, Loader2, Trash2, Pencil, FilterX, ChevronLeft, ChevronRight, Sparkles, Mail, Package, Archive, Calendar as CalendarIcon, Download, FileSpreadsheet, FileText, Percent } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AuthContext } from '@/context/auth-context';
import { collection, onSnapshot, query, where, Timestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { RegisterExpenseModal } from './register-expense-modal';
import type { ExtractReceiptDataOutput } from '@/ai/flows/extract-receipt-data';
import type { Expense } from './page';
import { EditExpenseModal } from './edit-expense-modal';

const getCategoryBadgeClass = (category: string) => {
    switch (category) {
        case 'Software': return 'bg-blue-600/20 text-blue-400 border-blue-500/30';
        case 'Oficina': return 'bg-purple-600/20 text-purple-400 border-purple-500/30';
        case 'Marketing': return 'bg-pink-600/20 text-pink-400 border-pink-500/30';
        case 'Viajes': return 'bg-orange-600/20 text-orange-400 border-orange-500/30';
        case 'Suministros': return 'bg-teal-600/20 text-teal-400 border-teal-500/30';
        default: return 'bg-gray-600/20 text-gray-400 border-gray-500/30';
    }
}

const expenseCategories = ['Software', 'Oficina', 'Marketing', 'Viajes', 'Suministros', 'Otros'];

export function GastosContent() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
    const [initialData, setInitialData] = useState<ExtractReceiptDataOutput | undefined>(undefined);
    
    // Filter states
    const [filtroTexto, setFiltroTexto] = useState('');
    const [filtroCategoria, setFiltroCategoria] = useState<string>('all');
    const [filtroFecha, setFiltroFecha] = useState<{from?: Date; to?: Date} | undefined>(undefined);

    // Pagination states
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    // Estados para selección múltiple
    const [selectedExpenses, setSelectedExpenses] = useState<string[]>([]);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);
    const [selectedTaxPercentage, setSelectedTaxPercentage] = useState<number | string>('');
    
    useEffect(() => {
        if (!db || !user) {
            setLoading(false);
            return;
        }
        setLoading(true);

        const q = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const docsList = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    fecha: data.fecha instanceof Timestamp ? data.fecha.toDate() : new Date(),
                    fechaCreacion: data.fechaCreacion instanceof Timestamp ? data.fechaCreacion.toDate() : new Date(),
                } as Expense;
            });
            setExpenses(docsList.sort((a,b) => b.fecha.getTime() - a.fecha.getTime()));
            setLoading(false);
        }, (error) => {
            console.error("Error fetching expenses:", error);
            toast({ variant: 'destructive', title: 'Error de Permisos', description: 'No se pudieron cargar los gastos. Revisa tus reglas de seguridad de Firestore.' });
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, toast]);
    
    const filteredExpenses = useMemo(() => {
        return expenses.filter(expense => {
            const porTexto = !filtroTexto ||
                expense.proveedor.toLowerCase().includes(filtroTexto.toLowerCase()) ||
                expense.descripcion.toLowerCase().includes(filtroTexto.toLowerCase());

            const porCategoria = filtroCategoria === 'all' || expense.categoria === filtroCategoria;

            const porFecha = !filtroFecha || (
                (!filtroFecha.from || expense.fecha >= filtroFecha.from) &&
                (!filtroFecha.to || expense.fecha <= new Date(new Date(filtroFecha.to).setHours(23, 59, 59, 999)))
            );

            return porTexto && porCategoria && porFecha;
        });
    }, [expenses, filtroTexto, filtroCategoria, filtroFecha]);

    const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage);

    const paginatedExpenses = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredExpenses.slice(startIndex, endIndex);
    }, [filteredExpenses, currentPage, itemsPerPage]);

    const resetFilters = () => {
        setFiltroTexto('');
        setFiltroCategoria('all');
        setFiltroFecha(undefined);
        setCurrentPage(1);
    };

    const handleItemsPerPageChange = (value: string) => {
        setItemsPerPage(Number(value));
        setCurrentPage(1);
    };


    const handleOpenModal = (data?: ExtractReceiptDataOutput) => {
        setInitialData(data);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setInitialData(undefined);
    };

    const handleOpenEditModal = (expense: Expense) => {
        setExpenseToEdit(expense);
        setIsEditModalOpen(true);
    }
    
     // Funciones para manejar la selección múltiple
     const toggleExpenseSelection = (expenseId: string) => {
        setSelectedExpenses(prev => {
          if (prev.includes(expenseId)) {
            return prev.filter(id => id !== expenseId);
          } else {
            return [...prev, expenseId];
          }
        });
      };

      const toggleSelectAll = () => {
        if (selectedExpenses.length === paginatedExpenses.length) {
          // Deseleccionar todos
          setSelectedExpenses([]);
        } else {
          // Seleccionar todos los visibles en la página actual
          setSelectedExpenses(paginatedExpenses.map(expense => expense.id));
        }
      };

      const exitSelectionMode = () => {
        setSelectedExpenses([]);
        setIsSelectionMode(false);
      };

      // Acción para eliminar múltiples gastos
      const handleBulkDelete = async () => {
        if (selectedExpenses.length === 0) return;

        try {
          // Eliminar múltiples gastos
          for (const expenseId of selectedExpenses) {
            await deleteDoc(doc(db, "expenses", expenseId));
          }

          toast({
            title: 'Gastos Eliminados',
            description: `${selectedExpenses.length} gastos han sido eliminados.`,
          });

          // Limpiar selección
          setSelectedExpenses([]);
          setIsSelectionMode(false);
        } catch (error) {
          console.error("FALLO AL ELIMINAR MÚLTIPLES GASTOS:", error);
          toast({
            variant: 'destructive',
            title: 'Error al eliminar',
            description: 'No se pudieron eliminar algunos gastos. Revisa la consola y los permisos.',
          });
        }
      };

      // Acción para cambiar categoría de múltiples gastos
      const handleBulkCategoryChange = async (newCategory: string) => {
        if (selectedExpenses.length === 0) return;

        try {
          // Actualizar múltiples gastos
          for (const expenseId of selectedExpenses) {
            const expenseRef = doc(db, "expenses", expenseId);
            await updateDoc(expenseRef, { categoria: newCategory });
          }

          toast({
            title: 'Categorías Actualizadas',
            description: `Las categorías de ${selectedExpenses.length} gastos han sido actualizadas a "${newCategory}".`,
          });

          // Limpiar selección
          setSelectedExpenses([]);
          setIsSelectionMode(false);
        } catch (error) {
          console.error("FALLO AL ACTUALIZAR CATEGORÍAS:", error);
          toast({
            variant: 'destructive',
            title: 'Error al actualizar',
            description: 'No se pudieron actualizar algunas categorías. Revisa la consola y los permisos.',
          });
        }
      };

      // Acción para cambiar el porcentaje de IVA de múltiples gastos
      const handleBulkChangeTax = () => {
        if (selectedExpenses.length === 0) return;

        // Abrir el modal para seleccionar el porcentaje de IVA
        setIsTaxModalOpen(true);
      };

      // Función para actualizar el porcentaje de IVA de múltiples gastos
      const handleBulkUpdateTax = async (percentage: number) => {
        if (selectedExpenses.length === 0) return;

        try {
          // Actualizar múltiples gastos
          for (const expenseId of selectedExpenses) {
            const expenseRef = doc(db, "expenses", expenseId);
            const expense = expenses.find(e => e.id === expenseId);

            if (expense) {
              // Calcular nuevo importe de impuestos basado en el porcentaje
              const newTaxAmount = (expense.importe * percentage) / 100;

              await updateDoc(expenseRef, {
                impuestos: newTaxAmount,
              });
            }
          }

          toast({
            title: 'IVA Actualizado',
            description: `El porcentaje de IVA de ${selectedExpenses.length} gastos ha sido actualizado al ${percentage}%.`,
          });

          // Limpiar selección
          setSelectedExpenses([]);
          setIsSelectionMode(false);
        } catch (error) {
          console.error("FALLO AL ACTUALIZAR IVA:", error);
          toast({
            variant: 'destructive',
            title: 'Error al actualizar',
            description: 'No se pudieron actualizar algunos IVAs. Revisa la consola y los permisos.',
          });
        }
      };

      // Acción para descargar múltiples gastos en diferentes formatos
      const handleBulkDownload = (format: 'excel' | 'csv' | 'pdf') => {
        if (selectedExpenses.length === 0) return;

        // Obtener los gastos seleccionados
        const selectedExpensesData = paginatedExpenses.filter(expense => selectedExpenses.includes(expense.id));

        // Dependiendo del formato, llamar a la función apropiada
        switch (format) {
          case 'excel':
            downloadExpensesAsExcel(selectedExpensesData);
            break;
          case 'csv':
            downloadExpensesAsCsv(selectedExpensesData);
            break;
          case 'pdf':
            downloadExpensesAsPdf(selectedExpensesData);
            break;
          default:
            toast({
              variant: 'destructive',
              title: 'Formato no soportado',
              description: 'El formato seleccionado no es compatible.',
            });
        }

        // Limpiar selección
        setSelectedExpenses([]);
        setIsSelectionMode(false);
      };

      // Función para descargar gastos en Excel
      const downloadExpensesAsExcel = (expenses: Expense[]) => {
        // Calcular el porcentaje de IVA para cada gasto
        const expensesWithTaxPercentage = expenses.map(expense => {
          const taxPercentage = expense.importe > 0 ? ((expense.impuestos || 0) / expense.importe) * 100 : 0;
          return {
            ...expense,
            taxPercentage: taxPercentage
          };
        });

        // Para exportar a Excel, primero creamos un CSV y luego lo convertimos a formato Excel usando una técnica alternativa
        // Crear el contenido CSV
        const headers = ['Fecha', 'Proveedor', 'Categoría', 'Descripción', 'Importe', 'IVA', 'Tipo IVA (%)', 'Método de Pago'];
        const csvContent = [
          headers.join(','),
          ...expensesWithTaxPercentage.map(expense => [
            `"${expense.fecha.toISOString().split('T')[0]}"`,
            `"${expense.proveedor}"`,
            `"${expense.categoria}"`,
            `"${expense.descripcion}"`,
            expense.importe,
            expense.impuestos || 0,
            expense.taxPercentage.toFixed(2),
            `"${expense.metodoPago}"`
          ].join(','))
        ].join('\n');

        // Convertir CSV a formato Excel usando Data URL
        const blob = new Blob(['\ufeff', csvContent], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `gastos_seleccionados_${new Date().toISOString().slice(0, 10)}.xlsx`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({
          title: 'Exportación completada',
          description: `Se han exportado ${expenses.length} gastos en formato Excel.`,
        });
      };

      // Función para descargar gastos en CSV
      const downloadExpensesAsCsv = (expenses: Expense[]) => {
        // Calcular el porcentaje de IVA para cada gasto
        const expensesWithTaxPercentage = expenses.map(expense => {
          const taxPercentage = expense.importe > 0 ? ((expense.impuestos || 0) / expense.importe) * 100 : 0;
          return {
            ...expense,
            taxPercentage: taxPercentage
          };
        });

        // Crear el contenido CSV
        const headers = ['Fecha', 'Proveedor', 'Categoría', 'Descripción', 'Importe', 'IVA', 'Tipo IVA (%)', 'Método de Pago'];
        const csvContent = [
          headers.join(','),
          ...expensesWithTaxPercentage.map(expense => [
            `"${expense.fecha.toISOString().split('T')[0]}"`,
            `"${expense.proveedor}"`,
            `"${expense.categoria}"`,
            `"${expense.descripcion}"`,
            expense.importe,
            expense.impuestos || 0,
            expense.taxPercentage.toFixed(2),
            `"${expense.metodoPago}"`
          ].join(','))
        ].join('\n');

        // Crear y descargar el archivo
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `gastos_seleccionados_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({
          title: 'Exportación completada',
          description: `Se han exportado ${expenses.length} gastos en formato CSV.`,
        });
      };

      // Función para descargar gastos en PDF
      const downloadExpensesAsPdf = async (expenses: Expense[]) => {
        // Calcular el porcentaje de IVA para cada gasto
        const expensesWithTaxPercentage = expenses.map(expense => {
          const taxPercentage = expense.importe > 0 ? ((expense.impuestos || 0) / expense.importe) * 100 : 0;
          return {
            ...expense,
            taxPercentage: taxPercentage
          };
        });

        // Importar jsPDF dinámicamente
        const jsPDF = (await import('jspdf')).default;
        const autoTable = (await import('jspdf-autotable')).default;

        const doc = new jsPDF();

        // Título
        doc.setFontSize(18);
        doc.text(`Reporte de Gastos - ${new Date().toLocaleDateString()}`, 14, 20);

        // Preparar datos para la tabla
        const tableColumn = ['Fecha', 'Proveedor', 'Categoría', 'Descripción', 'Importe', 'IVA', 'Tipo IVA (%)', 'Método Pago'];
        const tableRows = expensesWithTaxPercentage.map(expense => [
          expense.fecha.toISOString().split('T')[0],
          expense.proveedor,
          expense.categoria,
          expense.descripcion,
          `${expense.importe.toFixed(2)} €`,
          `${(expense.impuestos || 0).toFixed(2)} €`,
          `${expense.taxPercentage.toFixed(2)} %`,
          expense.metodoPago
        ]);

        // Añadir la tabla al PDF
        (autoTable as any)(doc, {
          head: [tableColumn],
          body: tableRows,
          startY: 30,
        });

        // Guardar el PDF
        doc.save(`gastos_seleccionados_${new Date().toISOString().slice(0, 10)}.pdf`);

        toast({
          title: 'Exportación completada',
          description: `Se han exportado ${expenses.length} gastos en formato PDF.`,
        });
      };

     const handleDelete = async () => {
        if (!expenseToDelete) return;
        const expenseRef = doc(db, "expenses", expenseToDelete.id);

        try {
            await deleteDoc(expenseRef);
            toast({ title: 'Gasto Eliminado', description: 'El gasto ha sido eliminado correctamente.' });
        } catch (error: any) {
             toast({
                variant: 'destructive',
                title: 'Error al Eliminar',
                description: 'No tienes permiso para borrar este gasto.'
            });
            console.error("Error deleting expense:", error);
        } finally {
            setExpenseToDelete(null);
        }
    };

    // Función para aplicar el cambio de IVA
    const applyTaxChange = async () => {
      if (selectedTaxPercentage === '') {
        toast({
          variant: 'destructive',
          title: 'Porcentaje no seleccionado',
          description: 'Por favor, selecciona un porcentaje de IVA.',
        });
        return;
      }

      const percentageValue = typeof selectedTaxPercentage === 'string' ? parseFloat(selectedTaxPercentage) : selectedTaxPercentage;

      if (isNaN(percentageValue) || percentageValue < 0) {
        toast({
          variant: 'destructive',
          title: 'Valor inválido',
          description: 'El porcentaje de IVA debe ser un número positivo.',
        });
        return;
      }

      // Actualizar los gastos seleccionados
      await handleBulkUpdateTax(percentageValue);
      setIsTaxModalOpen(false);
      setSelectedTaxPercentage('');
    };

    return (
        <>
        {/* Modal para cambiar el porcentaje de IVA */}
        {isTaxModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={() => setIsTaxModalOpen(false)}></div>
            <div className="relative bg-white rounded-lg p-6 w-full max-w-md mx-4 shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Cambiar % IVA</h3>
                <button
                  onClick={() => setIsTaxModalOpen(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <p className="text-sm text-gray-600 mb-4">
                Selecciona el nuevo porcentaje de IVA para los <strong>{selectedExpenses.length}</strong> gastos seleccionados:
              </p>

              <div className="grid grid-cols-2 gap-2 mb-4">
                {[
                  { label: 'Sin IVA (0%)', value: 0 },
                  { label: 'IVA Reducido (4%)', value: 4 },
                  { label: 'IVA Intermedio (10%)', value: 10 },
                  { label: 'IVA General (21%)', value: 21 }
                ].map((option) => (
                  <button
                    key={option.value}
                    className={`py-2 px-3 rounded-md border text-sm ${
                      selectedTaxPercentage === option.value
                        ? 'bg-blue-100 border-blue-500 text-blue-700'
                        : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
                    }`}
                    onClick={() => setSelectedTaxPercentage(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Otro porcentaje:
                </label>
                <div className="flex">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={typeof selectedTaxPercentage === 'number' && ![0, 4, 10, 21].includes(selectedTaxPercentage) ? selectedTaxPercentage : ''}
                    onChange={(e) => setSelectedTaxPercentage(parseFloat(e.target.value) || 0)}
                    className="flex-1 border border-gray-300 rounded-l-md p-2 text-sm"
                    placeholder="Introduce porcentaje"
                  />
                  <span className="bg-gray-100 border border-l-0 border-gray-300 rounded-r-md px-3 py-2 text-sm">
                    %
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setIsTaxModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={applyTaxChange}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        )}

        <RegisterExpenseModal
            isOpen={isModalOpen}
            onClose={handleCloseModal}
            onOpenModal={handleOpenModal}
            initialData={initialData}
            expenses={expenses}
        />
        {expenseToEdit && (
            <EditExpenseModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                expense={expenseToEdit}
            />
        )}
        <AlertDialog open={!!expenseToDelete} onOpenChange={(open) => !open && setExpenseToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                    <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará el gasto permanentemente.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Gestión de Gastos</h1>
                    <p className="text-muted-foreground">
                        Registra, categoriza y controla todos los gastos de tu negocio.
                    </p>
                </div>
                 <Button onClick={() => handleOpenModal()}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir/Importar Gasto
                </Button>
            </div>

             <Card>
                <CardHeader>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <Input
                            placeholder="Buscar por proveedor o descripción..."
                            value={filtroTexto}
                            onChange={(e) => setFiltroTexto(e.target.value)}
                        />
                        <Select value={filtroCategoria} onValueChange={(v) => setFiltroCategoria(v as any)}>
                            <SelectTrigger><SelectValue placeholder="Filtrar por categoría" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas las categorías</SelectItem>
                                {expenseCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    id="date"
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !filtroFecha && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {filtroFecha?.from ? (
                                        filtroFecha.to ? (
                                            <>
                                                {format(filtroFecha.from, "LLL dd, y")} -{" "}
                                                {format(filtroFecha.to, "LLL dd, y")}
                                            </>
                                        ) : (
                                            format(filtroFecha.from, "LLL dd, y")
                                        )
                                    ) : (
                                        <span>Selecciona un rango</span>
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    initialFocus
                                    mode="range"
                                    defaultMonth={filtroFecha?.from}
                                    selected={filtroFecha?.from ? filtroFecha as { from: Date; to?: Date } : undefined}
                                    onSelect={setFiltroFecha}
                                    numberOfMonths={2}
                                    locale={es}
                                />
                            </PopoverContent>
                        </Popover>
                        <Button variant="outline" onClick={resetFilters}>
                            <FilterX className="mr-2 h-4 w-4" />Limpiar Filtros
                        </Button>
                    </div>
                </CardHeader>
            </Card>

            <Card>
                <CardContent className="pt-6">
                    {loading ? (
                         <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <>
                          {/* Panel de acciones múltiples - visible cuando hay selecciones */}
                          {selectedExpenses.length > 0 && (
                            <Card className="mb-4 border-0 bg-secondary/30">
                              <CardContent className="py-3 px-4">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium">
                                        {selectedExpenses.length} {selectedExpenses.length === 1 ? 'gasto' : 'gastos'} seleccionados
                                      </span>
                                      <Button variant="ghost" size="sm" onClick={exitSelectionMode}>
                                        Cancelar
                                      </Button>
                                    </div>
                                    {/* Total de importe de los gastos seleccionados */}
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-md">
                                      <span className="text-xs text-muted-foreground">Importe total:</span>
                                      <span className="font-semibold">
                                        {new Intl.NumberFormat('es-ES', {
                                          style: 'currency',
                                          currency: 'EUR'
                                        }).format(
                                          paginatedExpenses
                                            .filter(expense => selectedExpenses.includes(expense.id))
                                            .reduce((sum, expense) => sum + expense.importe, 0)
                                        )}
                                      </span>
                                    </div>
                                    {/* Total de impuestos de los gastos seleccionados */}
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-100/30 rounded-md">
                                      <span className="text-xs text-muted-foreground">IVA soportado:</span>
                                      <span className="font-semibold">
                                        {new Intl.NumberFormat('es-ES', {
                                          style: 'currency',
                                          currency: 'EUR'
                                        }).format(
                                          paginatedExpenses
                                            .filter(expense => selectedExpenses.includes(expense.id))
                                            .reduce((sum, expense) => sum + (expense.impuestos || 0), 0)
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm">
                                          <Package className="mr-2 h-4 w-4" />
                                          Categoría
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        {expenseCategories.filter(cat => cat !== 'all').map(category => (
                                          <DropdownMenuItem
                                            key={category}
                                            onClick={() => handleBulkCategoryChange(category)}
                                          >
                                            {category}
                                          </DropdownMenuItem>
                                        ))}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                    <Button variant="outline" size="sm" onClick={handleBulkChangeTax}>
                                      <Percent className="mr-2 h-4 w-4" />
                                      Cambiar % IVA
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm">
                                          <Download className="mr-2 h-4 w-4" />
                                          Descargar
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => handleBulkDownload('excel')}>
                                          <FileSpreadsheet className="mr-2 h-4 w-4" />
                                          Excel (.xlsx)
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleBulkDownload('csv')}>
                                          <FileText className="mr-2 h-4 w-4" />
                                          CSV (.csv)
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleBulkDownload('pdf')}>
                                          <FileText className="mr-2 h-4 w-4" />
                                          PDF (.pdf)
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                    <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Eliminar
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12">
                                      <Checkbox
                                        checked={selectedExpenses.length > 0 && selectedExpenses.length === paginatedExpenses.length}
                                        onCheckedChange={toggleSelectAll}
                                        className="ml-2"
                                      />
                                    </TableHead>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Proveedor</TableHead>
                                    <TableHead>Categoría</TableHead>
                                    <TableHead className="hidden md:table-cell">Descripción</TableHead>
                                    <TableHead className="hidden lg:table-cell">Método de Pago</TableHead>
                                    <TableHead className="text-right">Importe</TableHead>
                                    <TableHead className="text-right hidden md:table-cell">IVA</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedExpenses.length > 0 ? (
                                    paginatedExpenses.map(expense => (
                                        <TableRow
                                          key={expense.id}
                                          className={cn(selectedExpenses.includes(expense.id) && "bg-muted/50")}
                                        >
                                            <TableCell className="w-12">
                                              <Checkbox
                                                checked={selectedExpenses.includes(expense.id)}
                                                onCheckedChange={() => toggleExpenseSelection(expense.id)}
                                                className="ml-2"
                                              />
                                            </TableCell>
                                            <TableCell>{format(expense.fecha, "dd MMM yyyy", { locale: es })}</TableCell>
                                            <TableCell className="font-medium">{expense.proveedor}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={cn('text-xs', getCategoryBadgeClass(expense.categoria))}>
                                                    {expense.categoria}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-muted-foreground truncate max-w-xs">{expense.descripcion}</TableCell>
                                            <TableCell className="hidden lg:table-cell text-muted-foreground">{expense.metodoPago}</TableCell>
                                            <TableCell className="text-right font-semibold">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(expense.importe)}</TableCell>
                                            <TableCell className="text-right font-semibold hidden md:table-cell">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(expense.impuestos || 0)}</TableCell>
                                            <TableCell className="text-right">
                                                 <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleOpenEditModal(expense)}>
                                                            <Pencil className="mr-2 h-4 w-4" />
                                                            Editar
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => setExpenseToDelete(expense)} className="text-destructive focus:text-destructive">
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Eliminar
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-24 text-center">
                                            No se encontraron gastos.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                        </>
                    )}
                </CardContent>
                <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>Resultados por página:</span>
                        <Select value={String(itemsPerPage)} onValueChange={handleItemsPerPageChange}>
                        <SelectTrigger className="w-20 h-8">
                            <SelectValue placeholder={itemsPerPage} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="10">10</SelectItem>
                            <SelectItem value="20">20</SelectItem>
                            <SelectItem value="50">50</SelectItem>
                            <SelectItem value="100">100</SelectItem>
                            <SelectItem value="200">200</SelectItem>
                            <SelectItem value="500">500</SelectItem>
                        </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                        <span>Página {currentPage} de {totalPages > 0 ? totalPages : 1}</span>
                        <div className="flex items-center gap-2">
                        <Button
                            variant="outline" size="icon" className="h-8 w-8"
                            onClick={() => setCurrentPage(p => p - 1)}
                            disabled={currentPage === 1}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline" size="icon" className="h-8 w-8"
                            onClick={() => setCurrentPage(p => p + 1)}
                            disabled={currentPage === totalPages || totalPages === 0}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        </div>
                    </div>
                </CardFooter>
            </Card>
        </div>
        </>
    );
}
