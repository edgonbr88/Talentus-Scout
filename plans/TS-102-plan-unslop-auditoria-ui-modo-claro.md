# Plan de Implementación: [TS-102] Instalación de skill unslop, auditoría visual anti-IA y propuesta UI + Modo Claro

**ID Tarea:** TS-102  
**Tarjeta Trello:** https://trello.com/c/0QbKEzKp  
**Fecha:** 2026-12-19  
**Estado del Plan:** IMPLEMENTADO — LISTO PARA TESTING  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación

* **Problema que resuelve:** A medida que `talentus-scout-fe` ha crecido rápidamente hasta alcanzar ~24 vistas funcionales (landing multideporte, cédula pública Bento SSR, flujos de autenticación LOPNNA, portal del tutor, checkout multipaís, portal scout y panel administrativo), varias pantallas exhiben patrones visuales y de *copywriting* reconocibles como generados por IA (*AI slop*): texto con gradiente y resplandores (`text-shadow` verde neón), apilamiento de múltiples badges/pills sobre encabezados, exceso de CTAs paralelos en el hero, bloques de métricas decorativas, tarjetas homogéneas con cajas de íconos tintadas, *eyebrows* en mayúsculas y contrastes rígidos exclusivamente en modo oscuro. Esto reduce la percepción de seriedad institucional ante familias, clubes afiliados y scouts profesionales.
* **Impacto en usuarios clave:**
  * **Familias y Atletas:** Incrementa la confianza percibida en la Cédula Deportiva Pública (`/atleta/:slug`) y la Landing (`/`), facilitando compartir el enlace en WhatsApp/Instagram con estética editorial/deportiva de primer nivel y una futura opción de **Modo Claro** más legible en exteriores (canchas, gradas y celulares con brillo solar).
  * **Scouts y Clubes:** Mejora la densidad de información, escaneabilidad de tablas/directorios y claridad operativa del directorio y panel de certificación.
  * **Equipo de Producto e Ingeniería:** Incorpora la skill oficial [`heydamir/unslop`](https://github.com/heydamir/unslop) (licencia **CC BY 4.0**, atribución obligatoria a Damir Sokolovsky `@heydamir`) como estándar repetible de auditoría *redline* anti-IA, produciendo un diagnóstico completo y un roadmap de tarjetas listas para implementar de forma incremental y controlada.
* **Restricciones legales y de privacidad aplicables:**
  * **LOPNNA Art. 65:** Toda recomendación de rediseño o ajuste de *copy* debe preservar explícitamente los consentimientos legales del representante, la prohibición de mostrar datos privados de menores (colegio, dirección, teléfono directo del menor) y la canalización exclusiva del contacto de scouts vía WhatsApp del tutor legal.
  * **Privacidad en capturas de auditoría:** Las capturas de pantalla generadas con Playwright/Chromium deben renderizarse **exclusivamente con datos 100% ficticios/mock** (interceptados a nivel de red en el navegador), sin conectarse a la base de datos productiva de Neon ni exponer datos personales reales de ningún atleta o tutor.
  * **Normativa FIFA (RETJ):** Toda propuesta de *copywriting* debe mantener a Talentus Scout estrictamente como **directorio y vitrina digital deportiva multideporte**, evitando lenguaje de intermediación o agencia de representación.
  * **Licencia CC BY 4.0 (`unslop`):** Conservar íntegras las atribuciones a Damir Sokolovsky (`@heydamir`) y el enlace a `https://github.com/heydamir/unslop` en la instalación de la skill y en la documentación del proyecto.

---

## 2. Alcance Técnico y Arquitectura

### 2.1. Estrategia de Repositorios (Política de Submódulos)
Esta tarea opera **exclusivamente en el repositorio orquestador raíz (`Talentus-Scout`)** sobre la rama `main` (sin ramas `feature/` ni PRs en el orquestador, conforme a `AGENTS.md`):

| Repositorio | Acción Permitida | Detalle |
| :--- | :--- | :--- |
| **`Talentus-Scout`** (Raíz / Orquestador) | **Modificar y versionar en `main`** | Instalación de `.agents/skills/unslop/`, instalación local de Playwright/Chromium en `package.json`, script de captura automatizada (`scripts/audit/capture-unslop-screens.mjs`), actualización de `AGENTS.md` y `.gitignore`, reporte maestro `docs/ui-audit/TS-102-unslop-audit-propuesta.md` y plan de pruebas `test/TS-102-test-plan-unslop-auditoria-ui-modo-claro.md`. |
| **`talentus-scout-fe`** | **SOLO LECTURA / EJECUCIÓN LOCAL** | **Cero modificaciones de código.** Se levanta localmente con `npm start` (`http://localhost:4200`) únicamente para capturar renders reales en desktop (`1440×900`) y mobile (`390×844`) e inspeccionar sus archivos `.html`, `.css`, `.ts` y `styles.css`. |
| **`talentus-scout-be`** | **Sin cambios** | No se toca código ni se requiere levantar backend (las rutas `/api/v1/**` se interceptan con mocks deterministas en Playwright). |
| **`talentus-scout-migrations`** | **Sin cambios** | No se ejecutan ni crean migraciones. Prohibido tocar Neon DB. |

### 2.2. Dependencias
* **Dependencias previas:** Ninguna tarea bloqueante.
* **Requisitos de entorno local (ya verificados):**
  * `node` `v22.13.0`, `npm` `10.9.2`.
  * `package.json` en raíz ya existente (contiene utilidades auxiliares; `node_modules/` ya ignorado en `.gitignore`).
  * `talentus-scout-fe` en Angular 21 LTS SSR con dependencias instalables/disponibles y `public/assets/branding/` ya provisto con variantes SVG para modo claro y oscuro (`ts-imagotipo-color.svg`, `ts-imagotipo-dark.svg`, `ts-imagotipo-positivo.svg`, `ts-imagotipo-negativo.svg`, y sus equivalentes `isotipo` y `logotipo`).
* **Exclusiones explícitas (Out of Scope):**
  * Modificación de archivos dentro de `talentus-scout-fe`, `talentus-scout-be` o `talentus-scout-migrations`.
  * Generación de *story videos* animados (`ffmpeg` / `story.mjs`).
  * Generación de imágenes con servicios de pago externos (fal, Replicate, OpenAI, Higgsfield).

---

## 3. Modelo de Datos y Migraciones (PostgreSQL / Neon)

* **No aplica.** Esta tarea no crea ni modifica tablas, columnas, tipos ENUM ni índices en `talentus-scout-migrations`, ni interactúa con PostgreSQL local ni con Neon.

---

## 4. Backend: Spring Boot 3 (Java 21)

* **No aplica.** No se crean ni modifican entidades JPA, DTOs, servicios, controladores REST ni configuraciones de Spring Security en `talentus-scout-be`.

---

## 5. Especificación de Instalación, Captura Visual y Auditoría (`unslop` + `talentus-scout-fe`)

### 5.1. Instalación de la Skill `unslop` (`.agents/skills/unslop/`)
1. Clonar temporalmente `https://github.com/heydamir/unslop` (en `/tmp/unslop-repo` o descarga limpia) y copiar el directorio `skills/unslop/` íntegro en:
   * `/home/edgar/Talentus Scout/.agents/skills/unslop/`
2. Verificar la presencia de todos los artefactos de la skill:
   * `.agents/skills/unslop/SKILL.md`
   * `.agents/skills/unslop/LICENSE` (copiar el `LICENSE` CC BY 4.0 raíz del repo oficial dentro de `.agents/skills/unslop/LICENSE` para trazabilidad explícita)
   * `.agents/skills/unslop/references/` (`signs.md`, `tokens.md`, `visuals.md`, `refs.md`, `effects.md`, `rtl.md`, `cjk.md`, `refs/*.webp`)
   * `.agents/skills/unslop/scripts/` (`snapshot.mjs`, `story.mjs`, `story-path.mjs`)
   * `.agents/skills/unslop/agents/openai.yaml`
3. Eliminar el clon temporal de `/tmp/unslop-repo`.
4. Verificar que no existan copias duplicadas u obsoletas en `~/.claude/skills/unslop` ni `.claude/skills/unslop` (reportar si se encontrara alguna, sin borrar nada fuera del workspace sin permiso).

### 5.2. Configuración de Playwright + Chromium y `.gitignore`
1. En la raíz del orquestador (`/home/edgar/Talentus Scout`):
   ```bash
   npm install -D playwright
   npx playwright install chromium
   ```
2. Actualizar `/home/edgar/Talentus Scout/.gitignore` agregando una sección para artefactos temporales de `unslop` (para evitar subir cientos de MB de PNGs temporales al repositorio Git, mientras los documentos `.md` en `docs/ui-audit/` sí quedan versionados):
   ```gitignore
   # Capturas y artefactos temporales de auditoría unslop
   unslop-audit-captures/
   unslop/
   unslop-story/
   ```

### 5.3. Actualización de Gobernanza en `AGENTS.md`
Actualizar `/home/edgar/Talentus Scout/AGENTS.md` (Sección 4 — Directiva Obligatoria de Frontend y/o nueva subsección de Calidad Visual) para establecer la convivencia formal entre ambas skills:
* **`frontend-design` ([fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md)):** Guía fundacional de dirección visual al diseñar y construir nuevas vistas/componentes desde cero.
* **`unslop` ([.agents/skills/unslop/SKILL.md](file:///home/edgar/Talentus%20Scout/.agents/skills/unslop/SKILL.md)):** Complemento obligatorio de **auditoría *redline* anti-IA** (crédito CC BY 4.0 a Damir Sokolovsky `@heydamir`, `https://github.com/heydamir/unslop`) para inspeccionar pantallas existentes o recién construidas, detectar señales de *AI slop* (`references/signs.md`) y aplicar pulido por capas (espaciado, color, iconos, copy, tipografía, layout, detalles, visuales y movimiento) respetando siempre la separación `.component.html`/`.component.ts` y la identidad de Talentus Scout.

### 5.4. Pipeline Automatizado de Captura y Telemetría DOM (`scripts/audit/capture-unslop-screens.mjs`)
Crear el script reproducible `scripts/audit/capture-unslop-screens.mjs` en el orquestador para renderizar y capturar **todas las ~24 vistas** de `talentus-scout-fe` contra `http://localhost:4200` sin backend y con **datos 100% ficticios**:

#### A. Estrategia de Autenticación Mock sin Modificar `talentus-scout-fe`
Basado en la inspección de [`auth.service.ts`](file:///home/edgar/Talentus%20Scout/talentus-scout-fe/src/app/core/auth/auth.service.ts):
* `AuthService` lee `localStorage.getItem('talentus_token')` y llama `GET /api/v1/auth/me` para poblar sus *signals* (`currentUser`, `isTutor`, `isVerifiedScout`, `canAccessBulkImport`, `isAdmin`, `needsProfileCompletion`).
* El script usará `context.addInitScript(...)` para fijar `talentus_token` según el perfil de cada bloque y `page.route('**/api/v1/**', ...)` para responder payloads JSON sintéticos válidos para todos los servicios:
  * **Perfil `PUBLIC`:** sin token. Mocks para `/api/v1/athletes/public/gabriel-perez-10`, `/api/v1/sports/**`, `/api/v1/certifications/public/**`, `/api/v1/geo/**`.
  * **Perfil `TUTOR`:** token mock + `/api/v1/auth/me` con `role: 'TUTOR'`, `status: 'ACTIVE'`, `isProfileCompleted: true`. Mocks para `/api/v1/athletes/my-athletes`, `/api/v1/clubs`, `/api/v1/payments/**`, `/api/v1/plans/**`, `/api/v1/subscriptions/**`, `/api/v1/videos/**`.
  * **Perfil `SCOUT_PENDING`:** token mock + `role: 'SCOUT'`, `status: 'PENDING_VERIFICATION'`, `scoutVerificationStatus: 'PENDING'`.
  * **Perfil `SCOUT_APPROVED`:** token mock + `role: 'SCOUT'`, `status: 'ACTIVE'`, `scoutVerificationStatus: 'APPROVED'`, `bulkImportEnabled: true`. Mocks para `/api/v1/scouts/directory`, `/api/v1/scouts/network/**`, `/api/v1/bulk-import/**`.
  * **Perfil `ADMIN`:** token mock + `role: 'ADMIN'`, `status: 'ACTIVE'`. Mocks para `/api/v1/admin/scouts/**`, `/api/v1/admin/payments/**`, `/api/v1/admin/legal-verifications/**`, `/api/v1/admin/clubs/**`.
  * **Perfil `SOCIAL_INCOMPLETE`:** token mock + `isProfileCompleted: false` para capturar `/auth/complete-profile`.

#### B. Matriz Completa de Vistas a Capturar (Desktop `1440×900` + Mobile `390×844`)

| Prioridad | Bloque | Ruta Angular | Componente | Contexto Auth |
| :---: | :--- | :--- | :--- | :--- |
| **P1** | Públicas y Conversión | `/` | `LandingComponent` | `PUBLIC` |
| **P1** | Públicas y Conversión | `/atleta/gabriel-perez-10` | `BentoProfileComponent` (+ `ScoutTechnicalAnalysesComponent`) | `PUBLIC` y `SCOUT_APPROVED` |
| **P1** | Públicas y Conversión | `/certify/mock-token-2026` | `PublicCertifierComponent` | `PUBLIC` |
| **P2** | Portal Tutor y Monetización | `/dashboard` | `TutorDashboardComponent` (+ modales clave capturados vía interacción) | `TUTOR` |
| **P2** | Portal Tutor y Monetización | `/pagos` | `CheckoutPageComponent` | `TUTOR` |
| **P3** | Portal Scout | `/scout/directory` | `ScoutDirectoryComponent` | `SCOUT_APPROVED` |
| **P3** | Portal Scout | `/scout/network` | `ScoutNetworkComponent` | `SCOUT_APPROVED` |
| **P3** | Portal Scout | `/scout/bulk-import` | `ScoutBulkImportComponent` | `SCOUT_APPROVED` |
| **P4** | Auth y Onboarding | `/login` | `LoginComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/register-tutor` | `RegisterTutorComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/register-athlete` | `RegisterAthleteComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/register-scout` | `RegisterScoutComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/auth/scout-pending-audit` | `ScoutPendingAuditComponent` | `SCOUT_PENDING` |
| **P4** | Auth y Onboarding | `/auth/verify-email-pending` | `VerifyEmailPendingComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/auth/verify-email?token=mock` | `VerifyEmailComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/auth/complete-profile` | `CompleteProfileComponent` | `SOCIAL_INCOMPLETE` |
| **P4** | Auth y Onboarding | `/auth/forgot-password` | `ForgotPasswordComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/auth/reset-password?token=mock` | `ResetPasswordComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/auth/activar-tutor?token=mock` | `TutorActivationComponent` | `PUBLIC` |
| **P4** | Auth y Onboarding | `/auth/rechazar-tutor?token=mock` | `TutorActivationComponent` | `PUBLIC` |
| **P5** | Panel Administrativo | `/admin/scouts` | `AdminScoutsComponent` | `ADMIN` |
| **P5** | Panel Administrativo | `/admin/pagos` | `AdminPaymentsComponent` | `ADMIN` |
| **P5** | Panel Administrativo | `/admin/verificacion-legal` | `AdminLegalVerificationComponent` | `ADMIN` |
| **P5** | Panel Administrativo | `/admin/clubes` | `AdminClubsComponent` | `ADMIN` |

*Además, auditar los componentes compartidos y globales presentes en esas vistas o mediante lectura directa:* `styles.css`, `index.html`, `NavbarComponent`, `AdminHeaderComponent`, `BrandLogoComponent`, `VideoPlayerComponent`, `WebcamSelfieCaptureComponent`, `OauthConfigModalComponent`, `PaymentInvitationModalComponent`, `RegisterAthleteModalComponent`, `EditAthleteModalComponent`, `RequestCertificationModalComponent`, `VideoUploaderComponent`, `AthleteTermsModalComponent`, `ScoutTermsModalComponent`.

#### C. Telemetría Automática de Señales de IA por Vista (`unslop-audit-captures/telemetry.json`)
En cada carga de vista, el script extrae automáticamente métricas objetivas del DOM computado para cruzar con `.agents/skills/unslop/references/signs.md`:
* Elementos con `background-clip: text` / `-webkit-text-fill-color: transparent` (gradient text).
* Elementos con `box-shadow` o `text-shadow` coloreados (glows).
* Conteo de badges/pills (`border-radius >= 999px`) y botones CTA en el primer viewport (*above the fold*).
* Textos en `text-transform: uppercase` con `letter-spacing > 0.05em`.
* Encabezados con `font-weight >= 800`.
* Uso de emojis Unicode en botones, etiquetas, badges o encabezados.
* Transiciones `transition: all` o animaciones `pulse`/`ping`/`bounce`/`float`.
* Errores de consola o recursos faltantes (para confirmar render limpio).

### 5.5. Estructura del Entregable Maestro (`docs/ui-audit/TS-102-unslop-audit-propuesta.md`)
El agente implementador inspeccionará visualmente las capturas generadas (mediante `read_file` sobre las imágenes clave de cada bloque) + los archivos `.html`/`.css` reales de `talentus-scout-fe` + la telemetría DOM, aplicando el proceso completo de `.agents/skills/unslop/SKILL.md`, y redactará `docs/ui-audit/TS-102-unslop-audit-propuesta.md` con la siguiente estructura obligatoria:

1. **Resumen Ejecutivo y Mapa de Calor de *AI Slop*:**
   * Clasificación honesta por bloque y pantalla (`Heavy Slop`, `Moderate Slop`, `Light Slop / Polish`).
   * Top 10 patrones transversales detectados en `talentus-scout-fe` (con evidencia exacta de archivos y selectores CSS).
2. **Dirección de Diseño Evolucionada (Identidad Talentus Scout 2.0):**
   * **Carácter y Mundo:** Deporte formativo federado latinoamericano — sobriedad institucional + precisión técnica de scouting + claridad para familias.
   * **Preservación de Marca:** Evolución consciente de `#0A0F1D`, `#10B981`, `#F59E0B` y el imagotipo oficial (`BrandLogoComponent`), sin perder reconocimiento de marca ni romper compatibilidad con los assets existentes.
   * **Uno o dos momentos de riqueza + Detalle Firma:** Chrome silencioso (navegación, bordes, tarjetas y botones sin glows ni ruido) cediendo el protagonismo a la Cédula Deportiva del Atleta, su fotografía/video de jugadas y sus métricas biométricas con cifras tabulares (`font-variant-numeric: tabular-nums`).
3. **Propuesta de Sistema de Design Tokens Dual (Modo Oscuro Refinado + Nuevo Modo Claro):**
   * **Modo Oscuro Refinado (`[data-theme="dark"]`):** Evolución de la rampa *Ink* (`#0A0F1D` / `#111827` / `#172033`), bordes *hairline* al 8–10% de opacidad en lugar de bordes saturados, eliminación de glows y gradientes de texto, jerarquía tipográfica controlada (`400`/`500`/`600`, sin `800` innecesario), escala estricta de 4px y radio anidado consistente.
   * **Propuesta Completa de Modo Claro (`[data-theme="light"]`):**
     * Paleta base editorial/deportiva clara (rampa *Ink Light* calibrada para exteriores y lectura prolongada: fondo página `#F5F7FA`, superficie tarjeta `#FFFFFF`, superficie elevada/input `#ECEFF4`, hairline `rgba(15, 23, 42, 0.10)`).
     * Jerarquía de texto de alto contraste (`#0F172A` primario, `#475569` secundario, `#64748B` muted — validando contraste **≥ 4.5:1 WCAG AA**).
     * Acentos de marca recalibrados para fondo claro sin perder la familia cromática oficial: verde esmeralda cancha (`#047857` / `#059669` con texto blanco `#FFFFFF`, contraste ≥ 5.4:1) y dorado oficial (`#B45309` / `#D97706` para insignias sobre tintes suaves `#FEF3C7` sin neón).
     * **Mapeo directo del Imagotipo (`BrandLogoComponent`):** Especificar el cambio automático de `theme="color"`/`"negativo"` (oscuro) hacia `theme="dark"`/`"positivo"` (claro) aprovechando los SVG ya existentes en `talentus-scout-fe/public/assets/branding/`.
     * **Arquitectura Técnica Propuesta para Modo Claro:** Propuesta concreta de `ThemeService` (Angular Signals + `localStorage` + `prefers-color-scheme` + SSR-safe fallback sin *flash of wrong theme*), conmutador discreto en `NavbarComponent` / `AdminHeaderComponent`, y recomendación explícita sobre qué modo usar por defecto (p. ej. Modo Claro por defecto en toda la app o por tipo de vista, con justificación de UX deportiva).
4. **Auditoría Detallada y Propuesta de Cambios Vista por Vista (5 Bloques, ~24 Vistas + Chrome Global):**
   * Para cada vista y componente global:
     * **Nivel de slop** y lista de señales encontradas (`archivo:línea` o selector CSS + referencia a `signs.md`).
     * **Propuesta concreta por capas de `unslop`:** Espaciado, Color/Superficies, Iconografía, Copywriting (con ejemplos concretos *"Antes → Después"* en español natural y respetuoso de LOPNNA/FIFA), Tipografía, Layout, Detalles, Visuales y Movimiento.
     * **Consideraciones específicas en Modo Claro** (qué elementos requieren atención especial, ej. overlays de video hero, tarjetas Bento, badges de estado, tablas admin y `VideoPlayerComponent`).
5. **Roadmap Priorizado de Tarjetas de Implementación (Para Backlog Trello):**
   * Desglose en 5–6 tarjetas candidatas concretas, ordenadas por retorno visual y dependencias técnicas (ej. *Card A: Tokens Duales CSS + ThemeService Modo Claro/Oscuro + Chrome Global*, *Card B: Unslop Landing + Cédula Pública Bento + Certificador*, *Card C: Unslop Portal Tutor + Checkout*, *Card D: Unslop Portal Scout*, *Card E: Unslop Auth/Onboarding*, *Card F: Unslop Panel Admin*), con alcance, estimación relativa y criterios de aceptación sugeridos.

---

## 6. Pruebas y Verificación

Como esta tarea no modifica código productivo de backend ni frontend, la verificación se centra en la integridad de la instalación de la skill, la ejecución real de Playwright sobre el frontend local, la cobertura del 100% de vistas auditadas y la integridad del repositorio Git:

1. **Validación de instalación de la skill `unslop`:**
   ```bash
   ls -la .agents/skills/unslop/ .agents/skills/unslop/references/ .agents/skills/unslop/scripts/
   grep -i "Damir Sokolovsky" .agents/skills/unslop/SKILL.md
   ```
2. **Validación de Playwright + Chromium y script de capturas:**
   ```bash
   npx playwright --version
   node --check scripts/audit/capture-unslop-screens.mjs
   ```
3. **Ejecución de captura contra `talentus-scout-fe` local:**
   * Iniciar `talentus-scout-fe` (`cd talentus-scout-fe && npm start`) en background/puerto `4200`.
   * Ejecutar `node scripts/audit/capture-unslop-screens.mjs` y verificar código de salida `0`, generación de capturas desktop + mobile para las 24 rutas (`>= 48` archivos PNG) y `unslop-audit-captures/telemetry.json` sin rutas rotas ni redirecciones inesperadas al login.
   * Detener limpiamente el servidor de desarrollo local al concluir.
4. **Validación de contraste WCAG AA para Modo Claro:**
   * Verificar programáticamente (con script o cálculo de luminancia relativa WCAG 2.1) que cada par texto/fondo propuesto para Modo Claro y Modo Oscuro refinado alcance `>= 4.5:1` en texto normal y `>= 3.0:1` en texto grande / controles UI.
5. **Validación de no-modificación de submódulos y privacidad:**
   ```bash
   git -C talentus-scout-fe status --porcelain   # Debe salir VACÍO
   git -C talentus-scout-be status --porcelain   # Debe salir VACÍO
   git -C talentus-scout-migrations status --porcelain # Debe salir VACÍO
   git status --porcelain                        # Solo archivos previstos del orquestador (sin PNGs de unslop-audit-captures/)
   ```

---

## 7. Checklist Paso a Paso (Para `trello_implementer`)

- [x] **Paso 1 — Verificar estado limpio de repositorios:** Comprobar `git status --porcelain` en el orquestador (`main`) y en los 3 submódulos (`talentus-scout-fe`, `talentus-scout-be`, `talentus-scout-migrations`).
- [x] **Paso 2 — Instalar skill `unslop`:** Descargar `https://github.com/heydamir/unslop` en `/tmp/unslop-repo`, copiar `skills/unslop/` a `.agents/skills/unslop/` y copiar `LICENSE` (CC BY 4.0) a `.agents/skills/unslop/LICENSE`. Limpiar `/tmp/unslop-repo`. Verificar si existen copias previas conflictivas en `~/.claude/skills/unslop` o `.claude/skills/unslop`.
- [x] **Paso 3 — Instalar Playwright y Chromium:** Ejecutar `npm install -D playwright && npx playwright install chromium` en la raíz del orquestador.
- [x] **Paso 4 — Actualizar `.gitignore`:** Añadir `unslop-audit-captures/`, `unslop/` y `unslop-story/` al `.gitignore` raíz.
- [x] **Paso 5 — Actualizar `AGENTS.md`:** Documentar la convivencia complementaria de `unslop` (auditoría y pulido *redline* anti-IA, con atribución CC BY 4.0) junto con `frontend-design` (`fe-desing.md`).
- [x] **Paso 6 — Crear script de captura y telemetría (`scripts/audit/capture-unslop-screens.mjs`):** Implementar interceptación `page.route('**/api/v1/**')` con payloads 100% ficticios (cumpliendo LOPNNA Art. 65), contextos por rol (`PUBLIC`, `TUTOR`, `SCOUT_PENDING`, `SCOUT_APPROVED`, `ADMIN`, `SOCIAL_INCOMPLETE`), capturas `1440×900` y `390×844` para las 24 rutas + modales representativos, y exportación de `unslop-audit-captures/telemetry.json`.
- [x] **Paso 7 — Levantar `talentus-scout-fe` local y ejecutar capturas:** Arrancar `npm start` en `talentus-scout-fe` (sin modificar archivos del submódulo), ejecutar `node scripts/audit/capture-unslop-screens.mjs`, verificar que todas las rutas rendericen correctamente y detener el dev server al terminar.
- [x] **Paso 8 — Ejecutar auditoría visual y de código con `unslop`:** Leer `.agents/skills/unslop/SKILL.md`, `references/signs.md`, `references/tokens.md` y `references/visuals.md`; inspeccionar las capturas desktop/mobile generadas y los archivos `.html`/`.css` de los 5 bloques de `talentus-scout-fe` + chrome global (`styles.css`, `Navbar`, `AdminHeader`, `BrandLogo`, `VideoPlayer`, modales).
- [x] **Paso 9 — Diseñar sistema de tokens dual (Oscuro Refinado + Modo Claro) y validar contraste WCAG AA:** Definir tokens concretos con contraste verificado (`>= 4.5:1`), mapeo de variantes SVG de `BrandLogoComponent` y estrategia técnica de `ThemeService` SSR-safe.
- [x] **Paso 10 — Redactar informe maestro (`docs/ui-audit/TS-102-unslop-audit-propuesta.md`):** Consolidar diagnóstico, evidencias, dirección de diseño, tokens duales, propuestas concretas vista por vista (5 bloques, ~24 pantallas + chrome global), validación LOPNNA/FIFA y roadmap priorizado de tarjetas de implementación candidatas.
- [x] **Paso 11 — Redactar plan de pruebas (`test/TS-102-test-plan-unslop-auditoria-ui-modo-claro.md`):** Documentar todas las verificaciones ejecutadas, cobertura de capturas, cálculo de contraste WCAG AA y confirmación de submódulos intactos.
- [x] **Paso 12 — Verificación final, Commit/Push en `main` del orquestador y transición en Trello:** Confirmar `git status` limpio en los 3 submódulos, hacer commit y push directo en `main` del orquestador (`Talentus-Scout`), mover la tarjeta `TS-102` en Trello de `in development` a `in testing` y dejar comentario resumen con enlace al reporte y al plan de pruebas.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Skill `unslop` instalada en `.agents/skills/unslop/` con estructura completa (`SKILL.md`, `LICENSE` CC BY 4.0, `references/`, `scripts/`) y atribución íntegra a Damir Sokolovsky (`@heydamir`).
- [x] Playwright + Chromium instalado y verificado en el orquestador; `scripts/audit/capture-unslop-screens.mjs` captura exitosamente las ~24 rutas en desktop y mobile con datos 100% ficticios (cero datos reales de menores).
- [x] `AGENTS.md` actualizado documentando la convivencia complementaria entre `unslop` y `frontend-design` (`fe-desing.md`).
- [x] `.gitignore` actualizado ignorando `unslop-audit-captures/`, `unslop/` y `unslop-story/`.
- [x] Reporte maestro `docs/ui-audit/TS-102-unslop-audit-propuesta.md` completo, cubriendo los 5 bloques priorizados (~24 vistas) + chrome global y `styles.css`.
- [x] Propuesta de Design System que evoluciona la identidad oficial (`#0A0F1D`, `#10B981`, `#F59E0B`, imagotipo) eliminando clichés de IA e incluye especificación completa y contrastada (WCAG AA) de **Modo Claro (Light Mode)** con estrategia de `BrandLogoComponent` y `ThemeService` SSR-safe.
- [x] Cumplimiento estricto de reglas multideporte, LOPNNA Art. 65 y normativa FIFA RETJ en todas las recomendaciones.
- [x] Roadmap priorizado de tarjetas de implementación incluido en el informe.
- [x] Submódulos `talentus-scout-fe`, `talentus-scout-be` y `talentus-scout-migrations` **100% intactos** (`git status --porcelain` vacío en `fe` y `be`, sin cambios de TS-102 en `migrations`).
- [x] Plan de pruebas generado en `test/TS-102-test-plan-unslop-auditoria-ui-modo-claro.md`, cambios versionados en `main` del orquestador y tarjeta movida a `in testing` en Trello.
