# Brag Plan — Talentus Scout (Reel Familias y Atletas)

**Tarea:** TS-87  
**Formato:** Vertical `9:16` (`1080×1920` @ `30 fps`) — Instagram Reels / TikTok  
**Duración:** `21.84 s` (`655 frames`)  
**Idioma:** Español (Venezuela / Latam)  
**Tono:** `polished` (deportivo moderno, elegante, confiable y aspiracional)  
**Audio:** Música de fondo + SFX (sin narración de voz)

---

## 1. Respuestas de Inspección (Rubric)
1. **¿Qué es Talentus Scout?** Una plataforma digital de vitrina deportiva que convierte la trayectoria de jóvenes futbolistas en una Cédula Deportiva verificada con jugadas en video, métricas biométricas y CV descargable.
2. **¿Para quién es este Reel?** Familias, representantes legales y atletas juveniles que quieren visibilizar su talento deportivo con rigor profesional y protección legal.
3. **¿Qué lo diferencia?** Combina un perfil Bento compartible de nivel profesional, multicertificación por clubes/asociaciones, radar de visualizaciones de scouts acreditados y estricto blindaje legal LOPNNA Art. 65 (el representante mantiene el control y los contactos se canalizan exclusivamente al tutor).
4. **Hook visual:** Cancha nocturna en movimiento (`hero-soccer-loop.mp4` real de la app) + contraste tipográfico esmeralda (`#10B981`) sobre azul noche (`#0A0F1D`).
5. **UI real mostrada:** Cédula Deportiva Bento (`bento-profile.component`), Biotipo/Antropometría, Reproductor de jugadas, Insignias de confianza verificadas, Radar de scouts y botón de descarga de CV PDF — respetando exactamente el Design System de `talentus-scout-fe/src/styles.css` (`Outfit` + `Inter`, `#0A0F1D`, `#141D30`, `#10B981`, `#F59E0B`).
6. **Datos y privacidad (LOPNNA Art. 65 / FIFA):** Se utiliza únicamente un perfil 100% ficticio (`Gabriel Pérez · Cat. 2010 · Delantero Centro · Deportivo Miranda`), heredado del placeholder oficial de `landing.component.html`. Cero datos reales de base de datos, cero fotos de menores reales, cero lenguaje de intermediación FIFA.
7. **Caption de una línea:** *Tu disciplina en la cancha merece una cédula deportiva a su altura. Crea el perfil verificado de tu atleta en Talentus Scout.*

---

## 2. Dirección de Audio y Beat Grid
* **Pista musical:** `.agents/skills/brag/assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` (CC BY 4.0 — Sascha Ende / ende.app).
* **Tempo:** `109.96 BPM` (volumen de mezcla `0.34`, fade-in `0.30s`, fade-out `1.20s`).
* **Tratamiento visual:** Pulso sutil de resplandor esmeralda sincronizado a los beats clave; sin barras de ecualizador ni visualizadores genéricos.
* **Mapa de SFX (CC0 — Kenney.nl, mezcla suave `0.42–0.58` para tono `polished`):**
  * `0.15s` — `impact/impactSoft_medium_001.ogg` (entrada de Hook)
  * `2.70s` — `interface/drop_001.ogg` (reveal de Cédula Deportiva Bento)
  * `4.38s` — `casino/card-slide-1.ogg` (despliegue de biometría y pasaporte)
  * `8.72s` — `interface/drop_002.ogg` (entrada de Highlights en video)
  * `10.35s` — `impact/impactGlass_light_001.ogg` (insignia Federado Oficial)
  * `11.44s` — `impact/impactGlass_light_002.ogg` (insignia Protección LOPNNA)
  * `13.09s` — `interface/drop_001.ogg` (entrada de Radar de Scouts)
  * `14.70s` — `ui/click2.ogg` (clic simulado en "Descargar CV Deportivo")
  * `17.45s` — `interface/bong_001.ogg` (cierre de marca y CTA)

---

## 3. Storyboard Beat-by-Beat (Zonas Seguras IG Reels `y: 250–1536`, margen derecho inferior `140px`)

| Escena | Tiempo (s) | Duración | Beats / Cues | Contenido en Pantalla (Seguro en Mobile 9:16) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Hook** | `0.00 – 2.73` | `2.73s` | `0.15s`, `1.09s` | Video real de fútbol (`hero-soccer-loop.mp4`) con overlay `#0A0F1D`. Pill con `ts-isotipo-dark.svg` (`FÚTBOL JUVENIL`). Titular: *"Tu talento brilla en la cancha."* → *"Haz que los scouts lo vean."* (`#10B981`). |
| **2. Cédula Bento** | `2.73 – 8.74` | `6.01s` | `2.73s`, `4.39s`, `6.00s` | *"Su perfil oficial, en un solo enlace."* Tarjeta Bento real de **Gabriel Pérez** (Cat. 2010 · Delantero Centro · Deportivo Miranda), subtarjetas de **Biotipo** (`174.5 cm · 63.0 kg · ✓ Cert. Médica`), **Pasaporte** (`Español UE`) y URL pública `talentus.app/atleta/gabriel-perez`. |
| **3. Highlights y Confianza** | `8.74 – 13.11` | `4.37s` | `8.74s`, `9.83s`, `10.93s`, `11.46s` | *"Sus mejores jugadas, respaldadas."* Reproductor HD/HLS en vivo con loop real de fútbol + 3 insignias animadas: **Federado Oficial** (oro), **Club Verificado** (esmeralda) y **Control del Representante · LOPNNA Art. 65**. |
| **4. Radar y CV en 1 Clic** | `13.11 – 17.47` | `4.36s` | `13.11s`, `14.20s`, `14.73s` | *"Mide quién ve su perfil y descarga su CV."* Radar con contador animado (`18 apariciones esta semana`), aviso de visualización de scout acreditado y tap simulado en **Descargar CV Deportivo (PDF)** con confirmación instantánea. |
| **5. Outro y CTA** | `17.47 – 21.84` | `4.37s` | `17.47s`, `18.56s`, `19.66s` | Imagotipo oficial `ts-imagotipo-dark.svg`, lema *"Tu disciplina en la cancha, visible para los mejores scouts."*, CTA **"Crea la cédula digital hoy · Link en bio"** y pie de protección integral del menor. |

* **Poster (`brag.jpg` y Frame 0):** Fotograma asentado de la Escena 2 (`t = 6.20s`) mostrando la Cédula Deportiva Bento completa con la identidad visual de Talentus Scout, garantizando una portada nítida en la cuadrícula de Instagram.
