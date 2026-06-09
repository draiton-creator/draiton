import { z } from 'zod';

/**
 * Esquema para una extensión en el catálogo de extensiones disponibles.
 * Esto se almacenará en una colección central de Firestore (ej: 'extensions_catalog').
 * Representa la información pública de una extensión.
 */
export const ExtensionSchema = z.object({
  id: z.string().min(1, 'El ID es obligatorio'),
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'La versión debe seguir el formato semántico (ej: 1.0.0)'),
  description: z.string().max(500, 'La descripción no puede exceder los 500 caracteres').optional(),
  iconUrl: z.string().url('La URL del icono debe ser válida').optional(),
  author: z.string().optional(),
  packageUrl: z.string().url('La URL del paquete debe ser válida').optional(), // Opcional para 'Próximamente'
  active: z.boolean().default(true),
  type: z.enum(['free', 'paid']).default('free'),
  price: z.number().optional(),
  priceUnit: z.enum(['monthly', 'yearly', 'per_employee_monthly', 'per_employee_yearly', 'per_user']).optional(),
  isComingSoon: z.boolean().optional().default(false),
  category: z.string().optional(),
  benefits: z.array(z.string()).optional(),
  compatibility: z.array(z.string()).optional(),
  installationInstructions: z.string().optional(),
  createdAt: z.any().optional(), 
  updatedAt: z.any().optional(),
});

export type Extension = z.infer<typeof ExtensionSchema>;

/**
 * Esquema para el registro de una extensión instalada por un usuario.
 */
export const UserExtensionInstallationSchema = z.object({
  installationId: z.string().min(1, 'El ID de instalación es obligatorio'),
  extensionId: z.string().min(1, 'El ID de la extensión es obligatorio'),
  userId: z.string().min(1, 'El ID del usuario es obligatorio'),
  installedAt: z.any(), // Se usará `FieldValue.serverTimestamp()`
  settings: z.record(z.any()).optional(),
  enabled: z.boolean().default(true),
});

export type UserExtensionInstallation = z.infer<typeof UserExtensionInstallationSchema>;

/**
 * Esquema para la carga de una nueva extensión desde el panel de administración.
 */
export const CreateExtensionFormSchema = z.object({
  name: ExtensionSchema.shape.name,
  version: ExtensionSchema.shape.version,
  description: ExtensionSchema.shape.description,
  iconUrl: ExtensionSchema.shape.iconUrl.optional(),
  author: ExtensionSchema.shape.author,
  packageUrl: ExtensionSchema.shape.packageUrl.optional(),
  type: ExtensionSchema.shape.type,
  price: z.string().transform((val, ctx) => {
    const parsed = parseFloat(val);
    if (isNaN(parsed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El precio debe ser un número',
      });
      return z.NEVER;
    }
    return parsed;
  }).optional(),
  priceUnit: ExtensionSchema.shape.priceUnit.optional(),
  isComingSoon: ExtensionSchema.shape.isComingSoon,
  category: ExtensionSchema.shape.category.optional(),
  benefits: z.string().optional(),
  compatibility: z.string().optional(),
  installationInstructions: z.string().optional(),
});

export type CreateExtensionForm = z.infer<typeof CreateExtensionFormSchema>;
