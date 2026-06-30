import { doc, updateDoc } from "firebase/firestore";
import { db } from "./config";


export type Address = {
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    province?: string;
    postalCode?: string;
    country?: string;
};

export type HolidayType = 'national' | 'regional' | 'local';

export type Holiday = {
    date: string; // ISO string or YYYY-MM-DD
    name: string;
    type: HolidayType;
};

export type InvoiceSeries = {
  id: string;
  name: string; // Nombre descriptivo para distinguir series (ej: "IVA 21%", "Formación 0%")
  prefix: string;
  nextNumber: number;
  useYear: boolean;
  isDefault: boolean; // Indica si es la serie por defecto para este tipo de documento
};

export type InvoiceSeriesSettings = {
  factura?: InvoiceSeries[];
  presupuesto?: InvoiceSeries[];
  'nota-credito'?: InvoiceSeries[];
  recurrente?: InvoiceSeries[];
};

export type CompanySettings = {
    name?: string;
    cif?: string;
    address?: Address;
    brandColor?: string;
    iban?: string;
    logoUrl?: string;
    terminos?: string;
    phone?: string;
    convenio?: string;
    /** @deprecated Migrado a verifactiStatus en users/{uid} (campo plano). Mantener para compatibilidad hacia atrás. */
    verifactuByDefault?: boolean;
    holidays?: Holiday[];
    invoiceSeries?: InvoiceSeriesSettings;
}

export type UserProfileData = {
    displayName?: string;
    photoURL?: string;
}

export async function updateUserProfile(userId: string, data: UserProfileData) {
    if (!db) {
        throw new Error("La base de datos no está inicializada.");
    }
    if (!userId) {
        throw new Error("Se requiere el ID de usuario.");
    }

    const userDocRef = doc(db, 'users', userId);
    await updateDoc(userDocRef, data);
}

// Nueva función para actualizar la configuración de series de facturación
export async function updateUserInvoiceSeries(userId: string, invoiceSeries: InvoiceSeriesSettings) {
  if (!db) {
    throw new Error("La base de datos no está inicializada.");
  }
  if (!userId) {
    throw new Error("Se requiere el ID de usuario.");
  }

  const userDocRef = doc(db, 'users', userId);
  await updateDoc(userDocRef, {
    'company.invoiceSeries': invoiceSeries
  });
}

