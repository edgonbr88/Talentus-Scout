# Brag Plan — Talentus Scout (Reel Scouts, Clubes y Academias)

**Tarea:** TS-87 (Variante B — Lado de la Demanda: Scouts y Clubes)  
**Directorio de salida local:** `brag-output-2026-12-01-160421/`  
**Formato:** Vertical `9:16` (`1080×1920` @ `30 fps`) — Instagram Reels / TikTok / LinkedIn Vertical  
**Duración:** `22.13 s` (`664 frames`)  
**Idioma:** Español (Venezuela / Latam)  
**Tono:** `polished` (ejecutivo deportivo, riguroso, confiable y directo al grano)  
**Audio:** Música de fondo (`Vol. 11`, `114.84 BPM`) + 9 SFX sincronizados al beat (sin narración de voz)

---

## 1. Respuestas de Inspección (Rubric)
1. **¿Qué es Talentus Scout para un Scout?** El radar digital gratuito y acreditado para descubrir, filtrar y evaluar talento futbolístico juvenil verificado en Venezuela y Latinoamérica.
2. **¿Para quién es este Reel?** Scouts y cuerpos técnicos de clubes profesionales (Liga FUTVE), selecciones formativas, academias regionales y *college scouts* internacionales (EE. UU. / Europa).
3. **¿Qué lo diferencia?** Directorio con filtros tácticos y biométricos reales (posición, categoría/año, pierna hábil, estatura, pasaporte secundario UE/EE. UU.), video HLS sin cortes, análisis técnico integrado, sellos de verificación institucional y contacto directo seguro por WhatsApp hacia el representante legal.
4. **Hook visual:** Cancha nocturna en movimiento (`hero-soccer-loop.mp4`) + contraste dorado oficial (`#F59E0B`) y esmeralda (`#10B981`) sobre `#0A0F1D`.
5. **UI real mostrada:** `scout-directory.component` (cabecera *Radar Profesional de Scouting*, *Filtros tácticos*, contador *Talentos en Radar*), módulo de *Análisis Técnico del Scout* (TS-80), *Red de Scouts* (TS-85) y flujo de contacto seguro vía WhatsApp al representante (`POST /api/v1/scouts/contact-click`).
6. **Datos y privacidad (LOPNNA Art. 65 / FIFA):** Perfiles 100% ficticios (*Mateo Rojas · Cat. 2009* y *Lucas Mendoza · Cat. 2010*). Se destaca explícitamente la acreditación obligatoria de scouts y la prohibición de contacto directo con menores (canalizado exclusivamente al tutor verificado). Cero lenguaje de intermediación FIFA.
7. **Caption de una línea:** *Filtra talento juvenil verificado por posición, categoría y pasaporte, y contacta al representante en 1 clic. Acceso 100% gratuito para scouts acreditados.*

---

## 2. Dirección de Audio y Beat Grid
* **Pista musical:** `.agents/skills/brag/assets/music/happy-beats-business-moves-vol-11-by-ende-dot-app.mp3` (CC BY 4.0 — Sascha Ende / ende.app).
* **Tempo:** `114.84 BPM` (volumen base `0.34`, fade-in `0.30s`, fade-out `1.35s`, masterizado móvil a `~-20 dB` mean / `-0.1 dB` peak).
* **Mapa de SFX (CC0 — Kenney.nl):**
  * `0.15s` — `impact/impactSoft_medium_001.ogg` (entrada del Hook)
  * `3.16s` — `interface/drop_001.ogg` (entrada del Directorio de Talentos)
  * `3.68s` — `interface/switch_001.ogg` (activación filtro Posición + Año)
  * `4.73s` — `interface/switch_002.ogg` (activación filtro Pie Zurdo + Pasaporte UE)
  * `5.78s` — `casino/card-slide-1.ogg` (despliegue de resultados verificados)
  * `8.94s` — `interface/drop_002.ogg` (entrada de Video HLS + Análisis Técnico)
  * `10.52s` — `impact/impactGlass_light_001.ogg` (sellos de validación institucional)
  * `15.25s` — `ui/click2.ogg` (clic simulado en "Contactar al Representante por WhatsApp")
  * `17.89s` — `interface/bong_001.ogg` (payoff / Outro de marca y acreditación gratuita)

---

## 3. Storyboard Beat-by-Beat (Zonas Seguras IG Reels `y: 250–1536`, margen derecho inferior `140px`)

| Escena | Tiempo (s) | Duración | Beats / Cues | Contenido en Pantalla (Seguro en Mobile 9:16) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Hook** | `0.00 – 3.18` | `3.18s` | `0.15s`, `1.60s` | Video real `hero-soccer-loop.mp4` + pill `RADAR PROFESIONAL DE SCOUTING`. Titular: *"Encuentra tu próximo fichaje juvenil."* → *"Sin ruido. 100% verificado."* (`#F59E0B`). Subtítulo: *"Acceso gratuito y acreditado para clubes y reclutadores."* |
| **2. Directorio + Filtros** | `3.18 – 8.96` | `5.78s` | `3.18s`, `3.70s`, `4.75s`, `5.80s` | *"Filtra por perfil táctico en segundos."* Chips tácticos activándose en vivo (`Extremo Izq.`, `2009–2010`, `Zurdo`, `Pasaporte UE ✓`), contador `Talentos en Radar` (`142 → 4`) y tarjetas ficticias verificadas de *Mateo Rojas* y *Lucas Mendoza*. |
| **3. Video HLS + Análisis** | `8.96 – 13.70` | `4.74s` | `8.96s`, `10.01s`, `10.54s`, `11.60s` | *"Evalúa jugadas y registra tu reporte."* Reproductor HLS en vivo con video real + panel de **Análisis Técnico del Scout** (`Velocidad 8.8`, `1 vs 1 9.1`, `Toma de decisión 8.5`) y sellos de ficha federativa y biometría certificada. |
| **4. Contacto Seguro LOPNNA** | `13.70 – 17.91` | `4.21s` | `13.70s`, `15.28s`, `16.34s` | *"Contacta al tutor en 1 clic, sin fricción."* Botón de WhatsApp seguro con tap simulado que despliega el mensaje profesional preformateado hacia el representante legal (cumplimiento LOPNNA Art. 65) + mención a `Red de Scouts`. |
| **5. Outro & Acreditación** | `17.91 – 22.13` | `4.22s` | `17.91s`, `19.49s`, `20.54s` | Imagotipo oficial `ts-imagotipo-dark.svg` centrado ópticamente, lema *"El radar oficial del talento futbolístico juvenil."*, badge `100% GRATUITO PARA SCOUTS ACREDITADOS` y CTA dorado **"Solicita tu acreditación · Link en bio"**. |

* **Poster (`brag.jpg` y Frame 0):** Fotograma asentado de la Escena 2 (`t = 7.40s`) mostrando el Directorio Oficial de Talentos con filtros tácticos activos y fichas verificadas.
