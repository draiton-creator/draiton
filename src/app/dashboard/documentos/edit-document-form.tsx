'use client';

import { useState, useEffect, useMemo, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, PlusCircle, Trash2, Pencil, Loader2, ChevronDown, FileText, Landmark, ShieldCheck, AlertTriangle, Signature } from 'lucide-react';
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { type DocumentType, type DocumentStatus, type Document, type LineItem as DocLineItem } from './page';
import { useToast } from '@/hooks/use-toast';
import { isEqual, transform, isObject } from 'lodash';
import { updateDocumentAction } from '@/lib/firebase/document-actions';
import { AuthContext } from '@/context/auth-context';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Checkbox } from '@/components/ui/checkbox';
import { provincias } from '@/lib/provincias';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toSafeNumber, safeToFixed, safeMultiply } from '@/lib/number-utils';
import { normalizeString, calculateSimilarity } from '@/lib/string-utils';
import { DuplicateContactModal } from './duplicate-contact-modal';
import type { Contact } from '../contactos/page';

/**
 * Deep diff between two objects, returns object with changed values.
 * @param  {Object} base   Object to compare against.
 * @param  {Object} object Object to compare.
 * @return {Object}        Return a new object who represent the diff.
 */
function difference(base: object, object: object): object {
  return transform(object, (result: any, value: any, key: any) => {
    if (!isEqual(value, (base as any)[key])) {
      result[key] = isObject(value) && isObject((base as any)[key]) ? difference(value, (base as any)[key]) : value;
    }
  });
}

type LineItem = DocLineItem & { id: number };

interface EditDocumentFormProps {
  document: Document;
  onClose: () => void;
  contacts: Contact[];
}

const getDocumentTypeLabel = (type: DocumentType) => {
  switch (type) {
    case 'factura': return 'Factura';
    case 'presupuesto': return 'Presupuesto';
    case 'nota-credito': return 'Nota de Crédito';
    case 'recurrente': return 'Factura Recurrente';
  }
}

const units = ['cantidad', 'horas', 'día', 'mes', 'kg', 'minuto', 'palabra', 'paquete', 'tonelada', 'metro', 'm2', 'm3', 'noche', 'km', 'semana', 'litro'];
const irpfRateOptions = [15, 7];

export function EditDocumentForm({ document, onClose, contacts }: EditDocumentFormProps) {
  const { user } = useContext(AuthContext);
  const [docType, setDocType] = useState(document.tipo);
  const [docNumber, setDocNumber] = useState(document.numero);
  const [emissionDate, setEmissionDate] = useState<Date | undefined>(document.fechaEmision);
  const [dueDate, setDueDate] = useState<Date | undefined>(document.fechaVto || undefined);
  const [lineItems, setLineItems] = useState<LineItem[]>(document.lineas.map((line, index) => ({
    id: index,
    unit: line.unit || 'cantidad',
    description: line.description || '',
    quantity: toSafeNumber(line.quantity, 1),
    unitPrice: toSafeNumber(line.unitPrice, 0),
    total: toSafeNumber(line.total, safeMultiply(line.quantity, line.unitPrice))
  })));
  const [taxRate, setTaxRate] = useState(() => {
    const safeSubtotal = toSafeNumber(document.subtotal);
    const safeImpuestos = toSafeNumber(document.impuestos);
    return safeSubtotal !== 0 ? (safeImpuestos / safeSubtotal) * 100 : 21;
  });
  const [applyIrpf, setApplyIrpf] = useState(() => toSafeNumber(document.retencionIrpf) > 0);
  const [irpfRate, setIrpfRate] = useState(() => toSafeNumber(document.irpfRate, 15));
  const [status, setStatus] = useState<DocumentStatus>(document.estado);
  const [clientName, setClientName] = useState(document.cliente);
  const [clientCif, setClientCif] = useState(document.clienteCif || '');
  const [clientAddress, setClientAddress] = useState(document.clienteDireccion || {});
  const [clientEmail, setClientEmail] = useState(document.clienteEmail || '');
  const [showClientEmail, setShowClientEmail] = useState(document.showClientEmail || false);
  const [clientPhone, setClientPhone] = useState(document.clienteTelefono || '');
  const [showClientPhone, setShowClientPhone] = useState(document.showClientPhone || false);
  const [emisorEmail, setEmisorEmail] = useState(document.emisorEmail || user?.email || '');
  const [showEmisorEmail, setShowEmisorEmail] = useState(document.showEmisorEmail ?? true);
  const [emisorPhone, setEmisorPhone] = useState(document.emisorTelefono || user?.company?.phone || '');
  const [showEmisorPhone, setShowEmisorPhone] = useState(document.showEmisorPhone ?? true);
  const [terminos, setTerminos] = useState(document.terminos ?? '');
  const [saveTerminos, setSaveTerminos] = useState(false);
  const [iban, setIban] = useState(document.iban || '');
  const [saveIban, setSaveIban] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const isAlreadyVerifactu = !!document.verifactuStatus;
  const [isVerifactu, setIsVerifactu] = useState(isAlreadyVerifactu);

  // A document is only locked if it's a CONFIRMED VeriFactu invoice.
  // This allows editing of standard invoices and also potentially re-submitting failed VeriFactu ones in the future.
  const isReadOnly = isAlreadyVerifactu && document.verifactuStatus !== 'pending' && document.verifactuStatus !== 'error';
  const [showVerifactuAlert, setShowVerifactuAlert] = useState(false);

  const [showVerifactuSubmitConfirm, setShowVerifactuSubmitConfirm] = useState(false);

  // Estado para detección de duplicados de contactos
  const [showDuplicateContactModal, setShowDuplicateContactModal] = useState(false);
  const [potentialDuplicateContact, setPotentialDuplicateContact] = useState<Contact | null>(null);
  const [submitMode, setSubmitMode] = useState<'create' | 'update'>('create');



  const companyData = user?.company;

  useEffect(() => {
    if (!iban && companyData?.iban) {
      setIban(companyData.iban);
    }
    if (terminos === '' && companyData?.terminos) {
      setTerminos(companyData.terminos);
    }
  }, [iban, terminos, companyData]);


  const handleAddLine = () => {
    const newLine: LineItem = {
      id: typeof window !== 'undefined' ? Date.now() : Math.floor(Math.random() * 1000000),
      description: '',
      quantity: 1,
      unitPrice: 0,
      total: 0,
      unit: 'cantidad'
    };
    setLineItems([...lineItems, newLine]);
  };

  const handleRemoveLine = (id: number) => {
    setLineItems(lineItems.filter((item) => item.id !== id));
  };

  const handleLineItemChange = (id: number, field: keyof Omit<LineItem, 'id' | 'total'>, value: string | number) => {
    const updatedItems = lineItems.map((item) => {
      if (item.id === id) {
        const newItem = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unitPrice') {
          const quantity = field === 'quantity' ? toSafeNumber(Number(value)) : toSafeNumber(newItem.quantity);
          const unitPrice = field === 'unitPrice' ? toSafeNumber(Number(value)) : toSafeNumber(newItem.unitPrice);
          newItem.total = safeMultiply(quantity, unitPrice);
        }
        return newItem;
      }
      return item;
    });
    setLineItems(updatedItems);
  };

  const { subtotal, taxAmount, irpfAmount, total } = useMemo(() => {
    const validSubtotal = lineItems.reduce((acc, item) => {
      return acc + toSafeNumber(item.total);
    }, 0);

    const validTaxRate = toSafeNumber(taxRate);
    const taxAmountValue = validTaxRate === 0 ? 0 : (validSubtotal * validTaxRate) / 100;

    const validIrpfRate = toSafeNumber(irpfRate);
    const irpfAmount = applyIrpf ? validSubtotal * (validIrpfRate / 100) : 0;
    const validTotal = validSubtotal + taxAmountValue - irpfAmount;

    return {
      subtotal: validSubtotal,
      taxAmount: taxAmountValue,
      irpfAmount,
      total: validTotal
    };
  }, [lineItems, taxRate, applyIrpf, irpfRate]);

  const handleVerifactuToggle = (checked: boolean) => {
    if (checked) {
      setShowVerifactuAlert(true);
    } else {
      setIsVerifactu(false);
    }
  };

  const confirmVerifactu = () => {
    setIsVerifactu(true);
    setShowVerifactuAlert(false);
  };

  const cancelVerifactu = () => {
    setIsVerifactu(false);
    setShowVerifactuAlert(false);
  };


  const handleSubmit = async (event?: React.FormEvent, forceSubmit = false) => {
    event?.preventDefault();
    setIsLoading(true);

    if (!user) {
      toast({ variant: 'destructive', title: 'No estás autenticado' });
      setIsLoading(false);
      return;
    }

    // DUPLICATE CONTACT CHECK
    if (!forceSubmit && !isVerifactu && clientName.trim().toLowerCase() !== document.cliente.trim().toLowerCase()) {
      const exactMatch = contacts.find(c => c.name.toLowerCase() === clientName.toLowerCase());

      if (!exactMatch) {
        const potentialMatch = contacts.find(c => {
          const sim = calculateSimilarity(c.name, clientName);
          return sim > 0.8;
        });

        if (potentialMatch) {
          setPotentialDuplicateContact(potentialMatch);
          setShowDuplicateContactModal(true);
          setIsLoading(false);
          return;
        }
      }
    }

    // Always allow updating user preferences if checked, regardless of form state
    if (saveIban && iban !== companyData?.iban) {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { 'company.iban': iban });
      toast({ title: 'IBAN predeterminado actualizado.' });
    }
    if (saveTerminos && terminos !== companyData?.terminos) {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { 'company.terminos': terminos });
      toast({ title: 'Términos predeterminados actualizados.' });
    }

    // Update Contact Logic (if user chose 'Update Existing')
    if (submitMode === 'update' && potentialDuplicateContact) {
      try {
        const contactRef = doc(db, 'contacts', potentialDuplicateContact.id);
        await updateDoc(contactRef, {
          name: clientName,
          cif: clientCif,
          address: clientAddress,
          email: clientEmail,
          phone: clientPhone,
        });
        toast({
          title: 'Contacto Actualizado',
          description: `Se han actualizado los datos del contacto.`
        });
      } catch (error) {
        console.error("Error updating contact:", error);
        toast({ variant: 'destructive', title: 'Error al actualizar contacto' });
      }
    }

    // For VeriFactu documents, only the status can be changed.
    if (isReadOnly) {
      if (document.estado !== status) {
        const result = await updateDocumentAction(document.id, { estado: status });
        if (result.success) {
          toast({ title: 'Estado Actualizado', description: `El estado del documento se ha actualizado a ${status}.` });
          onClose();
        } else {
          toast({ variant: 'destructive', title: 'Error al actualizar', description: result.error });
        }
      } else {
        // No changes to save
        onClose();
      }
      setIsLoading(false);
      return;
    }

    // For standard documents, calculate what has changed.
    const currentFormData = {
      numero: docNumber,
      tipo: docType,
      cliente: clientName,
      clienteCif: clientCif,
      clienteDireccion: clientAddress,
      clienteEmail: clientEmail,
      showClientEmail: showClientEmail,
      clienteTelefono: clientPhone,
      showClientPhone: showClientPhone,
      emisorEmail: emisorEmail,
      showEmisorEmail: showEmisorEmail,
      emisorTelefono: emisorPhone,
      showEmisorPhone: showEmisorPhone,
      fechaEmision: emissionDate!,
      fechaVto: dueDate || null,
      lineas: lineItems.map(({ id, ...rest }) => rest),
      subtotal,
      impuestos: taxAmount,
      retencionIrpf: applyIrpf ? irpfAmount : 0,
      irpfRate: applyIrpf ? irpfRate : null,
      importe: total,
      estado: status,
      moneda: 'EUR',
      terminos: terminos,
      iban: iban,
    };

    // We create a 'comparable' version of the original document to match the format of the form data
    const originalComparable = {
      ...document,
      lineas: document.lineas.map(({ id, ...rest }: any) => rest)
    }

    // Check if lineas have changed by comparing lengths or content
    const lineasChanged = JSON.stringify(originalComparable.lineas) !== JSON.stringify(currentFormData.lineas);

    // Calculate differences for non-lineas fields
    const changedData = difference(originalComparable, currentFormData);

    // If lineas have changed, include them in the update
    if (lineasChanged) {
      (changedData as any).lineas = currentFormData.lineas;
      (changedData as any).subtotal = currentFormData.subtotal;
      (changedData as any).impuestos = currentFormData.impuestos;
      (changedData as any).importe = currentFormData.importe;
    }

    if (Object.keys(changedData).length > 0) {
      const result = await updateDocumentAction(document.id, changedData);
      if (result.success) {
        toast({ title: 'Documento Actualizado', description: `El documento ${docNumber} se ha actualizado.` });
        onClose();
      } else {
        toast({ variant: 'destructive', title: 'Error al actualizar', description: result.error });
      }
    } else {
      toast({ title: 'Sin cambios', description: 'No se detectaron cambios para guardar.' });
      onClose();
    }

    setIsLoading(false);
  }


  return (
    <>
      <AlertDialog open={showVerifactuAlert} onOpenChange={setShowVerifactuAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="text-yellow-500" />
              Atención: Vas a activar Veri*factu
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 pt-2">
                <p>
                  Al activar la opción Veri*factu, esta factura se registrará fiscalmente y será enviada a la Agencia Tributaria. Este proceso es <strong>irreversible</strong> y la factura <strong>no podrá ser modificada ni eliminada</strong> una vez emitida.
                </p>
                <ul className="list-disc list-inside text-sm space-y-1">
                  <li>Te recomendamos crear un <strong>borrador</strong> o una factura normal para verificar los datos antes de la emisión definitiva.</li>
                  <li>Recuerda que la obligatoriedad de Veri*factu para todas las empresas comienza el <strong>1 de enero de 2027</strong>.</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelVerifactu}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmVerifactu}>
              Entendido, activar Veri*factu
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={showVerifactuSubmitConfirm} onOpenChange={setShowVerifactuSubmitConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Confirmación de Emisión Veri*factu
            </AlertDialogTitle>
            <AlertDialogDescription>
              Estás a punto de emitir una factura bajo el sistema Veri*factu. Esta acción es **irreversible**. La factura será enviada a la Agencia Tributaria y no podrá ser modificada ni eliminada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleSubmit()}>
              Entendido, emitir y firmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DuplicateContactModal
        isOpen={showDuplicateContactModal}
        onClose={() => {
          setShowDuplicateContactModal(false);
          setIsLoading(false);
        }}
        existingContact={potentialDuplicateContact}
        newContactName={clientName}
        onConfirmNew={() => {
          setShowDuplicateContactModal(false);
          setSubmitMode('create');
          handleSubmit(undefined, true);
        }}
        onConfirmUpdate={() => {
          setShowDuplicateContactModal(false);
          setSubmitMode('update');
          handleSubmit(undefined, true);
        }}
      />

      <form onSubmit={(e) => handleSubmit(e)} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <Select value={docType} onValueChange={(value) => setDocType(value as DocumentType)} disabled={isReadOnly}>
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar tipo de documento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="factura">Factura</SelectItem>
              <SelectItem value="presupuesto">Presupuesto</SelectItem>
              <SelectItem value="nota-credito">Nota de Crédito</SelectItem>
              <SelectItem value="recurrente">Factura Recurrente</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center justify-center gap-2">
            <Switch id="verifactu-switch" checked={isVerifactu} onCheckedChange={handleVerifactuToggle} disabled={isAlreadyVerifactu} />
            <Label htmlFor="verifactu-switch" className="flex items-center gap-1 font-medium">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Veri*factu
            </Label>
          </div>
          <Input value={docNumber} onChange={e => setDocNumber(e.target.value)} className="font-mono text-right" disabled={isReadOnly} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Detalles del Emisor</CardTitle>
              <Button asChild variant="ghost" size="icon" className="h-6 w-6">
                <Link href="/dashboard/configuracion?tab=empresa">
                  <Pencil className="h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <Label>Nombre Emisor</Label>
                <Input value={companyData?.name || 'Tu Empresa S.L.'} readOnly />
              </div>
              <div>
                <Label>CIF/NIF Emisor</Label>
                <Input value={companyData?.cif || 'Y12345672'} readOnly />
              </div>
              <div>
                <Label>Dirección Emisor</Label>
                <Textarea value={companyData?.address ? `${companyData.address.addressLine1}, ${companyData.address.city}, ${companyData.address.country}` : 'Tu Dirección, Ciudad, País'} readOnly />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={emisorEmail} onChange={e => setEmisorEmail(e.target.value)} disabled={isReadOnly} />
                  <div className="flex items-center space-x-2">
                    <Checkbox id="show-emisor-email" checked={showEmisorEmail} onCheckedChange={(checked) => setShowEmisorEmail(checked as boolean)} disabled={isReadOnly} />
                    <Label htmlFor="show-emisor-email" className="text-xs text-muted-foreground font-normal">Mostrar en PDF</Label>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input value={emisorPhone} onChange={e => setEmisorPhone(e.target.value)} disabled={isReadOnly} />
                  <div className="flex items-center space-x-2">
                    <Checkbox id="show-emisor-phone" checked={showEmisorPhone} onCheckedChange={(checked) => setShowEmisorPhone(checked as boolean)} disabled={isReadOnly} />
                    <Label htmlFor="show-emisor-phone" className="text-xs text-muted-foreground font-normal">Mostrar en PDF</Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Detalles del Cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <Label>Nombre Cliente</Label>
                <Input placeholder="Nombre del Cliente" value={clientName} onChange={e => setClientName(e.target.value)} disabled={isReadOnly} />
              </div>
              <div>
                <Label>CIF/NIF Cliente</Label>
                <Input placeholder="CIF/NIF del Cliente" value={clientCif} onChange={e => setClientCif(e.target.value)} disabled={isReadOnly} />
              </div>
              <div className="space-y-2">
                <Label>Dirección Cliente</Label>
                <div className="space-y-2 rounded-md border p-4">
                  <Input placeholder="Línea 1 de la dirección" value={clientAddress.addressLine1 || ''} onChange={e => setClientAddress(prev => ({ ...prev, addressLine1: e.target.value }))} disabled={isReadOnly} />
                  <Input placeholder="Línea 2 (Opcional)" value={clientAddress.addressLine2 || ''} onChange={e => setClientAddress(prev => ({ ...prev, addressLine2: e.target.value }))} disabled={isReadOnly} />
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Ciudad" value={clientAddress.city || ''} onChange={e => setClientAddress(prev => ({ ...prev, city: e.target.value }))} disabled={isReadOnly} />
                    <Input placeholder="Código Postal" value={clientAddress.postalCode || ''} onChange={e => setClientAddress(prev => ({ ...prev, postalCode: e.target.value }))} disabled={isReadOnly} />
                  </div>
                  <Select value={clientAddress.province || ''} onValueChange={value => setClientAddress(prev => ({ ...prev, province: value }))} disabled={isReadOnly}>
                    <SelectTrigger><SelectValue placeholder="Provincia" /></SelectTrigger>
                    <SelectContent>
                      {provincias.provincias.map(p => <SelectItem key={p.codigo} value={p.nombre}>{p.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input placeholder="País" value={clientAddress.country || 'España'} onChange={e => setClientAddress(prev => ({ ...prev, country: e.target.value }))} disabled={isReadOnly} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input placeholder="Email del cliente" value={clientEmail} onChange={e => setClientEmail(e.target.value)} disabled={isReadOnly} />
                  <div className="flex items-center space-x-2">
                    <Checkbox id="show-email" checked={showClientEmail} onCheckedChange={(checked) => setShowClientEmail(checked as boolean)} disabled={isReadOnly} />
                    <Label htmlFor="show-email" className="text-xs text-muted-foreground font-normal">Mostrar en PDF</Label>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input placeholder="Teléfono del cliente" value={clientPhone} onChange={e => setClientPhone(e.target.value)} disabled={isReadOnly} />
                  <div className="flex items-center space-x-2">
                    <Checkbox id="show-phone" checked={showClientPhone} onCheckedChange={(checked) => setShowClientPhone(checked as boolean)} disabled={isReadOnly} />
                    <Label htmlFor="show-phone" className="text-xs text-muted-foreground font-normal">Mostrar en PDF</Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Fecha Emisión</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !emissionDate && "text-muted-foreground")} disabled={isReadOnly}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {emissionDate ? format(emissionDate, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={emissionDate}
                  onSelect={isReadOnly ? undefined : setEmissionDate}
                  initialFocus
                  fromDate={new Date(2024, 9, 28)} // Fecha mínima permitida según Verifactu
                  toDate={new Date(2028, 11, 31)} // Fecha máxima: diciembre 2028
                  captionLayout="dropdown-buttons"
                  fromYear={2024}
                  toYear={2028}
                  locale={es}
                  // Añadir estilos personalizados para mejorar la presentación
                  classNames={{
                    months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                    month: "space-y-4",
                    caption: "flex justify-between items-center",
                    caption_label: "text-sm font-medium",
                    nav: "space-x-1 flex items-center",
                    nav_button: isReadOnly ? "h-7 w-7 bg-transparent p-0 opacity-30 cursor-not-allowed" : "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                    nav_button_previous: "",
                    nav_button_next: "",
                    table: "w-full border-collapse",
                    head_row: "flex",
                    head_cell: "w-9 font-normal text-[0.8rem]",
                    row: "flex w-full mt-2",
                    cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                    day: "relative h-9 w-9 p-0 text-sm",
                    day_range_end: "day-range-end",
                    day_selected: isReadOnly ? "bg-muted text-muted-foreground hover:bg-muted hover:text-muted-foreground" : "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                    day_today: isReadOnly ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground",
                    day_outside: isReadOnly ? "day-outside text-muted-foreground opacity-30" : "day-outside text-muted-foreground opacity-50",
                    day_disabled: isReadOnly ? "text-muted-foreground opacity-30" : "text-muted-foreground opacity-50",
                    day_range_middle: isReadOnly ? "aria-selected:bg-muted aria-selected:text-muted-foreground" : "aria-selected:bg-accent aria-selected:text-accent-foreground",
                    day_hidden: "invisible",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div>
            <Label>Fecha Vencimiento</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dueDate && "text-muted-foreground")} disabled={isReadOnly}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dueDate ? format(dueDate, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dueDate}
                  onSelect={isReadOnly ? undefined : setDueDate}
                  initialFocus
                  fromDate={new Date(2024, 9, 28)} // Fecha mínima permitida según Verifactu
                  toDate={new Date(2028, 11, 31)} // Fecha máxima: diciembre 2028
                  captionLayout="dropdown-buttons"
                  fromYear={2024}
                  toYear={2028}
                  locale={es}
                  // Añadir estilos personalizados para mejorar la presentación
                  classNames={{
                    months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                    month: "space-y-4",
                    caption: "flex justify-between items-center",
                    caption_label: "text-sm font-medium",
                    nav: "space-x-1 flex items-center",
                    nav_button: isReadOnly ? "h-7 w-7 bg-transparent p-0 opacity-30 cursor-not-allowed" : "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                    nav_button_previous: "",
                    nav_button_next: "",
                    table: "w-full border-collapse",
                    head_row: "flex",
                    head_cell: "w-9 font-normal text-[0.8rem]",
                    row: "flex w-full mt-2",
                    cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                    day: "relative h-9 w-9 p-0 text-sm",
                    day_range_end: "day-range-end",
                    day_selected: isReadOnly ? "bg-muted text-muted-foreground hover:bg-muted hover:text-muted-foreground" : "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                    day_today: isReadOnly ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground",
                    day_outside: isReadOnly ? "day-outside text-muted-foreground opacity-30" : "day-outside text-muted-foreground opacity-50",
                    day_disabled: isReadOnly ? "text-muted-foreground opacity-30" : "text-muted-foreground opacity-50",
                    day_range_middle: isReadOnly ? "aria-selected:bg-muted aria-selected:text-muted-foreground" : "aria-selected:bg-accent aria-selected:text-accent-foreground",
                    day_hidden: "invisible",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conceptos / Artículos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="hidden md:grid md:grid-cols-[1fr_80px_120px_120px_120px_40px] gap-2 font-medium text-muted-foreground text-xs px-2">
                <span>Descripción</span>
                <span className="text-right">Cantidad</span>
                <span className="text-center">Unidad</span>
                <span className="text-right">Precio/Unidad</span>
                <span className="text-right">Total</span>
                <span></span>
              </div>
              {lineItems.map((item) => (
                <div key={item.id} className="grid grid-cols-1 md:grid-cols-[1fr_80px_120px_120px_120px_40px] gap-2 items-start border-b pb-2">
                  <Textarea placeholder="Descripción del servicio/producto" value={item.description} onChange={(e) => handleLineItemChange(item.id, 'description', e.target.value)} rows={1} className="md:h-10" disabled={isReadOnly} />
                  <Input type="number" value={toSafeNumber(item.quantity)} onChange={(e) => handleLineItemChange(item.id, 'quantity', Number(e.target.value))} className="text-right" min="0" disabled={isReadOnly} />
                  <Select value={item.unit} onValueChange={(value) => handleLineItemChange(item.id, 'unit', value)} disabled={isReadOnly}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map(u => <SelectItem key={u} value={u} className="capitalize text-xs">{u}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input type="number" value={toSafeNumber(item.unitPrice)} onChange={(e) => handleLineItemChange(item.id, 'unitPrice', Number(e.target.value))} className="text-right" min="0" step="0.01" disabled={isReadOnly} />
                  <Input value={safeToFixed(item.total)} readOnly className="text-right bg-muted" />
                  <Button type="button" variant="ghost" size="icon" className="text-destructive h-10 w-10" onClick={() => handleRemoveLine(item.id)} disabled={isReadOnly}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleAddLine} className="mt-4" disabled={isReadOnly}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Añadir Línea
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Moneda</Label>
                <Input value="EUR" readOnly />
              </div>
              <div>
                <Label>Tasa Impuesto (%)</Label>
                <Input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} disabled={isReadOnly} />
              </div>
            </div>
            <div className="flex items-center space-x-2 pt-2">
              <Switch id="irpf-switch" checked={applyIrpf} onCheckedChange={setApplyIrpf} disabled={isReadOnly} />
              <Label htmlFor="irpf-switch">Aplicar retención IRPF</Label>
            </div>
            {applyIrpf && (
              <div>
                <Label>Retención IRPF (%)</Label>
                <Select value={String(irpfRate)} onValueChange={(value) => setIrpfRate(Number(value))} disabled={isReadOnly}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona retención" />
                  </SelectTrigger>
                  <SelectContent>
                    {irpfRateOptions.map(rate => (
                      <SelectItem key={rate} value={String(rate)}>{rate}%</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input type="number" value={irpfRate} onChange={(e) => setIrpfRate(Number(e.target.value))} min="0" max="100" step="0.01" className="mt-2" disabled={isReadOnly} />
              </div>
            )}
            <Collapsible>
              <CollapsibleTrigger className="flex w-full justify-between items-center text-sm font-medium p-3 rounded-lg bg-muted/50 border hover:bg-muted">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Términos y condiciones
                </div>
                <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="terms" className="text-muted-foreground">Términos y condiciones (Opcional)</Label>
                  <Textarea id="terms" placeholder="Añade información sobre el acuerdo legal con tu cliente." value={terminos} onChange={e => setTerminos(e.target.value)} disabled={isReadOnly} />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="save-terms" checked={saveTerminos} onCheckedChange={setSaveTerminos} disabled={isReadOnly} />
                  <Label htmlFor="save-terms" className="text-xs text-muted-foreground">Establecer como términos y condiciones predeterminados</Label>
                </div>
              </CollapsibleContent>
            </Collapsible>
            <Collapsible>
              <CollapsibleTrigger className="flex w-full justify-between items-center text-sm font-medium p-3 rounded-lg bg-muted/50 border hover:bg-muted">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4" />
                  Formas de pago
                </div>
                <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="iban" className="text-muted-foreground">Número de cuenta (IBAN)</Label>
                  <Input id="iban" placeholder="ES00 0000 0000 0000 0000 0000" value={iban} onChange={e => setIban(e.target.value)} disabled={isReadOnly} />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="save-iban" checked={saveIban} onCheckedChange={setSaveIban} disabled={isReadOnly} />
                  <Label htmlFor="save-iban" className="text-xs text-muted-foreground">Establecer como forma de pago predeterminada</Label>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>

          <div className="flex flex-col items-end space-y-2">
            <div className="w-full space-y-2 p-4 rounded-lg border-2 border-primary/20 bg-primary/5">
              <Label>Estado del Documento</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as DocumentStatus)}>
                <SelectTrigger>
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Borrador">Borrador</SelectItem>
                  <SelectItem value="Emitido">Emitido</SelectItem>
                  <SelectItem value="Enviado">Enviado</SelectItem>
                  <SelectItem value="Pagado">Pagado</SelectItem>
                  <SelectItem value="Vencido">Vencido</SelectItem>
                  <SelectItem value="Impagada">Impagada</SelectItem>
                  <SelectItem value="Aceptado">Aceptado</SelectItem>
                  <SelectItem value="Rechazado">Rechazado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full space-y-1 text-right p-4 bg-muted rounded-md mt-4">
              <div className="flex justify-between"><span>Subtotal:</span><span>{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(toSafeNumber(subtotal))} EUR</span></div>
              <div className="flex justify-between"><span>IVA ({taxRate}%):</span><span>{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(toSafeNumber(taxAmount))} EUR</span></div>
              {applyIrpf && <div className="flex justify-between text-destructive"><span>IRPF ({irpfRate}%):</span><span>-{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(toSafeNumber(irpfAmount))} EUR</span></div>}
              <div className="font-bold text-lg flex justify-between"><span>Total:</span><span>{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(toSafeNumber(total))} EUR</span></div>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Guardar Cambios
          </Button>
        </div>
      </form>
    </>
  );
}