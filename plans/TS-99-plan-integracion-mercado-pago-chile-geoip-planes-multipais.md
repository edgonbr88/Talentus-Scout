# Plan de Implementación: [TS-99] Integración de Mercado Pago Suscripciones (Chile), Geolocalización por IP y Planes/Pasarelas Multipaís

**ID Tarea:** TS-99  
**Tarjeta Trello:** [https://trello.com/c/mdcVC59u](https://trello.com/c/mdcVC59u) (ID: `6b1ff438eb52a356323be235`)  
**Fecha:** 2026-12-17  
**Estado del Plan:** LISTO PARA REVISIÓN DEL USUARIO  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación

- **Problema que resuelve:** Talentus Scout inicia su expansión operativa hacia **Chile** (puente competitivo regional estratégico) requiriendo cobros locales recurrentes en **pesos chilenos (CLP)** con tarjeta de crédito, débito y dinero en cuenta mediante **Mercado Pago Subscriptions API**. Adicionalmente, hasta hoy todos los planes y medios de pago se mostraban de forma global pensando solo en Venezuela, por lo que se requiere segmentar tanto **pasarelas** como **planes y precios** según el país detectado por la IP del pagador.
- **Reglas de negocio acordadas con el Product Owner:**
  1. **Geolocalización estricta por IP (Backend):** Se detecta el país ISO-2 desde el servidor (`CF-IPCountry` de Cloudflare como prioridad → fallback GeoIP por IP pública con caché → fallback seguro `GLOBAL` en producción). No se incluye selector manual de país en el checkout; si el país no tiene pasarelas locales, se exponen únicamente las marcadas como universales (`ALL`).
  2. **Disponibilidad geográfica configurable por pasarela:**
     - **Binance / USDT (`BINANCE_PAY`):** Universal (`ALL`).
     - **Pago Móvil (`PAGO_MOVIL`), VexPay (`VEXPAY`) y Zelle (`ZELLE`):** Venezuela (`VE`).
     - **Mercado Pago (`MERCADO_PAGO`):** Chile (`CL`).
     - Todas las pasarelas son configurables multi-país (`ALL` o lista de códigos ISO-2) desde el mantenedor de pasarelas en `/admin/pagos`.
  3. **Planes y precios configurables por país:**
     - En el mantenedor de planes (`/admin/pagos` → tab `PLANS_CONFIG`), el administrador selecciona **en qué países está disponible cada plan** y **define el precio y moneda correspondiente a cada país** (p. ej. `VE -> USD`, `CL -> CLP`, con soporte opcional a precio CLP en `NULL` para fallback automático `USD → CLP`).
     - **Estado inicial en migración:** Todos los planes existentes (`PRO_MONTHLY`, `PRO_ANNUAL`, etc.) quedan asignados **exclusivamente a Venezuela (`VE`)** con su `price_usd` actual, dejando Chile (`CL`) **deshabilitado inicialmente y sin precio CLP sembrado (`NULL`)** hasta que el administrador decida activarlo y definir su precio en el panel de administración.
  4. **Modalidad Mercado Pago Subscriptions:** Checkout hospedado de Mercado Pago (`init_point`) creando suscripciones dinámicas (`POST /preapproval` sin `preapproval_plan` fijo en MP), **sin free trial** en esta iteración, con soporte para **cupones de descuento** y **cancelación de renovación automática** desde la app (conservando el acceso Pro activo hasta `end_date`).
- **Restricciones legales aplicables (LOPNNA Art. 65 / Ley 19.628-21.719 Chile / PCI-DSS / Normativa Federativa):**
  - Solo usuarios adultos autorizados (`TUTOR`, `ATHLETE` mayor de edad o `ADMIN`) pueden suscribir, pagar o cancelar planes.
  - No se capturan ni almacenan números de tarjeta (PAN/CVV) en servidores de Talentus Scout; toda la tokenización/cobro ocurre en el checkout hospedado de Mercado Pago (`init_point`).
  - La IP del cliente se resuelve de forma transitoria para determinar el país en el checkout sin almacenar historiales de geolocalización innecesarios.

---

## 2. Alcance Técnico y Arquitectura

```mermaid
sequenceDiagram
    autonumber
    actor User as Tutor / Atleta (Chile)
    participant FE as Angular 21+ Checkout
    participant BE as Spring Boot API
    participant Geo as IpGeolocationService
    participant MP as Mercado Pago Chile API
    participant DB as PostgreSQL 16 (Local / Neon)

    User->>FE: Abre /pagos/:athleteId
    FE->>BE: GET /api/v1/payments/config (Header CF-IPCountry / IP)
    BE->>Geo: resolveCountryCode(HttpServletRequest)
    Geo-->>BE: "CL"
    BE->>DB: Consulta payment_gateway_settings + subscription_plan_countries(CL/ALL)
    BE-->>FE: detectedCountryCode="CL", pasarelas CL+ALL, planes CL+ALL con precios CLP
    User->>FE: Selecciona Plan + Cupón opcional + "Suscribirse con Mercado Pago"
    FE->>BE: POST /api/v1/payments/mercado-pago/subscriptions
    BE->>DB: Valida ownership, plan habilitado en CL, sin sub MP activa, cupón
    BE->>MP: POST /preapproval (auto_recurring CLP, external_reference, back_url)
    MP-->>BE: { id: preapproval_id, init_point }
    BE->>DB: Inserta payment_transactions (PENDING_GATEWAY, mp_preapproval_id)
    BE-->>FE: { initPoint, preapprovalId, transactionId, amountClp }
    FE->>MP: Redirección a init_point (pago crédito/débito/cuenta MP)
    MP->>BE: Webhook POST /api/v1/payments/mercado-pago/webhook (x-signature HMAC)
    BE->>MP: GET /preapproval/{id} & GET /authorized_payments/{id}
    BE->>DB: Idempotencia (mercado_pago_webhook_events) + AUTO_CONFIRMED + activa/extiende athlete_subscriptions
    MP-->>FE: Retorno a back_url?payment=mp_return&preapproval_id=...
    FE->>BE: POST /api/v1/payments/mercado-pago/subscriptions/{preapprovalId}/verify
    BE-->>FE: Estado confirmado (ACTIVE, autoRenew=true)
```

- **Repositorios afectados:**
  1. `talentus-scout-migrations` (rama `feature/TS-99-mercado-pago-chile-geoip` desde `main`): nueva migración `dbmate`.
  2. `talentus-scout-be` (rama `feature/TS-99-mercado-pago-chile-geoip` desde `main`): entidades, repositorios, GeoIP, Mercado Pago Subscriptions, planes multipaís, webhooks HMAC, reconciliación y tests.
  3. `talentus-scout-fe` (rama `feature/TS-99-mercado-pago-chile-geoip` desde `main`): checkout filtrado por IP con flujo Mercado Pago CLP, cancelación de renovación en dashboard, mantenedor admin de pasarelas multi-país y mantenedor de planes con disponibilidad/precios por país.
- **Dependencias:** `TS-58`, `TS-63`, `TS-78`, `TS-83`.

---

## 3. Modelo de Datos y Migraciones (`talentus-scout-migrations` — `dbmate`, PostgreSQL 16)

> **DIRECTIVA OBLIGATORIA:** Esta migración se ejecutará y validará **EXCLUSIVAMENTE en PostgreSQL local (`talentus-postgres-dev`)**. Queda terminantemente prohibido ejecutar `dbmate up` contra Neon DB.

### Archivo de Migración
`talentus-scout-migrations/migrations/20261218120000_add_mercado_pago_geoip_and_plan_countries.sql`

```sql
-- migrate:up

-- 1. Ampliar ENUM payment_method con MERCADO_PAGO
ALTER TYPE payment_method ADD VALUE IF NOT EXISTS 'MERCADO_PAGO';

-- 2. Configuración multi-país por pasarela + Mercado Pago en payment_gateway_settings
ALTER TABLE payment_gateway_settings
    ADD COLUMN IF NOT EXISTS pago_movil_countries VARCHAR(255) NOT NULL DEFAULT 'VE',
    ADD COLUMN IF NOT EXISTS vexpay_countries VARCHAR(255) NOT NULL DEFAULT 'VE',
    ADD COLUMN IF NOT EXISTS zelle_countries VARCHAR(255) NOT NULL DEFAULT 'VE',
    ADD COLUMN IF NOT EXISTS binance_countries VARCHAR(255) NOT NULL DEFAULT 'ALL',
    ADD COLUMN IF NOT EXISTS mercado_pago_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS mercado_pago_countries VARCHAR(255) NOT NULL DEFAULT 'CL';

UPDATE payment_gateway_settings
SET pago_movil_countries = COALESCE(NULLIF(TRIM(pago_movil_countries), ''), 'VE'),
    vexpay_countries = COALESCE(NULLIF(TRIM(vexpay_countries), ''), 'VE'),
    zelle_countries = COALESCE(NULLIF(TRIM(zelle_countries), ''), 'VE'),
    binance_countries = COALESCE(NULLIF(TRIM(binance_countries), ''), 'ALL'),
    mercado_pago_enabled = COALESCE(mercado_pago_enabled, TRUE),
    mercado_pago_countries = COALESCE(NULLIF(TRIM(mercado_pago_countries), ''), 'CL');

-- 3. Disponibilidad y precios por país para planes de suscripción
CREATE TABLE IF NOT EXISTS subscription_plan_countries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    plan_id VARCHAR(50) NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
    country_code VARCHAR(10) NOT NULL,      -- Código ISO-3166-1 alpha-2 ('VE', 'CL', 'CO', 'PE', 'AR', 'US') o 'ALL'
    currency_code VARCHAR(10) NOT NULL DEFAULT 'USD', -- 'USD', 'CLP', 'COP', 'PEN', etc.
    local_price NUMERIC(14,2),              -- NULL permitido (en CL activa fallback USD -> CLP si el admin no fija precio)
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_subscription_plan_country UNIQUE (plan_id, country_code),
    CONSTRAINT chk_plan_country_local_price_non_negative CHECK (local_price IS NULL OR local_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_plan_countries_lookup
    ON subscription_plan_countries(country_code, is_active);

-- Seed inicial: asignar todos los planes existentes EXCLUSIVAMENTE a Venezuela (VE) en USD.
-- Chile (CL) NO se activa automáticamente; el admin lo habilitará y definirá su precio en el panel.
INSERT INTO subscription_plan_countries (plan_id, country_code, currency_code, local_price, is_active)
SELECT id, 'VE', 'USD', price_usd, TRUE
FROM subscription_plans
ON CONFLICT (plan_id, country_code) DO NOTHING;

-- 4. Trazabilidad de suscripciones recurrentes externas en athlete_subscriptions
ALTER TABLE athlete_subscriptions
    ADD COLUMN IF NOT EXISTS provider VARCHAR(50),
    ADD COLUMN IF NOT EXISTS external_subscription_id VARCHAR(120),
    ADD COLUMN IF NOT EXISTS external_status VARCHAR(50),
    ADD COLUMN IF NOT EXISTS auto_renew BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_athlete_subs_external_id
    ON athlete_subscriptions(external_subscription_id)
    WHERE external_subscription_id IS NOT NULL;

-- 5. Trazabilidad multimoneda y Mercado Pago en payment_transactions
ALTER TABLE payment_transactions
    ADD COLUMN IF NOT EXISTS country_code VARCHAR(10),
    ADD COLUMN IF NOT EXISTS currency_code VARCHAR(10) NOT NULL DEFAULT 'USD',
    ADD COLUMN IF NOT EXISTS amount_clp INTEGER,
    ADD COLUMN IF NOT EXISTS clp_exchange_rate NUMERIC(12,4),
    ADD COLUMN IF NOT EXISTS mp_preapproval_id VARCHAR(120),
    ADD COLUMN IF NOT EXISTS mp_authorized_payment_id VARCHAR(120),
    ADD COLUMN IF NOT EXISTS mp_payment_id VARCHAR(120);

CREATE INDEX IF NOT EXISTS idx_payment_tx_mp_preapproval
    ON payment_transactions(mp_preapproval_id)
    WHERE mp_preapproval_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_tx_mp_authorized_payment
    ON payment_transactions(mp_authorized_payment_id)
    WHERE mp_authorized_payment_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_tx_mp_payment
    ON payment_transactions(mp_payment_id)
    WHERE mp_payment_id IS NOT NULL;

-- 6. Tabla de auditoría e idempotencia para webhooks de Mercado Pago
CREATE TABLE IF NOT EXISTS mercado_pago_webhook_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    event_key VARCHAR(180) UNIQUE NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    resource_id VARCHAR(120),
    livemode BOOLEAN NOT NULL DEFAULT FALSE,
    payload TEXT NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- migrate:down

DROP TABLE IF EXISTS mercado_pago_webhook_events;

DROP INDEX IF EXISTS uq_payment_tx_mp_payment;
DROP INDEX IF EXISTS uq_payment_tx_mp_authorized_payment;
DROP INDEX IF EXISTS idx_payment_tx_mp_preapproval;

ALTER TABLE payment_transactions
    DROP COLUMN IF EXISTS mp_payment_id,
    DROP COLUMN IF EXISTS mp_authorized_payment_id,
    DROP COLUMN IF EXISTS mp_preapproval_id,
    DROP COLUMN IF EXISTS clp_exchange_rate,
    DROP COLUMN IF EXISTS amount_clp,
    DROP COLUMN IF EXISTS currency_code,
    DROP COLUMN IF EXISTS country_code;

DROP INDEX IF EXISTS idx_athlete_subs_external_id;

ALTER TABLE athlete_subscriptions
    DROP COLUMN IF EXISTS cancelled_at,
    DROP COLUMN IF EXISTS auto_renew,
    DROP COLUMN IF EXISTS external_status,
    DROP COLUMN IF EXISTS external_subscription_id,
    DROP COLUMN IF EXISTS provider;

DROP INDEX IF EXISTS idx_plan_countries_lookup;
DROP TABLE IF EXISTS subscription_plan_countries;

ALTER TABLE payment_gateway_settings
    DROP COLUMN IF EXISTS mercado_pago_countries,
    DROP COLUMN IF EXISTS mercado_pago_enabled,
    DROP COLUMN IF EXISTS binance_countries,
    DROP COLUMN IF EXISTS zelle_countries,
    DROP COLUMN IF EXISTS vexpay_countries,
    DROP COLUMN IF EXISTS pago_movil_countries;
```

---

## 4. Backend: Spring Boot 3 (Java 21)

- **Paquete base:** `com.talentus.scout`
- **Directivas obligatorias:**
  - Usar Project Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`) en todas las entidades y DTOs.
  - **Cero FQNs inline** en cuerpos o firmas de métodos; siempre usar sentencias `import` explícitas.

### 4.1. Configuración (`application.yml` y `@ConfigurationProperties`)
1. `src/main/resources/application.yml`:
   ```yaml
   talentus:
     geoip:
       enabled: ${GEOIP_ENABLED:true}
       provider-url: ${GEOIP_PROVIDER_URL:https://ipwho.is/{ip}}
       timeout-ms: ${GEOIP_TIMEOUT_MS:2000}
       cache-ttl-minutes: ${GEOIP_CACHE_TTL_MINUTES:360}
       dev-default-country: ${GEOIP_DEV_DEFAULT_COUNTRY:VE} # En prod configurar como GLOBAL o vacío
     payments:
       mercado-pago:
         api-url: ${MP_API_URL:https://api.mercadopago.com}
         access-token: ${MP_ACCESS_TOKEN:}
         webhook-secret: ${MP_WEBHOOK_SECRET:}
         back-url: ${MP_BACK_URL:${FRONTEND_BASE_URL:http://localhost}/pagos?payment=mp_return}
         notification-url: ${MP_NOTIFICATION_URL:}
         fallback-clp-rate: ${MP_FALLBACK_CLP_RATE:950}
         min-clp-amount: ${MP_MIN_CLP_AMOUNT:500}
         reconcile-enabled: ${MP_RECONCILE_ENABLED:true}
         reconcile-interval-ms: ${MP_RECONCILE_INTERVAL_MS:300000}
         reconcile-lookback-hours: ${MP_RECONCILE_LOOKBACK_HOURS:72}
         livemode: ${MP_LIVEMODE:false}
   ```
2. **Clases nuevas:**
   - `src/main/java/com/talentus/scout/config/GeoIpProperties.java`
   - `src/main/java/com/talentus/scout/config/MercadoPagoProperties.java` (con `isConfigured()` y `isEffectiveLivemode()` evaluando prefijo `APP_USR-` vs `TEST-`).

### 4.2. Dominio y Repositorios
1. **Enum `src/main/java/com/talentus/scout/domain/enums/PaymentMethod.java`:** agregar `MERCADO_PAGO`.
2. **Entidades nuevas:**
   - `src/main/java/com/talentus/scout/domain/entity/SubscriptionPlanCountry.java` (`@ManyToOne` a `SubscriptionPlan`, `countryCode`, `currencyCode`, `localPrice`, `isActive`, timestamps).
   - `src/main/java/com/talentus/scout/domain/entity/MercadoPagoWebhookEvent.java` (`eventKey`, `eventType`, `resourceId`, `livemode`, `payload`, `processedAt`).
3. **Entidades modificadas:**
   - `PaymentGatewaySetting.java`: agregar `pagoMovilCountries`, `vexpayCountries`, `zelleCountries`, `binanceCountries`, `mercadoPagoEnabled`, `mercadoPagoCountries`.
   - `AthleteSubscription.java`: agregar `provider`, `externalSubscriptionId`, `externalStatus`, `autoRenew`, `cancelledAt`.
   - `PaymentTransaction.java`: agregar `countryCode`, `currencyCode`, `amountClp`, `clpExchangeRate`, `mpPreapprovalId`, `mpAuthorizedPaymentId`, `mpPaymentId`.
4. **Repositorios nuevos / modificados:**
   - `src/main/java/com/talentus/scout/repository/SubscriptionPlanCountryRepository.java` (`findByPlanIdOrderByCountryCodeAsc`, `findByPlanIdIn`, `findByPlanIdAndCountryCodeIgnoreCase`, `deleteByPlanId`, `findByCountryCodeInAndIsActiveTrue`).
   - `src/main/java/com/talentus/scout/repository/MercadoPagoWebhookEventRepository.java` (`existsByEventKey`).
   - `AthleteSubscriptionRepository.java`: agregar `findByExternalSubscriptionId(String externalSubscriptionId)` y `findFirstByAthleteIdAndProviderAndStatusOrderByEndDateDesc(...)`.
   - `PaymentTransactionRepository.java`: agregar `findFirstByMpPreapprovalIdOrderByCreatedAtDesc`, `existsByMpAuthorizedPaymentId`, `existsByMpPaymentId`, `findByMethodAndStatusAndCreatedAtAfter`, y actualizar queries de resumen (`sumApprovedUsd` / conteos para incluir `AUTO_CONFIRMED` y `MERCADO_PAGO`).

### 4.3. DTOs (`com.talentus.scout.web.dto`)
- **Nuevos:**
  - `SubscriptionPlanCountryDto` (`countryCode`, `currencyCode`, `localPrice`, `isActive`)
  - `CreateMercadoPagoSubscriptionRequest` (`@NotNull athleteId`, `@NotBlank planId`, `discountCode`)
  - `CreateMercadoPagoSubscriptionResponse` (`transactionId`, `preapprovalId`, `initPoint`, `amountClp`, `originalAmountClp`, `discountAmountClp`, `currencyCode`, `frequency`, `frequencyType`, `livemode`, `status`)
  - `MercadoPagoSubscriptionVerifyResponse` (`transactionId`, `preapprovalId`, `externalStatus`, `transactionStatus`, `athleteId`, `athleteName`, `planName`, `activated`, `autoRenew`, `endDate`, `message`)
  - `CancelAutoRenewalResponse` (`athleteId`, `subscriptionId`, `externalSubscriptionId`, `externalStatus`, `autoRenew`, `activeUntil`, `message`)
  - `MercadoPagoReconciliationResponse` (`checkedCount`, `activatedCount`, `cancelledCount`, `stillPendingCount`, `errorCount`, `executedAt`)
- **Actualizados:**
  - `SubscriptionPlanDto`: agregar `countryCode`, `currencyCode`, `localPrice`, `priceClp`, `usingFallbackRate`, `clpExchangeRate`.
  - `SubscriptionPlanAdminDto`, `CreateSubscriptionPlanRequest`, `UpdateSubscriptionPlanRequest`: agregar `List<SubscriptionPlanCountryDto> countryConfigs` (con validaciones Jakarta `@Valid`).
  - `PaymentConfigResponse`: agregar `detectedCountryCode`, `detectedCountryName`, `mercadoPagoEnabled`, `mercadoPagoConfigured`, `clpFallbackRate`.
  - `PaymentGatewaySettingsDto` y `UpdatePaymentGatewaySettingsRequest`: agregar `mercadoPagoEnabled`, `mercadoPagoConfigured`, `mercadoPagoLivemode`, `List<String> pagoMovilCountries`, `List<String> vexpayCountries`, `List<String> zelleCountries`, `List<String> binanceCountries`, `List<String> mercadoPagoCountries`.
  - `AthleteSubscriptionStatusResponse`: agregar `provider`, `autoRenew`, `externalStatus`, `cancelledAt`, `canCancelRenewal`.
  - `PaymentTransactionResponse`: agregar `countryCode`, `currencyCode`, `amountClp`, `clpExchangeRate`, `mpPreapprovalId`, `mpPaymentId`.
  - `AdminPaymentSummaryResponse`: agregar `totalRevenueClp` y `mercadoPagoApprovedCount`.

### 4.4. Servicios de Negocio (`com.talentus.scout.service.payment`)
1. **`IpGeolocationService.java` (Nuevo):**
   - `resolveCountryCode(HttpServletRequest request)`:
     1. Lee `CF-IPCountry` (si es 2 letras A-Z distinto de `XX` y `T1`, retorna inmediatamente en mayúsculas).
     2. Extrae IP del cliente (`X-Forwarded-For` primer IP no-privada → `request.getRemoteAddr()`).
     3. Si la IP es loopback o RFC1918 (`127.0.0.1`, `::1`, `10.x`, `172.16-31.x`, `192.168.x`), retorna `geoIpProperties.getDevDefaultCountry()` normalizado (o `"GLOBAL"` si está vacío).
     4. Busca en caché concurrente en memoria (`ConcurrentHashMap<String, CachedCountry>` con TTL). Si no está o expiró, consulta `providerUrl` con `RestTemplate` (connect/read timeout `2000ms`), extrae `country_code`, cachea y retorna. Ante cualquier error de red/timeout retorna `"GLOBAL"` (nunca bloquea el checkout).
   - `isCountryAllowed(String configuredCsv, String detectedCountry)`:
     - Parse CSV a conjunto en mayúsculas. Si contiene `"ALL"` o `"*"`, retorna `true`. Si `detectedCountry` es `"GLOBAL"` o nulo, retorna `false`. De lo contrario, `set.contains(detectedCountry)`.
   - `normalizeAndValidateCountryList(List<String> countries, String fieldLabel)`:
     - Acepta `["ALL"]` o lista no vacía de códigos ISO-2 válidos (`^[A-Z]{2}$`); deduplica y serializa a CSV canónico (`"VE"`, `"CL"`, `"VE,CL"`, `"ALL"`).
2. **`PaymentConfigService.java` (Actualizado):**
   - `getPaymentConfig(String detectedCountryCode)`:
     - Obtiene `PaymentGatewaySetting` singleton.
     - Evalúa disponibilidad efectiva por país: `effectiveEnabled = gatewayEnabled && ipGeolocationService.isCountryAllowed(gatewayCountries, detectedCountryCode)`.
     - Consulta planes activos (`isActive = true`) y filtra aquellos que posean configuración activa en `subscription_plan_countries` para `detectedCountryCode` (priorizando coincidencia exacta del país sobre `'ALL'`).
     - Para cada plan filtrado, resuelve el precio efectivo en la moneda de ese país:
       - Si el país es `CL` (`currencyCode = "CLP"`): si `localPrice != null && localPrice > 0`, usa `localPrice.intValue()` (`usingFallbackRate = false`); si `localPrice == null`, calcula `Math.round(plan.priceUsd * fallbackClpRate)` (`usingFallbackRate = true`).
       - Para otros países (p. ej. `VE` con `USD`): usa `localPrice != null ? localPrice : plan.priceUsd`.
   - `getGatewaySettings()` y `updateGatewaySettings(UpdatePaymentGatewaySettingsRequest)`: mapea y persiste listas de países y toggle de Mercado Pago.
3. **`AdminSubscriptionPlanService.java` (Actualizado):**
   - `getAllPlans()` y `getPlanById(id)`: adjunta `countryConfigs` ordenados por `countryCode`.
   - `createPlan` y `updatePlan`: sincroniza `subscription_plan_countries` en la misma transacción (`@Transactional`).
     - Valida que `countryConfigs` contenga al menos 1 país válido (`ALL` o ISO-2), sin duplicados.
     - Para `CL`, exige moneda `CLP` y redondea/valida entero `>= 0` cuando `localPrice != null` (permite `null` para usar fallback).
     - Para `VE`, sincroniza `priceUsd` del plan si `localPrice` de `VE` fue actualizado (o mantiene `priceUsd` como referencia base USD).
4. **`MercadoPagoSubscriptionService.java` (Nuevo):**
   - **Excepción dedicada:** `src/main/java/com/talentus/scout/exception/MercadoPagoApiException.java` (registrada en `GlobalExceptionHandler`).
   - `createSubscription(UUID userId, boolean isAdmin, String detectedCountryCode, CreateMercadoPagoSubscriptionRequest request)`:
     - Valida propiedad del atleta (`tutor.id == userId || isAdmin`).
     - Valida que Mercado Pago esté habilitado en `payment_gateway_settings`, configurado (`properties.isConfigured()`) y permitido para `detectedCountryCode` (o `isAdmin`).
     - Valida que el `plan` esté activo y habilitado para `CL` (o `ALL`) en `subscription_plan_countries`.
     - Verifica que el atleta no tenga ya una suscripción activa con `provider = "MERCADO_PAGO"` y `autoRenew = true` (previene doble cobro recurrente).
     - Calcula monto CLP base (desde `localPrice` de `CL` o fallback `priceUsd * fallbackClpRate`).
     - Si viene `discountCode`: valida con `DiscountCodeService`. Si es 100% gratis (`isFreePromo`), retorna error guiado indicando usar el flujo gratuito `/coupons/redeem-free`; si es porcentaje aplica `%` al CLP; si es monto fijo USD convierte el descuento a CLP usando la tasa proporcional/fallback. Valida que `finalAmountClp >= properties.getMinClpAmount()`.
     - Calcula recurrencia desde `plan.durationDays`: si es múltiplo de 30 (`30 -> 1 months`, `90 -> 3 months`, `180 -> 6 months`) o `365 -> 12 months`; en otro caso `frequency = durationDays`, `frequency_type = "days"`.
     - Llama a `POST {apiUrl}/preapproval` con `Authorization: Bearer {accessToken}`:
       ```json
       {
         "reason": "Talentus Scout — Plan Pro Mensual (Atleta)",
         "external_reference": "<transactionId>",
         "payer_email": "<userEmail>",
         "auto_recurring": {
           "frequency": 1,
           "frequency_type": "months",
           "transaction_amount": 4990,
           "currency_id": "CLP"
         },
         "back_url": "<backUrl>&tx=<transactionId>",
         "status": "pending"
       }
       ```
     - Persiste `PaymentTransaction` (`method = MERCADO_PAGO`, `status = PENDING_GATEWAY`, `countryCode = detectedCountryCode`, `currencyCode = "CLP"`, `amountClp`, `clpExchangeRate`, `mpPreapprovalId`, `referenceNumber = preapprovalId`, `discountCode`). Registra redención de cupón si aplica.
     - Devuelve `initPoint`, `preapprovalId`, `transactionId`, `amountClp`.
   - `verifySubscription(String preapprovalId, UUID userId, boolean isAdmin)`:
     - Consulta transacción por `mpPreapprovalId`, verifica ownership, consulta `GET /preapproval/{id}` en MP.
     - Si `status == "authorized"`: marca transacción `AUTO_CONFIRMED`, activa o extiende `AthleteSubscription` con `provider = "MERCADO_PAGO"`, `externalSubscriptionId = preapprovalId`, `externalStatus = "authorized"`, `autoRenew = true`.
     - Si `status == "cancelled"`: actualiza transacción pendiente a `REJECTED` (o marca `autoRenew = false` si ya existía suscripción activa).
   - `cancelAutoRenewal(UUID athleteId, UUID userId, boolean isAdmin)`:
     - Valida ownership, busca suscripción activa de `athleteId` con `provider = "MERCADO_PAGO"` y `autoRenew = true`.
     - Invoca `PUT {apiUrl}/preapproval/{externalSubscriptionId}` con `{"status": "cancelled"}`.
     - Actualiza `athlete_subscriptions`: `autoRenew = false`, `externalStatus = "cancelled"`, `cancelledAt = Instant.now()`, **manteniendo `status = ACTIVE` y acceso vigente hasta `endDate`**.
     - Envía correo de confirmación de cancelación de renovación al tutor/atleta (`EmailService`).
   - `handleWebhook(String rawBody, String xSignature, String xRequestId, String queryDataId, String queryType)`:
     - Verifica firma HMAC-SHA256 oficial de Mercado Pago usando `webhookSecret`:
       - Parsea `ts` y `v1` de `x-signature`.
       - Construye manifest `id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;`.
       - Compara HMAC-SHA256 en tiempo constante (`MessageDigest.isEqual`). Si no coincide, lanza `SecurityException` (HTTP `401`).
     - Construye `eventKey` determinista (`topic + ":" + resourceId + ":" + action/ts`) e inserta en `mercado_pago_webhook_events` (idempotente).
     - Maneja:
       - `subscription_preapproval`: consulta `GET /preapproval/{id}` → sincroniza `authorized`, `paused`, `cancelled`.
       - `subscription_authorized_payment`: consulta `GET /authorized_payments/{id}` → si el pago fue aprobado (`processed` / `approved`), verifica idempotencia por `mpAuthorizedPaymentId`/`mpPaymentId`. Si es el pago inicial, confirma la transacción `PENDING_GATEWAY` a `AUTO_CONFIRMED`; si es una **renovación periódica**, crea una nueva `PaymentTransaction` (`AUTO_CONFIRMED`, `method = MERCADO_PAGO`, `amountClp`, `mpPreapprovalId`, `mpAuthorizedPaymentId`, `mpPaymentId`), extiende `athlete_subscriptions.endDate` en `+plan.durationDays` y notifica por correo.
       - `payment`: consulta `GET /v1/payments/{id}`; si tiene `metadata` o `external_reference` de preapproval, aplica la misma conciliación idempotente.
   - `reconcilePendingSubscriptions()`: revisa transacciones `MERCADO_PAGO` en `PENDING_GATEWAY` dentro del `lookbackHours` y consulta `GET /preapproval/{id}` para cerrar estados pendientes si se perdió algún webhook.
5. **`MercadoPagoReconciliationScheduler.java` (Nuevo):** job `@Scheduled` idéntico al patrón de `VexPayReconciliationScheduler`.
6. **Validación de país en otros servicios de pago (`PaymentService`, `VexPayService`, `BinancePayService`, `DiscountCodeService`):**
   - Verificar que el `planId` seleccionado esté habilitado en `subscription_plan_countries` para el `detectedCountryCode` (o `ALL`) salvo que el llamante sea `ADMIN`.
   - En `PaymentService.getAthleteSubscriptionStatus`: poblar `provider`, `autoRenew`, `externalStatus`, `cancelledAt` y `canCancelRenewal = ("MERCADO_PAGO".equals(sub.getProvider()) && Boolean.TRUE.equals(sub.getAutoRenew()))`.

### 4.5. Endpoints REST y Seguridad (`SecurityConfig` y Controllers)
- **`SecurityConfig.java`:** agregar `"/api/v1/payments/mercado-pago/webhook"` a `permitAll()`.
- **`PaymentController.java`:**
  - `GET /api/v1/payments/config` (Público): inyectar `HttpServletRequest`, resolver país con `IpGeolocationService` y delegar en `paymentConfigService.getPaymentConfig(countryCode)`.
  - `POST /api/v1/payments/mercado-pago/subscriptions` (`@PreAuthorize("hasAnyRole('TUTOR', 'ATHLETE', 'ADMIN')")`)
  - `POST /api/v1/payments/mercado-pago/subscriptions/{preapprovalId}/verify` (`@PreAuthorize("hasAnyRole('TUTOR', 'ATHLETE', 'ADMIN')")`)
  - `POST /api/v1/payments/mercado-pago/subscriptions/{athleteId}/cancel` (`@PreAuthorize("hasAnyRole('TUTOR', 'ATHLETE', 'ADMIN')")`)
  - `POST /api/v1/payments/mercado-pago/webhook` (Público, protegido por firma HMAC `x-signature`)
  - Pasar `detectedCountryCode` a `validateCoupon`, `reportPagoMovil`, `reportZellePayment`, `reportBinanceManual`, `createVexPayCheckoutSession`.
- **`AdminPaymentController.java`:**
  - `POST /api/v1/admin/payments/mercado-pago/reconcile` (`@PreAuthorize("hasRole('ADMIN')")`)

---

## 5. Frontend: Angular 21+ (Standalone & SSR)

- **Directivas obligatorias:**
  - Cumplir estrictamente [fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md) / `frontend-design` (sin clichés de IA, contención estricta de cards/pills/modales, scroll interno y `Escape` en modales).
  - **Separación obligatoria de plantillas:** todos los componentes usan `.component.html` separado con `templateUrl`.

### 5.1. Plan de Diseño Visual (2 Pasos)
- **Paleta de tokens:** Base `#0A0F1D`, superficie `#0E1527`, borde `rgba(255,255,255,0.10)`, acción principal `#10B981`, acento Mercado Pago / Chile `#009EE3` (usado con moderación únicamente en la pestaña/botón de Mercado Pago para reconocimiento inmediato del usuario chileno), advertencia/cancelación `#F59E0B` / `#EF4444`.
- **Concepto de layout y autocrítica:**
  - *En Checkout:* Evitar un cartel invasivo de "Tu país es Chile"; mostrar un chip discreto en el encabezado de medios de pago (`Región detectada: Chile · CLP` o `Venezuela · USD/Bs`) y renderizar únicamente las pestañas de métodos disponibles para esa región. En la tarjeta de cada plan, mostrar el precio en la moneda principal del país (`$4.990 CLP / mes` en Chile, `$5.00 USD` en Venezuela) sin clutter redundante.
  - *En Mantenedor Admin de Pasarelas (`GATEWAY_SETTINGS`):* Evitar listas de checkboxes desordenadas que desborden las cards. Incorporar un control compacto de **chips multi-país** por pasarela con toggle **Universal (Todos los países)** que, al desactivarse, habilita los chips individuales (`VE Venezuela`, `CL Chile`, `CO Colombia`, `PE Perú`, `AR Argentina`, `US EE. UU.`) con `display: flex; flex-wrap: wrap; gap: 6px;`.
  - *En Mantenedor Admin de Planes (`PLANS_CONFIG`):* En el modal de Crear/Editar Plan (con header/footer fijos y scroll interno en `.modal-body`), agregar un bloque limpio **"Países y precios habilitados"** donde cada país activado despliega su fila compacta `[País] [Moneda] [Precio local]` (en `CL`, etiqueta `CLP (sin decimales, opcional para conversión automática)`). En la tabla de planes, listar los chips `VE · $5 USD` / `CL · $4.990 CLP` para lectura inmediata.

### 5.2. Archivos Frontend a Crear / Modificar (`talentus-scout-fe`)
1. `src/app/core/models/payment.model.ts`:
   - Actualizar `SubscriptionPlanDto`, `PaymentConfigResponse`, `PaymentGatewaySettingsDto`, `UpdatePaymentGatewaySettingsRequest`, `SubscriptionPlanAdminDto`, `CreateSubscriptionPlanRequest`, `UpdateSubscriptionPlanRequest`, `AthleteSubscriptionStatusResponse`, `PaymentTransactionResponse`, `AdminPaymentSummary`.
   - Agregar `SubscriptionPlanCountryDto`, `CreateMercadoPagoSubscriptionRequest`, `CreateMercadoPagoSubscriptionResponse`, `MercadoPagoSubscriptionVerifyResponse`, `CancelAutoRenewalResponse`, `MercadoPagoReconciliationResponse`.
2. `src/app/core/services/payment.service.ts`:
   - Agregar `createMercadoPagoSubscription`, `verifyMercadoPagoSubscription`, `cancelMercadoPagoAutoRenewal`, `reconcileMercadoPagoPayments`.
3. `src/app/features/payments/checkout-page.component.ts`, `.html`, `.css`, `.spec.ts`:
   - Ampliar `selectedMethod` con `'MERCADO_PAGO'`.
   - Seleccionar automáticamente el primer método habilitado para el país detectado; manejar estado vacío cuando `plans.length === 0` (país aún sin planes configurados) o `allGatewaysDisabled()`.
   - Mostrar badge discreto con `detectedCountryName` y moneda vigente.
   - Renderizar bloque de **Mercado Pago (Suscripción Chile)**: resumen en CLP, periodicidad (mensual/anual), aplicación de cupón con descuento calculado en CLP, botón `"Suscribirse con Mercado Pago"` que redirige a `initPoint`.
   - Detectar query params de retorno (`?payment=mp_return&preapproval_id=...` o `tx=...`) en `ngOnInit`, invocar `verifyMercadoPagoSubscription` y mostrar tarjeta de confirmación de suscripción activa o pendiente.
4. `src/app/features/dashboard/tutor-dashboard.component.ts`, `.html`, `.css`:
   - En la sección de estado de suscripción del atleta, mostrar badge `"Renovación automática · Mercado Pago"` cuando `autoRenew === true` y botón `"Cancelar renovación automática"`.
   - Modal de confirmación accesible (backdrop fijo, `Escape`, scroll interno) explicando que no se volverá a cobrar y el acceso Pro permanecerá activo hasta `endDate`.
5. `src/app/features/admin/payments/admin-payments.component.ts`, `.html`, `.css`, `.spec.ts`:
   - `GATEWAY_SETTINGS`: agregar sección de **Mercado Pago (Chile)** (toggle habilitado, estado de credenciales, modo Live/Sandbox, botón `"Conciliar Mercado Pago"`) + selector de países (`ALL` o chips ISO-2) para las 5 pasarelas.
   - `PLANS_CONFIG`: tabla con columna de países y precios configurados; modal Crear/Editar Plan con selector de países y precio/moneda por cada país activado.
   - `HISTORY` & KPIs: agregar filtro `MERCADO_PAGO`, mostrar `amountClp` (`$X.XXX CLP`) y KPI de pagos aprobados con Mercado Pago / ingresos en CLP.

---

## 6. Pruebas y Verificación

### 6.1. Pruebas Automatizadas
- **Backend (`./mvnw test`):**
  - `IpGeolocationServiceTest`: resolución desde `CF-IPCountry`, extracción de `X-Forwarded-For`, IPs locales/privadas, caché TTL, timeout/fallback seguro a `GLOBAL`, validación de listas de países (`ALL`, `VE`, `CL`, inválidos).
  - `PaymentConfigServiceTest`: filtrado combinado de pasarelas + planes para `VE`, `CL` (cuando `CL` aún no tiene planes vs cuando ya los tiene con precio fijo o fallback) y país externo `ES` (solo Binance universal + planes `ALL`).
  - `AdminSubscriptionPlanServiceTest`: creación y actualización de planes con múltiples países (`VE` + `CL`), validaciones de duplicados, moneda CLP y preservación de planes solo en `VE` tras migración.
  - `MercadoPagoSubscriptionServiceTest`: creación de `preapproval` con precio fijo CLP, con fallback USD→CLP, con cupón porcentaje/fijo, bloqueo por doble suscripción activa, verificación de firma HMAC `x-signature` válida/inválida, idempotencia de webhook, cobro inicial + renovación periódica que extiende `endDate`, cancelación de renovación automática conservando acceso hasta `endDate`, y reconciliación.
- **Frontend (`npm test` & `npm run build -- --configuration=production`):**
  - `checkout-page.component.spec.ts`: renderizado condicionado por país (`VE` vs `CL` vs `GLOBAL`), estado vacío si no hay planes para el país, flujo de creación/redirección MP y verificación en retorno `?payment=mp_return`.
  - `admin-payments.component.spec.ts`: guardado de países por pasarela (`ALL` y específicos), guardado de disponibilidad y precios por país en planes, filtro `MERCADO_PAGO`.

### 6.2. Verificación Manual con `cURL` (Local)
```bash
# 1. Config desde Venezuela (espera Pago Móvil, VexPay, Zelle, Binance + planes VE)
curl -s -H "CF-IPCountry: VE" http://localhost:8080/api/v1/payments/config | jq '{country: .detectedCountryCode, pm: .pagoMovilEnabled, vex: .vexpayEnabled, zelle: .zelleEnabled, binance: .binanceManualEnabled, mp: .mercadoPagoEnabled, plans: [.plans[].id]}'

# 2. Config desde Chile antes de habilitar planes CL (espera Binance + Mercado Pago, plans: [])
curl -s -H "CF-IPCountry: CL" http://localhost:8080/api/v1/payments/config | jq '{country: .detectedCountryCode, pm: .pagoMovilEnabled, mp: .mercadoPagoEnabled, binance: .binanceManualEnabled, plans: [.plans[].id]}'

# 3. Config desde España (espera solo Binance universal)
curl -s -H "CF-IPCountry: ES" http://localhost:8080/api/v1/payments/config | jq '{country: .detectedCountryCode, pm: .pagoMovilEnabled, mp: .mercadoPagoEnabled, binance: .binanceManualEnabled}'

# 4. Habilitar Chile en PRO_MONTHLY con precio $4.990 CLP (Admin)
curl -s -X PUT http://localhost:8080/api/v1/admin/subscription-plans/PRO_MONTHLY \
  -H "Authorization: Bearer <ADMIN_JWT>" -H "Content-Type: application/json" \
  -d '{"name":"Plan Pro Mensual","priceUsd":5.00,"durationDays":30,"maxVideos":5,"hasRadarViews":true,"hasPdfCv":true,"isActive":true,"countryConfigs":[{"countryCode":"VE","currencyCode":"USD","localPrice":5.00,"isActive":true},{"countryCode":"CL","currencyCode":"CLP","localPrice":4990,"isActive":true}]}'

# 5. Crear suscripción Mercado Pago Chile (Tutor)
curl -s -X POST http://localhost:8080/api/v1/payments/mercado-pago/subscriptions \
  -H "Authorization: Bearer <TUTOR_JWT>" -H "CF-IPCountry: CL" -H "Content-Type: application/json" \
  -d '{"athleteId":"<ATHLETE_UUID>","planId":"PRO_MONTHLY"}'
```

---

## 7. Checklist Paso a Paso (Para `trello_implementer`)

- [x] 1. Crear ramas `feature/TS-99-mercado-pago-chile-geoip` desde `main` en `talentus-scout-migrations`, `talentus-scout-be` y `talentus-scout-fe`.
- [x] 2. Crear la migración `dbmate` `20261218120000_add_mercado_pago_geoip_and_plan_countries.sql` en `talentus-scout-migrations`, ejecutarla y validar rollback (`dbmate up` / `dbmate down` / `dbmate up`) **exclusivamente en PostgreSQL local** (nunca Neon).
- [x] 3. Implementar propiedades (`GeoIpProperties`, `MercadoPagoProperties`) y variables en `application.yml` en `talentus-scout-be`.
- [x] 4. Crear/actualizar entidades JPA (`SubscriptionPlanCountry`, `MercadoPagoWebhookEvent`, `PaymentGatewaySetting`, `AthleteSubscription`, `PaymentTransaction`, `PaymentMethod`) y repositorios con Lombok e imports limpios.
- [x] 5. Implementar `IpGeolocationService` con soporte `CF-IPCountry`, lookup GeoIP con caché TTL y validación/normalización de países por pasarela.
- [x] 6. Actualizar `PaymentConfigService` y `AdminSubscriptionPlanService` para filtrar pasarelas y planes/precios según el país detectado y gestionar `countryConfigs` por plan.
- [x] 7. Implementar `MercadoPagoSubscriptionService`, `MercadoPagoApiException`, `MercadoPagoReconciliationScheduler` (creación dinámica `POST /preapproval`, cupones CLP, verificación en retorno, cancelación de renovación automática, webhook firmado HMAC `x-signature` idempotente para cobros y renovaciones, y reconciliación).
- [x] 8. Exponer y asegurar endpoints en `PaymentController`, `AdminPaymentController`, `AdminPaymentGatewayConfigController`, `AdminSubscriptionPlanController` y `SecurityConfig`.
- [x] 9. Escribir y ejecutar pruebas unitarias e integración en backend (`./mvnw test`).
- [x] 10. Actualizar modelos y servicio HTTP (`payment.model.ts`, `payment.service.ts`) en `talentus-scout-fe`.
- [x] 11. Implementar UI en `CheckoutPageComponent` (filtrado por país IP, precios en moneda local, flujo Mercado Pago Chile CLP con cupones y verificación post-retorno, estado vacío si país sin planes).
- [x] 12. Implementar gestión y cancelación de renovación automática en `TutorDashboardComponent`.
- [x] 13. Implementar configuración multi-país por pasarela + sección Mercado Pago en `AdminPaymentsComponent` (`GATEWAY_SETTINGS`), configuración de países y precios por país en `PLANS_CONFIG`, y soporte `MERCADO_PAGO` / CLP en `HISTORY`.
- [x] 14. Ejecutar pruebas frontend (`npm test`) y build SSR de producción (`npm run build -- --configuration=production`).
- [x] 15. Redactar plan de pruebas en `test/TS-99-test-plan-integracion-mercado-pago-chile-geoip-planes-multipais.md`, marcar checkboxes en este plan, abrir PRs en los 3 submódulos, subir docs en `main` del orquestador y mover `TS-99` a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Migración `dbmate` validada en PostgreSQL local (con `down` y `up` limpios, sin tocar Neon DB); planes existentes quedan asignados exclusivamente a `VE` (`USD`), `CL` sin activar ni precio CLP por defecto, y pasarelas sembradas con `ALL` (Binance), `VE` (Pago Móvil, VexPay, Zelle) y `CL` (Mercado Pago).
- [x] `GET /api/v1/payments/config` detecta el país estrictamente por IP (`CF-IPCountry` + fallback GeoIP + fallback seguro `GLOBAL`) y devuelve únicamente las pasarelas y planes activos habilitados para ese país con sus precios locales.
- [x] Desde `/admin/pagos` → `GATEWAY_SETTINGS` se puede activar/desactivar Mercado Pago y configurar qué países (`ALL` o ISO-2) tienen disponible cada medio de pago.
- [x] Desde `/admin/pagos` → `PLANS_CONFIG` se puede elegir para qué países está disponible cada plan y asignar el precio/moneda de cada país (incluyendo habilitar Chile y definir precio en CLP o dejarlo vacío para conversión fallback).
- [x] Un tutor/atleta en Chile puede suscribirse a un plan habilitado para `CL` (con o sin cupón) vía `init_point` de Mercado Pago, activándose la suscripción con `auto_renew = true`.
- [x] El webhook `POST /api/v1/payments/mercado-pago/webhook` valida firma HMAC `x-signature`, es idempotente, procesa altas, renovaciones automáticas (`AUTO_CONFIRMED` + extensión de `end_date`) y cancelaciones.
- [x] El tutor/atleta puede cancelar la renovación automática desde la app, cancelándose en Mercado Pago y conservando el acceso Pro hasta `end_date`.
- [x] Compilación y suites automatizadas 100% en verde (`./mvnw test`, `npm test`, `npm run build -- --configuration=production`) sin regresiones en métodos de pago existentes.
