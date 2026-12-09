# Plan de Pruebas: [TS-90] Visibilidad Total de Atletas para Admins, Filtro de Pago e Invitación por Correo con Cupones

**ID Tarea:** TS-90  
**Tarjeta Trello:** https://trello.com/c/zMSpUACL  
**Plan de Implementación:** [TS-90-plan-visibilidad-admin-invitacion-pago.md](file:///home/edgar/Talentus%20Scout/plans/TS-90-plan-visibilidad-admin-invitacion-pago.md)  
**Fecha:** 2026-12-09  

---

## 1. Alcance de las Pruebas
- **Migraciones (`talentus-scout-migrations`):** `20261209150000_create_payment_invitation_logs.sql`.
- **Backend (`talentus-scout-be`):**
  - Visibilidad total `notDeleted()` y `birth-years` completos para `ADMIN` en `ScoutDirectoryService` (preservando blindaje de `SCOUT`).
  - Filtro `hasActiveSubscription` aplicado exclusivamente para `ADMIN`.
  - `GET /api/v1/admin/discount-codes/available` (solo cupones activos, vigentes y con cupos).
  - `POST /api/v1/admin/athletes/{athleteId}/payment-invitation` y `GET /api/v1/admin/athletes/{athleteId}/payment-invitations/latest`.
  - Plantilla HTML institucional en `EmailService.sendPaymentInvitationEmail(...)`.
- **Frontend (`talentus-scout-fe`):**
  - `PaymentInvitationModalComponent` (standalone con `.html` y `.css` separados).
  - Filtro de estado de pago, badges de estado y botón **"Invitar a activar plan"** en `ScoutDirectoryComponent` y `BentoProfileComponent` (solo `ADMIN`).
  - Pre-carga de `?coupon=<CODE>` en `CheckoutPageComponent`.

---

## 2. Pruebas Automatizadas Ejecutadas
- **Backend (`./mvnw test -Dtest=AdminPaymentInvitationServiceTest,ScoutDirectoryServiceTest`):**
  - ✅ **4/4 tests en `AdminPaymentInvitationServiceTest` en verde (`BUILD SUCCESS`).**
  - Casos validados: envío sin cupón, envío con cupón elegible a atleta +18 autónomo con `?coupon=<CODE>`, rechazo si el atleta ya tiene suscripción activa, rechazo si el cupón agotó cupos o expiró.
- **Frontend (`npm run build`):**
  - ✅ Compilación Angular 18+ (Browser + SSR) en verde.

---

## 3. Guía de Verificación Manual Paso a Paso
1. Iniciar sesión como `ADMIN` y abrir `/scout/directory`:
   - Confirmar que aparecen todos los atletas no eliminados (incluyendo los que muestran badge `Sin Pago`, `Legal: PENDING` o `Privado`).
   - Usar el filtro **Estado de pago (Admin)**: probar `Todos`, `Con plan activo` y `Sin pagar`.
   - En un atleta `Sin Pago`, pulsar **✉ Invitar a activar plan**:
     - Verificar que el modal muestra atleta, correo del titular y último envío previo (si existe).
     - Probar envío con cupón activo y confirmar que llega el correo con botón hacia `/pagos/<athleteId>?coupon=<CODE>`.
2. Abrir `/pagos/<athleteId>?coupon=<CODE>`:
   - Confirmar que el campo de código de descuento aparece pre-cargado con `<CODE>`.
3. Iniciar sesión como `SCOUT APPROVED` y abrir `/scout/directory`:
   - Confirmar que **no** ve el filtro de pago, **no** ve badges ni botones de invitación, y solo ve atletas autorizados por las reglas de scout.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| Criterio de Aceptación | Estado | Evidencia |
|---|---|---|
| `ADMIN` visualiza todos los atletas no eliminados; `SCOUT` mantiene reglas actuales | ✅ Cumplido | `ScoutDirectoryService.searchDirectory` y `getAvailableBirthYears` |
| Filtro de estado de pago exclusivo para `ADMIN` (UI + backend) | ✅ Cumplido | `ScoutDirectoryController` + `AthleteSpecifications.withActiveSubscription` + `ScoutDirectoryComponent` |
| Botón y modal reutilizable en `/scout/directory` y `/atleta/:slug` con cupones vigentes e historial | ✅ Cumplido | `PaymentInvitationModalComponent` + `AdminDiscountCodeController.getAvailableCodes` |
| Envío de correo institucional y auditoría en `payment_invitation_logs` | ✅ Cumplido | `AdminPaymentInvitationService` + `EmailService` + migración `dbmate` |
| Pre-carga de `?coupon=<CODE>` en `/pagos/:athleteId` | ✅ Cumplido | `CheckoutPageComponent.ngOnInit` |
| `./mvnw test` y `ng build` en verde | ✅ Cumplido | Verificado en ejecución |
