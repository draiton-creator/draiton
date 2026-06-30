# VERIFACTU — Checklist de Producción

## Estado: TEST (no desplegar en producción sin completar este checklist)

---

## 1. Variables de Entorno

### Obligatorias antes de producción
- [ ] `VERIFACTU_ENABLED=true` — Kill switch global. En test puede ser `true` o `false`.
- [ ] `VERIFACTU_MODE=test` → cambiar a `prod` para producción
- [ ] `VERIFACTI_MASTER_API_KEY` — API key de la cuenta de Verifacti (NO la de un NIF individual)
- [ ] `VERIFACTU_API_URL` — URL base de la API de Verifacti (`https://api.verifacti.com`)
- [ ] `VERIFACTU_API_KEY` — Mantener como fallback por compatibilidad, pero usar `VERIFACTI_MASTER_API_KEY`

### En apphosting.yaml (Cloud Secret Manager)
- [ ] Añadir `VERIFACTU_ENABLED` como secret
- [ ] Añadir `VERIFACTU_MODE` como secret (valor: `prod`)
- [ ] Añadir `VERIFACTI_MASTER_API_KEY` como secret
- [ ] Verificar que `VERIFACTU_API_URL` esté configurada

---

## 2. Firestore

### Índices
- [ ] Desplegar índices: `firebase deploy --only firestore:indexes`
- [ ] Verificar que el índice compuesto `invoices: userId + verifactuStatus + verifactuMonth` existe en producción
- [ ] Si el índice no existe, el primer query fallará con un link para crearlo manualmente desde Firebase Console

### Reglas de seguridad
- [ ] Desplegar reglas: `firebase deploy --only firestore:rules`
- [ ] Verificar que los campos `verifacti*` están protegidos de escritura del cliente en ambos bloques de reglas
- [ ] Campos protegidos: `verifactiStatus`, `verifactiNifId`, `verifactiApiKey`, `verifactiMandateAcceptedAt`, `verifactiMandateAcceptedBy`, `verifactiMandatePdfUrl`, `verifactiSuspendedAt`, `verifactiSuspendedReason`, `verifactiRepresentacionStatus`

### Migración de datos existentes
- [ ] Ejecutar migración: `POST /api/admin/migrate-verifacti` con `action: "migrate"`
- [ ] Verificar logs de migración en Firebase Console → Firestore → `migration_logs`
- [ ] Verificar que usuarios con `company.verifactuByDefault = true` ahora tienen `verifactiStatus = 'active'`
- [ ] Si algo falla, ejecutar rollback: `POST /api/admin/migrate-verifacti` con `action: "rollback"`

---

## 3. Verifacti — Configuración de cuenta

- [ ] Verificar que la cuenta de Verifacti está activa y en modo producción
- [ ] La `VERIFACTI_MASTER_API_KEY` debe ser de la cuenta principal, no de un NIF individual
- [ ] Confirmar que el entorno `prod` está disponible en Verifacti

### ⚠️ CRÍTICO: Entornos test y producción son SEPARADOS
- [ ] Los NIFs registrados en `test` NO existen en `prod` — deben registrarse de nuevo
- [ ] Las API keys de NIFs de `test` NO son válidas en `prod`
- [ ] Los usuarios activados en `test` deben volver a pasar por el flujo de activación en `prod`:
  1. Aceptar el mandato (nueva versión revisada por abogado)
  2. Registrar NIF en Verifacti (modo `prod`)
  3. Obtener nueva API key
  4. Firmar modelo de representación (el firmado en test NO es válido en prod)
- [ ] El campo `verifactiStatus` en Firestore NO distingue entre entornos — al pasar a prod, los usuarios con `verifactiStatus: 'active'` del test tendrán una API key inválida. Deben re-activar.
- [ ] Recomendado: antes de abrir prod, resetear `verifactiStatus` a `inactive` para todos los usuarios de test y obligar re-activación
- [ ] El modelo de representación firmado en test NO es válido para producción — debe firmarse de nuevo en prod

---

## 4. Modelo de Representación

- [ ] Cada NIF que vaya a emitir en producción debe tener el modelo de representación firmado
- [ ] El modelo firmado en test NO es válido para producción — debe firmarse de nuevo en prod
- [ ] Verificar que los usuarios pueden descargar el PDF desde la UI (Configuración → Empresa → Verifactu)
- [ ] Verificar que los usuarios pueden subir el PDF firmado
- [ ] Estado de representación debe pasar a `signed` en Firestore tras el envío

---

## 5. Stripe — Webhook y suspensión

- [ ] El webhook de Stripe debe estar configurado en el Dashboard apuntando a `https://draiton.es/api/webhooks/stripe`
- [ ] `STRIPE_WEBHOOK_SECRET` debe ser del endpoint del Dashboard, NO de `stripe listen` CLI
- [ ] Verificar que al cancelar una suscripción, el usuario pasa a `verifactiStatus: 'suspended'`
- [ ] Verificar que al reactivar una suscripción (`subscription.updated` con status `active`), el usuario pasa a `verifactiStatus: 'active'`
- [ ] Verificar que `invoice.payment_failed` suspende Verifacti
- [ ] Verificar que usuarios con `manualPlan` NO se suspenden por eventos de Stripe

---

## 6. API Endpoints — Verificación funcional

### /api/verifactu/emitir
- [ ] Kill switch: si `VERIFACTU_ENABLED=false`, devuelve 503
- [ ] Si `role` no es pro/empresa, devuelve 403
- [ ] Si `subscriptionStatus` no es active/trialing, devuelve 403
- [ ] Si `verifactiStatus` no es `active`, devuelve 403
- [ ] Si no hay `verifactiApiKey`, devuelve 403
- [ ] Si límite mensual (990) alcanzado, devuelve 403
- [ ] La factura se emite con la API key del usuario, no la master
- [ ] El campo `verifactuMonth` se guarda en el documento de factura (formato `YYYY-MM`)

### /api/verifactu/activate
- [ ] Solo usuarios pro/empresa con suscripción activa pueden activar
- [ ] Valida NIF en AEAT antes de registrar
- [ ] Guarda aceptación del mandato (IP, timestamp, versión)
- [ ] Registra NIF en Verifacti y obtiene API key
- [ ] Marca `verifactiStatus = 'active'` y guarda `verifactiApiKey`
- [ ] Si falla cualquier paso, vuelve a `inactive`

### /api/admin/activate-verifacti
- [ ] Solo admin puede activar
- [ ] No requiere mandato del cliente
- [ ] Marca `verifactiMandateAcceptedBy = 'admin:{adminId}'`

### /api/admin/assign-plan
- [ ] Al asignar plan manual, setea `subscriptionStatus: 'active'`
- [ ] Al revocar, borra `subscriptionStatus`
- [ ] Usuarios con plan manual pueden ver y activar Verifactu

### /api/verifactu/representacion/generar
- [ ] Solo usuarios con `verifactiStatus = 'active'` pueden generar
- [ ] Auto-detecta persona física vs jurídica por el NIF
- [ ] Devuelve PDF binario

### /api/verifactu/representacion/enviar
- [ ] Acepta FormData con PDF firmado
- [ ] Marca `verifactiRepresentacionStatus = 'signed'` tras éxito

---

## 7. UI — Verificación visual

### Configuración → Empresa
- [ ] Badge de estado Verifactu visible (Activo/Inactivo/Suspendido/Pendiente)
- [ ] Botón "Activar Verifactu" solo visible para pro/empresa con suscripción activa
- [ ] Botón deshabilitado si no hay NIF/CIF o razón social configurados
- [ ] Modal del mandato muestra 7 cláusulas
- [ ] Checkbox de aceptación requerido para activar
- [ ] Toggle "Verifactu por defecto" solo visible si `verifactiStatus = 'active'`
- [ ] Sección "Modelo de Representación" solo visible si `verifactiStatus = 'active'`
- [ ] Badge de representación: Sin firmar / Pendiente / Firmado / Rechazado
- [ ] Botón "Descargar PDF" genera y descarga el modelo
- [ ] Input para subir PDF firmado desaparece si ya está firmado

### Admin → Editar Usuario
- [ ] Botón "Activar Verifactu" visible en el formulario de edición
- [ ] Deshabilitado si el usuario no es pro/empresa

### Admin → Planes Manuales
- [ ] Al asignar plan, el usuario obtiene `subscriptionStatus: 'active'`
- [ ] El usuario puede ver el botón de activación de Verifactu tras recibir plan manual

---

## 8. Logging y Auditoría

- [ ] Todos los eventos de Verifacti se loguean en colección `verifacti_logs`
- [ ] Acciones logueadas: `activate`, `admin_activate`, `suspend`, `reactivate`, `representacion_signed`
- [ ] Cada log incluye: action, userId, nif, timestamp, y reason (en suspensión)
- [ ] Los logs de migración se guardan en `migration_logs`

---

## 9. Límites y Edge Cases

- [ ] Límite de 990 facturas por NIF por mes calendario (no rolling 30 días)
- [ ] El límite se reinicia automáticamente cada mes (campo `verifactuMonth` cambia)
- [ ] Si un usuario tiene varios NIFs (futuro), cada NIF tiene su propio límite
- [ ] Usuarios suspendidos no pueden emitir facturas Verifactu
- [ ] Usuarios con `manualPlan` no se suspenden por eventos de Stripe

---

## 10. Rotación de API Keys

- [ ] Si `VERIFACTI_MASTER_API_KEY` se compromete: actualizar env var y redeployar
- [ ] Las API keys individuales de los usuarios (`verifactiApiKey`) siguen funcionando tras rotar la master key
- [ ] Para rotar la API key de un usuario individual: re-ejecutar flujo de activación o llamar a `nifsClient.obtenerApiKey(nif)` desde backend
- [ ] No hay rotación automática programada — documentar el procedimiento manual

---

## 11. Rate Limiting y Health Check (Fase B — primera semana en producción)

### Rate limiting
- [ ] Añadir rate limiting en `/api/verifactu/emitir` (ej. max 10 requests/minuto por usuario)
- [ ] Añadir rate limiting en `/api/verifactu/activate` (ej. max 3 intentos/hora por usuario)
- [ ] Considerar usar middleware de Next.js o Firebase Cloud Functions para rate limiting

### Health check
- [ ] Añadir endpoint `/api/verifactu/health` que verifique conectividad con Verifacti
- [ ] Configurar alerta en Firebase Console si el health check falla 3 veces consecutivas
- [ ] Monitorear tasa de errores de `/api/verifactu/emitir` — si >5%, alertar
- [ ] Considerar cron job que verifique el estado de NIFs activos periódicamente

---

## 12. Orden de despliegue

1. [ ] Desplegar índices de Firestore
2. [ ] Desplegar reglas de Firestore
3. [ ] Ejecutar migración de datos existentes
4. [ ] Resetear `verifactiStatus` a `inactive` para usuarios de test (ver sección 3)
5. [ ] Cambiar `VERIFACTU_MODE` a `prod` en variables de entorno
6. [ ] Cambiar `VERIFACTU_ENABLED` a `true`
7. [ ] Confirmar que el mandato ha sido revisado por abogado y actualizar `mandate-text.json`
8. [ ] Rellenar datos legales de Draiton en `mandate-text.json` (razón social, CIF, dirección, ciudad)
9. [ ] Desplegar la aplicación
10. [ ] Verificar que el webhook de Stripe funciona (evento de prueba)
11. [ ] Activar Verifactu para un usuario de prueba en producción
12. [ ] Emitir una factura de prueba y verificar registro en AEAT
13. [ ] Monitorear logs de `verifacti_logs` durante las primeras 48h

---

## 13. Rollback

Si algo falla en producción:
1. Setear `VERIFACTU_ENABLED=false` → kill switch desactiva todo inmediatamente
2. Los usuarios existentes con `verifactiStatus = 'active'` no podrán emitir (503)
3. Las facturas ya emitidas y registradas en AEAT NO se ven afectadas
4. Para revertir migración: `POST /api/admin/migrate-verifacti` con `action: "rollback"`
5. Para desactivar un NIF específico en Verifacti: usar `nifsClient.desactivarNif(nif)` desde backend
