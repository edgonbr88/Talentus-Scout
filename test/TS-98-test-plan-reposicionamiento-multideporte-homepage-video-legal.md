# Plan de Pruebas y Validación: [TS-98] Reposicionamiento Multideporte del Homepage, Video Hero Multideporte, Copy Global y Términos Legales

## 1. Identificación
* **ID de la Tarea:** `TS-98`
* **Título:** `[TS-98] Reposicionamiento Multideporte del Homepage, Video Hero Multideporte, Copy Global y Términos Legales`
* **Tarjeta Trello:** [https://trello.com/c/VOxrW8DU](https://trello.com/c/VOxrW8DU) (ID: `6b207764d817f139c55cf0a3`)
* **Fecha:** 2026-12-17
* **Pull Requests:**
  * Frontend (`talentus-scout-fe`): https://github.com/edgonbr88/talentus-scout-fe/pull/36
  * Backend (`talentus-scout-be`): https://github.com/edgonbr88/talentus-scout-be/pull/31

---

## 2. Alcance de Pruebas
* **Activos Multimedia Hero (`talentus-scout-fe/public/assets/videos/`):**
  * `hero-multisport-loop.webm` (VP9, `1280x720`, 30 fps, 12.00 s, sin audio, `1.48 MB` <= `3.5 MB`)
  * `hero-multisport-loop.mp4` (H.264 main `+faststart`, `1280x720`, 30 fps, 12.00 s, sin audio, `1.69 MB` <= `4.5 MB`)
  * `hero-multisport-poster.webp` (WebP, `1280x720`, `82.2 KB` <= `180 KB`, composición diagonal de las 6 disciplinas sin rostros)
  * Eliminación de `hero-soccer-loop.webm`, `hero-soccer-loop.mp4` y `hero-soccer-poster.webp`.
* **Frontend Angular 21+ SSR (`talentus-scout-fe`):**
  * `LandingComponent` (video hero multideporte, titular/motto/copy, banda interactiva `role="tablist"` de 6 disciplinas sincronizada con la tarjeta demo Bento y fallback `prefers-reduced-motion`).
  * Metadatos, navegación y branding global: `index.html`, `app.routes.ts`, `app.component.html`, `BrandLogoComponent`, `AdminHeaderComponent`.
  * Términos legales y salvaguarda: `AthleteTermsModalComponent`, `ScoutTermsModalComponent`, `RegisterTutorComponent`, `TutorActivationComponent`, `RegisterAthleteComponent`, `RegisterScoutComponent`, `ScoutPendingAuditComponent`, `TutorDashboardComponent`, `RegisterAthleteModalComponent`.
  * Placeholders y panel admin: `CompleteProfileComponent`, `RequestCertificationModalComponent`, `AdminClubsComponent`, `AdminScoutsComponent`, `AdminLegalVerificationComponent`.
* **Backend Spring Boot 3 / Java 21 (`talentus-scout-be`):**
  * `EmailService` y plantilla `templates/mail/email-verification.html`.
  * `CertificationService` (fallback de categoría por disciplina del atleta cuando `birthDate` es nulo).
  * `AthleteCvPdfService` (pie de página legal federativo internacional).

---

## 3. Pruebas Automatizadas Ejecutadas

### 3.1. Backend (`talentus-scout-be`)
* **Comando:** `./mvnw test`
* **Resultado:** **PASS — 395/395 tests ejecutados (0 fallos, 0 errores, 0 omitidos).**
* **Aserciones clave añadidas/verificadas:**
  * `EmailServiceTest`: verifica que `email-verification.html` contenga `"talento deportivo formativo juvenil"` y no `"fútbol formativo juvenil"`; que `sendScoutClubRevocationNotification` referencie `"normativas federativas deportivas internacionales aplicables"` sin `"LOPNNA / FIFA"`; y que `sendPaymentInvitationEmail` declare `"directorio deportivo digital multideporte"` sin `"futbolistas"`.
  * `CertificationServiceTest`: verifica que `getPublicCertificationByToken` devuelva `"Voleibol Juvenil"` como fallback de categoría cuando `birthDate == null` y `sportCode == "VOLLEYBALL"`.
  * `AthleteCvPdfServiceTest`: verifica la generación válida de PDF (< 300 KB, < 500 ms) para atletas de fútbol y voleibol con el pie de página federativo actualizado.

### 3.2. Frontend (`talentus-scout-fe`)
* **Comando pruebas unitarias:** `npm test -- --watch=false --browsers=ChromeHeadless`
* **Resultado:** **PASS — 253/253 specs en verde (`Chrome Headless`).**
* **Aserciones clave verificadas:**
  * `landing.component.spec.ts`: verifica `poster="assets/videos/hero-multisport-poster.webp"`, `<source>` `.webm` y `.mp4` multideporte, atributos `autoplay muted loop playsinline`, titular/motto multideporte, las 6 pestañas de disciplinas (`Fútbol`, `Futsal`, `Voleibol`, `Básquetbol`, `Béisbol`, `Waterpolo`), actualización reactiva de la ficha demo Bento al seleccionar `Voleibol` (`Sofía Rojas`, `Mano hábil`), y ausencia de `LOPNNA` y frases exclusivas de fútbol en la landing.
  * `app.component.spec.ts`: verifica footer global con texto multideporte (`Plataforma Multideporte`, `Waterpolo`) y aviso legal `LOPNNA Art. 65 · Normativas Federativas de Menores`.
* **Comando compilación SSR producción:** `npm run build -- --configuration=production`
* **Resultado:** **PASS — Build SSR + Prerender completado sin errores.**

### 3.3. Verificación Técnica de Media (`ffprobe`)
| Archivo | Codec | Resolución | FPS | Duración | Audio | Peso Real | Límite DoD | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `hero-multisport-loop.webm` | `vp9` | `1280x720` | `30` | `12.00 s` | Ninguno | `1.48 MB` | `<= 3.5 MB` | PASS |
| `hero-multisport-loop.mp4` | `h264` (`+faststart`) | `1280x720` | `30` | `12.00 s` | Ninguno | `1.69 MB` | `<= 4.5 MB` | PASS |
| `hero-multisport-poster.webp` | `webp` | `1280x720` | — | Estático | — | `82.2 KB` | `<= 180 KB` | PASS |

---

## 4. Guía de Verificación Manual Paso a Paso

### 4.1. Homepage y Video Hero Multideporte (UI)
1. Abrir `http://localhost:4200/` (o despliegue SSR) en Chrome/Firefox y Safari/iOS.
2. Confirmar que el póster `hero-multisport-poster.webp` aparece de inmediato (LCP rápido) mostrando las 6 disciplinas sin rostros identificables y que el video `hero-multisport-loop.webm` / `.mp4` inicia en bucle fluido sin audio durante 12 s.
3. Activar `Emulate CSS media feature prefers-reduced-motion: reduce` en DevTools y verificar que el `<video>` se oculta y permanece visible el póster estático `hero-multisport-poster.webp`.
4. Hacer clic en cada pestaña de la banda de disciplinas (`Fútbol`, `Futsal`, `Voleibol`, `Básquetbol`, `Béisbol`, `Waterpolo`) tanto en el Hero como en la Card 1 del Bento Grid: confirmar que la tarjeta demo cambia atleta, club, posición oficial, etiqueta de perfil hábil y métricas sin desbordamiento en viewports de `360px` y `1440px`.
5. Verificar en DevTools (`Elements` / `<head>`) que `<title>` y `<meta name="description">` reflejan las 6 disciplinas y que el footer global muestra `LOPNNA Art. 65 · Normativas Federativas de Menores`.

### 4.2. Modales y Flujos Legales
1. Navegar a `/register-athlete` y abrir **Términos y Condiciones Oficiales**: verificar la Sección 5 (*Normativas Federativas Internacionales y Protección Deportiva*: FIFA/FVF, FIBA, FIVB, WBSC, World Aquatics).
2. Navegar a `/register-scout` y abrir el modal de **Términos y Condiciones para Scouts**: verificar Pilar 1 (*Protección Integral del Menor y Protocolos Federativos*) y confirmar que el selector de rol incluye `Agente Deportivo / Intermediario Oficial` y placeholder `Ej. Academia Polideportiva San Cristóbal`.
3. Navegar a `/register-tutor` y `/auth/activar-tutor?token=demo`: verificar que la cláusula LOPNNA Art. 65 conserva el consentimiento de patria potestad e incluye las normativas federativas multideporte.

### 4.3. Verificación Backend (`cURL`)
```bash
# Descargar CV PDF de un atleta multideporte y verificar respuesta 200 OK
curl -i -H "Authorization: Bearer <JWT_TOKEN>" \
  http://localhost:8080/api/v1/athletes/<ATHLETE_ID>/cv-pdf \
  --output /tmp/cv-atleta.pdf
```

---

## 5. Prompts de Respaldo para Futura Generación Nativa en Video (Google Veo 2 / Runway Gen-3)
Si en una iteración futura el equipo desea reemplazar el montaje local por clips generados nativamente en video, utilizar estos prompts manteniendo la regla estricta de **cero rostros**:
1. **Fútbol:** `Low-angle tracking shot waist-down of cleats striking a soccer ball on wet night turf under emerald and amber stadium lights, water droplets flying, dark navy sky, no faces.`
2. **Futsal:** `Low-angle waist-down shot of indoor futsal shoes executing a rapid sole-roll dribble on glossy dark teal arena floor with overhead spotlight reflections, no faces.`
3. **Voleibol:** `Close-up slow-motion shot of taped hands spiking and blocking a blue-and-yellow volleyball over the white net tape, chalk dust illuminated by dark gymnasium beams, no faces.`
4. **Básquetbol:** `Close-up slow-motion shot of a hand releasing a leather basketball in an arc toward an illuminated orange rim and white net against dark arena shadows, no faces.`
5. **Béisbol:** `High-speed dusk stadium shot of gloved batting hands swinging a matte black bat cracking a stitched baseball over home plate with chalk dust flying, golden floodlight bokeh, no faces.`
6. **Waterpolo:** `Water-level slow-motion shot of a wet arm launching a yellow water polo ball across dark illuminated pool water with exploding crystal spray, no faces.`

---

## 6. Matriz de Criterios de Aceptación (DoD)
- [x] El homepage reproduce `hero-multisport-loop.webm` / `.mp4` + `hero-multisport-poster.webp` con pesos dentro de límites (`1.48 MB`, `1.69 MB`, `82.2 KB`) y soporte `prefers-reduced-motion`.
- [x] Copy de Landing, SEO, navegación, footer, placeholders de formularios y correos transaccionales refleja las 6 disciplinas sin referencias residuales exclusivas a fútbol.
- [x] Términos legales de tutores, atletas mayores de edad y scouts reflejan el alcance multideporte y normativas federativas aplicables junto a LOPNNA Art. 65.
- [x] Tests unitarios FE (`253/253`), tests BE (`395/395`) y build SSR de producción en verde.
- [x] Ningún rostro identificable de menores presente en el video hero ni en el póster (cumplimiento LOPNNA Art. 65 / salvaguarda deportiva).
