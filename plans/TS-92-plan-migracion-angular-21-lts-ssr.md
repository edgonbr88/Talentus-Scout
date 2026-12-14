# Plan de Implementación: [TS-92] Migración de Angular 18 (EOL) a Angular 21.2 LTS en Frontend SSR y cierre de alertas Dependabot

**ID Tarea:** TS-92  
**Tarjeta Trello:** https://trello.com/c/Mf9JJ49M  
**Sprint Asignado:** Post-MVP — Seguridad, Hardening SSR y Deuda Técnica  
**Fecha:** 2026-12-14  
**Estado del Plan:** IMPLEMENTADO Y VERIFICADO  
**Agente Revisor/Planificador:** `trello_planner`  

---

## 1. Identificación

* **ID:** `TS-92`
* **Título:** `[TS-92] Migración de Angular 18 (EOL) a Angular 20 LTS en Frontend SSR y cierre de alertas Dependabot` *(alcance extendido por acuerdo con PO a **Angular 21.2 LTS** para cubrir ventana de soporte LTS hasta mayo 2027)*
* **Enlace Trello:** [https://trello.com/c/Mf9JJ49M](https://trello.com/c/Mf9JJ49M)
* **Repositorio Afectado:** `edgonbr88/talentus-scout-fe` (`talentus-scout-fe/`)
* **Rama de Trabajo:** `chore/TS-92-migracion-angular-20` (desde `main` hacia `main`)

---

## 2. Resumen y Contexto de Negocio

* **Justificación de Seguridad y Soporte:**
  * Angular `18.2.x` y `19.2.x` se encuentran fuera de ciclo de soporte (EOL), y `20.3.x` se aproxima al cierre de su ventana LTS de 18 meses en diciembre 2026.
  * Tras la fusión del PR [#26](https://github.com/edgonbr88/talentus-scout-fe/pull/26) (dependencias no-Angular), permanecen abiertas **29 alertas `CRITICAL`/`HIGH` en GitHub Dependabot** sobre `edgonbr88/talentus-scout-fe`:
    * `1 CRITICAL` en `@angular/ssr` (`#15`, `CVE-2026-27739` — SSRF y Header Injection en pipeline SSR).
    * `27 HIGH` distribuidas en `@angular/common` (6), `@angular/platform-server` (8), `@angular/core` (5), `@angular/compiler` (4) y `@angular/router` (2), además de alertas cruzadas en SSR/i18n/TransferCache (`<= 19.2.25`).
    * `1 HIGH` en `vite` (`#87`, `CVE-2026-112942`, acoplado a `@angular/build@18.2.21`).
  * Migrar secuencialmente `18.2 → 19.2 → 20.3 → 21.2 LTS` (`@angular/core@21.2.27`, `@angular/ssr@21.2.33`, `@angular/build@21.2.33` con `vite@7.3.8`) cierra el **100% (29/29)** de las alertas abiertas y asegura soporte LTS activo hasta mayo 2027 sobre Node 22.
* **Valor para Atletas, Familias, Scouts y Clubes:**
  * Protege el servidor SSR productivo en GCP Cloud Run frente a vulnerabilidades críticas de SSRF, inyección de cabeceras, envenenamiento de caché (`HttpTransferCache`), XSS y DoS en rutas SSR.
  * Preserva intacta la vitrina pública compartible en WhatsApp e Instagram con tarjetas ricas Open Graph (`og:title`, `og:description`, `og:image`, `og:url`).
* **Restricciones Legales y de Privacidad (LOPNNA Art. 65 / Normativa FIFA):**
  * El renderizado SSR de perfiles públicos de menores (`/@:slug` / `/atleta/:slug`) debe mantener estrictamente la ausencia de datos privados del menor y la canalización exclusiva hacia el tutor legal.
  * Las rutas autenticadas CSR (`/dashboard`, `/admin`, `/scout`, `/auth/complete-profile`) deben continuar sirviendo `index.csr.html` con cabeceras `Cache-Control: no-cache, no-store, must-revalidate` para impedir fugas de estado entre sesiones o errores de hidratación/acceso a `localStorage` en servidor.

---

## 3. Arquitectura y Modelo de Datos

* **Impacto en Base de Datos (PostgreSQL / Neon / dbmate):** **Ninguno.**
* No se requieren scripts SQL DDL ni nuevas migraciones en `talentus-scout-migrations/migrations/`.
* Se respeta estrictamente la prohibición de tocar Neon DB.

---

## 4. Especificación Backend (Spring Boot 3 / Java 21)

* **Impacto en `talentus-scout-be`:** **Ninguno.**
* Todos los contratos REST (`/api/v1/**`), validaciones Jakarta, entidades Lombok y políticas de Spring Security 6 permanecen sin cambios.

---

## 5. Especificación Frontend (Angular 18.2 → 19.2 → 20.3 → 21.2 LTS — Standalone & SSR)

### 5.1. Estrategia de Migración Secuencial (Sin saltar versiones mayores)

1. **Línea Base (`main` actual):**
   * Partir de `origin/main` (incluye PR #26 y PR #28 ya fusionados) y crear rama `chore/TS-92-migracion-angular-20`.
2. **Salto 1 (`18.2.x → 19.2.x`):**
   * Ejecutar `npx @angular/cli@19 update @angular/core@19 @angular/cli@19 @angular/ssr@19 --force` (o sin `--force` verificando peerDeps limpias) ajustando `typescript` (`~5.6.3` / `~5.8.3`) y `zone.js` (`~0.15.1`).
   * Revisar migraciones automáticas de Angular 19:
     * En Angular 19 `standalone: true` pasa a ser el default en `@Component`, `@Directive` y `@Pipe`. Verificar que ningún componente pierda su `templateUrl` externo (respetando la directiva de separación estricta `.component.ts` / `.component.html`, cero plantillas inline) ni rompa specs unitarios.
     * En `server.ts`, adaptar `CommonEngine` (`@angular/ssr/node`) o API equivalente manteniendo intacta la lógica personalizada de Express.
   * Corregir en este punto (o antes de validar `npm test`) la inyección faltante de `VideoUploadService` en `src/app/features/public-profile/bento-profile.component.spec.ts` para dejar la suite unitaria 100% en verde desde el primer checkpoint.
   * Validar `npm ci --prefer-offline`, `npm run build -- --configuration=production` y `npm test`, registrando commit intermedio `chore(TS-92): migrar Angular 18.2 -> 19.2`.
3. **Salto 2 (`19.2.x → 20.3.x`):**
   * Ejecutar `npx @angular/cli@20 update @angular/core@20 @angular/cli@20 @angular/ssr@20`.
   * Verificar cambios clave de Angular 20:
     * `src/app/app.config.server.ts`: `provideServerRendering()` importado desde `@angular/ssr` (reemplazando `@angular/platform-server`), conservando `provideHttpClient(withInterceptors([serverUrlInterceptor]))` y `mergeApplicationConfig(appConfig, serverConfig)`.
     * `angular.json` y `karma.conf.js`: si el schematic migra `@angular-devkit/build-angular` a `@angular/build`, verificar que el builder `application`, `dev-server`, `extract-i18n` y `karma` funcionen sin fricción y que la salida SSR permanezca en `dist/talentus-scout-fe/server/server.mjs` + `dist/talentus-scout-fe/browser/`.
     * Actualizar `typescript` a `~5.8.3` / `~5.9.3`.
   * Validar `npm ci --prefer-offline`, `npm run build -- --configuration=production` y `npm test`, registrando commit intermedio `chore(TS-92): migrar Angular 19.2 -> 20.3`.
4. **Salto 3 (`20.3.x → 21.2.x` LTS):**
   * Ejecutar `npx @angular/cli@21 update @angular/core@21 @angular/cli@21 @angular/ssr@21`.
   * Verificar puntos críticos de Angular 21.2 LTS:
     * Mantener detección de cambios basada en `zone.js` (`~0.15.1` o `~0.16.4`, con `provideZoneChangeDetection({ eventCoalescing: true })` en `src/app/app.config.ts` y `polyfills: ["zone.js"]` en `angular.json`) para garantizar cero regresiones de reactividad.
     * Mantener `typescript` en `~5.9.3` (`>=5.9 <6.0` requerido por `@angular/build@21.2.33`) y `@types/node` actualizado para Node 22 (`^22.x`).
     * Mantener el runner de pruebas unitarias Karma/Jasmine (`karma` `~6.4.0`) operativo en `ChromeHeadlessCustom`.
   * Validar `npm ci --prefer-offline`, `npm run build -- --configuration=production` y `npm test`, registrando commit `chore(TS-92): migrar Angular 20.3 -> 21.2 LTS`.

### 5.2. Archivos Clave a Modificar / Auditar en `talentus-scout-fe/`

* **[package.json](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/package.json) y `package-lock.json`:**
  * Alinear todos los paquetes `@angular/*` en `^21.2.27` (`animations`, `common`, `compiler`, `core`, `forms`, `platform-browser`, `platform-browser-dynamic`, `platform-server`, `router`, `compiler-cli`) y `@angular/ssr`, `@angular/cli`, `@angular/build` (y `@angular-devkit/build-angular` solo si Karma aún requiere su plugin, o `@angular/build` nativo) en `^21.2.33`.
  * Depurar el bloque `"overrides"` introducido temporalmente en PR #26, removiendo aquellos paquetes ya resueltos en versiones seguras por el árbol de Angular 21.2 LTS y conservando únicamente algún override residual si `npm audit --audit-level=high` lo requiriese.
* **[server.ts](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/server.ts):**
  * Actualizar importación de `CommonEngine` a `@angular/ssr/node` (o `AngularNodeAppEngine` si corresponde, manteniendo Express 4 compatible y `CommonEngine` soportado en `@angular/ssr/node` en v21).
  * **Invariantes obligatorios en `server.ts`:**
    1. Función `noCacheHtml` aplicando `Cache-Control: no-cache, no-store, must-revalidate`, `Pragma: no-cache`, `Expires: 0` a todas las respuestas HTML y archivos estáticos `.html`.
    2. Lista `csrOnlyPrefixes = ['/dashboard', '/admin', '/scout', '/auth/complete-profile']` sirviendo `index.csr.html` desde `browserDistFolder`.
    3. Escucha en `process.env['PORT'] || 4000` cuando se ejecuta como entrypoint principal (`dist/talentus-scout-fe/server/server.mjs`).
* **[src/app/app.config.server.ts](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/src/app/app.config.server.ts):**
  * Migrar `provideServerRendering()` a `@angular/ssr`.
  * Preservar `provideHttpClient(withInterceptors([serverUrlInterceptor]))` para resolución de URLs absolutas en SSR.
* **[angular.json](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/angular.json) y [Dockerfile.prod](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/Dockerfile.prod):**
  * Verificar que `outputPath` (`dist/talentus-scout-fe`), `prerender` (`discoverRoutes: false`, `routesFile: "prerender.routes.txt"`), `ssr.entry` (`server.ts`) y `budgets` sigan generando `dist/talentus-scout-fe/server/server.mjs` y `dist/talentus-scout-fe/browser/index.csr.html`, manteniendo compatibilidad 100% con `Dockerfile.prod` y `.github/workflows/deploy-frontend.yml`.
* **[src/app/features/public-profile/bento-profile.component.spec.ts](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/src/app/features/public-profile/bento-profile.component.spec.ts):**
  * Proveer un `jasmine.SpyObj<VideoUploadService>` en `TestBed.configureTestingModule` para eliminar las 13 fallas `NullInjectorError: No provider for HttpClient` originadas en TS-89 y lograr **0 fallas** en toda la suite Karma.
* **Directiva UI/UX y Plantillas:**
  * No se alteran estilos visuales ni layouts Bento Grid ([fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md)). Se verifica que el 100% de componentes mantenga sus plantillas en archivos `.component.html` separados mediante `templateUrl`.

---

## 6. Plan de Pruebas y Validación

1. **Instalación Determinística y Auditoría de Seguridad:**
   ```bash
   npm ci --prefer-offline
   npm audit --audit-level=high
   ```
   * **Esperado:** `0` errores `ERESOLVE` (sin `--legacy-peer-deps`) y `0` vulnerabilidades `critical` o `high`.
2. **Suite Completa de Pruebas Unitarias (Karma + Jasmine Headless Chrome):**
   ```bash
   npm test
   ```
   * **Esperado:** `100% SUCCESS` (`0 FAILED`), incluyendo los 13 tests de `BentoProfileComponent`.
3. **Compilación SSR de Producción:**
   ```bash
   npm run build -- --configuration=production
   ```
   * **Esperado:** Generación limpia de `dist/talentus-scout-fe/browser/` (con `index.csr.html`) y `dist/talentus-scout-fe/server/server.mjs` dentro de los budgets configurados.
4. **Smoke Test Real del Servidor SSR Express Local:**
   ```bash
   PORT=4000 node dist/talentus-scout-fe/server/server.mjs
   ```
   * `curl -sI http://localhost:4000/` → `HTTP/1.1 200 OK` y `Cache-Control: no-cache, no-store, must-revalidate`.
   * `curl -s http://localhost:4000/` → HTML SSR renderizado con contenido de landing y meta-tags.
   * `curl -sI http://localhost:4000/dashboard` y `curl -s http://localhost:4000/dashboard` → `HTTP/1.1 200 OK` con `Cache-Control: no-cache, no-store, must-revalidate` sirviendo shell CSR (`index.csr.html`) sin errores `localStorage is not defined`.
   * Verificación de ruta de perfil público `/atleta/gabriel-perez-10` (o mock SSR) → renderizado SSR sin crash en servidor y generación de etiquetas Open Graph vía `SeoService`.
5. **Construcción de Imagen Docker Productiva (Paridad Cloud Run):**
   ```bash
   docker build -f Dockerfile.prod -t talentus-fe-upgrade-test .
   ```
   * **Esperado:** Imagen construida con éxito sobre `node:22-alpine` y smoke test opcional del contenedor respondiendo HTTP 200 en puerto `4000`.

---

## 7. Checklist de Implementación Paso a Paso (Para el Agente Implementador)

- [x] **Paso 1:** Sincronizar `talentus-scout-fe` en `main` (`git checkout main && git pull origin main`) y crear la rama `chore/TS-92-migracion-angular-20`.
- [x] **Paso 2:** Corregir el provider faltante de `VideoUploadService` (y `PaymentInvitationService`) en `src/app/features/public-profile/bento-profile.component.spec.ts` para establecer línea base de tests unitarios con 0 fallos (`242/242 SUCCESS`).
- [x] **Paso 3:** Ejecutar migración secuencial **Angular 18.2 → 19.2** (`@angular/core@19`, `@angular/cli@19`, `@angular/ssr@19`), ajustar `server.ts` (`@angular/ssr/node` preservando `noCacheHtml` y `csrOnlyPrefixes`), validar `npm ci`, `npm run build -- --configuration=production` y `npm test`, y crear commit intermedio.
- [x] **Paso 4:** Ejecutar migración secuencial **Angular 19.2 → 20.3** (`@angular/core@20`, `@angular/cli@20`, `@angular/ssr@20`), verificar `src/app/app.config.server.ts` (`provideServerRendering` desde `@angular/ssr`), remover `{ allowSignalWrites: true }` deprecado, validar build + tests y crear commit intermedio.
- [x] **Paso 5:** Ejecutar migración secuencial **Angular 20.3 → 21.2 LTS** (`@angular/core@21`, `@angular/cli@21`, `@angular/ssr@21`), alinear `typescript` (`~5.9.3`), `zone.js` (`~0.15.1`) y `@types/node` (`^22.10.0`), validar build + tests y crear commit intermedio.
- [x] **Paso 6:** Migrar a `@angular/build` nativo (eliminando 391 paquetes transitorios de Webpack), limpiar 10 de los 11 `overrides` temporales del PR #26 en `package.json` (conservando solo `"tar": "^8.1.6"`), regenerar `package-lock.json` limpio, ejecutar `npm ci --prefer-offline` y confirmar `0` vulnerabilidades `critical`/`high` con `npm audit --audit-level=high`.
- [x] **Paso 7:** Configurar lista blanca `allowedHosts` en `CommonEngine` (`server.ts`) con respuesta HTTP 400 ante `Host` no permitido (hardening SSRF `CVE-2026-27739`) y ejecutar validación integral final: `npm run build -- --configuration=production`, `npm test` (`242/242 SUCCESS`), smoke test SSR/Open Graph sobre `/`, `/atleta/gabriel-perez-10` y rutas CSR `/dashboard`, `/admin`, `/scout`, `/auth/complete-profile`, y `docker build -f Dockerfile.prod`.
- [x] **Paso 8:** Redactar el documento de Plan de Pruebas en `test/TS-92-test-plan-migracion-angular-21-lts-ssr.md` y marcar checkboxes completados en este plan.
- [x] **Paso 9:** Hacer `git push -u origin chore/TS-92-migracion-angular-20` en `talentus-scout-fe`, abrir Pull Request hacia `main` con `gh pr create`, registrar `plans/` y `test/` directamente en `main` del repositorio orquestador `Talentus-Scout`, y mover la tarjeta `TS-92` a `in testing` en Trello con comentario y enlace al PR.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] `talentus-scout-fe` migrado secuencialmente `18.2.x → 19.2.x → 20.3.x → 21.2.x LTS` con todos los paquetes `@angular/*` alineados y commits trazables por versión mayor.
- [x] `npm ci --prefer-offline` ejecuta sin errores `ERESOLVE` y sin `--legacy-peer-deps`.
- [x] `npm audit --audit-level=high` reporta **0 vulnerabilidades `critical` o `high`** (cubriendo las 29 alertas de Dependabot en `@angular/*` y `vite`).
- [x] `npm run build -- --configuration=production` y `docker build -f Dockerfile.prod` completan sin errores, conservando `dist/talentus-scout-fe/server/server.mjs` e `index.csr.html`.
- [x] Smoke test SSR verificado: rutas públicas renderizan SSR + Open Graph, hosts no autorizados son rechazados con HTTP 400 (SSRF), rutas privadas (`/dashboard`, `/admin`, `/scout`, `/auth/complete-profile`) sirven shell CSR sin errores de `localStorage` y todas las respuestas HTML incluyen `Cache-Control: no-cache, no-store, must-revalidate`.
- [x] Suite completa de pruebas unitarias (`npm test`) pasa al 100% (`0 FAILED`), incluyendo `bento-profile.component.spec.ts`.
- [x] Ningún componente viola la separación obligatoria `.component.ts` / `.component.html` (`templateUrl`).
- [x] Plan de pruebas documentado en `test/TS-92-test-plan-migracion-angular-21-lts-ssr.md`, PR abierto hacia `main` en `edgonbr88/talentus-scout-fe` y tarjeta Trello movida a `in testing`.
