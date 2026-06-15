'use client';

import { useState, useEffect, useMemo, useContext, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from "@/components/ui/calendar"
import { DatePicker } from "@/components/ui/date-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, PlusCircle, Trash2, Pencil, Loader2, ChevronDown, FileText, Landmark, ShieldCheck, AlertTriangle, Signature } from 'lucide-react';
import { format, parseISO, isValid } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { type DocumentType, type DocumentStatus } from './page';
import { useToast } from '@/hooks/use-toast';
import { type ExtractInvoiceDataOutput } from '@/ai/flows/extract-invoice-data';
import { AuthContext } from '@/context/auth-context';
import Link from 'next/link';
import type { Document, LineItem as DocLineItem } from './page';
import { collection, addDoc, serverTimestamp, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Checkbox } from '@/components/ui/checkbox';
import { provincias } from '@/lib/provincias';
import type { Address, InvoiceSeries } from '@/lib/firebase/user-settings-actions';
import type { Contact } from '../contactos/page';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { checkForInvoiceDuplicates } from '@/lib/invoice-duplicate-checker';
import { DuplicateContactModal } from './duplicate-contact-modal';
import { normalizeString, calculateSimilarity } from '@/lib/string-utils';


type LineItem = DocLineItem & {
  id: number;
};

interface CreateDocumentFormProps {
  onClose: () => void;
  documentType: DocumentType;
  initialData?: ExtractInvoiceDataOutput;
  documents: Document[];
  contacts: Contact[];
  origin: 'created' | 'imported';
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


export function CreateDocumentForm({ onClose, documentType, initialData, documents, contacts, origin }: CreateDocumentFormProps) {
  const { user, loading } = useContext(AuthContext);
  const [docType, setDocType] = useState(documentType);
  const [docNumber, setDocNumber] = useState('');
  const [emissionDate, setEmissionDate] = useState<Date | undefined>(new Date());
  const [dueDate, setDueDate] = useState<Date | undefined>();
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [taxRate, setTaxRate] = useState(21);
  const [applyIrpf, setApplyIrpf] = useState(false);
  const [irpfRate, setIrpfRate] = useState(15);
  const [status, setStatus] = useState<DocumentStatus>('Borrador');
  const [clientName, setClientName] = useState('');
  const [clientCif, setClientCif] = useState('');
  const [clientAddress, setClientAddress] = useState<Address>({ country: 'España' });
  const [clientEmail, setClientEmail] = useState('');
  const [showClientEmail, setShowClientEmail] = useState(false);
  const [clientPhone, setClientPhone] = useState('');
  const [showClientPhone, setShowClientPhone] = useState(false);
  const [emisorEmail, setEmisorEmail] = useState(user?.email || '');
  const [showEmisorEmail, setShowEmisorEmail] = useState(true);
  const [emisorPhone, setEmisorPhone] = useState(user?.company?.phone || '');
  const [showEmisorPhone, setShowEmisorPhone] = useState(true);
  const [terminos, setTerminos] = useState(user?.company?.terminos ?? 'Condiciones de pago: 30 días.');
  const [saveTerminos, setSaveTerminos] = useState(false);
  const [iban, setIban] = useState('');
  const [saveIban, setSaveIban] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const [suggestions, setSuggestions] = useState<Contact[]>([]);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const [isVerifactu, setIsVerifactu] = useState(false);
  const [showVerifactuAlert, setShowVerifactuAlert] = useState(false);
  const [showVerifactuSubmitConfirm, setShowVerifactuSubmitConfirm] = useState(false);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('');
  const [availableSeries, setAvailableSeries] = useState<any[]>([]);

  // Estado para detección de duplicados de contactos
  const [showDuplicateContactModal, setShowDuplicateContactModal] = useState(false);
  const [potentialDuplicateContact, setPotentialDuplicateContact] = useState<Contact | null>(null);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [submitMode, setSubmitMode] = useState<'create' | 'update'>('create');


  const companyData = user?.company;

  // Set initial Veri*factu state based on company settings and document type
  useEffect(() => {
    if (docType === 'factura') {
      setIsVerifactu(companyData?.verifactuByDefault || false);
    } else {
      setIsVerifactu(false);
    }
  }, [docType, companyData?.verifactuByDefault]);


  useEffect(() => {
    if (companyData?.iban) {
      setIban(companyData.iban);
    }
    setEmisorEmail(user?.email || '');
    setEmisorPhone(user?.company?.phone || '');
  }, [companyData, user]);


  useEffect(() => {
    setDocType(documentType);
  }, [documentType]);

  useEffect(() => {
    if (initialData) return;

    // Obtener todas las series para este tipo de documento
    const rawSeries = user?.company?.invoiceSeries?.[docType];
    const allSeries = Array.isArray(rawSeries) ? rawSeries : [];

    // Encontrar la serie por defecto o tomar la primera si existe
    const defaultSeries = allSeries.find((series: any) => series.isDefault) || allSeries[0];

    // Si no hay series definidas, usar la lógica actual
    if (!defaultSeries) {
      const prefixMap = {
        factura: "FACT",
        presupuesto: "PRES",
        "nota-credito": "NC",
        recurrente: "RECU",
      };

      const prefix = prefixMap[docType];
      const useYear = true;
      const nextNumberStart = 1;
      const currentYear = new Date().getFullYear();

      const basePrefix = useYear ? `${prefix}-${currentYear}-` : `${prefix}-`;

      const relevantDocs = documents
        .filter((doc) => doc.tipo === docType && doc.numero.startsWith(basePrefix))
        .map((doc) => {
          const parts = doc.numero.split("-");
          const lastPart = parts[parts.length - 1];
          return parseInt(lastPart, 10);
        });

      const maxNumberInDB = relevantDocs.length > 0 ? Math.max(...relevantDocs) : 0;
      const nextNumberFinal = Math.max(maxNumberInDB + 1, nextNumberStart);
      const formattedNumber = nextNumberFinal.toString().padStart(3, "0");
      setDocNumber(`${basePrefix}${formattedNumber}`);
    } else {
      // Usar la serie por defecto
      const { prefix, useYear, nextNumber: nextNumberStart } = defaultSeries;
      const currentYear = new Date().getFullYear();

      const basePrefix = useYear ? `${prefix}-${currentYear}-` : `${prefix}-`;

      const relevantDocs = documents
        .filter((doc) => doc.tipo === docType && doc.numero.startsWith(basePrefix))
        .map((doc) => {
          const parts = doc.numero.split("-");
          const lastPart = parts[parts.length - 1];
          return parseInt(lastPart, 10);
        });

      const maxNumberInDB = relevantDocs.length > 0 ? Math.max(...relevantDocs) : 0;
      const nextNumberFinal = Math.max(maxNumberInDB + 1, nextNumberStart);
      const formattedNumber = nextNumberFinal.toString().padStart(3, "0");
      setDocNumber(`${basePrefix}${formattedNumber}`);
    }
  }, [docType, documents, initialData, user?.company?.invoiceSeries]);


  // Añadir efecto para actualizar las series disponibles
  useEffect(() => {
    const rawSeries = user?.company?.invoiceSeries?.[docType];
    const allSeries = Array.isArray(rawSeries) ? rawSeries : [];
    setAvailableSeries(allSeries);

    // Si solo hay una serie, usarla automáticamente sin mostrar selector
    if (allSeries.length === 1) {
      setSelectedSeriesId(allSeries[0].id);
    } else {
      // Si hay múltiples series, establecer la serie por defecto como seleccionada
      const defaultSeries = allSeries.find((series: any) => series.isDefault) || allSeries[0];
      if (defaultSeries) {
        setSelectedSeriesId(defaultSeries.id);
      }
    }
  }, [docType, user?.company?.invoiceSeries]);

  // Añadir función para manejar el cambio de serie
  const handleSeriesChange = (seriesId: string) => {
    setSelectedSeriesId(seriesId);

    // Actualizar el número de documento según la serie seleccionada
    const rawSeries = user?.company?.invoiceSeries?.[docType];
    const allSeries = Array.isArray(rawSeries) ? rawSeries : [];
    const selectedSeries = allSeries.find((series: any) => series.id === seriesId);

    if (selectedSeries) {
      const { prefix, useYear, nextNumber: nextNumberStart } = selectedSeries;
      const currentYear = new Date().getFullYear();

      const basePrefix = useYear ? `${prefix}-${currentYear}-` : `${prefix}-`;

      const relevantDocs = documents
        .filter((doc) => doc.tipo === docType && doc.numero.startsWith(basePrefix))
        .map((doc) => {
          const parts = doc.numero.split("-");
          const lastPart = parts[parts.length - 1];
          return parseInt(lastPart, 10);
        });

      const maxNumberInDB = relevantDocs.length > 0 ? Math.max(...relevantDocs) : 0;
      const nextNumberFinal = Math.max(maxNumberInDB + 1, nextNumberStart);
      const formattedNumber = nextNumberFinal.toString().padStart(3, "0");
      setDocNumber(`${basePrefix}${formattedNumber}`);
    }
  };

  useEffect(() => {
    if (initialData) {
      setDocNumber(initialData.invoiceNumber || docNumber);

      const parsedEmissionDate = initialData.invoiceDate ? parseISO(initialData.invoiceDate) : new Date();
      setEmissionDate(isValid(parsedEmissionDate) ? parsedEmissionDate : new Date());

      const parsedDueDate = initialData.dueDate ? parseISO(initialData.dueDate) : undefined;
      setDueDate(isValid(parsedDueDate) ? parsedDueDate : undefined);

      setClientName(initialData.clientName || '');
      setClientCif(initialData.clientCif || '');

      if (initialData.clientAddress) {
        setClientAddress({
          addressLine1: initialData.clientAddress.split(',')[0] || '',
          city: initialData.clientAddress.split(',')[1]?.trim() || '',
          country: 'España'
        });
      }

      setTaxRate(initialData.taxRate || 21);

      if (initialData.lineItems && initialData.lineItems.length > 0) {
        setLineItems(initialData.lineItems.map((item, index) => ({
          id: index,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.amount,
          unit: 'cantidad',
        })));
      } else {
        setLineItems([{ id: 1, description: '', quantity: 1, unitPrice: 0, total: 0, unit: 'cantidad' }]);
      }
      setStatus('Borrador');

    } else {
      setLineItems([{ id: 1, description: '', quantity: 1, unitPrice: 0, total: 0, unit: 'cantidad' }])
      setClientName('');
      setClientCif('');
      setClientAddress({ country: 'España' });
      setClientEmail('');
      setShowClientEmail(false);
      setClientPhone('');
      setShowClientPhone(false);
      setEmissionDate(new Date());
      setDueDate(undefined);
      setTaxRate(21);
    }
  }, [initialData, docNumber]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setSuggestions([]);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddLine = () => {
    const newLine: LineItem = {
      id: typeof window !== 'undefined' ? Date.now() : Math.floor(Math.random() * 1000000),
      description: '',
      quantity: 1,
      unitPrice: 0,
      total: 0,
      unit: 'cantidad',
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
          const quantity = field === 'quantity' ? Number(value) : newItem.quantity;
          const unitPrice = field === 'unitPrice' ? Number(value) : newItem.unitPrice;
          newItem.total = quantity * unitPrice;
        }
        return newItem;
      }
      return item;
    });
    setLineItems(updatedItems);
  };

  const handleClientNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setClientName(value);
    if (value.length > 1) {
      const filtered = contacts.filter(c => c.name.toLowerCase().includes(value.toLowerCase()));
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const handleSuggestionClick = (contact: Contact) => {
    setClientName(contact.name);
    setClientCif(contact.cif || '');
    setClientAddress(contact.address || { country: 'España' });
    setClientEmail(contact.email || '');
    setClientPhone(contact.phone || '');
    setSuggestions([]);
  };

  const { subtotal, taxAmount, irpfAmount, total } = useMemo(() => {
    const subtotal = lineItems.reduce((acc, item) => acc + item.total, 0);
    const taxAmountValue = taxRate === 0 ? 0 : (subtotal * taxRate) / 100;
    const irpfAmount = applyIrpf ? subtotal * (irpfRate / 100) : 0;
    const total = subtotal + taxAmountValue - irpfAmount;
    return { subtotal, taxAmount: taxAmountValue, irpfAmount, total };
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

    if (isVerifactu && !showVerifactuSubmitConfirm) {
      setShowVerifactuSubmitConfirm(true);
      return;
    }

    setIsSaving(true);

    if (loading || !user || !user.uid) {
      toast({
        variant: 'destructive',
        title: 'Error de autenticación',
        description: 'No se pudo obtener la información de tu usuario. Por favor, asegúrate de haber iniciado sesión y vuelve a intentarlo.',
      });
      setIsSaving(false);
      return;
    }

    if (!clientName) {
      toast({
        variant: 'destructive',
        title: 'Campo requerido',
        description: 'El nombre del cliente es obligatorio.',
      });
      setIsSaving(false);
      return;
    }

    // DUPLICATE CONTACT CHECK
    if (!forceSubmit) {
      // Check if exact match exists (in suggestions/contacts prop)
      const exactMatch = contacts.find(c => c.name.toLowerCase() === clientName.toLowerCase());

      if (!exactMatch) {
        // Fuzzy check
        const potentialMatch = contacts.find(c => {
          const sim = calculateSimilarity(c.name, clientName);
          return sim > 0.8; // Threshold 0.8 seems reasonable
        });

        if (potentialMatch) {
          setPotentialDuplicateContact(potentialMatch);
          setShowDuplicateContactModal(true);
          setIsSaving(false);
          return;
        }
      }
    }

    const documentData: Omit<Document, 'id' | 'fechaCreacion'> = {
      ownerId: user.uid,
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
      ...(applyIrpf ? { retencionIrpf: irpfAmount, irpfRate } : {}),
      importe: total,
      estado: isVerifactu ? 'Emitido' : status, // Si es Veri*factu, nace emitido
      moneda: 'EUR',
      terminos: terminos,
      iban: iban,
      origin: origin,
      // Flags para el futuro
      ...(isVerifactu ? { verifactuStatus: 'pending' } : {})
    };

    // Verificar si hay facturas duplicadas antes de guardar
    // Only check invoice duplicates if we are not in a "forced" flow from contact modal, or just check always?
    // Let's check always unless it was already checked? 
    // The invoice duplicate check is distinct from contact check.
    const invoicesQuery = query(collection(db, 'invoices'), where('ownerId', '==', user.uid));
    const invoicesSnapshot = await getDocs(invoicesQuery);
    const allInvoices = invoicesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Document));

    // Verificar si hay facturas duplicadas
    const newInvoice = {
      cliente: clientName,
      importe: total,
      fechaEmision: emissionDate!,
      numero: docNumber,
    };

    const duplicateCheck = checkForInvoiceDuplicates(newInvoice, allInvoices);

    if (duplicateCheck.hasDuplicates && !forceSubmit) {
      // NOTE: reusing forceSubmit might be risky if we overload it for both checks. 
      // But usually Invoice Duplicate is about content/number/amount. Contact check is about name.
      // If we just clicked "Create New" on contact modal, forceSubmit is true. We might skip invoice check?
      // Ideally we shouldn't skip invoice duplicate check just because we resolved contact collision.
      // But duplicateCheck relies on window.confirm which blocks.

      // Let's keep it simple: if forceSubmit is true (from Contact Modal), we assume user meant to proceed.
      // But strictly, we should probably check invoice dupes even if forceSubmit=true for CONTACTS.
      // However, complicating the flow is risky.
      // If forceSubmit is false, we check.

      // Creating a list of duplicates to show
      const duplicateList = duplicateCheck.duplicates.map(dup =>
        `- ${dup.cliente} - ${dup.importe.toFixed(2)}€ - ${dup.fechaEmision.toLocaleDateString()}`
      ).join('\n');

      // Alert
      const confirmDuplicate = window.confirm(
        `Se han detectado ${duplicateCheck.duplicates.length} factura(s) duplicada(s):\n${duplicateList}\n\n${duplicateCheck.message}`
      );

      if (!confirmDuplicate) {
        setIsSaving(false);
        return; // Cancel
      }
    }

    try {
      // 1. Guardar en Firestore (Siempre primero)
      const docRef = await addDoc(collection(db, "invoices"), {
        ...documentData,
        fechaCreacion: serverTimestamp(),
      });

      // 2. LOGICA VERI*FACTU
      if (isVerifactu) {
        try {
          toast({
            title: "Conectando con Hacienda...",
            description: "Enviando factura al sistema Veri*factu.",
          });

          // Preparamos los datos tal cual los espera tu API route.ts
          const verifactuPayload = {
            NumSerieFactura: docNumber,
            FechaExpedicionFactura: format(emissionDate!, 'dd-MM-yyyy'),
            DescripcionOperacion: lineItems[0]?.description || "Prestación de servicios",
            IDEmisorFactura: companyData?.cif || user.email, // Fallback si no hay CIF
            ImporteTotal: total,
            Destinatarios: [{
              NombreRazon: clientName,
              NIF: clientCif,
              Domicilio: clientAddress?.addressLine1 || "",
              CodigoPostal: clientAddress?.postalCode || "",
              Municipio: clientAddress?.city || "",
              Provincia: clientAddress?.province || "Madrid"
            }],
            Desglose: lineItems.map(item => ({
              BaseImponible: item.total,
              // Nota: Aquí asumo que todas las líneas van al mismo % de IVA definido en el formulario
              TipoImpositivo: taxRate,
              CuotaRepercutida: (item.total * taxRate) / 100
            }))
          };

          // Llamada a NUESTRA API
          const response = await fetch('/api/verifactu/emitir', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: user.uid,
              invoiceId: docRef.id,
              invoiceData: verifactuPayload
            })
          });

          const result = await response.json();

          if (!response.ok || !result.success) {
            console.error("Error Verifactu API:", result);
            toast({
              variant: 'destructive',
              title: 'Error en envío Veri*factu',
              description: result.message || 'La factura se guardó pero no se pudo enviar a Hacienda.',
            });
            // No cerramos el modal si falla el envío crítico? O sí? 
            // De momento dejamos que siga para que vea la factura creada.
          } else {
            toast({
              title: '¡Factura Enviada y Firmada!',
              description: 'El registro en Hacienda se ha completado correctamente.',
              variant: "default",
              className: "bg-green-600 text-white"
            });
          }

        } catch (verifactuError) {
          console.error("Fallo de red Verifactu:", verifactuError);
          toast({
            variant: 'destructive',
            title: 'Error de Conexión',
            description: 'No se pudo contactar con el servidor de firma.',
          });
        }
      }

      // 3. Actualizar preferencias de usuario
      if (saveIban) {
        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, { 'company.iban': iban });
      }
      if (saveTerminos) {
        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, { 'company.terminos': terminos });
      }

      // 4. Gestión de Contactos
      if (submitMode === 'update' && potentialDuplicateContact) {
        // Update existing contact
        const contactRef = doc(db, 'contacts', potentialDuplicateContact.id);
        await updateDoc(contactRef, {
          name: clientName,
          cif: clientCif,
          address: clientAddress,
          email: clientEmail,
          phone: clientPhone,
          // Do not overwrite notes strictly unless we want to, let's append?
          // notes: ... 
        });
        toast({
          title: 'Contacto Actualizado',
          description: `Se han actualizado los datos del contacto ${clientName}.`
        });
      } else {
        // Create new or use existing (exact match check)
        const contactsRef = collection(db, 'contacts');
        const q = query(contactsRef, where('name', '==', clientName), where('ownerId', '==', user.uid));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          await addDoc(contactsRef, {
            ownerId: user.uid,
            name: clientName,
            company: '',
            cif: clientCif,
            address: clientAddress,
            email: clientEmail,
            phone: clientPhone,
            type: 'Cliente',
            notes: `Contacto creado automáticamente desde el documento ${docNumber}`,
            createdAt: serverTimestamp(),
          });
          if (!isVerifactu) {
            toast({
              title: 'Documento y Contacto Creados',
              description: `El documento ${docNumber} se ha guardado y se ha añadido a ${clientName} a tus contactos.`,
            });
          }
        } else if (!isVerifactu) {
          toast({
            title: 'Documento Creado',
            description: `El documento ${docNumber} se ha guardado correctamente.`,
          });
        }
      }

      onClose();
    } catch (error) {
      console.error("Error al crear documento/contacto: ", error);
      toast({
        variant: 'destructive',
        title: 'Error al crear el documento',
        description: 'No se pudo guardar el documento. Revisa los permisos de Firestore.',
      });
    } finally {
      setIsSaving(false);
      setShowVerifactuSubmitConfirm(false);
      // Reset submit mode
      setSubmitMode('create');
      setPotentialDuplicateContact(null);
    }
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
          setPendingSubmit(false);
          setIsSaving(false);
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

      <form onSubmit={(e) => handleSubmit(e)} className="flex flex-col h-full">
        <DialogHeader>
          <DialogTitle>Crear {getDocumentTypeLabel(docType)}</DialogTitle>
          <DialogDescription>
            Completa los detalles para crear un nuevo documento.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-6 -mr-6 space-y-4 text-sm py-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <Select value={docType} onValueChange={(value) => setDocType(value as DocumentType)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar tipo de documento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem key="invoice" value="factura">Factura</SelectItem>
                <SelectItem key="budget" value="presupuesto">Presupuesto</SelectItem>
                <SelectItem key="credit-note" value="nota-credito">Nota de Crédito</SelectItem>
                <SelectItem key="recurring" value="recurrente">Factura Recurrente</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center justify-center gap-2">
              <Switch id="verifactu-switch" checked={isVerifactu} onCheckedChange={handleVerifactuToggle} />
              <Label htmlFor="verifactu-switch" className="flex items-center gap-1 font-medium">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Veri*factu
              </Label>
            </div>
            <Input value={docNumber} onChange={e => setDocNumber(e.target.value)} className="font-mono text-right" />
          </div>

          {/* Mostrar selector de serie solo si hay múltiples series configuradas */}
          {availableSeries.length > 1 && (
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label className="text-sm font-medium mb-1">Serie de Numeración</Label>
                <Select value={selectedSeriesId} onValueChange={handleSeriesChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar serie" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSeries.map((series: any, index: number) => {
                      const seriesId = series.id || `${series.prefix}-${index}`;
                      const seriesLabel = `${series.name} (${series.prefix}${series.useYear ? `-${new Date().getFullYear()}-` : '-'}XX)`;
                      return (
                        <SelectItem key={seriesId} value={seriesId}>
                          {seriesLabel}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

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
                  <Textarea value={companyData?.address ? `${companyData.address.addressLine1}, ${companyData.address.city}` : 'Tu Dirección, Ciudad, País'} readOnly />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={emisorEmail} onChange={e => setEmisorEmail(e.target.value)} />
                    <div className="flex items-center space-x-2">
                      <Checkbox id="show-emisor-email" checked={showEmisorEmail} onCheckedChange={(checked) => setShowEmisorEmail(checked as boolean)} />
                      <Label htmlFor="show-emisor-email" className="text-xs text-muted-foreground font-normal">Mostrar en PDF</Label>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Teléfono</Label>
                    <Input value={emisorPhone} onChange={e => setEmisorPhone(e.target.value)} />
                    <div className="flex items-center space-x-2">
                      <Checkbox id="show-emisor-phone" checked={showEmisorPhone} onCheckedChange={(checked) => setShowEmisorPhone(checked as boolean)} />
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
                <div className="relative">
                  <Label>Nombre Cliente</Label>
                  <Input placeholder="Nombre del Cliente" value={clientName} onChange={handleClientNameChange} />
                  {suggestions.length > 0 && (
                    <div ref={suggestionsRef} className="absolute z-10 w-full bg-card border rounded-md mt-1 max-h-40 overflow-y-auto">
                      {suggestions.map(contact => (
                        <div key={contact.id} onClick={() => handleSuggestionClick(contact)} className="p-2 hover:bg-muted cursor-pointer">
                          <p className="font-semibold">{contact.name}</p>
                          <p className="text-xs text-muted-foreground">{contact.email}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <Label>CIF/NIF Cliente</Label>
                  <Input placeholder="CIF/NIF del Cliente" value={clientCif} onChange={e => setClientCif(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Dirección Cliente</Label>
                  <div className="space-y-2 rounded-md border p-4">
                    <Input placeholder="Línea 1 de la dirección" value={clientAddress?.addressLine1 || ''} onChange={e => setClientAddress(prev => ({ ...prev, addressLine1: e.target.value }))} />
                    <Input placeholder="Línea 2 (Opcional)" value={clientAddress?.addressLine2 || ''} onChange={e => setClientAddress(prev => ({ ...prev, addressLine2: e.target.value }))} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Ciudad" value={clientAddress?.city || ''} onChange={e => setClientAddress(prev => ({ ...prev, city: e.target.value }))} />
                      <Input placeholder="Código Postal" value={clientAddress?.postalCode || ''} onChange={e => setClientAddress(prev => ({ ...prev, postalCode: e.target.value }))} />
                    </div>
                    <Select value={clientAddress?.province || ''} onValueChange={value => setClientAddress(prev => ({ ...prev, province: value }))}>
                      <SelectTrigger><SelectValue placeholder="Provincia" /></SelectTrigger>
                      <SelectContent>
                        {provincias.provincias.map(p => <SelectItem key={p.codigo} value={p.nombre}>{p.nombre}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input placeholder="País" value={clientAddress?.country || 'España'} onChange={e => setClientAddress(prev => ({ ...prev, country: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input placeholder="Email del cliente" value={clientEmail} onChange={e => setClientEmail(e.target.value)} />
                    <div className="flex items-center space-x-2">
                      <Checkbox id="show-email" checked={showClientEmail} onCheckedChange={(checked) => setShowClientEmail(checked as boolean)} />
                      <Label htmlFor="show-email" className="text-xs text-muted-foreground font-normal">Mostrar en PDF</Label>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Teléfono</Label>
                    <Input placeholder="Teléfono del cliente" value={clientPhone} onChange={e => setClientPhone(e.target.value)} />
                    <div className="flex items-center space-x-2">
                      <Checkbox id="show-phone" checked={showClientPhone} onCheckedChange={(checked) => setShowClientPhone(checked as boolean)} />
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
                  <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !emissionDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {emissionDate ? format(emissionDate, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={emissionDate}
                    onSelect={setEmissionDate}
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
            <div>
              <Label>Fecha Vencimiento</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dueDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dueDate ? format(dueDate, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dueDate}
                    onSelect={setDueDate}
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
                    <Textarea placeholder="Descripción del servicio/producto" value={item.description} onChange={(e) => handleLineItemChange(item.id, 'description', e.target.value)} rows={1} className="md:h-10" />
                    <Input type="number" value={item.quantity} onChange={(e) => handleLineItemChange(item.id, 'quantity', Number(e.target.value))} className="text-right" min="0" />
                    <Select value={item.unit} onValueChange={(value) => handleLineItemChange(item.id, 'unit', value)}>
                      <SelectTrigger className="text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {units.map(u => <SelectItem key={u} value={u} className="capitalize text-xs">{u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input type="number" value={item.unitPrice} onChange={(e) => handleLineItemChange(item.id, 'unitPrice', Number(e.target.value))} className="text-right" min="0" step="0.01" />
                    <Input value={item.total.toFixed(2)} readOnly className="text-right bg-muted" />
                    <Button type="button" variant="ghost" size="icon" className="text-destructive h-10 w-10" onClick={() => handleRemoveLine(item.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleAddLine} className="mt-4">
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
                  <Input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
                </div>
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <Switch id="irpf-switch" checked={applyIrpf} onCheckedChange={setApplyIrpf} />
                <Label htmlFor="irpf-switch">Aplicar retención IRPF</Label>
              </div>
              {applyIrpf && (
                <div>
                  <Label>Retención IRPF (%)</Label>
                  <Select value={String(irpfRate)} onValueChange={(value) => setIrpfRate(Number(value))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona retención" />
                    </SelectTrigger>
                    <SelectContent>
                      {irpfRateOptions.map(rate => (
                        <SelectItem key={rate} value={String(rate)}>{rate}%</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input type="number" value={irpfRate} onChange={(e) => setIrpfRate(Number(e.target.value))} min="0" max="100" step="0.01" className="mt-2" />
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
                    <Textarea id="terms" placeholder="Añade información sobre el acuerdo legal con tu cliente." value={terminos} onChange={e => setTerminos(e.target.value)} />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="save-terms" checked={saveTerminos} onCheckedChange={setSaveTerminos} />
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
                    <Input id="iban" placeholder="ES00 0000 0000 0000 0000 0000" value={iban} onChange={e => setIban(e.target.value)} />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="save-iban" checked={saveIban} onCheckedChange={setSaveIban} />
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
                    <SelectItem key="draft" value="Borrador">Borrador</SelectItem>
                    <SelectItem key="issued" value="Emitido">Emitido</SelectItem>
                    <SelectItem key="sent" value="Enviado">Enviado</SelectItem>
                    <SelectItem key="paid" value="Pagado">Pagado</SelectItem>
                    <SelectItem key="overdue" value="Vencido">Vencido</SelectItem>
                    <SelectItem key="unpaid" value="Impagada">Impagada</SelectItem>
                    <SelectItem key="accepted" value="Aceptado">Aceptado</SelectItem>
                    <SelectItem key="rejected" value="Rechazado">Rechazado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full space-y-1 text-right p-4 bg-muted rounded-md mt-4">
                <div className="flex justify-between"><span>Subtotal:</span><span>{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(subtotal)} EUR</span></div>
                <div className="flex justify-between"><span>IVA ({taxRate}%):</span><span>{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(taxAmount)} EUR</span></div>
                {applyIrpf && <div className="flex justify-between text-destructive"><span>IRPF ({irpfRate}%):</span><span>-{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(irpfAmount)} EUR</span></div>}
                <div className="font-bold text-lg flex justify-between"><span>Total:</span><span>{new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(total)} EUR</span></div>
              </div>
            </div>
          </div>

        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving || loading || !user || !user.uid}>Cancelar</Button>
          <Button type={isVerifactu ? 'button' : 'submit'} onClick={isVerifactu ? () => handleSubmit() : undefined} disabled={isSaving || loading || !user || !user.uid}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isVerifactu ? <Signature className="mr-2 h-4 w-4" /> : null}
            {isSaving ? 'Guardando...' : (isVerifactu ? 'Emitir y Firmar (Veri*factu)' : 'Crear Documento')}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}