
'use client';

import { useState, useRef, useEffect, useCallback, useTransition, useContext } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarIcon, Loader2, ScanLine, Terminal, Upload, Camera, VideoOff, FileSpreadsheet } from 'lucide-react';
import { format, parseISO } from "date-fns"
import { es } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useToast } from '@/hooks/use-toast';
import { type ExtractReceiptDataOutput } from '@/ai/flows/extract-receipt-data';
import { scanReceiptAction } from './actions';
import { AuthContext } from '@/context/auth-context';
import { collection, addDoc, serverTimestamp, query, where, getDocs, type FieldValue } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { checkForExpenseDuplicates } from '@/lib/expense-duplicate-checker';
import { processCsvExpensesAction, processPdfExpensesAction } from '@/lib/firebase/expense-actions';
import { detectDuplicateExpenses } from '@/lib/smart-expense-processor';

// Importar el tipo Expense desde la página principal de gastos
import type { Expense } from './page';


interface RegisterExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenModal: (data: ExtractReceiptDataOutput) => void;
  initialData?: ExtractReceiptDataOutput;
  expenses: Expense[]; // Lista de gastos existentes para detectar duplicados
}

const normalizeText = (value: string) => value
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\b(s\.?l\.?|s\.?a\.?|ltd\.?|limited|sociedad limitada|sociedad anonima)\b/g, '')
  .replace(/[^a-z0-9]/g, '')
  .trim();

const normalizeTaxId = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function RegisterExpenseModal({ isOpen, onClose, onOpenModal, initialData, expenses }: RegisterExpenseModalProps) {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [view, setView] = useState<'form' | 'camera' | 'multi-upload'>('form');
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isSaving, startTransition] = useTransition();
  const [multiFile, setMultiFile] = useState<File | null>(null);
  const [isUploadingMulti, setIsUploadingMulti] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');

  // Form state
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [category, setCategory] = useState<string>('');
  const [proveedor, setProveedor] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [importe, setImporte] = useState('');
  const [impuestos, setImpuestos] = useState<string>('0'); // Nuevo campo para impuestos, inicializado en 0 pero se calculará como 21% del importe
  const [porcentajeIva, setPorcentajeIva] = useState<string>('21'); // Porcentaje de IVA por defecto
  const [impuestosManual, setImpuestosManual] = useState<boolean>(false); // Bandera para saber si el usuario ha introducido manualmente el valor
  const [porcentajeIvaManual, setPorcentajeIvaManual] = useState<boolean>(false); // Bandera para saber si el porcentaje de IVA fue introducido manualmente
  const [metodoPago, setMetodoPago] = useState('');
  const [numeroFactura, setNumeroFactura] = useState<string>('');
  const [supplierCif, setSupplierCif] = useState<string>('');
  const [createSupplierContact, setCreateSupplierContact] = useState(false);
  
  const resetForm = useCallback(() => {
    setDate(new Date());
    setCategory('');
    setProveedor('');
    setDescripcion('');
    setImporte('');
    setImpuestos('0'); // Reiniciar también el campo de impuestos
    setPorcentajeIva('21'); // Reiniciar el porcentaje de IVA al valor por defecto
    setImpuestosManual(false); // Reiniciar la bandera
    setPorcentajeIvaManual(false); // Reiniciar la bandera de porcentaje manual
    setMetodoPago('');
    setNumeroFactura('');
    setSupplierCif('');
    setCreateSupplierContact(false);
    setScanError(null);
  }, []);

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

  useEffect(() => {
    if (initialData) {
      const parsedDate = initialData.date ? parseISO(initialData.date) : new Date();
      setDate(isNaN(parsedDate.getTime()) ? new Date() : parsedDate);

      setCategory(initialData.category || '');
      setProveedor(initialData.supplier || '');
      setDescripcion(initialData.description || '');
      setImporte(initialData.totalAmount?.toString() || '');
      // Establecer número de factura si está disponible en los datos iniciales
      setNumeroFactura((initialData as any)?.invoiceNumber || ''); // Suponiendo que el modelo de IA podría extraer esto
      setSupplierCif(initialData.supplierCif || '');

      // Establecer impuestos si está disponible en los datos iniciales
      if (initialData.taxAmount !== undefined) {
        setImpuestos(initialData.taxAmount.toString());
        setImpuestosManual(true); // Marcar como introducido manualmente

        // Calcular el porcentaje de IVA basado en el importe y los impuestos
        if (initialData.totalAmount && initialData.totalAmount > 0) {
          const calculatedPercentage = (initialData.taxAmount / initialData.totalAmount) * 100;
          // Redondear a entero si no tiene decimales significativos
          const roundedPercentage = calculatedPercentage % 1 === 0 ? calculatedPercentage.toFixed(0) : calculatedPercentage.toFixed(2);
          setPorcentajeIva(roundedPercentage);
          setPorcentajeIvaManual(true);
        }
      } else {
        // Si no hay impuestos específicos pero hay importe, calcular el 21% por defecto
        if (initialData.totalAmount) {
          const calculatedTax = (initialData.totalAmount * 0.21).toFixed(2);
          setImpuestos(calculatedTax);
          setImpuestosManual(false); // No es manual, es calculado
          setPorcentajeIva('21'); // Porcentaje por defecto
          setPorcentajeIvaManual(false);
        } else {
          setImpuestos('0');
          setImpuestosManual(false);
          setPorcentajeIva('21'); // Porcentaje por defecto
          setPorcentajeIvaManual(false);
        }
      }
    } else {
        resetForm();
    }
  }, [initialData, resetForm]);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopCamera();
    setView('form');
    resetForm();
    onClose();
  }, [stopCamera, resetForm, onClose]);


  const handleRegister = () => {
    startTransition(async () => {
        if (!date || !category || !proveedor || !importe || !metodoPago) {
            toast({
                variant: 'destructive',
                title: 'Campos requeridos',
                description: 'Por favor, completa todos los campos obligatorios.',
            });
            return;
        }

        if (!user) {
            toast({
                variant: 'destructive',
                title: 'No estás autenticado',
                description: 'Por favor, inicia sesión para registrar un gasto.',
            });
            return;
        }

        // Obtener todos los gastos existentes para verificar duplicados
        const expensesQuery = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));
        const expensesSnapshot = await getDocs(expensesQuery);
        const allExpenses = expensesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Expense));

        // Verificar si hay gastos duplicados
        const newExpense = {
            fecha: date,
            proveedor: proveedor,
            descripcion: descripcion,
            importe: parseFloat(importe),
        };

        const duplicateCheck = checkForExpenseDuplicates(newExpense, allExpenses);

        if (duplicateCheck.hasDuplicates) {
            // Crear una lista de los duplicados para mostrar al usuario
            const duplicateList = duplicateCheck.duplicates.map(dup =>
                `- ${dup.proveedor} - ${dup.importe.toFixed(2)}€ - ${dup.fecha.toLocaleDateString()}`
            ).join('\n');

            // Mostrar alerta de duplicados
            const confirmDuplicate = window.confirm(
                `Se han detectado ${duplicateCheck.duplicates.length} gasto(s) duplicado(s):\n${duplicateList}\n\n${duplicateCheck.message}`
            );

            if (!confirmDuplicate) {
                return; // Cancelar la operación
            }
        }

        // Definir el objeto de datos del gasto con todas las propiedades posibles
        const expenseDataBase = {
            ownerId: user.uid,
            fecha: date,
            categoria: category,
            proveedor: proveedor,
            descripcion: descripcion,
            importe: parseFloat(importe),
            impuestos: parseFloat(impuestos || '0'), // Añadir el campo de impuestos (ya sea calculado o manual)
            metodoPago: metodoPago,
            fechaCreacion: serverTimestamp(),
        };

        const expenseData = {
            ...expenseDataBase,
            ...(numeroFactura.trim() !== '' ? { numeroFactura: numeroFactura.trim() } : {}),
            ...(supplierCif.trim() !== '' ? { supplierCif: supplierCif.trim() } : {}),
        };

        try {
            await addDoc(collection(db, "expenses"), expenseData);
            let supplierContactCreated = false;

            if (createSupplierContact && proveedor.trim()) {
                const contactsRef = collection(db, 'contacts');
                const normalizedSupplierCif = normalizeTaxId(supplierCif);
                let supplierExists = false;

                if (normalizedSupplierCif) {
                    const byCifQuery = query(contactsRef, where('ownerId', '==', user.uid), where('cif', '==', supplierCif.trim()));
                    const byCifSnapshot = await getDocs(byCifQuery);
                    supplierExists = !byCifSnapshot.empty;
                }

                if (!supplierExists) {
                    const providerContactsQuery = query(contactsRef, where('ownerId', '==', user.uid), where('type', '==', 'Proveedor'));
                    const providerContactsSnapshot = await getDocs(providerContactsQuery);
                    const normalizedSupplierName = normalizeText(proveedor);

                    supplierExists = providerContactsSnapshot.docs.some(contactDoc => {
                        const contact = contactDoc.data();
                        const contactCif = normalizeTaxId(contact.cif || '');
                        const contactName = normalizeText(contact.name || '');
                        const contactCompany = normalizeText(contact.company || '');

                        return (!!normalizedSupplierCif && contactCif === normalizedSupplierCif) ||
                            (!!normalizedSupplierName && (contactName === normalizedSupplierName || contactCompany === normalizedSupplierName));
                    });
                }

                if (!supplierExists) {
                    await addDoc(contactsRef, {
                        ownerId: user.uid,
                        name: proveedor.trim(),
                        email: '',
                        phone: '',
                        company: proveedor.trim(),
                        cif: supplierCif.trim(),
                        type: 'Proveedor',
                        notes: 'Creado desde el registro de gastos.',
                        createdAt: serverTimestamp(),
                    });
                    supplierContactCreated = true;
                }
            }

            toast({
                title: 'Gasto Registrado',
                description: supplierContactCreated ? 'El nuevo gasto ha sido añadido y el proveedor se ha creado en el CRM.' : 'El nuevo gasto ha sido añadido a tu lista.',
            });
            handleClose();
        } catch (error) {
            console.error("Error al registrar gasto: ", error);
            toast({
                variant: 'destructive',
                title: 'Error al registrar el gasto',
                description: 'No se pudo guardar el gasto. Revisa las reglas de Firestore.',
            });
        }
    });
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };
  
  const processReceiptDataUri = async (receiptDataUri: string) => {
    setIsScanning(true);
    setScanError(null);
    setView('form');

    const formData = new FormData();
    formData.append('receiptDataUri', receiptDataUri);

    const result = await scanReceiptAction(formData);

    setIsScanning(false);
    
    if (result.error) {
        setScanError(result.error);
    } else if (result.data) {
        toast({
          title: 'Datos extraídos con IA',
          description: 'Revisa y completa el formulario con los datos cargados.',
        })
        onOpenModal(result.data);
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
      await processReceiptDataUri(reader.result as string);
    };
    event.target.value = ''; // Reset file input
  };
   
  const handleMultiFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setMultiFile(file);
    } else {
      setMultiFile(null);
    }
  }

  const handleMultiImport = async () => {
    if (!multiFile || !user) return;
    setIsUploadingMulti(true);
    setUploadProgress(0);
    setUploadStatus('Iniciando importación...');

    const reader = new FileReader();

    if (multiFile.type === 'application/pdf') {
        reader.readAsDataURL(multiFile);
        reader.onload = async (e) => {
            setUploadProgress(10);
            setUploadStatus('Leyendo archivo PDF...');

            const pdfDataUri = e.target?.result as string;
            if (!pdfDataUri) {
                toast({ variant: 'destructive', title: 'Error de Lectura', description: 'No se pudo leer el contenido del PDF.' });
                setIsUploadingMulti(false);
                setUploadStatus('');
                return;
            }

            setUploadProgress(20);
            setUploadStatus('Procesando datos...');

            const result = await processPdfExpensesAction(pdfDataUri);

             if (result.error) {
                toast({ variant: 'destructive', title: 'Error de Procesamiento', description: result.error });
                setIsUploadingMulti(false);
                setUploadStatus('');
                return;
            }

            if (result.data && result.data.expenses.length > 0) {
                setUploadProgress(40);
                setUploadStatus(`Detectando duplicados entre ${result.data.expenses.length} gastos...`);

                // Detectar duplicados antes de guardar
                const { uniqueExpenses, duplicateExpenses, duplicateDetails } = detectDuplicateExpenses(result.data.expenses, expenses);

                // Confirmar con el usuario si hay duplicados
                if (duplicateExpenses.length > 0) {
                    // Crear una lista de los duplicados para mostrar al usuario
                    const duplicateList = duplicateDetails.map(detail =>
                        `- ${detail.nuevo.proveedor} - ${detail.nuevo.importe.toFixed(2)}€ - ${new Date(detail.nuevo.fecha).toLocaleDateString()}`
                    ).join('\n');

                    const confirmImport = window.confirm(
                        `Se han detectado ${duplicateExpenses.length} gasto(s) duplicado(s):\n${duplicateList}\n\n¿Deseas importar solo los ${uniqueExpenses.length} gastos únicos restantes?`
                    );

                    if (!confirmImport) {
                        setIsUploadingMulti(false);
                        setUploadStatus('');
                        return; // Cancelar la operación
                    }
                }

                setUploadProgress(60);
                setUploadStatus(`Guardando ${uniqueExpenses.length} gastos...`);

                // Procesar los gastos de forma incremental para mostrar progreso
                for (let i = 0; i < uniqueExpenses.length; i++) {
                    const expense = uniqueExpenses[i];
                    // Asegurarse de que la fecha sea un objeto Date válido
                    let fechaGasto: Date;
                    try {
                        fechaGasto = new Date(expense.fecha);
                        // Verificar si la fecha es válida
                        if (isNaN(fechaGasto.getTime())) {
                            // Si no es válida, usar la fecha actual
                            fechaGasto = new Date();
                        }
                    } catch (e) {
                        // Si hay un error al crear la fecha, usar la fecha actual
                        fechaGasto = new Date();
                    }

                    const docData = {
                        ownerId: user.uid,
                        ...expense,
                        fecha: fechaGasto,
                        fechaCreacion: serverTimestamp(),
                    };
                    await addDoc(collection(db, 'expenses'), docData);

                    // Actualizar progreso
                    const progress = 60 + Math.round((i / uniqueExpenses.length) * 40);
                    setUploadProgress(progress);
                    setUploadStatus(`Guardando gasto ${i + 1} de ${uniqueExpenses.length}...`);
                }

                if (duplicateExpenses.length > 0) {
                    toast({
                        title: 'Importación Parcial Completada',
                        description: `${uniqueExpenses.length} gastos únicos han sido importados. ${duplicateExpenses.length} gastos duplicados fueron omitidos.`,
                    });
                } else {
                    toast({
                        title: 'Importación de PDF Completada',
                        description: `${result.data.expenses.length} gastos han sido importados con éxito desde el PDF.`,
                    });
                }
            } else {
                toast({ title: 'Importación Finalizada', description: 'No se encontraron gastos para importar en el PDF.' });
            }

            setUploadProgress(100);
            setUploadStatus('Importación completada');
            setTimeout(() => {
                setIsUploadingMulti(false);
                setUploadStatus('');
                onClose();
            }, 1000);
        };

    } else { // Assume CSV
        reader.readAsText(multiFile);
        reader.onload = async (e) => {
            setUploadProgress(10);
            setUploadStatus('Leyendo archivo CSV...');

            const csvContent = e.target?.result as string;
            if (!csvContent) {
                toast({ variant: 'destructive', title: 'Error de Lectura', description: 'No se pudo leer el contenido del archivo.' });
                setIsUploadingMulti(false);
                setUploadStatus('');
                return;
            }

            setUploadProgress(20);
            setUploadStatus('Procesando datos...');

            const result = await processCsvExpensesAction(csvContent);

            if (result.error) {
                toast({ variant: 'destructive', title: 'Error de Procesamiento', description: result.error });
                setIsUploadingMulti(false);
                setUploadStatus('');
                return;
            }

            if (result.data && result.data.expenses.length > 0) {
                setUploadProgress(40);
                setUploadStatus(`Detectando duplicados entre ${result.data.expenses.length} gastos...`);

                // Detectar duplicados antes de guardar
                const { uniqueExpenses, duplicateExpenses, duplicateDetails } = detectDuplicateExpenses(result.data.expenses, expenses);

                // Confirmar con el usuario si hay duplicados
                if (duplicateExpenses.length > 0) {
                    // Crear una lista de los duplicados para mostrar al usuario
                    const duplicateList = duplicateDetails.map(detail =>
                        `- ${detail.nuevo.proveedor} - ${detail.nuevo.importe.toFixed(2)}€ - ${new Date(detail.nuevo.fecha).toLocaleDateString()}`
                    ).join('\n');

                    const confirmImport = window.confirm(
                        `Se han detectado ${duplicateExpenses.length} gasto(s) duplicado(s):\n${duplicateList}\n\n¿Deseas importar solo los ${uniqueExpenses.length} gastos únicos restantes?`
                    );

                    if (!confirmImport) {
                        setIsUploadingMulti(false);
                        setUploadStatus('');
                        return; // Cancelar la operación
                    }
                }

                setUploadProgress(60);
                setUploadStatus(`Guardando ${uniqueExpenses.length} gastos...`);

                // Procesar los gastos de forma incremental para mostrar progreso
                for (let i = 0; i < uniqueExpenses.length; i++) {
                    const expense = uniqueExpenses[i];
                    // Asegurarse de que la fecha sea un objeto Date válido
                    let fechaGasto: Date;
                    try {
                        fechaGasto = new Date(expense.fecha);
                        // Verificar si la fecha es válida
                        if (isNaN(fechaGasto.getTime())) {
                            // Si no es válida, usar la fecha actual
                            fechaGasto = new Date();
                        }
                    } catch (e) {
                        // Si hay un error al crear la fecha, usar la fecha actual
                        fechaGasto = new Date();
                    }

                    const docData = {
                        ownerId: user.uid,
                        ...expense,
                        fecha: fechaGasto,
                        fechaCreacion: serverTimestamp(),
                    };
                    await addDoc(collection(db, 'expenses'), docData);

                    // Actualizar progreso
                    const progress = 60 + Math.round((i / uniqueExpenses.length) * 40);
                    setUploadProgress(progress);
                    setUploadStatus(`Guardando gasto ${i + 1} de ${uniqueExpenses.length}...`);
                }

                if (duplicateExpenses.length > 0) {
                    toast({
                        title: 'Importación Parcial Completada',
                        description: `${uniqueExpenses.length} gastos únicos han sido importados. ${duplicateExpenses.length} gastos duplicados fueron omitidos.`,
                    });
                } else {
                    toast({
                        title: 'Importación Completada',
                        description: `${result.data.expenses.length} gastos han sido importados con éxito.`,
                    });
                }
            } else {
                toast({ title: 'Importación Finalizada', description: 'No se encontraron gastos para importar en el archivo.' });
            }

            setUploadProgress(100);
            setUploadStatus('Importación completada');
            setTimeout(() => {
                setIsUploadingMulti(false);
                setUploadStatus('');
                onClose();
            }, 1000);
        };
    }
  };

  const getCameraPermission = useCallback(async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCameraPermission(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error al acceder a la cámara:', error);
        setHasCameraPermission(false);
      }
    }, []);

  useEffect(() => {
    if (isOpen && view === 'camera') {
        getCameraPermission();
    } else {
        stopCamera();
    }
    return () => {
        stopCamera();
    }
  }, [isOpen, view, getCameraPermission, stopCamera]);

  const handleCaptureAndScan = () => {
      if (!videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
          context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
          const dataUri = canvas.toDataURL('image/jpeg');
          processReceiptDataUri(dataUri);
      }
  };


  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500"></div>
        <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Terminal className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                Registrar/Importar Gastos
              </DialogTitle>
              <DialogDescription className="text-gray-600 dark:text-gray-400 mt-1">
                Añade un gasto manualmente, escanéalo con IA o importa múltiples gastos desde un CSV.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Tabs value={view} onValueChange={(v) => setView(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="form">Formulario</TabsTrigger>
                <TabsTrigger value="camera">Escanear Ticket</TabsTrigger>
                <TabsTrigger value="multi-upload">Importar Archivo</TabsTrigger>
            </TabsList>
            <TabsContent value="form" className="pt-4 space-y-4 max-h-[60vh] overflow-y-auto -mr-6 pr-6">
                {scanError && (
                    <Alert variant="destructive">
                        <Terminal className="h-4 w-4" />
                        <AlertTitle>Error de Escaneo</AlertTitle>
                        <AlertDescription>{scanError}</AlertDescription>
                    </Alert>
                )}

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4 text-blue-500" />
                        <Label htmlFor="date" className="font-semibold text-gray-800 dark:text-gray-200">Fecha *</Label>
                    </div>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn("w-full justify-start text-left font-normal border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700", !date && "text-muted-foreground")}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={date}
                              onSelect={setDate}
                              initialFocus
                              fromYear={2020}
                              toYear={new Date().getFullYear() + 1}
                              captionLayout="dropdown-buttons"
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

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <ScanLine className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="category" className="font-semibold text-gray-800 dark:text-gray-200">Categoría *</Label>
                        </div>
                        <Select value={category} onValueChange={setCategory}>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecciona una categoría" />
                            </SelectTrigger>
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

                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Terminal className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="proveedor" className="font-semibold text-gray-800 dark:text-gray-200">Proveedor *</Label>
                        </div>
                        <Input
                            id="proveedor"
                            placeholder="Ej: Amazon, Ferretería Paco"
                            value={proveedor}
                            onChange={(e) => setProveedor(e.target.value)}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <Terminal className="h-4 w-4 text-blue-500" />
                        <Label htmlFor="descripcion" className="font-semibold text-gray-800 dark:text-gray-200">Descripción</Label>
                    </div>
                    <Textarea
                        id="descripcion"
                        placeholder="Detalles del gasto..."
                        value={descripcion}
                        onChange={(e) => setDescripcion(e.target.value)}
                        className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Terminal className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="supplier-cif" className="font-semibold text-gray-800 dark:text-gray-200">CIF/NIF Proveedor</Label>
                        </div>
                        <Input
                            id="supplier-cif"
                            placeholder="Ej: B12345678 (opcional)"
                            value={supplierCif}
                            onChange={(e) => setSupplierCif(e.target.value)}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>

                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-start gap-3 pt-1">
                            <Checkbox
                                id="create-supplier-contact"
                                checked={createSupplierContact}
                                onCheckedChange={(checked) => setCreateSupplierContact(checked === true)}
                            />
                            <div className="space-y-1 leading-none">
                                <Label htmlFor="create-supplier-contact" className="font-semibold text-gray-800 dark:text-gray-200">
                                    Añadir proveedor al CRM si no existe
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    Se comprobará por CIF/NIF y nombre para evitar duplicados.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <FileSpreadsheet className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="numero-factura" className="font-semibold text-gray-800 dark:text-gray-200">Número de Factura</Label>
                        </div>
                        <Input
                            id="numero-factura"
                            value={numeroFactura}
                            onChange={(e) => setNumeroFactura(e.target.value)}
                            placeholder="Número de factura del proveedor (opcional)"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>

                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Terminal className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="importe" className="font-semibold text-gray-800 dark:text-gray-200">Importe (€) *</Label>
                        </div>
                        <Input
                            id="importe"
                            type="number"
                            placeholder="Ej: 75.50"
                            value={importe}
                            onChange={(e) => setImporte(e.target.value)}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Terminal className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="porcentaje-iva" className="font-semibold text-gray-800 dark:text-gray-200">IVA (%)</Label>
                        </div>
                        <Input
                            id="porcentaje-iva"
                            type="number"
                            placeholder="Ej: 21"
                            value={porcentajeIva}
                            onChange={handlePorcentajeIvaChange}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>

                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Terminal className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="impuestos" className="font-semibold text-gray-800 dark:text-gray-200">Impuestos (€)</Label>
                        </div>
                        <Input
                            id="impuestos"
                            type="number"
                            placeholder="Ej: 21.00 (21%)"
                            value={impuestos}
                            onChange={handleImpuestosChange}
                            readOnly
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700"
                        />
                    </div>
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <Terminal className="h-4 w-4 text-blue-500" />
                        <Label htmlFor="metodo-pago" className="font-semibold text-gray-800 dark:text-gray-200">Método Pago *</Label>
                    </div>
                    <Select value={metodoPago} onValueChange={setMetodoPago}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecciona un método" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Tarjeta de Crédito">Tarjeta de Crédito</SelectItem>
                            <SelectItem value="Tarjeta de Débito">Tarjeta de Débito</SelectItem>
                            <SelectItem value="Efectivo">Efectivo</SelectItem>
                            <SelectItem value="Transferencia">Transferencia</SelectItem>
                            <SelectItem value="Paypal">Paypal</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={handleClose} disabled={isSaving}>
                        Cancelar
                    </Button>
                    <Button onClick={handleRegister} disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSaving ? 'Guardando...' : 'Registrar Gasto'}
                    </Button>
                </DialogFooter>
            </TabsContent>
            <TabsContent value="camera" className="pt-4 space-y-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <VideoOff className="h-4 w-4 text-blue-500" />
                        <Label className="font-semibold text-gray-800 dark:text-gray-200">Cámara</Label>
                    </div>
                    <div className="relative aspect-video bg-muted rounded-md flex items-center justify-center overflow-hidden">
                        <video ref={videoRef} className={cn("w-full h-full object-cover", hasCameraPermission === null || hasCameraPermission === false ? 'hidden' : 'block')} autoPlay muted playsInline />
                        <canvas ref={canvasRef} className="hidden" />
                        {hasCameraPermission === false && (
                            <div className="absolute flex flex-col items-center text-muted-foreground p-4 text-center">
                                <VideoOff className="h-12 w-12" />
                                <p className="mt-2 text-sm">Cámara no disponible.</p>
                                 <p className="text-xs mt-1">Asegúrate de haber concedido permisos en tu navegador.</p>
                            </div>
                        )}
                         {hasCameraPermission === null && (
                            <div className="absolute flex flex-col items-center text-muted-foreground">
                                <Loader2 className="h-8 w-8 animate-spin" />
                                <p className="mt-2 text-sm">Accediendo a la cámara...</p>
                            </div>
                        )}
                    </div>
                    <Button className="w-full" disabled={!hasCameraPermission || isScanning} onClick={handleCaptureAndScan}>
                        {isScanning ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Escaneando...</>
                        ) : (
                            <><ScanLine className="mr-2 h-4 w-4" /> Capturar y escanear</>
                        )}
                    </Button>
                </div>
            </TabsContent>
             <TabsContent value="multi-upload" className="pt-4 space-y-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 text-blue-500" />
                        <Label htmlFor="multi-file-upload" className="font-semibold text-gray-800 dark:text-gray-200">Importar Archivo (CSV, PDF)</Label>
                    </div>
                    <Input
                        id="multi-file-upload"
                        type="file"
                        onChange={handleMultiFileChange}
                        accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, application/pdf"
                        className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                    {isUploadingMulti && (
                        <div className="space-y-2 pt-2">
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div
                                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-in-out"
                                    style={{ width: `${uploadProgress}%` }}
                                ></div>
                            </div>
                            {uploadStatus && (
                                <p className="text-sm text-muted-foreground text-center">{uploadStatus}</p>
                            )}
                        </div>
                    )}
                    <Button onClick={handleMultiImport} className="w-full mt-2" disabled={!multiFile || isUploadingMulti}>
                    {isUploadingMulti ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileSpreadsheet className="mr-2 h-4 w-4" />}
                    {isUploadingMulti ? 'Procesando...' : `Iniciar Importación`}
                    </Button>
                </div>
                 <DialogFooter className="pt-4">
                    <Button variant="outline" onClick={handleClose}>Cerrar</Button>
                </DialogFooter>
            </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
