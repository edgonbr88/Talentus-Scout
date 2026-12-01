# Plan de Implementación: [TS-87] Instalación de Skills /brag y /brag-slim y Producción de Reel Promocional para Familias y Atletas (Instagram)

**ID Tarea:** TS-87  
**Tarjeta Trello:** https://trello.com/c/i83FvOhz  
**Fecha:** 2026-12-01  
**Estado del Plan:** IMPLEMENTADO — LISTO PARA TESTING  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación
* **Problema que resuelve:** Talentus Scout necesita material audiovisual promocional nativo de formato vertical (Instagram Reels / TikTok) para atraer orgánicamente a **familias, representantes legales y jóvenes futbolistas** (lado de la oferta en el modelo B2C/B2B2C), comunicando en 15–25 segundos el valor "Día 1" de la plataforma sin depender de agencias externas de edición.
* **Propuesta de valor comunicada:**
  1. **Cédula Deportiva Digital (Bento Grid):** ficha biométrica y técnica estandarizada lista para compartir en bio de Instagram y WhatsApp.
  2. **Jugadas Destacadas (Highlights):** video optimizado para que scouts y clubes evalúen el talento en segundos.
  3. **Confianza y Protección (LOPNNA Art. 65):** insignias verificadas y control total del representante legal sobre privacidad y contactos.
  4. **Visibilidad Real y CV en 1 Clic:** radar de vistas de scouts y descarga inmediata de hoja de vida deportiva.
* **Restricciones legales y de privacidad aplicables:**
  * **LOPNNA Art. 65:** Prohibido mostrar datos personales reales, números de cédula, teléfonos, correos o fotos/videos de menores reales de la base de datos o producción. Se utilizará exclusivamente un perfil ficticio canónico (alineado al ejemplo placeholder oficial de la landing: *Gabriel Pérez · Sub-15 · Deportivo Miranda*).
  * **Normativa FIFA (RETJ):** El *copy* del video y la publicación deben presentar a Talentus Scout estrictamente como **vitrina y directorio digital deportivo**, sin lenguaje de intermediación o agencia de representación.
  * **Seguridad de información:** Cero exposición de secretos, tokens, URLs internas o credenciales.

---

## 2. Alcance Técnico y Arquitectura
* **Componentes impactados:**
  * **Repositorio Orquestador Raíz (`Talentus-Scout`):**
    * Instalación de las Agent Skills oficiales de [`latent-spaces/brag`](https://github.com/latent-spaces/brag) en `.agents/skills/brag/` y `.agents/skills/brag-slim/` (auto-detectadas por Google Antigravity).
    * Actualización de `.gitignore` para excluir binarios pesados `.mp4` y directorios temporales de renderizado (`brag-output*/**/*.mp4`, `brag-output*/work/`, `brag-output*/composition/`).
    * Creación de artefactos versionados de marketing en `marketing/reels/TS-87-reel-familias-atletas/` (`brag-plan.md` y `share-copy.md`).
    * Documentación del plan (`plans/TS-87-plan-skills-brag-reel-instagram.md`) y plan de pruebas (`test/TS-87-test-plan-skills-brag-reel-instagram.md`).
  * **Entorno Local del Desarrollador (`/home/edgar/.local/bin`):**
    * Instalación de binario estático `ffmpeg` (y `ffprobe`) en `~/.local/bin/` (ya presente en `$PATH`, sin requerir `sudo`).
    * Validación del toolchain: `node` v22.13.0 (presente), `google-chrome` (presente), `ffmpeg` + `ffprobe` y evaluación de `npx hyperframes doctor`.
  * **Submódulos (`talentus-scout-fe`, `talentus-scout-be`, `talentus-scout-migrations`):**
    * **Sin modificaciones de código.** `talentus-scout-fe` se inspecciona estrictamente en **modo lectura** para reutilizar su Design System real (`styles.css`, fuentes `Outfit` + `Inter`, paleta `#0A0F1D` / `#141D30` / `#10B981` / `#F59E0B`), sus logos oficiales (`public/assets/branding/ts-imagotipo-*.svg`, `ts-isotipo-color.svg`), su loop de video hero (`public/assets/videos/hero-soccer-loop.mp4`) y la estructura visual de la Cédula Deportiva Bento (`bento-profile.component.html`).
* **Dependencias con otras tareas:** Ninguna bloqueante.

---

## 3. Modelo de Datos y Migraciones (PostgreSQL / Neon)
* **No aplica.** Esta tarea no requiere tablas nuevas, columnas, índices ni migraciones `dbmate`. No se interactúa con PostgreSQL local ni con Neon.

---

## 4. Backend: Spring Boot 3 (Java 21)
* **No aplica.** Esta tarea no requiere creación ni modificación de entidades JPA, DTOs, servicios o controladores REST en `talentus-scout-be`.

---

## 5. Frontend y Diseño Audiovisual (Reutilización de Identidad `talentus-scout-fe`)
* **Directiva de Diseño:** Alinear la dirección de arte del Reel al Design System real definido en `talentus-scout-fe/src/styles.css` y a [fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md):
  * **Paleta oficial extraída de `styles.css`:**
    * Fondo base: `#0A0F1D` (azul noche atlético)
    * Superficies Bento: `#141D30` / `#1E2B45` con borde `#22314D`
    * Acento principal (cancha / verificación): `#10B981` (Emerald Pitch)
    * Acento secundario (oficialidad / insignia): `#F59E0B` (Gold Official)
    * Texto principal / secundario: `#F8FAFC` / `#94A3B8`
  * **Tipografía real:** `Outfit` (Display / titulares y métricas) + `Inter` (UI / etiquetas y descripciones).
  * **Assets reales reutilizados (solo lectura desde `talentus-scout-fe/public/assets/`):**
    * `branding/ts-imagotipo-color.svg` y `branding/ts-isotipo-color.svg`
    * `videos/hero-soccer-loop.mp4` / `videos/hero-soccer-poster.webp`
* **Especificación Técnica del Video Reel (`brag-output/brag.mp4`):**
  * **Resolución y FPS:** `1080×1920` (Vertical `9:16`), `30 fps`, códec H.264 (`yuv420p`) + AAC 48kHz estéreo (100% compatible con Instagram Reels y TikTok).
  * **Duración objetivo:** `20 s` (dentro del rango `15–25 s`).
  * **Zonas Seguras (Safe Zones IG Reels / TikTok):**
    * Contenido legible vertical: `y: 250 px` a `1536 px` (13%–80% de la altura).
    * Margen derecho en mitad inferior libre de botones de interacción: `140 px`.
    * Verificación obligatoria de fotogramas con overlay de safe-zones antes del render definitivo.
  * **Estructura Narrativa (Familias y Atletas, Español, Tono `polished`):**
    1. **Beat 1 — Hook (0.0s – 2.5s):** Fondo dinámico de cancha (`hero-soccer-loop`) + titular de alto impacto sobre visibilidad del talento juvenil (*"El talento en la cancha merece ser visto."*).
    2. **Beat 2 — Reveal de Marca + Cédula Bento (2.5s – 7.5s):** Entrada del imagotipo de Talentus Scout y construcción animada de la Cédula Deportiva Digital de *Gabriel Pérez (Cat. 2010 · Delantero Centro · Deportivo Miranda)* con biometría (`174 cm · 63 kg · Diestro`) y pasaporte.
    3. **Beat 3 — Highlights & Verificación (7.5s – 12.5s):** Tarjeta de video de jugadas en reproducción + aparición animada de sellos de confianza (`Federado Oficial`, `Club Verificado`, `Control del Representante · LOPNNA`).
    4. **Beat 4 — Radar de Scouts & CV en 1 Clic (12.5s – 16.5s):** Notificación de actividad del Radar (*"3 scouts vieron esta ficha esta semana"*) + simulación de clic en **"Descargar CV PDF"** y **"Copiar enlace público"** (`talentus.app/atleta/gabriel-perez`).
    5. **Beat 5 — CTA / Outro (16.5s – 20.0s):** Cierre limpio con imagotipo oficial, promesa para familias (*"Tu carrera deportiva empieza hoy"*) y CTA claro (*"Crea la cédula digital de tu hijo · Link en bio"*).
  * **Audio:** Pista musical deportiva/moderna rítmica (asset CC BY 4.0 incluido en `brag` o pista sintetizada/mezclada sincronizada a beat con `ffmpeg`) + efectos de sonido (`SFX`: *whoosh*, *pop/click* de insignia y UI) sin narración de voz (`--voice` desactivado).

---

## 6. Pruebas y Verificación
* **Verificación de Entorno y Skills:**
  * `ffmpeg -version` y `ffprobe -version` resuelven desde `$PATH`.
  * Presencia íntegra de `.agents/skills/brag/SKILL.md` y `.agents/skills/brag-slim/SKILL.md`.
  * Ejecución de `npx hyperframes doctor` (documentar resultado y ruta de render empleada).
* **Verificación Técnica del Video Renderizado (`ffprobe`):**
  * Confirmar codec `h264`, formato píxel `yuv420p`, resolución exacta `1080x1920`, `30 fps`, duración `15.0–25.0 s`, y presencia de pista de audio estéreo (`aac`) con volumen normalizado (sin silencio ni clipping).
* **Verificación Visual y Safe-Zones:**
  * Extraer fotogramas clave de cada escena (hook, bento, highlights/badges, radar/cv, outro) y generar imagen de diagnóstico con bandas de zonas seguras de Instagram Reels (`y: 0–250`, `y: 1536–1920`, `x: 940–1080` en mitad inferior) e inspeccionarlos visualmente con `read_file`.
* **Verificación Git y Privacidad:**
  * `git status` en `Talentus-Scout` confirma que `brag-output/brag.mp4` y archivos temporales en `work/` están ignorados por `.gitignore`.
  * Revisión de `brag-plan.md` y `share-copy.md` verificando cumplimiento LOPNNA Art. 65 y normativa FIFA.

---

## 7. Checklist Paso a Paso (Para trello_implementer)
- [x] Paso 1: Instalar `ffmpeg` y `ffprobe` estáticos en `~/.local/bin/` y verificar `ffmpeg -version` / `ffprobe -version` en `$PATH`.
- [x] Paso 2: Instalar las skills `brag` y `brag-slim` de `latent-spaces/brag` en `.agents/skills/brag/` y `.agents/skills/brag-slim/`, verificando su estructura (`SKILL.md`, referencias y assets de audio/SFX).
- [x] Paso 3: Validar el entorno con `npx hyperframes doctor` y determinar la ruta óptima de composición/render (Hyperframes `/brag` vs pipeline local Chrome/Playwright + `ffmpeg` de `/brag-slim` usando los assets de música y SFX de `brag`). *(Nota técnica: `npx hyperframes doctor` devolvió `E401` en el registro npm local; se utilizó el pipeline determinista local de `/brag-slim` con Node.js 22 nativo + Google Chrome Headless CDP + FFmpeg 7.0.2 y los assets oficiales CC BY 4.0 / CC0 incluidos en `.agents/skills/brag/assets/`).*
- [x] Paso 4: Actualizar `.gitignore` del repositorio orquestador (`Talentus-Scout`) para excluir archivos pesados `.mp4` y directorios temporales (`brag-output/`, `brag-output-*/`, `brag-output*/work/`, `brag-output*/composition/`).
- [x] Paso 5: Ejecutar la fase de inspección y planificación de `brag` sobre `talentus-scout-fe` generando el storyboard completo en `brag-output/brag-plan.md` (y su copia versionada en `marketing/reels/TS-87-reel-familias-atletas/brag-plan.md`).
- [x] Paso 6: Componer la animación vertical `1080×1920` @ `30 fps` reutilizando la paleta, tipografía (`Outfit` + `Inter`), logos SVG y video hero reales de `talentus-scout-fe` con datos ficticios LOPNNA-safe.
- [x] Paso 7: Renderizar fotogramas de verificación con overlay de safe-zones de Instagram Reels e inspeccionarlos visualmente; ajustar márgenes o tiempos si algún texto invade zona de UI *(ajuste aplicado: centrado vertical en `.safe-frame` y centrado óptico exacto en `.outro-wrap` con 140 px libres a ambos lados)*.
- [x] Paso 8: Renderizar el video final `brag-output/brag.mp4` con mezcla de música + SFX sincronizados a los cortes (sin voz en off) y validar metadatos con `ffprobe` e inspección visual de keyframes finales.
- [x] Paso 9: Redactar y versionar `marketing/reels/TS-87-reel-familias-atletas/share-copy.md` (caption principal para Instagram Reels, variantes cortas, CTA, hashtags y checklist de publicación).
- [x] Paso 10: Redactar el plan de pruebas en `test/TS-87-test-plan-skills-brag-reel-instagram.md`, marcar todos los checkboxes `[x]` en este plan, hacer commit y push directo en `main` del orquestador (sin tocar submódulos) y mover la tarjeta `[TS-87]` a **`in testing`** en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)
- [x] `ffmpeg` y `ffprobe` instalados y operativos en `$PATH`.
- [x] Skills `brag` y `brag-slim` instaladas en `.agents/skills/brag/` y `.agents/skills/brag-slim/`.
- [x] `.gitignore` actualizado impidiendo el trackeo de `.mp4` y directorios temporales de renderizado.
- [x] Video `brag-output/brag.mp4` renderizado en `1080×1920` (9:16), `30 fps`, duración `15–25 s` (`21.83 s`), español, tono `polished`, con música + SFX y sin voz en off.
- [x] Safe-zones de Instagram Reels verificadas visualmente sin solapamientos de texto ni CTA.
- [x] Cumplimiento total LOPNNA Art. 65 y FIFA RETJ (solo perfil ficticio, sin lenguaje de intermediación, sin datos privados/secretos).
- [x] `marketing/reels/TS-87-reel-familias-atletas/brag-plan.md`, `share-copy.md`, `plans/TS-87-plan-skills-brag-reel-instagram.md` y `test/TS-87-test-plan-skills-brag-reel-instagram.md` versionados y pusheados a `origin/main` del orquestador.
- [x] Tarjeta `[TS-87]` movida a **`in testing`** en Trello con comentario detallado.
