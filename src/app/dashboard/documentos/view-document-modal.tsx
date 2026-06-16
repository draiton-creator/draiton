
'use client';

import { useContext, useRef, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, isValid } from "date-fns"
import { es } from "date-fns/locale"
import type { Document, DocumentType, DocumentStatus } from './page';
import { cn } from '@/lib/utils';
import { Printer, Download, Loader2, Landmark, FileText, Mail, Phone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useState } from 'react';
import type { Address } from '@/lib/firebase/user-settings-actions';
import { safeToFixed } from '@/lib/number-utils';


interface ViewDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
}

const getBadgeClass = (estado?: DocumentStatus) => {
  switch (estado?.toLowerCase()) {
    case 'pagado':
    case 'aceptado':
    case 'aplicado':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pendiente':
    case 'enviado':
    case 'emitido':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'vencido':
    case 'rechazado':
    case 'impagada':
      return 'bg-red-100 text-red-800 border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getDocumentTypeLabel = (type?: DocumentType) => {
    switch (type) {
        case 'factura': return 'Factura';
        case 'presupuesto': return 'Presupuesto';
        case 'nota-credito': return 'Nota de Crédito';
        case 'recurrente': return 'Factura Recurrente';
        default: return 'Documento';
    }
}

const formatAddress = (address?: Address) => {
    if (!address) return 'Dirección no disponible';
    const parts = [
        address.addressLine1,
        address.addressLine2,
        address.city,
        address.province,
        address.postalCode,
        address.country,
    ];
    return parts.filter(Boolean).join(', ');
};

const renderInlineDescription = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g).filter(Boolean);
    return parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }
        return <span key={index}>{part}</span>;
    });
};

const renderFormattedDescription = (description: string) => {
    const lines = description.split('\n');
    const renderedLines: ReactNode[] = [];
    let listItems: string[] = [];

    const flushList = () => {
        if (listItems.length === 0) return;
        renderedLines.push(
            <ul key={`list-${renderedLines.length}`} className="list-disc pl-5 my-1 space-y-0.5">
                {listItems.map((item, index) => (
                    <li key={index}>{renderInlineDescription(item)}</li>
                ))}
            </ul>
        );
        listItems = [];
    };

    lines.forEach((line, index) => {
        if (line.startsWith('- ')) {
            listItems.push(line.slice(2));
            return;
        }

        flushList();

        if (line.startsWith('### ')) {
            renderedLines.push(<p key={index} className="font-semibold text-sm">{renderInlineDescription(line.slice(4))}</p>);
            return;
        }

        renderedLines.push(<p key={index}>{line ? renderInlineDescription(line) : '\u00A0'}</p>);
    });

    flushList();

    return <div className="space-y-1">{renderedLines}</div>;
};

export function ViewDocumentModal({ isOpen, onClose, document }: ViewDocumentModalProps) {
  const { toast } = useToast();
  const { user } = useContext(AuthContext);
  const companyData = user?.company;
  const printableAreaRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);


  const handleDownloadPdf = async () => {
    const element = printableAreaRef.current;
    if (!element || !document) return;
    setIsDownloading(true);

    try {
        // Si hay un código QR, aseguramos que esté renderizado como imagen
        const qrElements = element.querySelectorAll('.react-qrcode-logo');
        if (qrElements.length > 0) {
            // Esperamos un poco más para asegurar que el QR esté completamente renderizado
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        const canvas = await html2canvas(element, {
            scale: 1.5,
            useCORS: true,
            backgroundColor: '#ffffff', // Fondo blanco para asegurar contraste
            height: element.scrollHeight,
            windowHeight: element.scrollHeight,
            // Opciones para manejar mejor los SVG
            onclone: (clonedDoc) => {
                // Asegurar que los códigos QR se rendericen como imágenes
                const qrCodes = clonedDoc.querySelectorAll('canvas[data-vqr]');
                if (qrCodes.length > 0) {
                    // Forzar renderizado de QR codes
                    setTimeout(() => {}, 100);
                }
                const logoImages = clonedDoc.querySelectorAll('img[data-pdf-company-logo]');
                logoImages.forEach((logo) => {
                    const logoElement = logo as HTMLImageElement;
                    logoElement.style.width = '96px';
                    logoElement.style.height = '96px';
                    logoElement.style.maxWidth = '96px';
                    logoElement.style.maxHeight = '96px';
                    logoElement.style.minWidth = '96px';
                    logoElement.style.minHeight = '96px';
                    logoElement.style.objectFit = 'contain';
                    logoElement.style.objectPosition = 'center center';
                    logoElement.style.display = 'block';
                });
            }
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.82);
        const pdf = new jsPDF('p', 'mm', 'a4');

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgProps = pdf.getImageProperties(imgData);
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        let heightLeft = pdfHeight;
        let position = 0;

        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight, undefined, 'FAST');
        heightLeft -= pdf.internal.pageSize.getHeight();

        while (heightLeft > 0) {
            position = heightLeft - pdfHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight, undefined, 'FAST');
            heightLeft -= pdf.internal.pageSize.getHeight();
        }

        const docTypeLabel = getDocumentTypeLabel(document.tipo) || 'Documento';
        pdf.save(`${docTypeLabel}-${document.numero}.pdf`);

    } catch (error) {
        console.error("Error al generar el PDF:", error);
        toast({
            variant: 'destructive',
            title: 'Error en la Descarga',
            description: 'No se pudo generar el PDF. Inténtalo de nuevo.',
        });
    } finally {
        setIsDownloading(false);
    }
  };
  
  if (!isOpen || !document || !user) return null;


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col @container">
        <DialogHeader className="px-6 pt-6">
            <div className="flex justify-between items-start">
                <div className="space-y-1">
                    <DialogTitle>
                        {getDocumentTypeLabel(document.tipo)}: {document.numero}
                    </DialogTitle>
                     <DialogDescription>
                        Vista previa del documento emitido para <span className="font-semibold">{document.cliente}</span>.
                    </DialogDescription>
                </div>
                 <div className="flex justify-start pt-2">
                     <Badge variant="outline" className={cn('text-base', getBadgeClass(document.estado))}>{document.estado}</Badge>
                </div>
            </div>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-2 -mr-6 py-4 space-y-6 bg-background">
             <div ref={printableAreaRef} id="printable-area" className="p-8 bg-white text-black text-sm">
                 <header style={{ borderTop: `4px solid ${companyData?.brandColor || 'hsl(var(--primary))'}` }} className="grid grid-cols-2 gap-8 mb-8 pb-4 border-b">
                    <div className="flex items-center">
                        {companyData?.logoUrl ? (
                            <img src={companyData.logoUrl} alt="Logo de la empresa" width={96} height={96} data-pdf-company-logo style={{ width: '96px', height: '96px', maxWidth: '96px', maxHeight: '96px', minWidth: '96px', minHeight: '96px', objectFit: 'contain', objectPosition: 'center center', display: 'block' }} />
                        ) : (
                            <div className="w-24 h-16 bg-gray-100 rounded-md flex items-center justify-center">
                                <FileText className="h-8 w-8 text-gray-400" />
                            </div>
                        )}
                    </div>
                    <div className="text-right">
                        <h2 className="font-bold text-lg">{companyData?.name || 'Tu Empresa S.L.'}</h2>
                        <div className="text-xs text-gray-600 mt-1">
                            <p>{companyData?.cif || 'CIF no disponible'}</p>
                            <p className="whitespace-pre-wrap">{formatAddress(companyData?.address)}</p>
                            {document.showEmisorEmail && document.emisorEmail && <p>{document.emisorEmail}</p>}
                            {document.showEmisorPhone && document.emisorTelefono && <p>{document.emisorTelefono}</p>}
                        </div>
                    </div>
                 </header>

                <div className="grid grid-cols-2 gap-8 mb-8">
                     <div className="space-y-1">
                        <h3 className="font-semibold text-gray-500 text-xs uppercase tracking-wider mb-2">Factura a:</h3>
                        <p className="font-bold text-base">{document.cliente}</p>
                        <p className="text-gray-600 whitespace-pre-wrap">{formatAddress(document.clienteDireccion)}</p>
                        {document.clienteCif && <p className="text-gray-600">CIF/NIF: {document.clienteCif}</p>}
                        {document.showClientEmail && document.clienteEmail && <p className="flex items-center gap-2 text-gray-600"><Mail className="h-3 w-3"/> {document.clienteEmail}</p>}
                        {document.showClientPhone && document.clienteTelefono && <p className="flex items-center gap-2 text-gray-600"><Phone className="h-3 w-3"/> {document.clienteTelefono}</p>}
                    </div>
                     <div className="space-y-2 text-right">
                        <div className="grid grid-cols-2">
                            <span className="font-semibold text-gray-500">Nº Factura:</span>
                            <span className="font-medium">{document.numero}</span>
                        </div>
                        <div className="grid grid-cols-2">
                            <span className="font-semibold text-gray-500">Fecha Emisión:</span>
                            <span className="font-medium">{isValid(document.fechaEmision) ? format(document.fechaEmision, "dd/MM/yyyy", { locale: es }) : 'Fecha inválida'}</span>
                        </div>
                         {document.fechaVto && isValid(new Date(document.fechaVto)) && (
                            <div className="grid grid-cols-2">
                                <span className="font-semibold text-gray-500">Fecha Vencimiento:</span>
                                <span className="font-medium">{format(new Date(document.fechaVto), "dd/MM/yyyy", { locale: es })}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-b border-t">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-gray-50">
                                <TableHead className="text-black font-semibold">Descripción</TableHead>
                                <TableHead className="text-center text-black font-semibold">Cantidad</TableHead>
                                <TableHead className="text-right text-black font-semibold">P. Unitario</TableHead>
                                <TableHead className="text-right text-black font-semibold">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {document.lineas && document.lineas.map((line, index) => (
                                <TableRow key={index} className="border-b">
                                    <TableCell className="font-medium py-3">{renderFormattedDescription(line.description)}</TableCell>
                                    <TableCell className="text-center py-3">{safeToFixed(line.quantity, 0)} {line.unit !== 'cantidad' ? line.unit : ''}</TableCell>
                                    <TableCell className="text-right py-3">{safeToFixed(line.unitPrice)} {document.moneda}</TableCell>
                                    <TableCell className="text-right font-medium py-3">{safeToFixed(line.total)} {document.moneda}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                
                 <div className="flex justify-end pt-8">
                    <div className="w-full max-w-sm space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Subtotal</span>
                            <span>{safeToFixed(document.subtotal)} {document.moneda}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">IVA</span>
                            <span>{safeToFixed(document.impuestos)} {document.moneda}</span>
                        </div>
                        <Separator className="bg-gray-300 my-2"/>
                        <div className="flex justify-between text-lg font-bold">
                            <span>TOTAL</span>
                            <span>{safeToFixed(document.importe)} {document.moneda}</span>
                        </div>
                    </div>
                </div>
                
                 <footer className="border-t mt-12 pt-6 space-y-6 text-xs text-gray-500">
                    {document.iban && (
                        <div className="space-y-1">
                            <h4 className="font-semibold text-black text-sm flex items-center gap-2 mb-1"><Landmark className="h-4 w-4"/> Forma de pago</h4>
                            <p>Transferencia bancaria a la cuenta:</p>
                            <p className="font-mono text-black">{document.iban}</p>
                        </div>
                    )}
                     {document.terminos && (
                        <div className="space-y-1">
                            <h4 className="font-semibold text-black text-sm flex items-center gap-2 mb-1"><FileText className="h-4 w-4"/> Términos y condiciones</h4>
                            <p className="whitespace-pre-wrap">{document.terminos}</p>
                        </div>
                    )}
                </footer>
                
                <div className="text-center mt-16 pt-4 border-t text-xs text-gray-500">
                    <p>{companyData?.name} - CIF/NIF: {companyData?.cif} - {formatAddress(companyData?.address)}</p>

                    {/* Información de Verifactu */}
                    {document.verifactuQR && (
                        <div className="mt-6 flex flex-col items-center">
                            <div className="mb-2 flex flex-col items-center">
                                {/* Mostrar el código QR solo si el contenido no es una imagen base64 */}
                                {!document.verifactuQR.startsWith('iVBORw0KGgo') && !document.verifactuQR.startsWith('/9j/') && (
                                    <QRCodeSVG
                                        value={document.verifactuQR}
                                        size={100}
                                        level="L"
                                        includeMargin={true}
                                        className="border rounded p-2 bg-white"
                                    />
                                )}
                            </div>
                            <p className="text-xs text-gray-600 mb-1">Verifica esta factura en la AEAT</p>
                            {document.verifactuChainHash && (
                                <p className="text-xs text-gray-500 mt-1">Huella: {document.verifactuChainHash.substring(0, 30)}...</p>
                            )}
                            {document.verifactuDate && (
                                <p className="text-xs text-gray-500 mt-1">Fecha de registro: {format(new Date(document.verifactuDate), "dd/MM/yyyy HH:mm", { locale: es })}</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
        <DialogFooter className="print:hidden p-6 border-t">
            <Button variant="outline" onClick={handleDownloadPdf} disabled={isDownloading}>
                {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Download className="mr-2 h-4 w-4"/>}
                {isDownloading ? 'Generando...' : 'Descargar PDF'}
            </Button>
            <Button onClick={onClose}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
