# Plan de Pruebas: [TS-99] Integración de Mercado Pago Suscripciones (Chile), Geolocalización por IP y Planes/Pasarelas Multipaís

**ID Tarea:** TS-99  
**Tarjeta Trello:** [https://trello.com/c/mdcVC59u](https://trello.com/c/mdcVC59u) (`6b1ff438eb52a356323be235`)  
**Fecha:** 2026-12-17  

---

## 1. Alcance de Pruebas
- **Migración (`talentus-scout-migrations`):** `20261218120000_add_mercado_pago_geoip_and_plan_countries.sql` (`payment_method` + `MERCADO_PAGO`, `payment_gateway_settings` multipaís, `subscription_plan_countries`, `athlete_subscriptions` recurrencia, `payment_transactions` CLP/MP, `mercado_pago_webhook_events`).
- **Backend (`talentus-scout-be`):** `IpGeolocationService`, `PaymentConfigService`, `AdminSubscriptionPlanService`, `MercadoPagoSubscriptionService`, `MercadoPagoReconciliationScheduler`, `PaymentController`, `AdminPaymentController`, `AdminPaymentService`, `PaymentService`, `SecurityConfig`.
- **Frontend (`talentus-scout-fe`):** `CheckoutPageComponent`, `TutorDashboardComponent`, `AdminPaymentsComponent`, `PaymentService`, `payment.model.ts`.

---

## 2. Pruebas Automatizadas Ejecutadas

### 2.1. Base de Datos Local (`dbmate`)
- Comando ejecutado en PostgreSQL local (`talentus_scout_dev`):
  ```bash
  dbmate --migrations-dir ./migrations --schema-file ./schema.sql --no-dump-schema up
  dbmate --migrations-dir ./migrations --schema-file ./schema.sql --no-dump-schema down
  dbmate --migrations-dir ./migrations --schema-file ./schema.sql up
  ```
- **Resultado:** PASS (migración y rollback limpios; `subscription_plan_countries` sembrada exclusivamente con `VE` en `USD` y `payment_gateway_settings` con `VE`/`ALL`/`CL`).

### 2.2. Backend (`./mvnw test`)
- Comando ejecutado: `./mvnw test`
- Clases nuevas ejecutadas:
  - `IpGeolocationServiceTest` (resolución `CF-IPCountry`, `X-Forwarded-For`, IPs privadas, caché TTL, fallback `GLOBAL`, validación de listas ISO-2/`ALL`).
  - `PaymentConfigServiceTest` (filtrado combinado de pasarelas + planes para `VE`, `CL` sin planes vs con precio fijo/fallback CLP, y país externo `ES`).
  - `AdminSubscriptionPlanServiceTest` (creación/actualización multi-país `VE`+`CL`, rechazo de duplicados, preservación `VE`).
  - `MercadoPagoSubscriptionServiceTest` (`POST /preapproval` CLP fijo/fallback, cupones porcentaje, bloqueo de doble suscripción activa, firma HMAC `x-signature` inválida/válida, renovación periódica con extensión de `endDate`, cancelación de renovación conservando acceso hasta `endDate`, reconciliación).
- **Resultado:** PASS (`Tests run: 416, Failures: 0, Errors: 0, Skipped: 0`).

### 2.3. Frontend (`npm test` y `npm run build -- --configuration=production`)
- Comando tests: `npm test -- --watch=false --browsers=ChromeHeadless`
  - **Resultado parcial / alcance:** `254 SUCCESS, 2 FAILED`. Todas las pruebas de pagos/checkout/admin (`checkout-page.component.spec.ts`, `admin-payments.component.spec.ts`) y dashboard pasaron en verde; las 2 fallas corresponden a `register-athlete.component.spec.ts` (`Expected 13 to be 14`, `Expected 19 to be 20` por año de nacimiento relativo a la fecha del sistema, ajenas a TS-99).
- Comando build SSR: `npm run build -- --configuration=production`
  - **Resultado:** PASS (exit code 0, bundle SSR generado sin errores).

---

## 3. Guía de Pruebas Manuales (cURL & UI)

```bash
# 1. Config desde Venezuela
curl -s -H "CF-IPCountry: VE" http://localhost:8080/api/v1/payments/config | jq '{country: .detectedCountryCode, pm: .pagoMovilEnabled, mp: .mercadoPagoEnabled, plans: [.plans[].id]}'

# 2. Config desde Chile antes de habilitar planes CL
curl -s -H "CF-IPCountry: CL" http://localhost:8080/api/v1/payments/config | jq '{country: .detectedCountryCode, pm: .pagoMovilEnabled, mp: .mercadoPagoEnabled, binance: .binanceManualEnabled, plans: [.plans[].id]}'

# 3. Habilitar Chile en PRO_MONTHLY ($4.990 CLP) como Admin
curl -s -X PUT http://localhost:8080/api/v1/admin/subscription-plans/PRO_MONTHLY \
  -H "Authorization: Bearer <ADMIN_JWT>" -H "Content-Type: application/json" \
  -d '{"name":"Plan Pro Mensual","priceUsd":5.00,"durationDays":30,"maxVideos":5,"hasRadarViews":true,"hasPdfCv":true,"isActive":true,"countryConfigs":[{"countryCode":"VE","currencyCode":"USD","localPrice":5.00,"isActive":true},{"countryCode":"CL","currencyCode":"CLP","localPrice":4990,"isActive":true}]}'

# 4. Crear suscripción Mercado Pago Chile como Tutor
curl -s -X POST http://localhost:8080/api/v1/payments/mercado-pago/subscriptions \
  -H "Authorization: Bearer <TUTOR_JWT>" -H "CF-IPCountry: CL" -H "Content-Type: application/json" \
  -d '{"athleteId":"<ATHLETE_UUID>","planId":"PRO_MONTHLY"}'

# 5. Cancelar renovación automática conservando acceso hasta endDate
curl -s -X POST http://localhost:8080/api/v1/payments/mercado-pago/subscriptions/<ATHLETE_UUID>/cancel \
  -H "Authorization: Bearer <TUTOR_JWT>"
```

### Flujo UI (Angular)
1. Abrir `/admin/pagos` → `PLANS_CONFIG`, editar `PRO_MONTHLY`, activar `CL Chile` con `4990` CLP y guardar.
2. Abrir `/admin/pagos` → `GATEWAY_SETTINGS`, verificar tarjeta **Mercado Pago Subscriptions** y selector multi-país por pasarela.
3. Abrir `/pagos/:athleteId` simulando `CF-IPCountry: CL`: verificar chip `Región detectada: Chile · CLP`, pestaña `Mercado Pago`, precio `$4.990 CLP` y redirección a `initPoint`.
4. En `/dashboard`, verificar badge `Renovación automática · Mercado Pago` y flujo del modal `Cancelar renovación automática`.

---

## 4. Matriz de Criterios de Aceptación (DoD)
- [x] Migración `dbmate` validada en PostgreSQL local (`up` / `down` / `up`), sin tocar Neon DB.
- [x] `GET /api/v1/payments/config` detecta el país por IP (`CF-IPCountry` + GeoIP + fallback `GLOBAL`) y filtra pasarelas/planes.
- [x] `/admin/pagos` → `GATEWAY_SETTINGS` permite habilitar/deshabilitar Mercado Pago y configurar países por pasarela.
- [x] `/admin/pagos` → `PLANS_CONFIG` permite configurar países y precios/monedas por plan.
- [x] Suscripción Chile vía `init_point` de Mercado Pago con soporte de cupones y `auto_renew = true`.
- [x] Webhook `POST /api/v1/payments/mercado-pago/webhook` con validación HMAC `x-signature`, idempotencia y renovaciones.
- [x] Cancelación de renovación automática desde `/dashboard` conservando acceso Pro hasta `endDate`.
- [x] Compilación backend/frontend y suites de pruebas de pagos ejecutadas en verde.
