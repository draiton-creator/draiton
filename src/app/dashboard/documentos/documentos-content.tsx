

'use client';

import { useState, useMemo, useEffect, useContext, useCallback } from 'react';
import type { DateRange } from "react-day-picker"
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { FileUp, FilePlus, MoreHorizontal, Calendar as CalendarIcon, FilterX, ChevronLeft, ChevronRight, Loader2, Trash2, Pencil, Eye, Download, Mail, Package, Archive, FileSpreadsheet, FileText } from 'lucide-react';
import { ImportInvoiceModal } from './import-invoice-modal';
import { CreateDocumentModal } from './create-document-modal';
import { EditDocumentModal } from './edit-document-modal';
import { ViewDocumentModal } from './view-document-modal';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { collection, onSnapshot, query, where, Timestamp, deleteDoc, doc, orderBy, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { ExtractInvoiceDataOutput } from '@/ai/flows/extract-invoice-data';
import { AuthContext } from '@/context/auth-context';
import type { Document, DocumentType, DocumentStatus } from './page';
import type { Contact } from '../contactos/page';

const getBadgeClass = (estado: string) => {
  switch (estado?.toLowerCase()) {
    case 'pagado':
    case 'aceptado':
    case 'aplicado':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pendiente':
    case 'enviado':
    case 'emitido':
    case 'activo':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'vencido':
    case 'rechazado':
    case 'impagada':
      return 'bg-red-100 text-red-800 border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const estadosUnicos: DocumentStatus[] = ['Pagado', 'Pendiente', 'Vencido', 'Enviado', 'Aceptado', 'Rechazado', 'Emitido', 'Aplicado', 'Borrador', 'Activo', 'Pausado', 'Impagada'];

export function DocumentosContent() {
  const { user, isFree } = useContext(AuthContext);
  const DOCUMENT_LIMIT_FREE_PLAN = 5;

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [docToEdit, setDocToEdit] = useState<Document | null>(null);
  const [docToView, setDocToView] = useState<Document | null>(null);
  const [docToDelete, setDocToDelete] = useState<Document | null>(null);
  const [creationOrigin, setCreationOrigin] = useState<'created' | 'imported'>('created');

  const [initialDataForForm, setInitialDataForForm] = useState<ExtractInvoiceDataOutput | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<DocumentType>('factura');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Filter states
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('all');

  // Pagination states
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Estados para selección múltiple
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  const { monthlyDocumentsCreated, hasReachedFreeLimit } = useMemo(() => {
    if (!isFree) {
      return { monthlyDocumentsCreated: 0, hasReachedFreeLimit: false };
    }
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const count = documents.filter(doc => {
      const docDate = new Date(doc.fechaEmision);
      return (
        doc.origin === 'created' &&
        docDate.getMonth() === currentMonth &&
        docDate.getFullYear() === currentYear
      );
    }).length;

    return {
      monthlyDocumentsCreated: count,
      hasReachedFreeLimit: count >= DOCUMENT_LIMIT_FREE_PLAN,
    };
  }, [documents, isFree]);

  useEffect(() => {
    if (!db || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const q = query(
      collection(db, "invoices"),
      where('ownerId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docsList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          fechaEmision: data.fechaEmision instanceof Timestamp ? data.fechaEmision.toDate() : new Date(),
          fechaVto: data.fechaVto instanceof Timestamp ? data.fechaVto.toDate() : null,
        } as Document;
      });
      // Sort documents by emission date after fetching
      docsList.sort((a, b) => b.fechaEmision.getTime() - a.fechaEmision.getTime());
      setDocuments(docsList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching documents:", error);
      toast({ variant: 'destructive', title: 'Error de Permisos', description: 'No se pudieron cargar los documentos. Revisa tus reglas de seguridad de Firestore.' });
      setLoading(false);
    });

    const contactsQuery = query(collection(db, 'contacts'), where('ownerId', '==', user.uid));
    const unsubscribeContacts = onSnapshot(contactsQuery, (snapshot) => {
      const contactsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contact));
      setContacts(contactsList);
    });

    return () => {
      unsubscribe();
      unsubscribeContacts();
    }
  }, [toast, user]);

  const handleCreateNew = (origin: 'created' | 'imported', initialData?: ExtractInvoiceDataOutput) => {
    setCreationOrigin(origin);
    setInitialDataForForm(initialData);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    setInitialDataForForm(undefined);
  };

  const handleDataExtracted = (data: ExtractInvoiceDataOutput) => {
    setIsImportModalOpen(false);
    handleCreateNew('imported', data);
  };

  const documentosFiltrados = useMemo(() => {
    return documents.filter(doc => {
      const byTab = doc.tipo === activeTab;
      const fechaDoc = new Date(doc.fechaEmision);
      const enRangoFecha = !dateRange || (
        (!dateRange.from || fechaDoc >= dateRange.from) &&
        (!dateRange.to || fechaDoc <= new Date(new Date(dateRange.to).setHours(23, 59, 59, 999)))
      );
      const porCliente = !filtroCliente || doc.cliente.toLowerCase().includes(filtroCliente.toLowerCase());
      const porEstado = filtroEstado === 'all' || doc.estado === filtroEstado;

      return byTab && enRangoFecha && porCliente && porEstado;
    });
  }, [documents, activeTab, dateRange, filtroCliente, filtroEstado]);

  const totalPages = Math.ceil(documentosFiltrados.length / itemsPerPage);

  const paginatedDocs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return documentosFiltrados.slice(startIndex, endIndex);
  }, [documentosFiltrados, currentPage, itemsPerPage]);

  const resetFilters = () => {
    setDateRange(undefined);
    setFiltroCliente('');
    setFiltroEstado('all');
    setCurrentPage(1);
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value as DocumentType);
    resetFilters();
  }

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(Number(value));
    setCurrentPage(1);
  };

  const handleDelete = async () => {
    if (!docToDelete) return;

    try {
      await deleteDoc(doc(db, "invoices", docToDelete.id));
      toast({
        title: 'Documento Eliminado',
        description: `El documento ${docToDelete.numero} ha sido eliminado.`,
      });
    } catch (error) {
      console.error("FALLO AL ELIMINAR DE FIREBASE:", error);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: 'No se pudo eliminar el documento. Revisa la consola y los permisos.',
      });
    } finally {
      setDocToDelete(null);
    }
  };

  const handleDownload = (doc: Document) => {
    setDocToView(doc);
  }

  const handleCloseViewModal = () => {
    setDocToView(null);
  }

  // Funciones para manejar la selección múltiple
  const toggleDocumentSelection = (docId: string) => {
    setSelectedDocuments(prev => {
      if (prev.includes(docId)) {
        return prev.filter(id => id !== docId);
      } else {
        return [...prev, docId];
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedDocuments.length === paginatedDocs.length) {
      // Deseleccionar todos
      setSelectedDocuments([]);
    } else {
      // Seleccionar todos los visibles en la página actual
      setSelectedDocuments(paginatedDocs.map(doc => doc.id));
    }
  };

  const handleSelectAllInCurrentView = () => {
    setSelectedDocuments(paginatedDocs.map(doc => doc.id));
  };

  const exitSelectionMode = () => {
    setSelectedDocuments([]);
    setIsSelectionMode(false);
  };

  // Acción para eliminar múltiples documentos
  const handleBulkDelete = async () => {
    if (selectedDocuments.length === 0) return;

    try {
      // Eliminar múltiples documentos
      for (const docId of selectedDocuments) {
        await deleteDoc(doc(db, "invoices", docId));
      }

      toast({
        title: 'Documentos Eliminados',
        description: `${selectedDocuments.length} documentos han sido eliminados.`,
      });

      // Limpiar selección
      setSelectedDocuments([]);
      setIsSelectionMode(false);
    } catch (error) {
      console.error("FALLO AL ELIMINAR MÚLTIPLES DOCUMENTOS:", error);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: 'No se pudieron eliminar algunos documentos. Revisa la consola y los permisos.',
      });
    }
  };

  // Acción para cambiar estado de múltiples documentos
  const handleBulkStatusChange = async (newStatus: DocumentStatus) => {
    if (selectedDocuments.length === 0) return;

    try {
      // Actualizar múltiples documentos
      for (const docId of selectedDocuments) {
        const docRef = doc(db, "invoices", docId);
        await updateDoc(docRef, { estado: newStatus });
      }

      toast({
        title: 'Estados Actualizados',
        description: `Los estados de ${selectedDocuments.length} documentos han sido actualizados a "${newStatus}".`,
      });

      // Limpiar selección
      setSelectedDocuments([]);
      setIsSelectionMode(false);
    } catch (error) {
      console.error("FALLO AL ACTUALIZAR ESTADOS:", error);
      toast({
        variant: 'destructive',
        title: 'Error al actualizar',
        description: 'No se pudieron actualizar algunos estados. Revisa la consola y los permisos.',
      });
    }
  };

  // Acción para descargar múltiples documentos
  const formatDateForExport = (date?: Date | null) => {
    if (!date) return '';
    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toISOString().split('T')[0];
  };

  const escapeCsvValue = (value: string | number | null | undefined) => {
    const stringValue = String(value ?? '');
    return `"${stringValue.replace(/"/g, '""')}"`;
  };

  const getSelectedDocumentsData = () => paginatedDocs.filter(doc => selectedDocuments.includes(doc.id));

  const buildDocumentsCsvContent = (docs: Document[]) => {
    const headers = ['Número', 'Tipo', 'Cliente', 'CIF/NIF', 'Fecha Emisión', 'Fecha Vencimiento', 'Subtotal', 'IVA', 'IRPF', 'Total', 'Estado', 'Moneda'];
    return [
      headers.join(','),
      ...docs.map(doc => [
        escapeCsvValue(doc.numero),
        escapeCsvValue(doc.tipo),
        escapeCsvValue(doc.cliente),
        escapeCsvValue(doc.clienteCif),
        escapeCsvValue(formatDateForExport(doc.fechaEmision)),
        escapeCsvValue(formatDateForExport(doc.fechaVto)),
        doc.subtotal || 0,
        doc.impuestos || 0,
        doc.retencionIrpf || 0,
        doc.importe || 0,
        escapeCsvValue(doc.estado),
        escapeCsvValue(doc.moneda || 'EUR'),
      ].join(','))
    ].join('\n');
  };

  const downloadDocumentsAsCsv = (docs: Document[]) => {
    const csvContent = buildDocumentsCsvContent(docs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `documentos_seleccionados_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({ title: 'Exportación completada', description: `Se han exportado ${docs.length} documentos en formato CSV.` });
  };

  const downloadDocumentsAsExcel = (docs: Document[]) => {
    const csvContent = buildDocumentsCsvContent(docs);
    const blob = new Blob(['\ufeff', csvContent], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `documentos_seleccionados_${new Date().toISOString().slice(0, 10)}.xlsx`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({ title: 'Exportación completada', description: `Se han exportado ${docs.length} documentos en formato Excel.` });
  };

  const downloadDocumentsAsPdf = async (docs: Document[]) => {
    const jsPDF = (await import('jspdf')).default;
    const autoTable = (await import('jspdf-autotable')).default;
    const pdf = new jsPDF();
    pdf.setFontSize(18);
    pdf.text(`Reporte de Documentos - ${new Date().toLocaleDateString()}`, 14, 20);
    const tableColumn = ['Número', 'Tipo', 'Cliente', 'Fecha', 'Subtotal', 'IVA', 'IRPF', 'Total', 'Estado'];
    const tableRows = docs.map(doc => [doc.numero, doc.tipo, doc.cliente, formatDateForExport(doc.fechaEmision), `${(doc.subtotal || 0).toFixed(2)} €`, `${(doc.impuestos || 0).toFixed(2)} €`, `${(doc.retencionIrpf || 0).toFixed(2)} €`, `${(doc.importe || 0).toFixed(2)} €`, doc.estado]);
    (autoTable as any)(pdf, { head: [tableColumn], body: tableRows, startY: 30 });
    pdf.save(`documentos_seleccionados_${new Date().toISOString().slice(0, 10)}.pdf`);
    toast({ title: 'Exportación completada', description: `Se han exportado ${docs.length} documentos en formato PDF.` });
  };

  const handleBulkDownload = (format: 'excel' | 'csv' | 'pdf') => {
    if (selectedDocuments.length === 0) return;
    const selectedDocumentsData = getSelectedDocumentsData();
    switch (format) {
      case 'excel': downloadDocumentsAsExcel(selectedDocumentsData); break;
      case 'csv': downloadDocumentsAsCsv(selectedDocumentsData); break;
      case 'pdf': downloadDocumentsAsPdf(selectedDocumentsData); break;
      default: toast({ variant: 'destructive', title: 'Formato no soportado', description: 'El formato seleccionado no es compatible.' });
    }
    setSelectedDocuments([]);
    setIsSelectionMode(false);
  };
  const renderContent = () => {
    if (loading) {
      return (
        <CardContent>
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      )
    }

    if (paginatedDocs.length === 0 && (filtroCliente || filtroEstado !== 'all' || dateRange)) {
      return (
        <CardContent>
          <div className="text-center text-muted-foreground py-12">
            No hay documentos para mostrar con los filtros aplicados.
          </div>
        </CardContent>
      );
    }
    if (documentosFiltrados.length === 0) {
      return (
        <CardContent>
          <div className="text-center text-muted-foreground py-12">
            Aún no has creado ningún documento de este tipo.
          </div>
        </CardContent>
      );
    }

    return (
      <>
        {/* Panel de acciones múltiples - visible cuando hay selecciones */}
        {selectedDocuments.length > 0 && (
          <Card className="mb-4 border-0 bg-secondary/30">
            <CardContent className="py-3 px-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {selectedDocuments.length} {selectedDocuments.length === 1 ? 'documento' : 'documentos'} seleccionados
                </span>
                <Button variant="ghost" size="sm" onClick={exitSelectionMode}>
                  Cancelar
                </Button>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-md">
                  <span className="text-xs text-muted-foreground">Importe total:</span>
                  <span className="font-semibold">
                    {new Intl.NumberFormat('es-ES', {
                      style: 'currency',
                      currency: 'EUR'
                    }).format(
                      paginatedDocs
                        .filter(doc => selectedDocuments.includes(doc.id))
                        .reduce((sum, doc) => sum + doc.importe, 0)
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-100/30 rounded-md">
                  <span className="text-xs text-muted-foreground">IVA devengado:</span>
                  <span className="font-semibold">
                    {new Intl.NumberFormat('es-ES', {
                      style: 'currency',
                      currency: 'EUR'
                    }).format(
                      paginatedDocs
                        .filter(doc => selectedDocuments.includes(doc.id))
                        .reduce((sum, doc) => sum + doc.impuestos, 0)
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Archive className="mr-2 h-4 w-4" />
                      Cambiar estado
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleBulkStatusChange('Pagado')}>
                      Marcar como Pagado
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkStatusChange('Pendiente')}>
                      Marcar como Pendiente
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkStatusChange('Enviado')}>
                      Marcar como Enviado
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleBulkStatusChange('Borrador')}>
                      Marcar como Borrador
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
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
                <Button variant="outline" size="sm" onClick={() => setIsSelectionMode(true)}>
                  <Mail className="mr-2 h-4 w-4" />
                  Enviar
                </Button>
                <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedDocuments.length > 0 && selectedDocuments.length === paginatedDocs.length}
                    onCheckedChange={toggleSelectAll}
                    className="ml-2"
                  />
                </TableHead>
                <TableHead className="hidden sm:table-cell">Nº</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Importe</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead className="text-center">Verifactu</TableHead>
                <TableHead className="hidden md:table-cell">Fecha Emisión</TableHead>
                <TableHead className="hidden lg:table-cell">Fecha Vto.</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedDocs.map((doc) => (
                <TableRow
                  key={doc.id}
                  className={cn(selectedDocuments.includes(doc.id) && "bg-muted/50")}
                >
                  <TableCell className="w-12">
                    <Checkbox
                      checked={selectedDocuments.includes(doc.id)}
                      onCheckedChange={() => toggleDocumentSelection(doc.id)}
                      className="ml-2"
                    />
                  </TableCell>
                  <TableCell className="font-medium hidden sm:table-cell">{doc.numero}</TableCell>
                  <TableCell>{doc.cliente}</TableCell>
                  <TableCell className="text-right">
                    {new Intl.NumberFormat('es-ES', { style: 'currency', currency: doc.moneda || 'EUR' }).format(doc.importe)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={cn('font-normal', getBadgeClass(doc.estado))}>
                      {doc.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {doc.verifactuStatus ? (
                      <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200 font-normal">
                        Sí
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200 font-normal">
                        No
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{format(new Date(doc.fechaEmision), "dd MMM yyyy", { locale: es })}</TableCell>
                  <TableCell className="hidden lg:table-cell">{doc.fechaVto ? format(new Date(doc.fechaVto), "dd MMM yyyy", { locale: es }) : '-'}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Abrir menú</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDocToView(doc)}>
                          <Eye className="mr-2 h-4 w-4" />
                          Ver
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDocToEdit(doc)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDownload(doc)}>
                          <Download className="mr-2 h-4 w-4" />
                          Descargar
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDocToDelete(doc)}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
      </>
    );
  };

  return (
    <>
      <ImportInvoiceModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onDataExtracted={handleDataExtracted}
      />
      {isCreateModalOpen && (
        <CreateDocumentModal
          isOpen={isCreateModalOpen}
          onClose={handleCloseCreateModal}
          documentType={activeTab}
          initialData={initialDataForForm}
          documents={documents}
          contacts={contacts}
          origin={creationOrigin}
        />
      )}
      {docToEdit && (
        <EditDocumentModal
          isOpen={!!docToEdit}
          onClose={() => setDocToEdit(null)}
          document={docToEdit}
          contacts={contacts}
        />
      )}
      {docToView && (
        <ViewDocumentModal
          isOpen={!!docToView}
          onClose={handleCloseViewModal}
          document={docToView}
        />
      )}

      <AlertDialog open={!!docToDelete} onOpenChange={(open) => !open && setDocToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro de que quieres eliminar este documento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción es irreversible. El documento <strong>{docToDelete?.numero}</strong> será eliminado permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDocToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Gestionar Documentos</h1>
            <p className="text-muted-foreground">
              Crea y haz seguimiento de tus facturas, presupuestos y notas de crédito.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsImportModalOpen(true)}>
              <FileUp className="mr-2 h-4 w-4" />
              Importar Factura
            </Button>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div style={{ display: 'inline-block' }}>
                    <Button onClick={() => handleCreateNew('created')} disabled={hasReachedFreeLimit}>
                      <FilePlus className="mr-2 h-4 w-4" />
                      Crear Nuevo Documento
                    </Button>
                  </div>
                </TooltipTrigger>
                {hasReachedFreeLimit && (
                  <TooltipContent>
                    <p>Has alcanzado el límite de {DOCUMENT_LIMIT_FREE_PLAN} documentos creados este mes.</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="factura">Facturas</TabsTrigger>
            <TabsTrigger value="presupuesto">Presupuestos</TabsTrigger>
            <TabsTrigger value="nota-credito">Notas de Crédito</TabsTrigger>
          </TabsList>

          <Card className="mt-4">
            <CardHeader>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button id="date" variant={"outline"} className={cn("justify-start text-left font-normal", !dateRange && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? (dateRange.to ? (<>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>) : (format(dateRange.from, "LLL dd, y"))) : (<span>Selecciona un rango</span>)}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange} onSelect={setDateRange} numberOfMonths={2} locale={es} />
                  </PopoverContent>
                </Popover>
                <Input placeholder="Buscar por cliente..." value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)} />
                <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                  <SelectTrigger><SelectValue placeholder="Estado" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los estados</SelectItem>
                    {estadosUnicos.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={resetFilters}><FilterX className="mr-2 h-4 w-4" />Limpiar Filtros</Button>
              </div>
            </CardHeader>
            {renderContent()}
          </Card>
        </Tabs>
      </div>
    </>
  );
}
