'use client';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { Contact } from "../contactos/page";

interface DuplicateContactModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirmUpdate: () => void;
    onConfirmNew: () => void;
    existingContact: Contact | null;
    newContactName: string;
}

export function DuplicateContactModal({
    isOpen,
    onClose,
    onConfirmUpdate,
    onConfirmNew,
    existingContact,
    newContactName,
}: DuplicateContactModalProps) {
    if (!existingContact) return null;

    return (
        <AlertDialog open={isOpen} onOpenChange={onClose}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Posible contacto duplicado</AlertDialogTitle>
                    <AlertDialogDescription className="space-y-4 pt-2">
                        <p>
                            Hemos detectado que ya existe un contacto con un nombre muy similar en tu base de datos.
                        </p>
                        <div className="bg-muted p-4 rounded-md space-y-2 text-sm">
                            <div className="grid grid-cols-[100px_1fr] gap-2 items-center">
                                <span className="font-semibold text-muted-foreground">Tu entrada:</span>
                                <span className="font-medium">{newContactName}</span>
                            </div>
                            <div className="grid grid-cols-[100px_1fr] gap-2 items-center">
                                <span className="font-semibold text-muted-foreground">Existente:</span>
                                <span className="font-medium">{existingContact.name}</span>
                            </div>
                        </div>
                        <p>
                            ¿Deseas actualizar el contacto existente con los nuevos datos o crear uno nuevo?
                        </p>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" onClick={onClose} className="sm:mr-auto">
                        Cancelar
                    </Button>
                    <Button variant="secondary" onClick={onConfirmNew}>
                        Crear como Nuevo
                    </Button>
                    <Button onClick={onConfirmUpdate}>
                        Actualizar Existente
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
