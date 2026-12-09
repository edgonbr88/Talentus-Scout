# Brag Plan — Talentus Scout (Reel Flujo de Pago y Activación Plan Pro)

**Tarea:** TS-87 (Variante C — Conversión: Activar Plan Pro y Medios de Pago)  
**Directorio de salida local:** `brag-output-2026-12-09-100950/`  
**Formato:** Vertical `9:16` (`1080×1920` @ `30 fps`) — Instagram Reels / TikTok / WhatsApp Status  
**Duración:** `22.00 s` (`660 frames`)  
**Idioma:** Español (Venezuela / Latam)  
**Tono:** `polished` (claro, confiable, cero fricción, enfocado en producto en uso)  
**Audio:** Música de fondo (`Vol. 1`, `120.19 BPM`) + 10 SFX sincronizados al beat (sin narración de voz)

---

## 1. Respuestas de Inspección (Rubric)
1. **¿Qué muestra este Reel?** El recorrido real paso a paso dentro de Talentus Scout para activar el **Plan Pro** de un atleta: desde el botón `⚡ Activar Plan Pro` en el panel del representante, pasando por la selección del medio de pago (`VexPay Automático`, `Pago Móvil BCV`, `Binance Pay`, `Zelle`), elección de modalidad (`Plan Pro Mensual $5` / `Plan Pro Anual $50 · Ahorra 2 Meses`), convenios/cupones y la pantalla final de **`¡Plan Pro activado con éxito!`**.
2. **¿Para quién es?** Familias y representantes que ya crearon la ficha de su atleta (o desean activarla) y necesitan ver lo rápido, transparente y flexible que es pagar desde Venezuela o el exterior.
3. **¿Qué lo diferencia?** Multi-pasarela anti-fricción real adaptada a Venezuela y Latam (activación automática vía VexPay con Pago Móvil/C2P/USDT/COP, Pago Móvil a tasa oficial BCV, Binance Pay USDT y Zelle USD) más soporte de convenios y becas institucionales.
4. **UI real mostrada:** Fiel a `tutor-dashboard.component.html` (`⚡ Activar Plan Pro`) y `checkout-page.component.html` (tabs de métodos, tarjetas de planes, input de cupón, cotización oficial y pantalla de confirmación `APPROVED`), usando los tokens reales de `styles.css`.
5. **Seguridad y privacidad (LOPNNA Art. 65 / Seguridad Financiera):** Cero cuentas bancarias reales, cero números de teléfono/RIF/wallets reales, cero transacciones reales. Se emplea únicamente el perfil ficticio *Gabriel Pérez* y una referencia demo `#VEX-2026-DEMO`.

---

## 2. Dirección de Audio y Beat Grid
* **Pista musical:** `.agents/skills/brag/assets/music/happy-beats-business-moves-vol-1-by-ende-dot-app.mp3` (CC BY 4.0 — Sascha Ende / ende.app).
* **Tempo:** `120.19 BPM` (`0.50 s` por beat; volumen `0.33`, fade-in `0.30s`, fade-out `1.40s`, mastering móvil `~-20 dB` mean / `-0.5 dB` peak).
* **Mapa de SFX (CC0 — Kenney.nl):**
  * `0.15s` — `impact/impactSoft_medium_001.ogg` (entrada del Panel del Representante)
  * `2.50s` — `ui/click2.ogg` (tap en el botón `⚡ Activar Plan Pro`)
  * `4.00s` — `interface/drop_001.ogg` (entrada a `1. Selecciona tu método de pago`)
  * `5.01s` — `interface/switch_001.ogg` (resaltado Pago Móvil BCV)
  * `6.01s` — `interface/switch_002.ogg` (resaltado Binance Pay)
  * `7.00s` — `interface/switch_001.ogg` (resaltado Zelle)
  * `8.00s` — `ui/click2.ogg` (selección final de `⚡ VexPay Automático`)
  * `9.50s` — `interface/drop_002.ogg` (entrada a `2. Modalidad de Plan Pro`)
  * `11.00s` — `ui/click2.ogg` (selección de `Plan Pro Anual · Ahorra 2 Meses`)
  * `16.00s` — `impact/impactGlass_light_001.ogg` (sello `APPROVED · ¡Plan Pro activado con éxito!`)
  * `18.00s` — `interface/bong_001.ogg` (cierre de marca y CTA)

---

## 3. Storyboard Beat-by-Beat (Zonas Seguras IG Reels `y: 250–1536`, margen derecho inferior `140px`)

| Escena | Tiempo (s) | Duración | Beats / Cues | Contenido en Pantalla (Seguro en Mobile 9:16) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Panel + Botón Activar Plan Pro** | `0.00 – 4.02` | `4.02s` | `0.15s`, `2.52s` | *"Activa el Plan Pro en menos de 1 minuto."* Tarjeta del atleta ficticio *Gabriel Pérez* en el Panel del Tutor con estado `Suscripción Inactiva` y cursor haciendo tap en **`⚡ Activar Plan Pro`**. |
| **2. Selección de Medio de Pago** | `4.02 – 9.52` | `5.50s` | `4.02s`, `5.03s`, `6.03s`, `7.02s`, `8.02s` | *"Elige tu método de pago favorito."* Los 4 canales reales del checkout (`⚡ VexPay Automático`, `Pago Móvil · Tasa BCV`, `Binance Pay · USDT`, `Zelle · USD`) iluminándose secuencialmente hasta seleccionar `VexPay Automático`. |
| **3. Modalidad del Plan y Convenios** | `9.52 – 14.02` | `4.50s` | `9.52s`, `11.02s`, `12.52s` | *"Escoge tu plan o aplica tu convenio."* Tarjetas `Plan Pro Mensual ($5 / 30 días)` y `Plan Pro Anual ($50 / 365 días · Ahorra 2 Meses)` seleccionada en vivo + campo de código de descuento/beca y cotización oficial en vivo. |
| **4. Confirmación `APPROVED`** | `14.02 – 18.02` | `4.00s` | `14.02s`, `16.02s` | *"Paga seguro y entra al radar al instante."* Tarjeta real de confirmación **`¡Plan Pro activado con éxito!`** (`APPROVED`, `#VEX-2026-DEMO`, perfil visible en el directorio de scouts). |
| **5. Outro & CTA** | `18.02 – 22.00` | `3.98s` | `18.02s`, `19.52s` | Imagotipo oficial `ts-imagotipo-dark.svg` centrado ópticamente, lema *"Paga como prefieras. Activa su visibilidad hoy."*, CTA **`⚡ Activa tu Plan Pro · Link en bio`** y métodos soportados. |

* **Poster (`brag.jpg` y Frame 0):** Fotograma asentado de la Escena 2 (`t = 8.40s`) mostrando la pantalla de **Planes y Pagos** con los 4 medios de pago y `⚡ VexPay Automático` seleccionado.
