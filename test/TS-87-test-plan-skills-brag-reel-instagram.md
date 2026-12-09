# Plan de Pruebas: [TS-87] Instalación de Skills /brag y /brag-slim y Producción de Reel Promocional para Familias y Atletas (Instagram)

**ID Tarea:** TS-87  
**Tarjeta Trello:** https://trello.com/c/i83FvOhz  
**Fecha:** 2026-12-01  
**Plan de Implementación:** [TS-87-plan-skills-brag-reel-instagram.md](file:///home/edgar/Talentus%20Scout/plans/TS-87-plan-skills-brag-reel-instagram.md)  
**Agente Implementador:** trello_implementer  

---

## 1. Alcance de Pruebas
Esta tarea comprende entorno de herramientas multimedia, Agent Skills y generación de entregables de marketing en el repositorio orquestador (`Talentus-Scout`), sin cambios en base de datos, backend ni frontend productivo:
* **Herramientas locales:** Binarios `ffmpeg` y `ffprobe` (`7.0.2-static`) en `~/.local/bin/` (en `$PATH`), `node` (`v22.13.0`), `google-chrome` (`132.0.6834.83`).
* **Agent Skills instaladas:** `.agents/skills/brag/` (con `SKILL.md`, `slim.md`, `references/`, `scripts/`, y `assets/{music,sfx}`) y `.agents/skills/brag-slim/` (`SKILL.md`).
* **Configuración Git:** `.gitignore` en la raíz del orquestador (`brag-output/` y `brag-output-*/`).
* **Entregables audiovisuales locales:** `brag-output/brag.mp4`, `brag-output/brag.jpg`, `brag-output/share-copy.txt`.
* **Entregables documentales versionados:** `marketing/reels/TS-87-reel-familias-atletas/brag-plan.md` y `share-copy.md`.
* **Submódulos (`talentus-scout-fe`, `talentus-scout-be`, `talentus-scout-migrations`):** Sin cambios (solo inspección en lectura de `talentus-scout-fe`).

---

## 2. Pruebas Automatizadas y Validaciones Técnicas Ejecutadas

| Verificación | Comando Ejecutado | Resultado Esperado | Resultado Real | Estado |
| :--- | :--- | :--- | :--- | :---: |
| Disponibilidad `ffmpeg` | `ffmpeg -version \| head -n 1` | Binario en `$PATH` | `ffmpeg version 7.0.2-static` | **PASS** |
| Disponibilidad `ffprobe` | `ffprobe -version \| head -n 1` | Binario en `$PATH` | `ffprobe version 7.0.2-static` | **PASS** |
| Instalación skills | `ls .agents/skills/brag/SKILL.md .agents/skills/brag-slim/SKILL.md` | Ambos `SKILL.md` y assets presentes | Presentes e íntegros | **PASS** |
| Diagnóstico Hyperframes | `npx -y hyperframes doctor` | Determinar disponibilidad CLI | `npm E401` (se aplicó fallback `/brag-slim` determinista) | **INFO** |
| Renderizado 655 frames | `node brag-output/work/render.mjs --full` | Exit code `0`, 655 frames + `poster.png` | Exit code `0` (`655/655` en 533.3 s) | **PASS** |
| Metadatos video `ffprobe` | `ffprobe -v error -show_entries ... brag-output/brag.mp4` | `h264`, `1080x1920`, `30/1`, `yuv420p`, `15–25s` | `h264`, `1080x1920`, `30/1`, `yuv420p`, `21.833s`, `4.46 MB` | **PASS** |
| Metadatos audio `ffprobe` | `ffprobe` stream audio | `aac`, `48000 Hz`, `2 ch` | `aac`, `48000 Hz`, `2 ch` | **PASS** |
| Volumen y mastering | `ffmpeg -i brag-output/brag.mp4 -af volumedetect -f null -` | Audio audible sin clipping (`max <= 0 dB`) | `mean_volume: -20.4 dB`, `max_volume: -0.1 dB` | **PASS** |
| Safe-Zones visuales | Inspección visual de `01..05_*_settled.png` + `verify_{f0,11s,20s}.jpg` | Cero solapamiento con `y<250`, `y>1536` y `x>940` inferior | 100% dentro de zonas seguras; outro centrado ópticamente | **PASS** |
| Transiciones limpias | Inspección de `06_mid_trans_1_2.png` y `07_mid_trans_2_3.png` | Cero doble exposición entre escenas | Dip limpio a `#0A0F1D` sin colisiones | **PASS** |

---

## 3. Guía de Pruebas Manuales / Verificación Paso a Paso

### 3.1. Verificar instalación de herramientas y skills
```bash
which ffmpeg ffprobe
ffmpeg -version | head -n 1
ls -la .agents/skills/brag .agents/skills/brag-slim
```
* **Resultado esperado:** `ffmpeg` y `ffprobe` apuntan a `~/.local/bin/`, y las dos skills muestran sus respectivos `SKILL.md` (y `assets/` en `brag/`).

### 3.2. Validar técnicamente el Reel generado
```bash
ffprobe -v error \
  -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels \
  -of default=noprint_wrappers=1 \
  brag-output/brag.mp4
```
* **Resultado esperado:**
  * `width=1080`, `height=1920`, `r_frame_rate=30/1`, `pix_fmt=yuv420p`, `codec_name=h264`
  * `codec_name=aac`, `sample_rate=48000`, `channels=2`
  * `duration=21.833000` (~4.46 MB)

### 3.3. Revisión audiovisual del Reel en reproductor local / móvil
1. Abrir [`brag-output/brag.mp4`](file:///home/edgar/Talentus%20Scout/brag-output/brag.mp4) en VLC / reproductor del sistema o enviarlo por WhatsApp/AirDrop al móvil.
2. Confirmar que:
   * La miniatura inicial (frame 0) y [`brag-output/brag.jpg`](file:///home/edgar/Talentus%20Scout/brag-output/brag.jpg) muestran la Cédula Deportiva Bento de *Gabriel Pérez*.
   * Los 5 actos fluyen con cortes limpios al ritmo de la música (`0.00s` Hook → `2.73s` Bento → `8.74s` Highlights/Insignias → `13.11s` Radar/CV PDF → `17.47s` Outro CTA).
   * Se escuchan la pista musical de fondo y los efectos de sonido sutiles (incluyendo el clic en el botón de descarga del CV PDF en `14.70s`), sin narración de voz.
   * Al previsualizar en el editor de Instagram Reels, ningún titular, insignia ni CTA queda tapado por la interfaz de Instagram.

### 3.4. Verificar exclusión de binarios en Git
```bash
git status --ignored -s | grep brag-output
```
* **Resultado esperado:** `!! brag-output/` (ningún `.mp4`, `.jpg` ni frame temporal aparece como *untracked* para commit).

---

## 4. Matriz de Criterios de Aceptación (DoD)
- [x] `ffmpeg` y `ffprobe` instalados y operativos en `$PATH`.
- [x] Skills `brag` y `brag-slim` instaladas en `.agents/skills/brag/` y `.agents/skills/brag-slim/`.
- [x] `.gitignore` actualizado impidiendo el versionado de archivos `.mp4` y directorios temporales de renderizado.
- [x] Video `brag-output/brag.mp4` renderizado en `1080×1920` (9:16), `30 fps`, duración `21.83 s` (dentro de `15–25 s`), en español, tono `polished`, con música + SFX y sin voz en off.
- [x] Zonas seguras de Instagram Reels verificadas visualmente mediante capturas de diagnóstico y fotogramas finales del `.mp4`.
- [x] Cumplimiento total LOPNNA Art. 65 y FIFA RETJ verificado en guion, visuales y *copy*.
- [x] Guion (`marketing/reels/TS-87-reel-familias-atletas/brag-plan.md`), copy (`share-copy.md`), plan técnico y plan de pruebas versionados en `origin/main` del repositorio orquestador.
- [x] Tarjeta `[TS-87]` movida a **`in testing`** en Trello.

---

## 5. Casos Borde y Validaciones Críticas
* **Protección de Menores (LOPNNA Art. 65):** Se auditaron todas las escenas del HTML de composición y el guion; los perfiles utilizados (*Gabriel Pérez · Cat. 2010*, *Mateo Rojas · Cat. 2009* y *Lucas Mendoza · Cat. 2010*) son 100% ficticios y carecen de fotos de menores reales, teléfonos personales, correos o direcciones.
* **Cumplimiento Normativa FIFA (RETJ):** Tanto los textos de ambos videos como las opciones de *copy* en `share-copy.md` posicionan a Talentus Scout exclusivamente como vitrina y directorio digital deportivo (cero promesas de representación o intermediación).
* **Compatibilidad móvil Instagram/TikTok:** Se forzó perfil `yuv420p` y flag `-movflags +faststart` para reproducción instantánea en iOS/Android, con niveles de audio masterizados (`mean -20.4 dB / -19.8 dB`, `peak -0.1 dB / -0.6 dB`) para claridad en altavoces móviles sin distorsión.
* **Portabilidad del pipeline:** Al devolver `npx hyperframes doctor` error `E401`, el renderizador determinista en `work/render.mjs` utiliza únicamente Node.js 22 nativo + Google Chrome local + FFmpeg, garantizando reproducibilidad inmediata sin dependencias de registro privado.

---

## 6. Validación de Variante B — Reel para Scouts, Clubes y Academias (`brag-output-2026-12-01-160421/`)

| Verificación | Resultado Real | Estado |
| :--- | :--- | :---: |
| Salida timestamped sin sobrescribir Variante A | `brag-output-2026-12-01-160421/brag.mp4` + `brag.jpg` (ambos `brag-output*` ignorados en Git) | **PASS** |
| Metadatos video `ffprobe` | `h264`, `yuv420p`, `1080×1920`, `30 fps`, `22.133 s` (`663 frames`), `4.75 MB` | **PASS** |
| Metadatos y volumen audio | `aac` `48000 Hz` estéreo (`Vol. 11`, 114.84 BPM + 9 SFX), `mean -19.8 dB`, `peak -0.6 dB` | **PASS** |
| Zonas seguras IG Reels y coherencia UI | Inspección visual de 5 stills safe-zone + fotogramas finales del `.mp4`; filtros tácticos coherentes (`Pie: Zurdo`), cero solapamientos | **PASS** |
| Guion y *copy* versionados | `marketing/reels/TS-87-reel-scouts-clubes/brag-plan.md` y `share-copy.md` | **PASS** |

---

## 7. Validación de Variante C — Reel Flujo de Pago y Activación Plan Pro (`brag-output-2026-12-09-100950/`)

| Verificación | Resultado Real | Estado |
| :--- | :--- | :---: |
| Salida timestamped sin sobrescribir A ni B | `brag-output-2026-12-09-100950/brag.mp4` + `brag.jpg` (los 3 `brag-output*` ignorados en Git) | **PASS** |
| Metadatos video `ffprobe` | `h264`, `yuv420p`, `1080×1920`, `30 fps`, `22.000 s` (`660 frames` exactos), `3.54 MB` | **PASS** |
| Metadatos y volumen audio | `aac` `48000 Hz` estéreo (`Vol. 1`, 120.19 BPM + 11 SFX), `mean -21.5 dB`, `peak -0.1 dB` | **PASS** |
| Fidelidad UI y seguridad financiera | Fiel a `tutor-dashboard.component.html` (`⚡ Activar Plan Pro`) y `checkout-page.component.html` (VexPay Automático, Pago Móvil BCV, Binance Pay, Zelle, Plan Mensual `$5` / Anual `$50`, convenios y confirmación `APPROVED`); cero cuentas/referencias reales | **PASS** |
| Zonas seguras IG Reels | Inspección visual de 5 stills safe-zone + fotogramas finales del `.mp4`; cero solapamientos | **PASS** |
| Guion y *copy* versionados | `marketing/reels/TS-87-reel-plan-pro-pagos/brag-plan.md` y `share-copy.md` | **PASS** |
