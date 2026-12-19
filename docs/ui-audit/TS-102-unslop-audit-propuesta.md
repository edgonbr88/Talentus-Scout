# Auditoría Visual Anti-IA (`unslop`) y Propuesta de Evolución UI + Modo Claro — Talentus Scout

**Tarea:** `[TS-102]` Instalación de skill `unslop`, auditoría visual anti-IA y propuesta UI + Modo Claro  
**Tarjeta Trello:** https://trello.com/c/0QbKEzKp  
**Fecha:** 2026-12-19  
**Alcance:** Auditoría integral de las **~24 vistas** (25 escenarios, 50 capturas desktop/mobile) y **chrome global** de `talentus-scout-fe` (Angular 21 LTS SSR) en **modo solo lectura** (cero modificaciones de código en submódulos).  
**Metodología:** Skill **`unslop`** instalada en [`.agents/skills/unslop/SKILL.md`](file:///home/edgar/Talentus%20Scout/.agents/skills/unslop/SKILL.md) — creada por **Damir Sokolovsky** ([`@heydamir`](https://x.com/heydamir), repositorio oficial [`heydamir/unslop`](https://github.com/heydamir/unslop), licencia **CC BY 4.0**) — aplicada en complemento a [`frontend-design`](file:///home/edgar/Talentus%20Scout/fe-desing.md).

---

## 1. Resumen Ejecutivo y Mapa de Calor de *AI Slop*

### 1.1. Diagnóstico Cuantitativo (Inspección Estática + Telemetría DOM en Navegador)

Se ejecutaron dos capas de análisis sobre `talentus-scout-fe`:
1. **Escaneo estático completo** sobre **148 archivos fuente** (`.css`, `.html`, `.ts` excluyendo specs), incluyendo los **13 componentes con CSS inline** dentro de `styles: [...]` en `.component.ts`.
2. **Inspección visual y telemetría DOM en vivo** mediante Playwright + Chromium (`scripts/audit/capture-unslop-screens.mjs`) sobre **25 escenarios** (`1440×900` desktop y `390×844` mobile = **50 capturas PNG**, `0` redirecciones inesperadas, datos 100% ficticios bajo LOPNNA Art. 65).

| Señal de *AI Slop* (`references/signs.md`) | Hallazgos en Código | Impacto en Producto y Modo Claro |
| :--- | :---: | :--- |
| **Colores oscuros hardcodeados (`#0A0F1D`, `#0F172A`, `#1E293B`, etc.)** | **551 ocurrencias** (36 archivos: 355 en `.css` + 196 en `styles:` de `.ts`) | **Bloqueador crítico para Modo Claro.** Impide conmutar temas sin refactorizar a tokens semánticos. |
| **Emojis usados como íconos de UI/botones/tabs** | **294 ocurrencias** (29 archivos) | Principal delator visual de interfaz generada por IA (`📡⚠️`, `🤝`, `📥`, `⚙️`, `🟡`, `🟣`, `👶`, `🕵️‍♂️`). |
| **Atributos `style="..."` inline en HTML** | **111 ocurrencias** (14 archivos HTML) | Introducen colores fuera de paleta (ej. cian `#38bdf8` en Login/Auth) y rompen mantenimiento y tematización. |
| **Declaraciones `transition: all`** | **90 ocurrencias** (30 archivos) | Anima propiedades de layout costosas y produce micro-saltos en dispositivos móviles 3G/4G. |
| **Sombras y resplandores coloreados (*glows*)** | **77 ocurrencias** (32 archivos) | Difumina jerarquía visual (`text-shadow` verde neón en hero, `box-shadow` coloreados en cards/botones). |
| **Pesos tipográficos extremos (`font-weight: 800/900`)** | **72 ocurrencias** (26 archivos) | Satura encabezados y métricas; resta sobriedad institucional. |
| **Etiquetas en MAYÚSCULAS con *tracking* abierto** | **53 ocurrencias** (22 archivos) | Patrón repetitivo de *eyebrows* y *badges* (`PANEL ADMINISTRATIVO`, `RADAR PROFESIONAL DE SCOUTING`). |
| **Gradientes decorativos (`linear`/`radial-gradient`)** | **52 ocurrencias** + **1 texto con gradiente** (`.hero-motto`) | El lema con gradiente verde-dorado y resplandor en el Hero es la señal #1 de IA en la Landing. |
| **Animaciones en bucle (`pulse` / `infinite`)** | **31 ocurrencias** (11 archivos) | Puntos pulsantes (`pulse-indicator`) en cabeceras estáticas que no representan datos en tiempo real. |
| **Componentes con CSS inline en `.component.ts`** | **13 archivos `.ts`** (hasta 1.518 líneas en `tutor-dashboard.component.ts`) | Dificulta auditoría de estilos, duplica reglas y contradice la modularidad de estilos del proyecto. |
| **Exclamaciones (`¡...!`) en textos de interfaz** | **11 ocurrencias** (9 archivos) | Tono promocional/nervioso en confirmaciones operativas (`¡Plan Pro activado con éxito!`). |

### 1.2. Defectos Visuales Reales Descubiertos en Capturas Renderizadas

Además del *AI slop* estilístico, la inspección visual directa de los PNGs en Chromium reveló **8 defectos concretos de UX/UI** que no eran visibles leyendo solo código:

1. **Navbar móvil recortada a `390px` (`01-p1-landing-mobile.png`):** Al ocultar `.navbar-nav` en `max-width: 768px` sin menú hamburguesa y mantener ambos botones (`Iniciar sesión` + `Registro de Representante`), el CTA primario se **recorta fuera del borde derecho** y los enlaces de navegación (`Soy Atleta (+18)`, `¿Eres Scout?`, `Mi Panel`, `Directorio`, `Admin`) desaparecen por completo en móvil.
2. **Barra inferior fija superpuesta sobre el contenido en la Cédula Pública (`02-p1-bento-public-desktop.png`):** La barra `.sticky-action-bar` (`position: fixed; bottom: 0`) tapa parcialmente el reproductor de video y la segunda Insignia de Confianza durante el desplazamiento.
3. **Logotipo casi invisible en `/certify/:token` (`03-p1-certify-public-desktop.png`):** Usa `<app-brand-logo theme="color">` (`#16233e` azul marino oscuro) sobre fondo `#0A0F1D`, volviendo ilegible la palabra `TALENTUS`. Además, la vista carece de etiqueta `<h1>` y el subtítulo queda desalineado a la izquierda bajo un *badge* centrado.
4. **Badge sin estilos en Landing (`01-p1-landing-desktop.png`):** En la tarjeta *Atención y Soporte Institucional*, `<span class="badge badge-legal">Respaldo legal</span>` no tiene definición CSS (en `styles.css` la clase es `.badge-legal-protection`), renderizándose como texto plano sin marco junto a `Atención oficial`.
5. **Abismo vacío de ~500px en el Dashboard del Tutor (`04-p2-tutor-dashboard-desktop.png`):** La tarjeta lateral *Protección Legal del Menor* estira su altura para igualar la columna de atletas, generando un bloque oscuro vacío enorme, mientras cada atleta acumula **8 botones con emojis en 2–3 filas**.
6. **Doble barra de navegación en todo el Panel Administrativo (`21`–`24`):** El Navbar superior ya muestra los 4 enlaces administrativos (provocando saltos de 2 líneas en desktop) y `AdminHeaderComponent` repite los mismos 4 módulos justo debajo con emojis.
7. **Pill de estado partida en 2 líneas en Verificación Legal (`23-p5-admin-legal-verification-desktop.png`):** `PENDIENTE DE REVISIÓN` en la tabla se parte en dos líneas con bordes rotos; además se expone el ENUM crudo `PARTIDA_NACIMIENTO` junto a un emoji de bebé (`👶`).
8. **Botón de Microsoft OAuth activo en `/register-tutor` (`10-p4-register-tutor-desktop.png`):** Permanece visible pese a estar deshabilitado/comentado en `/login`, generando inconsistencia en el onboarding.

### 1.3. Mapa de Calor por Bloque y Vista

| Prioridad | Bloque | Vista / Ruta | Nivel de Slop | Señales Dominantes (Evidencia Real) |
| :---: | :--- | :--- | :---: | :--- |
| **P1** | Públicas y Conversión | `/` (`LandingComponent`) | **Heavy** | Texto gradiente + glow en lema, 2 pills sobre H1, 4 CTAs paralelos en hero, selector de 7 deportes duplicado, 3 stats genéricos, cards con espacio muerto, `.badge-legal` roto, navbar móvil recortada. |
| **P1** | Públicas y Conversión | `/atleta/:slug` (`BentoProfileComponent`) | **Moderate** | Barra `fixed` tapando video/insignias, breadcrumb de Directorio expuesto a público anónimo, bio en cursiva, cifras en verde neón + caps, emoji `🩺`. |
| **P1** | Públicas y Conversión | `/certify/:token` (`PublicCertifierComponent`) | **Moderate** | Logo oscuro invisible sobre fondo oscuro, falta `<h1>`, pill ALL-CAPS, flecha `→` en botón CTA, 413 líneas de CSS inline en `.ts`. |
| **P2** | Portal Tutor y Pagos | `/dashboard` (`TutorDashboardComponent`) | **Heavy** | 25 emojis visibles (55 en HTML), 13 pills *above the fold*, 8 botones por atleta, tarjeta derecha vacía 500px+, alertas anidadas dentro de cards, botón *Cerrar Sesión* duplicado, 1.518 líneas CSS inline en `.ts`. |
| **P2** | Portal Tutor y Pagos | `/pagos` (`CheckoutPageComponent`) | **Light–Moderate** | Copy duplicado ("Flexibilidad mensual") en los 3 planes, 3er plan huérfano en fila 2, puntos emoji (`🟡 🟣`), formatos numéricos mezclados (`$5` vs `$5.00 USD`), exclamaciones en confirmación. |
| **P3** | Portal Scout | `/scout/directory` (`ScoutDirectoryComponent`) | **Heavy** | Punto pulsante `pulse-indicator`, 3 botones de colores apilados duplicando el navbar, emojis (`🤝 📥 ⚙️ 📍 📏`), *badge soup* (hasta 9 pills en ficha de Tenis), botón filtros partido en 2 líneas. |
| **P3** | Portal Scout | `/scout/network` (`ScoutNetworkComponent`) | **Moderate** | Emojis (`⚙️ 🏟️ 📍`), flecha `←`, 10 pills *above the fold*, peso 800 en títulos/contadores. |
| **P3** | Portal Scout | `/scout/bulk-import` (`ScoutBulkImportComponent`) | **Moderate** | Punto pulsante `pulse-indicator`, 11 labels ALL-CAPS, estado en inglés `COMPLETED` en UI en español, círculo naranja en contador. |
| **P4** | Auth y Onboarding | `/login` (`LoginComponent`) | **Light–Moderate** | Pill ALL-CAPS, 12 `style="..."` inline con cian ajeno `#38bdf8`, emojis en alertas, CSS inline en `.ts`. |
| **P4** | Auth y Onboarding | `/register-tutor` (`RegisterTutorComponent`) | **Heavy** | Formulario vertical excesivamente largo en 1 columna, tarjetas anidadas, botón Microsoft inconsistente, cian ajeno en cámara, 468 líneas CSS inline en `.ts`. |
| **P4** | Auth y Onboarding | `/register-athlete` (`RegisterAthleteComponent`) | **Moderate** | Glows coloreados (5), pesos 800 (4), formulario largo en 1 columna, emojis en avisos. |
| **P4** | Auth y Onboarding | `/register-scout` (`RegisterScoutComponent`) | **Moderate** | Glows (6), emojis (`🛡️ 🏟️ 📄 🪪`), formulario extenso sin progresión por pasos clara. |
| **P4** | Auth y Onboarding | `/auth/scout-pending-audit`, `/auth/verify-email*`, `/auth/complete-profile`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/activar-tutor`, `/auth/rechazar-tutor` (7 vistas) | **Light–Moderate** | Glows en íconos/cards (1–3 por vista), badges ALL-CAPS, estilos inline en `forgot`/`reset`, emojis en estados (`✉️ ⚠️ ✓`), CSS inline en `.ts`. |
| **P5** | Panel Admin | `/admin/scouts` (`AdminScoutsComponent`) | **Heavy** | Doble navegación, 31 `style="..."` inline, 2 KPI cards de relleno estático (`< 24 Horas`, `Salvaguarda Federativa`), emojis en tabs/expedientes, botón `Rechazar...`. |
| **P5** | Panel Admin | `/admin/pagos` (`AdminPaymentsComponent`) | **Heavy** | 57 emojis en HTML, 4to KPI huérfano en fila 2, 5 tabs con emojis y saltos de línea, badge azul neón en referencia, doble navegación. |
| **P5** | Panel Admin | `/admin/verificacion-legal` (`AdminLegalVerificationComponent`) | **Heavy** | 22 emojis (`👶 👤 ⚖️`), ENUM crudo `PARTIDA_NACIMIENTO`, pill partida en 2 líneas, 12 labels ALL-CAPS, doble navegación. |
| **P5** | Panel Admin | `/admin/clubes` (`AdminClubsComponent`) | **Heavy** | 21 pills *above the fold*, bordes laterales arcoíris en KPIs, círculos azul/morado en tabla, emojis `✏️ 🗑️ 🔍`, doble navegación. |

---

## 2. Dirección de Diseño Evolucionada — Identidad Talentus Scout 2.0

Siguiendo la metodología de 5 líneas de `unslop` (derivada del producto real y evitando adjetivos genéricos como *clean*, *modern*, *sleek*, *minimal* o *premium*):

* **Product:** Directorio federado y cédula deportiva verificable para jóvenes atletas latinoamericanos en 7 disciplinas, administrado por sus representantes legales bajo salvaguarda LOPNNA y consultado por scouts y clubes acreditados.
* **Character:** **Federado, preciso, cercano.** (Rigor documental de un acta federativa + precisión métrica de scouting + claridad humana para madres, padres y entrenadores).
* **World:** **Pista, grama y libreta técnica a luz de día.** Superficies neutras inspiradas en papel técnico deportivo y pizarra nocturna de estadio; el color real vive en la fotografía/video del atleta, el sello oficial federativo y el dato biométrico — nunca en adornos de la interfaz.
* **Moments:**
  1. **La Cédula Deportiva del Atleta** (en la Landing como vista real del producto y en `/atleta/:slug` como protagonista absoluto): foto/video real, biometría con cifras tabulares y sellos de verificación institucionales.
  2. **La Evidencia de Scouting** (video de jugadas + dictamen técnico en el directorio/perfil y estado de conciliación en tutor/admin).
* **Signature:** **El sello de verificación federativa + cifra tabular de ficha** (una marca sobria de verificación con trazo de `1.5px` y metadatos técnicos alineados en fuente monospace tabular para códigos de ficha, tallas, años de nacimiento y referencias bancarias — utilizado únicamente en datos verificables, jamás como decoración).

### Preservación Deliberada de Marca
* **Se conserva la familia cromática oficial:** azul tinta profundo (`#0A0F1D` en oscuro / `#0F172A`–`#16233E` en tinta de modo claro), verde cancha (`#10B981` en oscuro, recalibrado a `#047857` sobre blanco en modo claro) y dorado institucional (`#F59E0B` en oscuro, recalibrado a `#B45309`/`#92400E` en modo claro).
* **Se conserva el imagotipo oficial sin redibujar:** la inspección de los SVG reales en `talentus-scout-fe/public/assets/branding/` demostró que el proyecto **ya cuenta con las dos variantes exactas** (`ts-imagotipo-color.svg` con tinta `#16233e` + verde `#68a95a` para fondos claros, y `ts-imagotipo-dark.svg` con blanco `#ffffff` + verde `#68a95a` para fondos oscuros).
* **Se eliminan los colores intrusos:** desaparecen el cian `#38bdf8` de inline styles, los círculos morados/azules neón de tablas y el borde rosa/magenta arbitrario de tarjetas sociales.

---

## 3. Sistema de Design Tokens Dual (Modo Oscuro Refinado + Propuesta de Modo Claro)

### 3.1. Estrategia de Modo Claro (*Light Mode*) y Recomendación por Defecto

* **Recomendación de UX deportiva:** Adoptar **Modo Claro (`light`) como tema por defecto** para aplicaciones web y portales operativos (Landing de lectura, Cédula Pública compartida en WhatsApp/Instagram desde canchas a plena luz del sol, Portal del Tutor, Directorio de Scouts y Panel Admin), manteniendo un **conmutador discreto Claro / Oscuro** en el encabezado (`NavbarComponent`) que respete la elección del usuario en `localStorage` y `prefers-color-scheme`.
  * *Excepción deliberada:* El **Hero fotográfico/video** de la Landing (`/`) y el contenedor del **reproductor de video HLS** conservan un marco oscuro cinematográfico controlado en ambos modos para garantizar legibilidad sobre el video sin sacrificar la transición al lienzo claro debajo del hero.
* **Por qué el Modo Claro quita de inmediato la "pinta de IA":** La mayoría de las interfaces generadas por IA en 2025–2026 caen en el mismo molde *dark-navy + emerald/cyan glow + cards con borde iluminado*. Pasar a una superficie clara técnica (`#F5F7FA` + `#FFFFFF` con *hairlines* de `1px`) alinea a Talentus Scout con referencias deportivas y editoriales reales (FIFA, federaciones, plataformas de scouting profesional como Wyscout/Transfermarkt en formato moderno) y mejora drásticamente la legibilidad en exteriores en Venezuela y Chile.

### 3.2. Especificación de Tokens CSS (`[data-theme="light"]` y `[data-theme="dark"]`)

```css
/* ==========================================================================
   Talentus Scout 2.0 — Design Tokens Duales (Light + Dark Refinado)
   ========================================================================== */

:root,
[data-theme="light"] {
  color-scheme: light;

  /* Rampa Neutral Ink Light (baja saturación, lectura prolongada) */
  --ts-bg-canvas: #F5F7FA;
  --ts-bg-surface: #FFFFFF;
  --ts-bg-subtle: #ECEFF4;
  --ts-bg-hover: #E5EAF1;
  --ts-border-hairline: rgba(15, 23, 42, 0.10);
  --ts-border-strong: rgba(15, 23, 42, 0.18);

  /* Jerarquía Tipográfica (3 roles exactos) */
  --ts-text-primary: #0F172A;
  --ts-text-secondary: #475569;
  --ts-text-muted: #5B6779;

  /* Acentos de Marca Recalibrados para Contraste WCAG AA sobre Claro */
  --ts-accent-pitch: #047857;
  --ts-accent-pitch-hover: #065F46;
  --ts-accent-pitch-soft: #ECFDF5;
  --ts-accent-pitch-border: rgba(4, 120, 87, 0.24);
  --ts-on-accent-pitch: #FFFFFF;

  --ts-accent-gold: #B45309;
  --ts-accent-gold-ink: #92400E;
  --ts-accent-gold-soft: #FEF3C7;
  --ts-accent-gold-border: rgba(180, 83, 9, 0.24);

  /* Estados Semánticos (sin neón) */
  --ts-danger: #B91C1C;
  --ts-danger-soft: #FEF2F2;
  --ts-danger-border: rgba(185, 28, 28, 0.24);
  --ts-legal: #3730A3;
  --ts-legal-soft: #EEF2FF;
  --ts-legal-border: rgba(55, 48, 163, 0.22);

  /* Elevación sutil (solo sombras neutras suaves en Light Mode) */
  --ts-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --ts-shadow-md: 0 4px 12px rgba(15, 23, 42, 0.07);
  --ts-navbar-bg: rgba(255, 255, 255, 0.94);
}

[data-theme="dark"] {
  color-scheme: dark;

  /* Rampa Neutral Ink Dark (evolución sobria de #0A0F1D, sin glows) */
  --ts-bg-canvas: #0A0F1D;
  --ts-bg-surface: #111827;
  --ts-bg-subtle: #172033;
  --ts-bg-hover: #1E293B;
  --ts-border-hairline: rgba(241, 245, 249, 0.09);
  --ts-border-strong: rgba(241, 245, 249, 0.16);

  /* Jerarquía Tipográfica (3 roles exactos) */
  --ts-text-primary: #F1F5F9;
  --ts-text-secondary: #A3B1C6;
  --ts-text-muted: #7C8BA1;

  /* Acentos de Marca (sin box-shadow glow) */
  --ts-accent-pitch: #10B981;
  --ts-accent-pitch-hover: #059669;
  --ts-accent-pitch-soft: rgba(16, 185, 129, 0.12);
  --ts-accent-pitch-border: rgba(16, 185, 129, 0.28);
  --ts-on-accent-pitch: #042F1A;

  --ts-accent-gold: #F59E0B;
  --ts-accent-gold-ink: #FBBF24;
  --ts-accent-gold-soft: rgba(245, 158, 11, 0.12);
  --ts-accent-gold-border: rgba(245, 158, 11, 0.28);

  /* Estados Semánticos */
  --ts-danger: #F87171;
  --ts-danger-soft: rgba(239, 68, 68, 0.12);
  --ts-danger-border: rgba(239, 68, 68, 0.28);
  --ts-legal: #A5B4FC;
  --ts-legal-soft: rgba(99, 102, 241, 0.12);
  --ts-legal-border: rgba(99, 102, 241, 0.26);

  /* En oscuro la profundidad proviene de escalones de superficie + hairlines */
  --ts-shadow-sm: none;
  --ts-shadow-md: 0 8px 24px rgba(2, 6, 23, 0.35);
  --ts-navbar-bg: rgba(10, 15, 29, 0.94);
}

/* Tokens Estructurales Invariantes (4px Grid, Tipografía, Radios Anidados, Movimiento) */
:root {
  --ts-font-display: 'Outfit', system-ui, -apple-system, sans-serif;
  --ts-font-body: 'Inter', system-ui, -apple-system, sans-serif;
  --ts-font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

  /* Escala de espaciado estricta 4px */
  --ts-space-1: 4px;
  --ts-space-2: 8px;
  --ts-space-3: 12px;
  --ts-space-4: 16px;
  --ts-space-5: 20px;
  --ts-space-6: 24px;
  --ts-space-8: 32px;
  --ts-space-12: 48px;
  --ts-space-16: 64px;

  /* Radios anidados (outer = inner + padding; no todo es pill) */
  --ts-radius-control: 8px;
  --ts-radius-card: 12px;
  --ts-radius-panel: 16px;
  --ts-radius-pill: 9999px;

  /* Movimiento sobrio: una curva, sin transition: all */
  --ts-ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ts-duration-fast: 150ms;
  --ts-duration-base: 220ms;
}
```

### 3.3. Validación Matemática de Contraste WCAG 2.1 (AA / AAA)

Todos los pares propuestos fueron verificados por luminancia relativa WCAG 2.1 (script ejecutado en TS-102):

| Modo | Par Evaluado | Hex Texto / Fondo | Contraste | Nivel WCAG |
| :--- | :--- | :---: | :---: | :---: |
| **Light** | Texto primario sobre lienzo | `#0F172A` / `#F5F7FA` | **16.63 : 1** | **AAA** |
| **Light** | Texto primario sobre tarjeta | `#0F172A` / `#FFFFFF` | **17.85 : 1** | **AAA** |
| **Light** | Texto secundario sobre tarjeta | `#475569` / `#FFFFFF` | **7.58 : 1** | **AAA** |
| **Light** | Texto muted sobre tarjeta | `#5B6779` / `#FFFFFF` | **5.74 : 1** | **AA** |
| **Light** | Botón primario (blanco sobre esmeralda) | `#FFFFFF` / `#047857` | **5.48 : 1** | **AA** |
| **Light** | Botón primario hover | `#FFFFFF` / `#065F46` | **7.68 : 1** | **AAA** |
| **Light** | Enlace/badge verde sobre tinte suave | `#047857` / `#ECFDF5` | **5.21 : 1** | **AA** |
| **Light** | Insignia dorada sobre tinte ámbar | `#92400E` / `#FEF3C7` | **6.37 : 1** | **AA** |
| **Light** | Tinta dorada sobre blanco | `#B45309` / `#FFFFFF` | **5.02 : 1** | **AA** |
| **Light** | Error sobre fondo suave | `#B91C1C` / `#FEF2F2` | **5.91 : 1** | **AA** |
| **Light** | Aviso LOPNNA sobre fondo suave | `#3730A3` / `#EEF2FF` | **8.88 : 1** | **AAA** |
| **Dark** | Texto primario sobre superficie | `#F1F5F9` / `#111827` | **16.19 : 1** | **AAA** |
| **Dark** | Texto secundario sobre superficie | `#A3B1C6` / `#111827` | **8.16 : 1** | **AAA** |
| **Dark** | Texto muted sobre superficie | `#7C8BA1` / `#111827` | **5.12 : 1** | **AA** |
| **Dark** | Botón primario (`#042F1A` sobre `#10B981`) | `#042F1A` / `#10B981` | **5.80 : 1** | **AA** |
| **Dark** | Acento dorado sobre superficie | `#F59E0B` / `#111827` | **8.26 : 1** | **AAA** |
| *Ref. Fallo* | *Actual `#10B981` directo sobre blanco* | `#10B981` / `#FFFFFF` | *2.54 : 1* | **FAIL** |
| *Ref. Fallo* | *Actual `#F59E0B` directo sobre blanco* | `#F59E0B` / `#FFFFFF` | *2.15 : 1* | **FAIL** |

### 3.4. Mapeo del Imagotipo (`BrandLogoComponent`) y Arquitectura `ThemeService` (Angular 21 SSR)

1. **Mapeo automático de variantes SVG ya existentes en `public/assets/branding/`:**
   * En **Modo Claro (`light`)** → `theme="color"` (`ts-imagotipo-color.svg` usa azul marino `#16233e` + verde `#68a95a`, contraste ~15:1 sobre `#FFFFFF`) o `theme="positivo"` para monocromo.
   * En **Modo Oscuro (`dark`)** → `theme="dark"` (`ts-imagotipo-dark.svg` usa blanco `#ffffff` + verde `#68a95a`) o `theme="negativo"`.
   * Agregar opción `theme="auto"` en `BrandLogoComponent` (leyendo `ThemeService.resolvedTheme()` vía signal) para que todos los encabezados, auth cards, footer y `/certify/:token` cambien automáticamente y nunca vuelva a renderizarse un logo oscuro sobre fondo oscuro.
2. **Arquitectura propuesta de `ThemeService` (`core/services/theme.service.ts`):**
   * Signal `preference = signal<'light' | 'dark' | 'system'>('light')` y `resolvedTheme = computed<'light' | 'dark'>(...)`.
   * Guard SSR con `isPlatformBrowser(PLATFORM_ID)`: en servidor renderiza `data-theme="light"` sin acceder a `window`.
   * En `index.html`, un script síncrono mínimo (< 10 líneas) antes de `<app-root>` aplica `document.documentElement.dataset.theme` desde `localStorage('talentus_theme')` antes del primer paint para evitar *FOUC* (*flash of wrong theme*).
   * Conmutador accesible (`button[aria-pressed]` con ícono SVG lineal Sol/Luna de `16px`, trazo `1.5px`) ubicado discretamente en `NavbarComponent`.

---

## 4. Auditoría Detallada y Propuesta de Cambios (5 Bloques + Chrome Global)

### 4.0. Chrome Global y Design System Compartido

**Archivos auditados:** `styles.css`, `index.html`, `navbar.component.{html,css}`, `admin-header.component.{html,css,ts}`, `brand-logo.component.ts`, `video-player.component.*`, `webcam-selfie-capture.component.*`, `oauth-config-modal.component.*`, `payment-invitation-modal.component.*`, y el patrón de `styles: [...]` inline en 13 `.component.ts`.

* **Señales detectadas (`signs.md`):**
  * `navbar.component.css`: fondo oscuro hardcodeado `rgba(10,15,29,0.92)`, `.brand-title` en `font-weight: 800`, `.brand-subtitle` con `letter-spacing: 0.25em`, enlaces rotos en 2 líneas para rol `ADMIN` (7 enlaces en línea), y `.navbar-nav { display: none; }` en `< 768px` sin drawer/menú móvil (causa recorte del botón primario a `390px`).
  * `admin-header.component.ts`: 5 emojis en `navModules` (`🕵️‍♂️`, `⚖️`, `💳`, `🛡️`) + duplicación de los mismos 4 enlaces del navbar superior + pill `PANEL ADMINISTRATIVO` en ALL-CAPS.
  * `styles.css`: `.btn` usa `padding: 11px 20px` (fuera de grilla 4px), falta clase `.badge-legal` (usada en Landing), falta `font-variant-numeric: tabular-nums` global para cifras, y `.bento-card` homogeniza todas las tarjetas al mismo radio/padding.
  * 13 componentes mantienen CSS inline en `.component.ts` (4.684 líneas totales; 1.518 solo en `tutor-dashboard.component.ts`).
* **Propuesta de cambios (9 pasadas):**
  1. **Espaciado:** Alinear todos los controles a múltiplos de `4px` (`padding: 8px 16px` / `12px 20px`, alturas de botón `36px` en nav y `44px` en hero/formularios).
  2. **Color:** Migrar los 551 hex oscuros hardcodeados a variables `--ts-*` duales (`light` + `dark`). Mantener compatibilidad temporal mapeando `--color-*` hacia `--ts-*` durante la transición.
  3. **Iconografía:** Estandarizar un único set de íconos SVG lineales (`lucide` o SVG propios a `16px`/`18px`, `stroke-width: 1.5`, color `currentColor`) y **eliminar los 294 emojis** de UI en toda la app.
  4. **Tipografía:** Cargar `JetBrains Mono` (`400;500`) solo para cifras técnicas/referencias (o usar `tabular-nums` con `Inter`), bajar encabezados `h1`–`h3` de `700–800` a `500–600`, eliminar `text-transform: uppercase` con tracking ancho en etiquetas/badges (usar *sentence case*).
  5. **Layout de Navegación:**
     * En `NavbarComponent`: máximo 1 botón primario + enlace de texto discreto `Iniciar sesión` (no dos botones compitiendo); incorporar **botón de menú móvil (`< 768px`)** con drawer accesible y conmutador de tema Claro/Oscuro.
     * Para rol `ADMIN`: reemplazar los 4 enlaces administrativos del navbar superior por un único enlace `Administración` (evita el salto de 2 líneas) y delegar la subnavegación modular exclusivamente a `AdminHeaderComponent` (sin emojis, como pestañas sobrias con borde inferior activo).
  6. **Modularidad CSS:** Extraer los `styles: [...]` inline de los 13 `.component.ts` a archivos `.component.css` dedicados (coherente con la separación `.html`/`.ts` de `AGENTS.md`).
  7. **Movimiento:** Reemplazar las 90 ocurrencias de `transition: all` por propiedades explícitas (`transition: background-color 150ms var(--ts-ease-out), border-color 150ms var(--ts-ease-out), color 150ms var(--ts-ease-out)`).

---

### 4.1. Prioridad 1 — Públicas y Conversión (3 Vistas)

#### 1) Landing Multideporte (`/` — `LandingComponent`) — *Heavy Slop*
* **Auditoría (`landing.component.html`, `landing.component.css`, `01-p1-landing-*.png`):**
  * **Color/Superficies:** `.hero-motto` aplica `linear-gradient(135deg, #34D399, #10B981, #F59E0B)` con `background-clip: text` + `text-shadow: 0 2px 14px rgba(16,185,129,0.35)`. `.instagram-card` usa borde rosa/magenta ajeno. `.badge-legal` carece de regla CSS.
  * **Layout/Hero:** Hero 100% centrado apilando 2 pills + H1 + lema gradiente + párrafo + 7 pills de deporte + **4 botones en fila** (duplicando *Iniciar Sesión*) + caja de 3 métricas. En móvil empuja todo el producto 2 pantallas hacia abajo. Además, la fila de 7 botones de deporte aparece **dos veces** (en el Hero y de nuevo en la Bento Card 1).
  * **Cards/Espaciado:** Bento Card 4 (*Radar de Visualizaciones*) y Bento Card 5 (*¿Buscas talento juvenil...?*) tienen áreas enormes vacías por falta de contenido visual real que justifique su ancho `col-8`/`col-12`.
  * **Copy/Tipografía:** Eyebrows `Arquitectura multideporte` y `Canales directos y redes sociales` sobre cada sección; flecha `↗` en botón Instagram; badge `En vivo` en tarjeta de Instagram cuando es un enlace estático.
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  * **Layout Hero (Asimétrico con Producto Real):** Cambiar el apilamiento centrado por un **split asimétrico 55% / 45%** alineado a la izquierda (en desktop; apilado limpio en mobile):
    * *Izquierda:* H1 directo sin pills encima (*"La cédula deportiva verificada para jóvenes atletas"*), subtítulo en texto sólido (sin gradiente ni glow) mencionando las 7 disciplinas y respaldo legal del representante, **1 CTA primario** (*"Registrar a mi atleta"*) + **1 CTA secundario** (*"Soy scout o club"*), y un enlace discreto *"¿Eres mayor de 18? Regístrate aquí"*. Eliminar el 4to botón *Iniciar Sesión* (ya está en el Navbar) y eliminar la caja de 3 stats decorativos del hero.
    * *Derecha (El Momento):* Mover la **vista previa interactiva de la Cédula Deportiva** con el selector único de 7 disciplinas **directamente al Hero** (eliminando la duplicación en la sección inferior), mostrando una ficha realista y táctil sobre el video/escena de cancha atenuada.
  * **Sección de Capacidades:** Reducir tarjetas redundantes con íconos en cajas tintadas a una grilla con **ritmo asimétrico real**: 1 bloque visual de Radar de Scouts (con 3 filas reales de actividad ficticia/mock en lugar de texto vacío), 1 bloque de Video HLS y 1 bloque de Salvaguarda Legal LOPNNA Art. 65.
  * **Sección Comunidad y Contacto:** Corregir `.badge-legal`, quitar el pill `En vivo` y la flecha `↗` del botón de Instagram, unificar bordes en *hairlines* neutros del tema.
  * **Modo Claro:** Hero con fondo oscuro fotográfico/video acotado o fondo claro `#F5F7FA` con la tarjeta de Cédula Deportiva elevada en `#FFFFFF` + sombra neutra suave `--ts-shadow-md`; resto de secciones sobre `#F5F7FA` y tarjetas `#FFFFFF` con contraste AAA.
  * **Copy (*Antes → Después*):**
    * *Antes:* `"El Radar Oficial del Talento Deportivo Juvenil"` + lema gradiente `"Tu disciplina en la cancha, pista o piscina, visible para los mejores scouts."`
    * *Después:* `"Cédula deportiva verificada para jóvenes atletas en 7 disciplinas"` + subtítulo plano `"Perfil biométrico, jugadas en video y aval federativo bajo consentimiento del representante legal, visible para clubes y scouts acreditados."` *(Cumple LOPNNA Art. 65 y FIFA RETJ: vitrina/directorio sin intermediación).*

#### 2) Cédula Deportiva Pública (`/atleta/:slug` — `BentoProfileComponent` + `ScoutTechnicalAnalysesComponent`) — *Moderate Slop*
* **Auditoría (`bento-profile.component.{html,css}`, `02-p1-bento-*.png`):**
  * **Defecto crítico de layout:** `.sticky-action-bar` (`position: fixed; bottom: 0`) se superpone al video y a las Insignias de Confianza.
  * **Contexto de navegación:** Muestra `← Volver al Directorio` y breadcrumb `Directorio de Talentos / Ficha de Gabriel Pérez` incluso a visitantes públicos anónimos (debería mostrarse solo a `SCOUT`/`ADMIN` autenticados).
  * **Tipografía y Color:** Bio en cursiva (`font-style: italic`), cifras `174.5 cm` y `63 kg` en verde neón grande con etiquetas ALL-CAPS (`ESTATURA`, `PESO`), emoji `🩺` en certificación médica y `✉` en banner admin.
  * **Copy:** `DERECHO` en mayúsculas crudas (ENUM) en lugar de `Derecho`.
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  * **Eliminar la barra flotante `position: fixed`** en desktop: mover *Compartir por WhatsApp*, *Descargar CV (PDF)* y *Copiar enlace* a la **cabecera de la ficha** (1 acción primaria + 2 secundarias sobrias). En móvil, si se mantiene fija abajo, reservar `padding-bottom: 88px` real en `.bento-page-wrapper` con fondo sólido `--ts-bg-surface` + hairline superior para cero solapamiento.
  * **Jerarquía de Cédula (El Momento Firma):** Cabecera editorial con foto/monograma limpio, nombre en `Outfit 600` (sin `800`), posición principal y club en texto jerárquico (máximo 1 badge de disciplina), biometría con cifras en `--ts-text-primary` + `tabular-nums` (no verde neón) y sello de certificación médica con ícono SVG lineal (`16px`). Quitar cursiva de la bio y formatear `DERECHO` → `Derecho`.
  * **Modo Claro:** Es la vista que más brilla en **Modo Claro**: tarjeta blanca `#FFFFFF` sobre lienzo `#F5F7FA` como una **ficha federativa impresa contemporánea**, legible en canchas bajo sol directo y coherente con el PDF descargable. Mantener intacto el botón seguro de WhatsApp al tutor legal para scouts acreditados (`SCOUT_APPROVED`).

#### 3) Portal Público de Certificación (`/certify/:token` — `PublicCertifierComponent`) — *Moderate Slop*
* **Auditoría (`public-certifier.component.{html,ts}`, `03-p1-certify-public-desktop.png`):**
  * Logo `<app-brand-logo theme="color">` ilegible sobre fondo oscuro.
  * Sin `<h1>`; pill centrado `PORTAL OFICIAL DE CERTIFICACIÓN` + subtítulo alineado a la izquierda.
  * Botón CTA con flecha decorativa (`Firmar y Emitir Certificación Oficial →`), badges numerados circulares verde brillante (`1`, `2`), y 413 líneas de CSS inline en `.ts`.
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  * Usar `<app-brand-logo theme="auto">`, agregar `<h1>` claro (*"Certificación oficial de ficha deportiva"*), alinear todo el encabezado a la izquierda del contenedor (`max-width: 680px`), quitar la flecha `→` del CTA (*"Emitir certificación oficial"*), migrar CSS inline a `.component.css` con tokens duales. En Modo Claro se lee como un acta médica/federativa formal de alta credibilidad.

---

### 4.2. Prioridad 2 — Portal Tutor y Monetización (2 Vistas + Modales)

#### 4) Panel del Tutor (`/dashboard` — `TutorDashboardComponent` + Modales) — *Heavy Slop*
* **Auditoría (`tutor-dashboard.component.{html,ts}`, `04-p2-tutor-dashboard-desktop.png`):**
  * **Peor índice de *emoji/badge slop* para usuarios finales:** 25 emojis visibles en pantalla (55 en HTML: `📡⚠️`, `⭐`, `🔒`, `⏳`, `🎬`, `✏️`, `🌐`, `🏅`, `🪪`, `📷`, `📄`, `⚡`, `💡`), 13 pills *above the fold*, 2 pills ALL-CAPS sobre H1 (`TUTOR LEGAL VERIFICADO`, `CONSENTIMIENTO LEGAL ACTIVO`), badge `EN VIVO` sobre un radar en `0 / 0 / 0`.
  * **Layout roto:** Columna derecha *Protección Legal del Menor* genera ~500px de vacío negro; el botón *Cerrar Sesión* duplica el del Navbar; cada atleta tiene **8 botones en 2–3 filas** más una caja de alerta interna con otros 2 botones CTA repetidos (*Activar Plan Pro*, *Cargar Video*) — doble CTA dentro de la misma tarjeta.
  * **Deuda CSS:** 1.518 líneas de CSS inline en `tutor-dashboard.component.ts` con 40 hex oscuros hardcodeados y 30 `style="..."` inline en HTML.
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  * **Encabezado limpio:** Eliminar pills ALL-CAPS y el botón duplicado *Cerrar Sesión*. Título directo: `"Mis atletas"` (no `"Panel de Gestión: Carlos Pérez"`), subtítulo breve y 1 CTA primario (`+ Registrar atleta`).
  * **Arquitectura de Layout:** Reemplazar el Bento de 2 columnas desbalanceadas por un **flujo de ancho completo coherente**:
    1. *Fila superior compacta de estado* (3 tarjetas de misma altura, solo cifras tabulares + etiqueta en *sentence case*): Vistas del Radar (7d), Reproducciones de video, Estado legal LOPNNA (`Conforme` — sin ocupar una columna gigante vacía).
    2. *Tarjetas de Atletas simplificadas:* Mostrar estado de visibilidad en **una sola línea sobria** con enlace directo a resolver el requisito faltante (sin 3 sub-cajas anidadas). Consolidar los 8 botones con emojis en **2 acciones primarias visibles** (`Editar ficha`, `Subir video` / `Activar Pro`) + **menú desplegable `Más acciones`** (Certificar, Documento de identidad, Foto, Redes, Descargar CV) con íconos SVG lineales de `16px`.
  * **Modales (`register-athlete-modal`, `edit-athlete-modal`, `video-uploader`, `request-certification-modal`):** Quitar todos los emojis (`👤 🏅 ⚽ 📷 🩺 🏆 ⚡`), extraer CSS inline de `.ts` a `.css`, unificar radios (`--ts-radius-panel` para modal, `--ts-radius-control` para inputs/botones) y preservar avisos LOPNNA Art. 65.
  * **Modo Claro:** Lienzo `#F5F7FA`, tarjetas de atletas `#FFFFFF` con borde `1px solid var(--ts-border-hairline)`, alertas de patria potestad en tinte suave `--ts-legal-soft` / `--ts-accent-gold-soft` sin colores chillones.

#### 5) Planes y Pagos (`/pagos` — `CheckoutPageComponent` + `PaymentInvitationModalComponent`) — *Light–Moderate Slop*
* **Auditoría (`checkout-page.component.{html,css}`, `05-p2-checkout-desktop.png`):**
  * Base estructural ordenada (buena proporción 2 columnas con Resumen fijo a la derecha), pero presenta: 3er plan (*Pase Anual Federado*) huérfano en fila 2, **copy duplicado idéntico** (*"Flexibilidad mensual..."*) en planes de 6 meses y 1 año, emojis de círculos (`🟡 Binance Pay`, `🟣 Zelle`, `🇻🇪 Pago Móvil`), inconsistencia numérica (`$5` vs `$5.00 USD`), flecha `←` en `Volver al Panel`, y 3 exclamaciones (`¡Plan Pro activado con éxito!`, `¡Pago reportado para conciliación!`, `¡Suscripción Mercado Pago activada!`).
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  * **Grilla de 3 planes en 1 sola fila** (`grid-template-columns: repeat(3, 1fr)` en desktop, apilado en mobile) con descripciones reales diferenciadas (`plan.description`) y formato monetario único con `tabular-nums` (`$5.00`, `$24.00`, `$42.00`).
  * **Selector de métodos:** Sustituir `🟡`/`🟣`/banderas emoji por íconos SVG monocromos/marca sobrios (`18px`) y etiqueta de país limpia.
  * **Copy sin exclamaciones:** `"Plan Pro activado"`, `"Pago reportado para conciliación"`, `"Suscripción de Mercado Pago activa"`.
  * **Modo Claro:** Checkout en fondo claro `#F5F7FA` con Resumen de Orden blanco `#FFFFFF` transmite máxima confianza bancaria para pagos en Venezuela (Pago Móvil/BCV, Binance, Zelle) y Chile (Mercado Pago CLP).

---

### 4.3. Prioridad 3 — Portal Scout (3 Vistas)

#### 6) Directorio Oficial de Talentos (`/scout/directory` — `ScoutDirectoryComponent`) — *Heavy Slop*
* **Auditoría (`scout-directory.component.{html,css}`, `06-p3-scout-directory-desktop.png`):**
  * Punto verde pulsante `pulse-indicator` + pill ALL-CAPS `RADAR PROFESIONAL DE SCOUTING`.
  * **3 botones de colores apilados** (`🤝 Red de Scouts`, `📥 Carga Masiva de Atletas`, `+ Carga Individual`) duplicando enlaces del Navbar superior.
  * *Badge soup* en tarjetas de atletas (hasta **9 pills** en Tenis ocupando 3 filas) + emojis (`📍`, `📏`, `⚙️`) + botón `Filtros tácticos` partiéndose en 2 líneas + 9 `transition: all`.
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  * **Cabecera sobria:** Eliminar el pill pulsante y los 2 botones duplicados del navbar (dejar solo `+ Registrar atleta` si tiene permiso de carga individual y un contador discreto en texto tabular `3 atletas encontrados`).
  * **Tarjetas de Atleta escaneables (cero *badge soup*):** Reemplazar los 9 pills de colores por una **rejilla compacta de 2 líneas de metadatos limpios separados por espaciado tabular** (Disciplina + Posición + Año | Estatura/Peso + Lateralidad + Pasaporte) y máximo **1 indicador de verificación** (`3 avales`). Mantener los 2 botones inferiores claros: `Contactar tutor` (WhatsApp LOPNNA, sin emoji) y `Ver ficha`.
  * **Barra de filtros:** Ícono SVG lineal para `Filtros`, `white-space: nowrap` para evitar saltos de línea, y panel desplegable con transición limpia de opacidad.
  * **Modo Claro:** Alto contraste ideal para jornadas largas de evaluación de cientos de fichas por scouts.

#### 7) Red de Scouts (`/scout/network` — `ScoutNetworkComponent`) — *Moderate Slop*
* **Auditoría (`scout-network.component.{html,css}`, `07-p3-scout-network-desktop.png`):**
  * Flecha `← Volver al Directorio`, emojis (`⚙️`, `🏟️`, `📍`), 10 pills *above the fold*, `font-weight: 800` en 5 selectores.
* **Propuesta:** Reemplazar emojis por íconos SVG lineales (`16px`), convertir chips de ubicación/disciplina en texto secundario limpio, limitar badges a `Mismo club` / `Verificado` en texto discreto, alinear altura de filtros a `40px` en 1 fila coherente.

#### 8) Carga Masiva de Atletas y Tutores (`/scout/bulk-import` — `ScoutBulkImportComponent`) — *Moderate Slop*
* **Auditoría (`scout-bulk-import.component.{html,css}`, `08-p3-scout-bulk-import-desktop.png`):**
  * Punto pulsante `pulse-indicator` + 11 labels ALL-CAPS (`ADMINISTRACIÓN DE CLUBES Y ACADEMIAS`, `ESTADO DEL PROCESO`, `HISTORIAL DE IMPORTACIONES DEL CLUB`), estado en inglés crudo `COMPLETED` en la tabla, círculo naranja en `OMITIDOS`, 6 `transition: all`.
* **Propuesta:** Quitar el punto pulsante, pasar encabezados a *sentence case*, traducir los estados de tabla (`COMPLETED` → `Completado`, `PROCESSING` → `En proceso`, `FAILED` → `Con errores`), usar cifras tabulares derechas (`22 / 24`, `2`) sin círculos de color, y preservar el aviso LOPNNA sobre la invitación al representante legal.

---

### 4.4. Prioridad 4 — Autenticación y Onboarding (11 Vistas)

**Vistas auditadas:** `/login`, `/register-tutor`, `/register-athlete` (+ `AthleteTermsModal`), `/register-scout` (+ `ScoutTermsModal`), `/auth/scout-pending-audit`, `/auth/verify-email-pending`, `/auth/verify-email`, `/auth/complete-profile`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/activar-tutor`, `/auth/rechazar-tutor`.

* **Patrones transversales de *AI Slop* encontrados:**
  * Todas usan tarjetas centradas sobre fondo `#0A0F1D` con pills ALL-CAPS encima del `<h1>` (`PORTAL DE ACCESO OFICIAL`, `PROTECCIÓN INTEGRAL DEL MENOR`, `OBLIGATORIO`), glows coloreados (`1–3` por vista), emojis en alertas (`✉️`, `⚠️`, `🛡️`, `🏟️`, `📄`, `📋`, `👁️`), y **CSS inline dentro de `.component.ts`** en 7 de las 11 vistas (`login`, `register-tutor`, `complete-profile`, `forgot-password`, `reset-password`, `verify-email`, `verify-email-pending`).
  * `login`, `forgot-password` y `reset-password` tienen 31 `style="..."` inline con cian `#38bdf8` ajeno a la paleta.
  * `register-tutor`, `register-athlete` y `register-scout` son formularios largos en **1 sola columna con tarjetas dentro de tarjetas** y botón de Microsoft OAuth aún visible en `/register-tutor`.
* **Propuesta unificada (`unslop` + Modo Claro):**
  1. **Shell de Autenticación Compartido (`.auth-shell`):** Unificar el layout de las 11 vistas en una arquitectura limpia: en desktop, **split 45/55** para los registros extensos (`register-tutor`, `register-athlete`, `register-scout`) con columna lateral fija explicando el marco LOPNNA Art. 65 y los pasos reales (sin relleno decorativo), y tarjeta limpia de `440px` sobre `#F5F7FA` (Modo Claro) / `#0A0F1D` (Modo Oscuro) para `login` y recuperación.
  2. **Progresión en pasos reales para Registros:** Dividir `/register-tutor` en 3 pasos claros con indicador sobrio (*1. Cuenta → 2. Identidad y selfie → 3. Consentimiento LOPNNA Art. 65*), eliminando el scroll interminable y las tarjetas anidadas. Remover el botón de Microsoft OAuth donde esté desactivado en `oauth-config`.
  3. **Higiene técnica:** Eliminar los 31 `style="..."` inline (usar clases semánticas de enlace con `--ts-accent-pitch`), extraer los 7 bloques `styles: [...]` de `.ts` a `.css`, sustituir todos los emojis por SVG lineales de `16px`, unificar `<app-brand-logo theme="auto">`, y quitar exclamaciones en `verify-email`, `reset-password` y `scout-pending-audit`.

---

### 4.5. Prioridad 5 — Panel Administrativo (4 Vistas)

**Vistas auditadas:** `/admin/scouts`, `/admin/pagos`, `/admin/verificacion-legal`, `/admin/clubes` + `AdminHeaderComponent`.

* **Patrones transversales de *AI Slop* encontrados:**
  * **Doble navegación** (Navbar superior envuelto en 2 líneas + subnav de `AdminHeaderComponent` repitiendo los mismos 4 módulos con emojis `🕵️‍♂️ ⚖️ 💳 🛡️`).
  * **Explosión de emojis y pills:** 106 emojis combinados en los 4 HTML admin (`admin-payments`: 57, `admin-legal-verification`: 22, `admin-clubs`: 17, `admin-scouts`: 10) y hasta **21 pills *above the fold*** en `/admin/clubes`.
  * **Grillas KPI desbalanceadas o de relleno:** En `/admin/pagos`, 4 KPIs se reparten 3+1 dejando un hueco de 2 columnas; en `/admin/scouts`, 2 de 3 KPIs son texto estático de marketing (`< 24 Horas`, `Salvaguarda Federativa`); en `/admin/clubes`, bordes izquierdos arcoíris (azul/verde/ámbar).
  * **Tablas poco escaneables:** Círculos azul/morado neón para números en `/admin/clubes`, pill partida en 2 líneas (`PENDIENTE DE REVISIÓN`) y ENUM crudo `PARTIDA_NACIMIENTO` en `/admin/verificacion-legal`, botones con emojis (`✏️ 🗑️`) y texto `Rechazar...`.
* **Propuesta de rediseño (`unslop` + Modo Claro):**
  1. **Navegación única y sobria:** En `NavbarComponent`, agrupar los 4 módulos bajo un único ítem `Administración`, dejando las 4 pestañas horizontales en `AdminHeaderComponent` sin emojis ni pills redondeados (estilo tabs con borde inferior `--ts-accent-pitch`).
  2. **KPIs reales en 1 fila uniforme:** 4 tarjetas compactas (`repeat(4, 1fr)` en desktop, `repeat(2, 1fr)` en tablet) con **solo etiqueta en *sentence case* + cifra grande tabular + delta/estado discreto** (eliminar las 2 tarjetas estáticas de relleno en `/admin/scouts`, los bordes arcoíris en `/admin/clubes` y los emojis `🟡 🟣 ⚡ 🇻🇪 🇨🇱` en `/admin/pagos`).
  3. **Tablas densas y profesionales:** Celdas con `white-space: nowrap` en estados (`display: inline-flex`), cifras alineadas a la derecha en `tabular-nums` sin burbujas de colores, mapeo legible de ENUMs (`PARTIDA_NACIMIENTO` → `Partida de nacimiento`, `CEDULA` → `Cédula`), e íconos SVG lineales (`16px`) en acciones de fila (`Editar`, `Eliminar`, `Auditar`).
  4. **Modo Claro:** Especialmente beneficioso para operaciones de auditoría diaria (cotejo de cédulas, partidas de nacimiento, comprobantes bancarios y tablas largas), reduciendo fatiga visual y mejorando la inspección de documentos escaneados con fondo blanco.

---

## 5. Verificación Legal y de Negocio (LOPNNA Art. 65 y FIFA RETJ)

Todas las propuestas de este informe cumplen y refuerzan las reglas maestras de Talentus Scout:
* **LOPNNA Art. 65:** Se mantienen intactos el registro atómico del consentimiento del representante legal, la validación documental/selfie de patria potestad, la prohibición de exponer dirección, colegio o teléfono directo del menor, y la canalización exclusiva de contacto vía WhatsApp del tutor legal.
* **Normativa FIFA (RETJ):** Todos los textos propuestos (*copy* "Antes → Después") describen a Talentus Scout estrictamente como **directorio, vitrina y cédula deportiva verificable**, eliminando cualquier expresión promocional exagerada o que sugiera intermediación contractual.
* **Multideporte (7 Disciplinas):** Las mejoras de tarjetas del directorio y del Hero unificado están diseñadas para los 7 deportes (`Fútbol`, `Futsal`, `Voleibol`, `Básquetbol`, `Béisbol`, `Waterpolo` y `Tenis`, incluyendo atributos específicos como UTR y superficie sin generar *badge soup*).

---

## 6. Roadmap Priorizado de Tarjetas de Implementación (Backlog Trello)

Para ejecutar estos cambios sin regresiones ni PRs gigantescos en `talentus-scout-fe`, se recomienda desglosar la implementación en **6 tarjetas secuenciales** listas para pasar a `to refine` / `To Do`:

| Orden | Tarjeta Candidata | Alcance Exacto | Dependencia | Impacto Visual |
| :---: | :--- | :--- | :---: | :---: |
| **1** | **Fundación Dual Light/Dark, Tokens 2.0 y Chrome Global** | Implementar `--ts-*` duales en `styles.css`, `ThemeService` SSR-safe + conmutador Claro/Oscuro, `BrandLogoComponent theme="auto"`, menú móvil en `NavbarComponent` (corrige recorte a 390px), limpieza de doble nav en `AdminHeaderComponent` y set unificado de íconos SVG lineales. | Ninguna | **Crítico (Base de todo)** |
| **2** | **Unslop Vistas Públicas: Landing, Cédula Bento y Certificador** | Hero asimétrico con Cédula interactiva única (sin gradiente de texto ni 4 CTAs), corrección de `.badge-legal`, fin del solapamiento de `.sticky-action-bar` en `/atleta/:slug`, corrección del logo invisible y `<h1>` en `/certify/:token` + adaptación completa a Modo Claro. | Tarjeta 1 | **Máximo (Conversión y viralidad)** |
| **3** | **Unslop Portal Tutor y Checkout Multipaís** | Refactor de `/dashboard` (eliminar 55 emojis, abismo lateral de 500px, consolidar 8 botones en 2 + menú, extraer 1.518 líneas CSS inline de `.ts`) y pulido de `/pagos` (grilla 3x1, copy diferenciado por plan, cero exclamaciones, Modo Claro). | Tarjeta 1 | **Alto (Retención familias y cobro)** |
| **4** | **Unslop Portal Scout (Directorio, Red y Carga Masiva)** | Eliminar puntos pulsantes, botones duplicados del header y *badge soup* en `/scout/directory`, pulir `/scout/network` y traducir estados/limpiar tabla en `/scout/bulk-import` + Modo Claro. | Tarjeta 1 | **Alto (Adopción scouts/clubes)** |
| **5** | **Unslop Flujos de Auth y Onboarding LOPNNA (11 vistas)** | Unificar shell de autenticación, eliminar 31 `style="..."` inline y cian `#38bdf8`, extraer CSS inline de 7 `.component.ts`, dividir `/register-tutor` en 3 pasos claros, ocultar botón Microsoft inactivo y adaptar a Modo Claro. | Tarjeta 1 | **Medio-Alto (Conversión registro)** |
| **6** | **Unslop Panel Administrativo (4 módulos)** | Limpiar 106 emojis, KPIs 4x1 reales (eliminar relleno estático y bordes arcoíris), corregir pill partida y ENUM crudo `PARTIDA_NACIMIENTO` en `/admin/verificacion-legal`, unificar tablas densas en Modo Claro. | Tarjeta 1 | **Medio (Eficiencia operativa)** |

---

*Auditoría elaborada con la metodología [`unslop`](https://github.com/heydamir/unslop) de Damir Sokolovsky ([@heydamir](https://x.com/heydamir)) bajo licencia CC BY 4.0.*
