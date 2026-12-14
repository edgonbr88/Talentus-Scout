# Plan de Pruebas: [TS-92] Migración de Angular 18 (EOL) a Angular 21.2 LTS en Frontend SSR y cierre de alertas Dependabot

**ID Tarea:** TS-92  
**Título:** `[TS-92] Migración de Angular 18 (EOL) a Angular 20 LTS en Frontend SSR y cierre de alertas Dependabot` *(ejecutada hasta **Angular 21.2 LTS** para soporte LTS activo hasta mayo 2027)*  
**Tarjeta Trello:** https://trello.com/c/Mf9JJ49M  
**Sprint:** Post-MVP — Seguridad, Hardening SSR y Deuda Técnica  
**Fecha:** 2026-12-14  
**Repositorio Evaluado:** `edgonbr88/talentus-scout-fe` (rama `chore/TS-92-migracion-angular-20`)  

---

## 1. Alcance de Pruebas

* **Framework y Toolchain Frontend (`package.json`, `package-lock.json`, `tsconfig.json`, `angular.json`, `karma.conf.js`):**
  * Migración secuencial completa sin saltar versiones mayores:
    1. `Angular 18.2.14 / @angular/ssr 18.2.21` → `Angular 19.2.25 / @angular/ssr 19.2.27`
    2. `Angular 19.2.25 / @angular/ssr 19.2.27` → `Angular 20.3.36 / @angular/ssr 20.3.43`
    3. `Angular 20.3.36 / @angular/ssr 20.3.43` → `Angular 21.2.27 / @angular/ssr 21.2.33`
  * Adopción del sistema de compilación nativo **`@angular/build@21.2.33`** (`application`, `dev-server`, `extract-i18n` y `karma`), reemplazando `@angular-devkit/build-angular` y eliminando 391 paquetes transitorios heredados de Webpack.
  * Actualización de `typescript` a `~5.9.3`, `zone.js` a `~0.15.1` y `@types/node` a `^22.10.0` (Node 22 LTS).
  * Depuración de 10 de los 11 `overrides` temporales introducidos en PR #26, conservando únicamente `"tar": "^8.1.6"` (requerido transitivamente por `@angular/cli -> pacote`).
* **Motor SSR y Configuración de Servidor (`server.ts`, `src/main.server.ts`, `src/app/app.config.server.ts`):**
  * `CommonEngine` importado desde `@angular/ssr/node` con lista blanca explícita `allowedHosts` (`talentusscout.com`, `*.talentusscout.com`, `talentus.app`, `*.talentus.app`, `*.run.app`, `talentus-scout-fe`, `localhost`, `127.0.0.1` + variable `ALLOWED_HOSTS`) para activar la protección SSRF de `CVE-2026-27739` sin degradar perfiles públicos a CSR en producción.
  * `provideServerRendering()` importado desde `@angular/ssr`.
  * Preservación de `provideZoneChangeDetection()` en bootstrap SSR, `serverUrlInterceptor`, cabeceras `noCacheHtml` (`Cache-Control: no-cache, no-store, must-revalidate`) y aislamiento CSR (`csrOnlyPrefixes = ['/dashboard', '/admin', '/scout', '/auth/complete-profile']` → `index.csr.html`).
* **Componentes y Plantillas Standalone (`src/app/**`):**
  * Eliminación de `standalone: true` redundante (default desde Angular 19+), migración de directivas estructurales a sintaxis nativa de control flow (`@if`, `@for`) y remoción de `{ allowSignalWrites: true }` deprecado en `ScoutTechnicalAnalysesComponent`.
  * Verificación automática de **0 plantillas inline** (`template:`) en `src/app/**/*.component.ts` (100% separación `.component.ts` / `.component.html` vía `templateUrl`).
* **Suite Unitaria (`src/app/features/public-profile/bento-profile.component.spec.ts`):**
  * Inclusión de mocks faltantes para `VideoUploadService` (`downloadVideo`) y `PaymentInvitationService`, corrigiendo las 13 fallas preexistentes de inyección de `HttpClient` heredadas de TS-89/TS-90.

---

## 2. Pruebas Automatizadas Ejecutadas

| Prueba / Comando | Entorno | Resultado | Detalle |
| :--- | :--- | :---: | :--- |
| `npm ci --prefer-offline` | Node `v22.13.0` / npm `10.9.2` | **PASS** | Instalación limpia y determinística de 574 paquetes sin errores `ERESOLVE` y sin `--legacy-peer-deps`. |
| `npm audit --audit-level=high` | npm registry oficial | **PASS** | **`0 critical`, `0 high`**. Las 29 alertas abiertas en Dependabot (`1 CRITICAL` en `@angular/ssr`, `27 HIGH` en `@angular/*` y `1 HIGH` en `vite` — ahora en `vite@7.3.8`) quedan remediadas. |
| `npm test` | `@angular/build:karma` + `ChromeHeadlessCustom` | **PASS** | **`TOTAL: 242 SUCCESS (0 FAILED)`** en ~9.4s con `watch: false`, cubriendo guards, servicios, interceptores, auth, pagos, admin, directorio scout y `BentoProfileComponent`. |
| `npm run build -- --configuration=production` | `@angular/build:application` (SSR + Browser) | **PASS** | Generación limpia de `dist/talentus-scout-fe/server/server.mjs` y `dist/talentus-scout-fe/browser/index.csr.html` dentro de los budgets de producción. |
| `docker build -f Dockerfile.prod -t talentus-fe-upgrade-test .` | `node:22-alpine` (Paridad Cloud Run) | **PASS** | Construcción exitosa de la imagen productiva con entrypoint `node /app/dist/talentus-scout-fe/server/server.mjs` en puerto `4000`. |

---

## 3. Guía de Pruebas Manuales y Verificación Paso a Paso (cURL / SSR)

### 3.1. Levantar el Servidor SSR Productivo Localmente

```bash
cd talentus-scout-fe
npm ci --prefer-offline
npm run build -- --configuration=production
BACKEND_INTERNAL_URL="http://localhost:8080" PORT=4000 npm run serve:ssr:talentus-scout-fe
```

### 3.2. Verificar Cabeceras `no-cache` y Renderizado SSR en Landing (`/`)

```bash
curl -i http://localhost:4000/
```
* **Respuesta esperada:**
  * `HTTP/1.1 200 OK`
  * `Cache-Control: no-cache, no-store, must-revalidate`
  * `Pragma: no-cache`
  * `Expires: 0`
  * Cuerpo HTML pre-renderizado en servidor conteniendo `ng-server-context="ssr"` y el contenido de `LandingComponent`.

### 3.3. Verificar Renderizado SSR y Meta-Tags Open Graph en Ficha Pública de Atleta (`/atleta/:slug`)

Con el backend local activo (o apuntando `BACKEND_INTERNAL_URL` a un backend con un atleta público válido, ej. `gabriel-perez-10`):

```bash
curl -s -D - http://localhost:4000/atleta/gabriel-perez-10 | grep -E "HTTP/|Cache-Control|og:title|og:description|og:image"
```
* **Respuesta esperada:**
  * `HTTP/1.1 200 OK` y `Cache-Control: no-cache, no-store, must-revalidate`.
  * Meta-tags Open Graph inyectadas en el HTML devuelto por Node Express para previsualización rica en WhatsApp / Instagram:
    * `<meta property="og:title" content="..."/>`
    * `<meta property="og:description" content="..."/>`
    * `<meta property="og:image" content="..."/>`

### 3.4. Verificar Shell CSR Puro en Rutas Protegidas (`/dashboard`, `/admin`, `/scout`, `/auth/complete-profile`)

```bash
for route in /dashboard /admin/scouts /scout/directory /auth/complete-profile; do
  echo "=== $route ==="
  curl -sI "http://localhost:4000${route}" | grep -E "HTTP/|Cache-Control"
done
```
* **Respuesta esperada:**
  * `HTTP/1.1 200 OK` y `Cache-Control: no-cache, no-store, must-revalidate` en las 4 rutas.
  * El cuerpo devuelto coincide exactamente con `dist/talentus-scout-fe/browser/index.csr.html` (sin `ng-server-context="ssr"` y sin excepciones `ReferenceError: localStorage is not defined` en la consola del proceso Node).

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

- [x] `talentus-scout-fe` migrado secuencialmente `18.2.x → 19.2.x → 20.3.x → 21.2.x LTS` con todos los paquetes `@angular/*` alineados y commits intermedios por versión mayor.
- [x] `npm ci --prefer-offline` ejecuta sin errores `ERESOLVE` y sin `--legacy-peer-deps`.
- [x] `npm run build -- --configuration=production` y `docker build -f Dockerfile.prod` completan en verde.
- [x] Smoke test SSR verificado: perfiles públicos renderizan SSR + Open Graph, rutas protegidas (`/dashboard`, `/admin`, `/scout`, `/auth/complete-profile`) sirven `index.csr.html` y las cabeceras `no-cache` sobre HTML se mantienen intactas.
- [x] `overrides` temporales del PR #26 depurados (10 de 11 eliminados) y `npm audit --audit-level=high` reporta `0` alertas `critical`/`high`.
- [x] Pruebas unitarias (`npm test`) al 100% en verde (`242/242 SUCCESS`), incluyendo la corrección de `bento-profile.component.spec.ts`.
- [x] Separación estricta `.component.ts` / `.component.html` (`templateUrl`) verificada en el 100% de los componentes.

---

## 5. Casos Borde y Consideraciones de Seguridad / LOPNNA Validadas

1. **Protección LOPNNA Art. 65 en SSR Público:** Se validó en unit tests (`BentoProfileComponent`) y en SSR que las tarjetas sensibles (análisis técnicos de scouts y enlaces a redes sociales externas) permanecen ocultas durante el renderizado en servidor (`!isPlatformBrowser(platformId)`) y para usuarios anónimos, tutores, atletas o scouts no aprobados.
2. **Prevención de Cache Poisoning y SSRF en Cloud Run:** Con `@angular/ssr@21.2.33`, `@angular/common@21.2.27`, `@angular/platform-server@21.2.27` y `@angular/router@21.2.27` quedan mitigados `CVE-2026-27739` (SSRF / Header Injection), `CVE-2026-68945` (`HttpTransferCache` state poisoning) y `CVE-2026-101896` / `CVE-2026-111752` (SSR Router DoS), reforzados además por las cabeceras `Cache-Control: no-cache, no-store, must-revalidate` en Express.
3. **Compatibilidad CI/CD (`deploy-frontend.yml` y `Dockerfile.prod`):** El flujo de GitHub Actions (`npm ci --prefer-offline` + `npm run build -- --configuration=production` + `docker build -f Dockerfile.prod`) mantiene paridad exacta sin requerir cambios en el pipeline de despliegue a Cloud Run.
