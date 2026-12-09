# Plan de Implementación: [TS-90] Visibilidad Total de Atletas para Admins, Filtro de Pago e Invitación por Correo con Cupones

**ID Tarea:** TS-90  
**Tarjeta Trello:** https://trello.com/c/zMSpUACL  
**Fecha:** 2026-12-09  
**Estado del Plan:** LISTO PARA IMPLEMENTACIÓN  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación
- **Problema que resuelve:** Los administradores necesitan visibilidad operativa total sobre todos los atletas registrados (no eliminados) desde el directorio, incluyendo los impagos, pendientes de verificación legal o con perfil privado, además de un filtro por estado de pago y una acción directa para enviar un correo institucional invitando a activar el plan (opcionalmente con un código de descuento activo).
- **Restricciones legales (LOPNNA / FIFA):**
  - La visibilidad ampliada, el filtro de pago y el envío de correos están estrictamente restringidos al rol `ADMIN`. Los `SCOUT` mantienen intactas sus reglas actuales de visibilidad.
  - Los correos se envían únicamente al titular adulto responsable (`TUTOR` o `ATHLETE` +18 autónomo) usando plantilla HTML institucional fija (sin texto libre ni lenguaje de intermediación FIFA).

---

## 2. Alcance Técnico y Arquitectura
- **Submódulos afectados:**
  - `talentus-scout-migrations` (`feature/TS-90-visibilidad-admin-invitacion-pago`)
  - `talentus-scout-be` (`feature/TS-90-visibilidad-admin-invitacion-pago`)
  - `talentus-scout-fe` (`feature/TS-90-visibilidad-admin-invitacion-pago`)
- **Dependencias:** `TS-13`, `TS-23`, `TS-69`, `TS-81`, `TS-83`.

---

## 3. Modelo de Datos y Migraciones (PostgreSQL Local — `dbmate`)
- Archivo: `talentus-scout-migrations/migrations/20261209150000_create_payment_invitation_logs.sql`
- Tabla `payment_invitation_logs`:
  - `id UUID PRIMARY KEY DEFAULT uuid_generate_v7()`
  - `athlete_id UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE`
  - `recipient_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `recipient_email VARCHAR(255) NOT NULL`
  - `sent_by_admin_id UUID REFERENCES users(id) ON DELETE SET NULL`
  - `discount_code_id UUID REFERENCES discount_codes(id) ON DELETE SET NULL`
  - `discount_code_snapshot VARCHAR(50)`
  - `sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP`
- Índice: `idx_payment_invitations_athlete_sent ON payment_invitation_logs (athlete_id, sent_at DESC)`.

---

## 4. Backend: Spring Boot 3 (Java 21)
- **Entidad y Repositorio:**
  - `PaymentInvitationLog` (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`) y `PaymentInvitationLogRepository` (`findFirstByAthleteIdOrderBySentAtDesc`).
- **Directorio de Scouts (`ScoutDirectoryController`, `ScoutDirectoryService`, `AthleteFilterCriteria`, `AthleteSpecifications`, `ScoutDirectoryAthleteItem`):**
  - Si `isAdmin`: consulta base `AthleteSpecifications.notDeleted()`, `birth-years` sobre todos los atletas no eliminados, y aplica filtro opcional `hasActiveSubscription` (`Boolean`). Si no es `ADMIN`, ignora `hasActiveSubscription`.
  - Exponer en `ScoutDirectoryAthleteItem` (y en `PublicAthleteResponse` para `ADMIN`): `hasActiveSubscription`, `legalVerificationStatus`, `isPublic`, `lastPaymentInvitationSentAt`, `lastPaymentInvitationCode`, `recipientEmail` (solo para `ADMIN`).
- **Cupones disponibles (`AdminDiscountCodeController` / `DiscountCodeService`):**
  - `GET /api/v1/admin/discount-codes/available` (`@PreAuthorize("hasRole('ADMIN')")`) retornando solo cupones activos (`isActive = true`), vigentes (`startsAt <= now`, `expiresAt IS NULL OR expiresAt > now`) y con cupos (`maxUses IS NULL OR currentUses < maxUses`).
- **Invitación de pago (`AdminPaymentInvitationController`, `AdminPaymentInvitationService`, `EmailService`):**
  - `POST /api/v1/admin/athletes/{athleteId}/payment-invitation` (`@PreAuthorize("hasRole('ADMIN')")`) con `{ discountCodeId }`.
  - Valida atleta existente/no eliminado, sin suscripción activa (`409 Conflict` si ya tiene plan activo) y cupón elegible si se envía (`400`/`409`).
  - Envía correo HTML institucional vía `EmailService` con CTA a `${FRONTEND_BASE_URL}/pagos/${athleteId}` (o `?coupon=${code}`) y persiste en `payment_invitation_logs`.
  - `GET /api/v1/admin/athletes/{athleteId}/payment-invitations/latest` (`@PreAuthorize("hasRole('ADMIN')")`).

---

## 5. Frontend: Angular 18+ (Standalone & SSR)
- **Servicio `PaymentInvitationService`** (`core/services/payment-invitation.service.ts`).
- **Modal reutilizable `PaymentInvitationModalComponent`** (`shared/components/payment-invitation-modal/` con `.ts`, `.html`, `.css` separados):
  - Muestra atleta, correo del titular y último envío previo si existe.
  - Radio: sin cupón vs. incluir cupón activo (select con códigos disponibles).
  - Vista previa resumida, estado de envío y confirmación.
- **Directorio (`ScoutDirectoryComponent`):**
  - Filtro de estado de pago (`Todos` / `Con plan activo` / `Sin pagar`) solo para `ADMIN`.
  - Badges de estado (`Plan Activo` / `Sin Pago`, `Legal Pendiente`, `Privado`) y botón **"Invitar a activar plan"** para impagos (solo `ADMIN`).
- **Perfil Bento (`BentoProfileComponent`):**
  - Para `ADMIN` cuando `!athlete.hasActiveSubscription`: badge y botón **"Invitar a activar plan"** abriendo `PaymentInvitationModalComponent`.
- **Checkout (`CheckoutPageComponent`):**
  - Leer query param `?coupon=<CODE>` para pre-rellenar `couponInput`.

---

## 6. Pruebas y Verificación
- Migración validada en PostgreSQL local (nunca en Neon).
- `./mvnw test` en verde (incluyendo `AdminPaymentInvitationServiceTest`).
- `npm run build` en `talentus-scout-fe` en verde.

---

## 7. Checklist Paso a Paso
- [ ] Paso 1: Crear migración `dbmate` en `talentus-scout-migrations` y validar en local.
- [ ] Paso 2: Implementar entidad, repositorio, servicios, controladores y plantilla de correo en `talentus-scout-be`.
- [ ] Paso 3: Escribir y ejecutar pruebas en `talentus-scout-be`.
- [ ] Paso 4: Implementar `PaymentInvitationService`, `PaymentInvitationModalComponent`, cambios en `ScoutDirectoryComponent`, `BentoProfileComponent` y `CheckoutPageComponent`.
- [ ] Paso 5: Validar `npm run build` en `talentus-scout-fe`.
- [ ] Paso 6: Abrir PRs en los 3 submódulos, generar plan de pruebas en `test/` y mover TS-90 a `in testing`.
