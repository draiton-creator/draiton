# Migración: verifactuByDefault → verifactiStatus

## Fecha
Pendiente de ejecución (no ejecutar hasta revisión)

## Descripción
Migración de campos de Verifactu desde `company.verifactuByDefault` (booleano dentro de objeto anidado) a campos planos en `users/{uid}` para soportar el nuevo modelo de gestión de Verifacti.

## Campos nuevos en `users/{uid}`
| Campo | Tipo | Descripción |
|---|---|---|
| `verifactiStatus` | `'inactive' \| 'pending_mandate' \| 'active' \| 'suspended'` | Estado del servicio Verifacti |
| `verifactiNifId` | `string` | ID del NIF en Verifacti |
| `verifactiApiKey` | `string` | API key específica del NIF del usuario |
| `verifactiMandateAcceptedAt` | `Timestamp` | Fecha de aceptación del mandato |
| `verifactiMandateAcceptedBy` | `string` | UID o email del usuario que aceptó |
| `verifactiMandatePdfUrl` | `string` | URL del PDF del mandato en Storage |
| `verifactiSuspendedAt` | `Timestamp` | Fecha de suspensión |
| `verifactiSuspendedReason` | `string` | Motivo: `past_due`, `canceled`, `unpaid`, `manual` |
| `verifactiMigratedAt` | `string` (ISO) | Timestamp de la migración (temporal, se elimina en rollback) |
| `verifactiMigratedFrom` | `string` | Origen de la migración (temporal, se elimina en rollback) |

## Script
- **Endpoint:** `GET /api/admin/migrate-verifacti`
- **Migrar:** `GET /api/admin/migrate-verifacti?action=migrate`
- **Deshacer:** `GET /api/admin/migrate-verifacti?action=rollback`

## Criterios de migración
- Solo usuarios con `company.verifactuByDefault === true` Y sin `verifactiStatus` existente
- Se establece `verifactiStatus = 'active'` (ya estaban usando Verifactu)
- No se elimina `company.verifactuByDefault` (compatibilidad hacia atrás)

## Log de migración
Cada ejecución guarda un documento en `migration_logs/{auto-id}` con:
- `action`: `migrate` | `rollback`
- `migrationName`: `verifactuByDefault_to_verifactiStatus`
- `migratedCount`: número de usuarios afectados
- `migratedUsers`: array con `{ uid, email, previousStatus }`
- `timestamp`: ISO string
- `reversed`: boolean

## Resultado de la ejecución
<!-- Rellenar después de ejecutar la migración -->
- Fecha de ejecución: ___
- Usuarios migrados: ___
- IDs migrados: ___
- Log ID en Firestore: ___
