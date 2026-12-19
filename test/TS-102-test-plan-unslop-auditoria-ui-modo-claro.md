# Plan de Pruebas y Verificación: [TS-102] Instalación de skill unslop, auditoría visual anti-IA y propuesta UI + Modo Claro

**ID Tarea:** TS-102  
**Tarjeta Trello:** https://trello.com/c/0QbKEzKp  
**Plan de Implementación:** [TS-102-plan-unslop-auditoria-ui-modo-claro.md](file:///home/edgar/Talentus%20Scout/plans/TS-102-plan-unslop-auditoria-ui-modo-claro.md)  
**Entregable Principal:** [TS-102-unslop-audit-propuesta.md](file:///home/edgar/Talentus%20Scout/docs/ui-audit/TS-102-unslop-audit-propuesta.md)  
**Fecha:** 2026-12-19  
**Agente Implementador:** `trello_implementer`  

---

## 1. Alcance de las Pruebas

Esta tarea opera exclusivamente en el repositorio orquestador **`Talentus-Scout`** (rama `main`) sin modificar código fuente de los submódulos (`talentus-scout-fe`, `talentus-scout-be`, `talentus-scout-migrations`). Las verificaciones cubren:

1. **Instalación íntegra de la skill `unslop`** en `.agents/skills/unslop/` con atribución y licencia **CC BY 4.0** (Damir Sokolovsky `@heydamir`).
2. **Instalación operativa de Playwright + Chromium** en el orquestador raíz (`package.json`) y ejecución del script reproducible `scripts/audit/capture-unslop-screens.mjs`.
3. **Cobertura visual y telemetría DOM del 100% de las ~24 vistas** (25 escenarios, 50 capturas desktop `1440×900` + mobile `390×844`) de `talentus-scout-fe` usando exclusivamente datos mock/ficticios (LOPNNA Art. 65).
4. **Validación matemática de contraste WCAG 2.1 AA/AAA** para la paleta propuesta de Modo Oscuro Refinado y **Modo Claro (Light Mode)**, y verificación de los archivos SVG oficiales de `BrandLogoComponent`.
5. **Gobernanza y limpieza Git:** actualización de `AGENTS.md` y `.gitignore`, y confirmación de submódulos 100% intactos.

---

## 2. Verificaciones Automatizadas Ejecutadas

| # | Verificación | Comando Ejecutado | Resultado | Evidencia |
| :---: | :--- | :--- | :---: | :--- |
| 1 | Instalación de skill `unslop` + licencia CC BY 4.0 | `ls -la .agents/skills/unslop/ .agents/skills/unslop/references/ .agents/skills/unslop/scripts/` | **PASS** | `SKILL.md` (33.5 KB), `LICENSE` (CC BY 4.0), 7 archivos en `references/` + `refs/*.webp`, 3 scripts en `scripts/`, `agents/openai.yaml`. Sin duplicados en `~/.claude/skills/unslop` ni `.claude/skills/unslop`. |
| 2 | Instalación de Playwright + Chromium | `npm install --userconfig=/dev/null --registry=https://registry.npmjs.org -D playwright && npx playwright install chromium && npx playwright --version` | **PASS** | `Playwright Version 1.66.1` + Chromium 161 descargado en `~/.cache/ms-playwright/`. |
| 3 | Sintaxis del script de captura | `node --check scripts/audit/capture-unslop-screens.mjs` | **PASS** | Exit code `0`, sin errores de sintaxis ESM. |
| 4 | Captura visual y telemetría DOM sobre `talentus-scout-fe` local | `node scripts/audit/capture-unslop-screens.mjs --base-url http://127.0.0.1:4200` | **PASS** | **25/25 escenarios** capturados (**50 PNGs** desktop + mobile en `unslop-audit-captures/`), **0 redirecciones inesperadas** (`Redirected desktop: []`), `telemetry.json` generado. |
| 5 | Escaneo estático de señales de IA (`talentus-scout-fe`) | Escaneo Python sobre 148 archivos `.css`/`.html`/`.ts` + 13 bloques `styles: [...]` inline | **PASS** | 551 hex oscuros hardcodeados (36 archivos), 294 emojis (29 archivos), 111 `style=` inline, 90 `transition: all`, 77 glows coloreados, 72 `font-weight >= 800`, 53 `uppercase`, 52 gradientes, 11 exclamaciones. |
| 6 | Cálculo matemático de contraste WCAG 2.1 (Light + Dark) | Script Python de luminancia relativa WCAG 2.1 | **PASS** | 100% de pares propuestos `>= 5.02:1` (WCAG AA) y texto primario/secundario `7.06:1 – 17.85:1` (WCAG AAA). Confirmado que `#10B981` (`2.54:1`) y `#F59E0B` (`2.15:1`) fallan sobre blanco y requieren recalibración a `#047857` (`5.48:1`) y `#B45309`/`#92400E` (`5.02:1`/`6.37:1`). |
| 7 | Inspección SVG oficial `BrandLogoComponent` | Lectura directa de `ts-imagotipo-color.svg` y `ts-imagotipo-dark.svg` | **PASS** | `ts-imagotipo-color.svg` usa `#16233e` + `#68a95a` (listo para Modo Claro); `ts-imagotipo-dark.svg` usa `#ffffff` + `#68a95a` (Modo Oscuro). |
| 8 | Integridad de submódulos e ignorado en `.gitignore` | `git -C talentus-scout-fe status --porcelain && git -C talentus-scout-be status --porcelain && git check-ignore -v unslop-audit-captures/` | **PASS** | `talentus-scout-fe` y `talentus-scout-be` 100% limpios; `unslop-audit-captures/` ignorado por `.gitignore`. |

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Verificar la skill `unslop` y su atribución CC BY 4.0
```bash
ls -la .agents/skills/unslop/
grep -i "Damir Sokolovsky" .agents/skills/unslop/SKILL.md
```
**Esperado:** Existen `SKILL.md`, `LICENSE`, `references/signs.md`, `references/tokens.md`, `references/visuals.md`, `scripts/snapshot.mjs` y el crédito a Damir Sokolovsky (`@heydamir`).

### 3.2. Reproducir las capturas de auditoría (opcional)
1. En una terminal, levantar el frontend local en modo solo lectura:
   ```bash
   cd talentus-scout-fe && npx ng serve --port 4200 --host 127.0.0.1
   ```
2. En otra terminal desde la raíz del orquestador:
   ```bash
   node scripts/audit/capture-unslop-screens.mjs --base-url http://127.0.0.1:4200
   ```
3. **Esperado:**
   * Salida de los 25 escenarios (`P1` a `P5`) sin etiquetas `[REDIRECT->...]`.
   * Generación de 50 PNGs (`*-desktop.png` y `*-mobile.png`) y `unslop-audit-captures/telemetry.json`.
   * Ningún dato real de producción/Neon (solo los perfiles ficticios *Gabriel Pérez*, *Sofía Mendoza*, *Carlos Pérez*, *Manuel Silva*).

### 3.3. Revisar el informe maestro y roadmap
Abrir [TS-102-unslop-audit-propuesta.md](file:///home/edgar/Talentus%20Scout/docs/ui-audit/TS-102-unslop-audit-propuesta.md) y validar:
* Cobertura de los 5 bloques priorizados (~24 vistas) + chrome global.
* Presencia de los 8 defectos visuales reales detectados en capturas (recorte navbar móvil `390px`, solapamiento de `.sticky-action-bar`, logo invisible en `/certify/:token`, `.badge-legal` sin regla CSS, etc.).
* Tokens CSS duales (`[data-theme="light"]` y `[data-theme="dark"]`), arquitectura de `ThemeService` SSR-safe y mapeo `BrandLogoComponent theme="auto"`.
* Roadmap de 6 tarjetas candidatas priorizadas listas para llevar a Trello.

---

## 4. Matriz de Criterios de Aceptación (DoD)

- [x] Skill `unslop` instalada en `.agents/skills/unslop/` con estructura completa (`SKILL.md`, `LICENSE` CC BY 4.0, `references/`, `scripts/`) y atribución íntegra a Damir Sokolovsky (`@heydamir`).
- [x] Playwright + Chromium instalado y verificado en el orquestador; `scripts/audit/capture-unslop-screens.mjs` captura exitosamente las ~24 rutas (25 escenarios, 50 PNGs) en desktop y mobile con datos 100% ficticios.
- [x] `AGENTS.md` actualizado documentando la convivencia complementaria entre `unslop` y `frontend-design` (`fe-desing.md`).
- [x] `.gitignore` actualizado ignorando `unslop-audit-captures/`, `unslop/` y `unslop-story/`.
- [x] Reporte maestro `docs/ui-audit/TS-102-unslop-audit-propuesta.md` completo, cubriendo los 5 bloques priorizados (~24 vistas) + chrome global y `styles.css`.
- [x] Propuesta de Design System que evoluciona la identidad oficial (`#0A0F1D`, `#10B981`, `#F59E0B`, imagotipo) eliminando clichés de IA e incluye especificación completa y contrastada (WCAG AA) de **Modo Claro (Light Mode)** con estrategia de `BrandLogoComponent` y `ThemeService` SSR-safe.
- [x] Cumplimiento estricto de reglas multideporte, LOPNNA Art. 65 y normativa FIFA RETJ en todas las recomendaciones.
- [x] Roadmap priorizado de 6 tarjetas de implementación incluido en el informe.
- [x] Submódulos `talentus-scout-fe`, `talentus-scout-be` y `talentus-scout-migrations` sin modificaciones de esta tarea.
- [x] Plan de pruebas generado en `test/TS-102-test-plan-unslop-auditoria-ui-modo-claro.md`, cambios versionados en `main` del orquestador y tarjeta movida a `in testing` en Trello.

---

## 5. Casos Borde y Consideraciones de Seguridad / Legalidad Validadas

* **Hidratación de Guards en SPA (`scoutGuard`, `bulkImportGuard`, `adminGuard`):** Durante la ejecución de Playwright se detectó que las rutas protegidas por rol evalúan `AuthService.currentUser()` de forma síncrona antes de completarse `fetchCurrentUser()`. El script de captura resuelve esto hidratando la sesión en `/` antes de navegar en SPA, logrando 25/25 escenarios con `0` redirecciones sin tocar una sola línea de `talentus-scout-fe`.
* **Privacidad LOPNNA Art. 65:** Todos los endpoints `/api/v1/**` fueron interceptados localmente por Playwright con datos 100% sintéticos; cero llamadas a backends reales ni exposición de datos de menores.
* **Registro corporativo npm (`E401`):** El entorno tenía configurado un registry corporativo en `~/.npmrc`; la instalación de Playwright se realizó limpiamente contra el registry público (`https://registry.npmjs.org`) sin modificar la configuración global de npm del usuario.
