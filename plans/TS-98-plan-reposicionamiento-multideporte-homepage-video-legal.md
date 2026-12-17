# Plan de Implementación: [TS-98] Reposicionamiento Multideporte del Homepage, Video Hero Multideporte, Copy Global y Términos Legales

**ID Tarea:** TS-98  
**Tarjeta Trello:** [https://trello.com/c/VOxrW8DU](https://trello.com/c/VOxrW8DU) (ID: `6b207764d817f139c55cf0a3`)  
**Fecha:** 2026-12-17  
**Estado del Plan:** COMPLETADO (EN TESTING)  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación

- **Problema que resuelve:** Con la arquitectura multideporte ya implementada en el modelo de datos, atletas, scouts y carga masiva (`TS-94`, `TS-95`, `TS-96`, `TS-97`), el punto de entrada público de Talentus Scout (`LandingComponent`), su video hero (`hero-soccer-loop.*`), el SEO/metadatos, los placeholders de formularios, los modales de términos legales y los correos transaccionales siguen comunicando un producto exclusivo de fútbol juvenil bajo normativa FIFA.
- **Impacto en atletas, tutores, scouts y clubes:** Al reposicionar la cara pública, el video inmersivo del hero, el copy transversal y el marco jurídico hacia las **6 disciplinas oficiales** (**Fútbol, Futsal, Voleibol, Básquetbol, Béisbol y Waterpolo**), las familias, academias polideportivas y scouts de todas las disciplinas perciben credibilidad inmediata desde el primer segundo.
- **Restricciones legales aplicables (LOPNNA Art. 65 y Normativa Federativa Multideporte):**
  - El video hero multideporte y su póster mantienen encuadre estricto **sin rostros identificables de menores** (acción en piernas/botines, manos/red, balón/aro, bate/pelota y brazo/agua).
  - Se conserva intacto el blindaje de protección integral del menor (LOPNNA Art. 65 en términos legales y registro de tutores, manteniendo la regla de `TS-22` de no exponer la sigla local `LOPNNA` en el copy visible de la landing pública regional).
  - La cláusula de no-intermediación se generaliza desde "normativa FIFA" hacia las **federaciones internacionales y nacionales aplicables a cada disciplina** (`FIFA/FVF`, `FIBA`, `FIVB`, `WBSC`, `World Aquatics` y asociaciones deportivas oficiales).

---

## 2. Alcance Técnico y Arquitectura

- **Repositorios afectados:**
  - `talentus-scout-fe` (rama `feature/TS-98-reposicionamiento-multideporte-homepage-video-legal` desde `main`): Video/poster multideporte, Homepage (`LandingComponent`), copy global, SEO, placeholders, badges administrativos y modales/términos legales.
  - `talentus-scout-be` (rama `feature/TS-98-reposicionamiento-multideporte-homepage-video-legal` desde `main`): `EmailService`, `CertificationService`, `AthleteCvPdfService` y pruebas unitarias correspondientes.
  - `talentus-scout-migrations`: Sin cambios DDL (catálogo multideporte ya desplegado en `TS-94`).
- **Dependencias:** `TS-94` (completada), `TS-95` (completada), `TS-96` (completada), `TS-97` (completada).

---

## 3. Producción del Video Hero Multideporte y Activos Web

### 3.1. Guion y Montaje (Loop 12 segundos, sin audio, 6 disciplinas × 2s)
1. **00:00 – 00:02 · Fútbol:** Golpeo raso de balón en césped nocturno bajo reflectores esmeralda/ámbar (cintura para abajo, cero rostros).
2. **00:02 – 00:04 · Futsal:** Pisada y control técnico en cancha techada azul-esmeralda con reflejos de arena (cintura para abajo, cero rostros).
3. **00:04 – 00:06 · Voleibol:** Remate y bloqueo en manos sobre la banda blanca de la red con polvo de magnesio en contraluz (solo manos/red/balón, cero rostros).
4. **00:06 – 00:08 · Básquetbol:** Liberación de tiro de balón de cuero hacia el aro iluminado contra techo oscuro de coliseo (solo mano/balón/aro, cero rostros).
5. **00:08 – 00:10 · Béisbol:** Impacto de bate oscuro sobre pelota blanca con costura roja sobre el plato bajo luces nocturnas (solo manos enguantadas/bate/pelota, cero rostros).
6. **00:10 – 00:12 · Waterpolo:** Lanzamiento de balón amarillo con explosión de gotas iluminadas en piscina nocturna (solo brazo/mano/balón/agua, cero rostros).

### 3.2. Pipeline Local de Generación y Transcodificación
- Generación de 6 escenas maestras fotorrealistas 16:9 sin rostros mediante `image-generator`.
- Composición de animación cinemática fluida (movimiento sutil Ken Burns + crossfades suaves de 0.35s + loop limpio al cuadro 1) con `ffmpeg` (`1280x720`, `30fps`, sin pista de audio `-an`):
  - `talentus-scout-fe/public/assets/videos/hero-multisport-loop.webm`: VP9 (`-c:v libvpx-vp9 -crf 32 -b:v 0 -pix_fmt yuv420p`), objetivo `<= 3.5 MB`.
  - `talentus-scout-fe/public/assets/videos/hero-multisport-loop.mp4`: H.264 High/Main (`-c:v libx264 -profile:v main -level 3.1 -crf 24 -pix_fmt yuv420p -movflags +faststart`), objetivo `<= 4.5 MB`.
  - `talentus-scout-fe/public/assets/videos/hero-multisport-poster.webp`: Composición multideporte limpia 1280x720 en WebP optimizado, objetivo `<= 180 KB` para LCP `< 1.8s` y fallback en `prefers-reduced-motion`.
- **Prompts de respaldo (Google Veo 2 / Runway Gen-3):** Documentados en el plan de pruebas/guía para facilitar un eventual reemplazo futuro por metraje real o generado en video nativo.

---

## 4. Backend: Spring Boot 3 (Java 21)

- **Directivas:** Mantener Lombok en entidades/DTOs, cero FQNs inline, preservar comentarios existentes no relacionados.
- **Archivos a modificar en `talentus-scout-be`:**
  1. `src/main/java/com/talentus/scout/service/mail/EmailService.java`:
     - Línea ~356 (`sendScoutClubRevocationNotification`): actualizar `(LOPNNA / FIFA)` a `(LOPNNA y normativas federativas deportivas internacionales aplicables)`.
     - Línea ~484 (`sendPaymentInvitationEmail`): actualizar `representación contractual de futbolistas` a `representación contractual de atletas en ninguna disciplina deportiva`.
  2. `src/main/java/com/talentus/scout/service/CertificationService.java`:
     - Línea ~132 (`getPublicCertificationByToken`): reemplazar fallback `"Fútbol Juvenil"` por el nombre de la disciplina del atleta (`athlete.getSport() != null ? athlete.getSport().getName() + " Juvenil" : "Deporte Juvenil"`).
  3. `src/main/java/com/talentus/scout/service/pdf/AthleteCvPdfService.java`:
     - Línea ~360: actualizar el título de pie de página legal desde `(FIFA GUARDIANS / NORMATIVA APLICABLE)` a `(SALVAGUARDA FEDERATIVA INTERNACIONAL Y NORMATIVA APLICABLE)` y asegurar que el párrafo cubra las disciplinas federadas.
  4. **Tests a actualizar/ampliar:**
     - `src/test/java/com/talentus/scout/service/mail/EmailServiceTest.java`
     - `src/test/java/com/talentus/scout/service/CertificationServiceTest.java`
     - `src/test/java/com/talentus/scout/service/pdf/AthleteCvPdfServiceTest.java`

---

## 5. Frontend: Angular 21+ (Standalone & SSR)

### 5.1. Plan de Diseño Visual (`fe-desing.md` / `frontend-design` — Revisión en 2 Pasos)
- **Paleta canónica de Talentus Scout (6 tokens deliberados):**
  - `#0A0F1D` (Obsidian Pitch — fondo base)
  - `#0E1527` (Arena Surface — superficies Bento)
  - `#10B981` (Signal Emerald — acción primaria y verificado)
  - `#38BDF8` (Pool Cyan — acento secundario atlético / deportes acuáticos y pista)
  - `#F59E0B` (Floodlight Amber — acento de jerarquía / scouts y logros)
  - `#F8FAFC` / `#94A3B8` (Chalk White / Slate — jerarquía tipográfica)
- **Tipografía:** `Outfit` (display/titulares con peso 700–800 y tracking cerrado) + `Inter` (cuerpo legible `< 72ch`, sentence case en etiquetas y pills, evitando abuso de ALL-CAPS decorativo).
- **Layout y diferenciación deliberada (Paso 2 — Autocrítica):**
  - *Revisión contra clichés de IA:* En lugar de colocar una tira decorativa de 6 badges estáticos con emojis genéricos o tarjetas SaaS idénticas, la **banda interactiva de las 6 disciplinas** cumple una función real de producto: al seleccionar cualquiera de las 6 disciplinas (**Fútbol, Futsal, Voleibol, Básquetbol, Béisbol, Waterpolo**), se actualiza en tiempo real la **tarjeta demo de Cédula Deportiva Bento** mostrando datos reales del dominio de ese deporte (posición canónica, lateralidad/perfil hábil específico de esa disciplina, club formativo y métricas clave), demostrando la especialización multideporte de Talentus Scout sin texto de relleno.
  - Se conservan las reglas estrictas de contención (`min-width: 0`, `flex-wrap`, cero desbordamiento en móvil `360px` y desktop) y `prefers-reduced-motion` apuntando al nuevo `hero-multisport-poster.webp`.
  - Todos los componentes mantienen plantillas separadas `.component.html` referenciadas por `templateUrl`.

### 5.2. Archivos Frontend a Modificar (`talentus-scout-fe`)
1. **Homepage (`src/app/features/landing/`):**
   - `landing.component.ts`: agregar modelo tipado `SportShowcaseItem` y signal `selectedSportCode` con las 6 disciplinas (`FOOTBALL`, `FUTSAL`, `VOLLEYBALL`, `BASKETBALL`, `BASEBALL`, `WATERPOLO`), sus etiquetas, ejemplos realistas de atleta, club, posición, perfil hábil y métricas para la tarjeta demo Bento; método `selectSport(code)`.
   - `landing.component.html`:
     - Actualizar `<video>` a `assets/videos/hero-multisport-poster.webp`, `assets/videos/hero-multisport-loop.webm` y `assets/videos/hero-multisport-loop.mp4`.
     - Renovar titular (`El Radar Oficial del Talento Deportivo Juvenil`), motto (`Tu disciplina en la cancha, pista o piscina, visible para los mejores scouts.`), descripción multideporte (sin usar la sigla `LOPNNA` en texto visible de la landing) y banda interactiva de las 6 disciplinas (`role="tablist"` accesible por teclado).
     - Actualizar tarjeta demo Bento (Card 1) vinculada a `activeSportShowcase()` mostrando la disciplina seleccionada, métricas específicas y selector/pills limpios sin emojis genéricos; actualizar copy de Streaming HLS (Latam, no solo Venezuela) y descripción de Cédula Deportiva ("perfil hábil" en lugar de solo "pierna hábil").
   - `landing.component.css`: estilos para la banda interactiva de las 6 disciplinas, transiciones suaves solo al click/interacción del usuario, contención responsive en móvil y actualización del fallback `prefers-reduced-motion` a `/assets/videos/hero-multisport-poster.webp`.
   - `landing.component.spec.ts`: actualizar aserciones para `hero-multisport-*`, verificar las 6 disciplinas y el cambio interactivo de la tarjeta demo Bento, y mantener la validación de ausencia de `LOPNNA` en texto visible de la landing.
2. **SEO, Rutas, Footer y Branding Global:**
   - `src/index.html`: `<title>` y `<meta name="description">` multideporte.
   - `src/app/app.routes.ts`: título de ruta `''` (`Talentus Scout — Radar Oficial del Talento Deportivo Juvenil`).
   - `src/app/app.component.html`: footer copy multideporte y texto legal `LOPNNA Art. 65 · Normativas Federativas de Menores`.
   - `src/app/shared/components/brand-logo/brand-logo.component.ts`: `altText` multideporte.
   - `src/app/shared/components/admin-header/admin-header.component.ts`: `badgeText` por defecto `'SALVAGUARDA LOPNNA Y FEDERATIVA'`.
3. **Formularios, Certificaciones, Registro de Atletas/Scouts y Panel Admin:**
   - `src/app/features/auth/register-athlete/register-athlete.component.html`: "Regístrate como Atleta", "atletas menores de edad", "cualidades deportivas", "¿Eres representante de un atleta menor de 18 años?".
   - `src/app/features/auth/register-scout/register-scout.component.html` y `.ts`: badge `PROTECCIÓN LOPNNA Y FEDERATIVA`, salvaguarda bajo federaciones internacionales (FIFA, FIBA, FIVB, WBSC, World Aquatics), placeholder `Ej. Academia Deportiva San Cristóbal`, actualizar rol `'Agente FIFA'` a `'Agente Deportivo / Intermediario Oficial'` (o añadir soporte generalizado manteniendo claridad).
   - `src/app/features/auth/complete-profile/complete-profile.component.html`: placeholder `Ej: Director de Captación Juvenil / Agente Deportivo`.
   - `src/app/features/auth/scout-pending-audit/scout-pending-audit.component.html`: actualizar referencias `LOPNNA / FIFA` a salvaguarda `LOPNNA Art. 65` y federaciones internacionales aplicables.
   - `src/app/features/certification/request-certification-modal.component.html`: placeholders multideporte (`certificador@clinica.com / federacion@deporte.org`, `Ej. Policlínica Metropolitana / Asociación Deportiva Regional`).
   - `src/app/features/admin/clubs/admin-clubs.component.html`: `Verificados Oficiales` / `Ej. FVF-2045, FIBA-VE-09, FVB-102`.
   - `src/app/features/admin/legal-verification/admin-legal-verification.component.html`: `badgeText="SALVAGUARDA LOPNNA Y FEDERATIVA"`.
   - `src/app/features/admin/scouts/admin-scouts.component.html`: `Salvaguarda Federativa & LOPNNA`.
   - `src/app/features/dashboard/tutor-dashboard.component.html` y `register-athlete-modal/register-athlete-modal.component.html`: `LOPNNA Art. 65 / Normativa Federativa`.
4. **Modales y Textos Legales (LOPNNA Art. 65 + Federaciones Multideporte):**
   - `src/app/features/auth/register-athlete/athlete-terms-modal/athlete-terms-modal.component.html`: Sección 5 -> `5. Normativas Federativas Internacionales y Protección Deportiva` cubriendo FIFA/FVF, FIBA, FIVB, WBSC, World Aquatics y asociaciones deportivas oficiales (cláusula de vitrina/directorio sin intermediación).
   - `src/app/features/auth/register-scout/scout-terms-modal/scout-terms-modal.component.html`: Pilar 1 -> `Protección Integral del Menor y Protocolos Federativos de Salvaguarda` (LOPNNA Art. 65, FIFA Guardians y estándares de salvaguarda de FIBA, FIVB, WBSC, World Aquatics y federaciones deportivas nacionales/internacionales).
   - `src/app/features/auth/register-tutor/register-tutor.component.html`: reforzar cobertura explícita multideporte y federativa manteniendo el consentimiento de patria potestad (LOPNNA Art. 65 / legislación aplicable).
   - `src/app/features/auth/tutor-activation/tutor-activation.component.html`: reforzar alcance multideporte y federativo en el texto de consentimiento LOPNNA Art. 65.
5. **Limpieza de Assets Obsoletos:**
   - Eliminar `hero-soccer-loop.webm`, `hero-soccer-loop.mp4` y `hero-soccer-poster.webp` una vez sustituidos por `hero-multisport-*` y verificada la ausencia total de referencias.

---

## 6. Pruebas y Verificación

- **Backend:**
  - `./mvnw test` (incluyendo `EmailServiceTest`, `CertificationServiceTest`, `AthleteCvPdfServiceTest`).
- **Frontend:**
  - `npm test` (incluyendo `landing.component.spec.ts`, `app.component.spec.ts` y specs afectados).
  - `npm run build` (validación SSR + producción sin errores).
- **Verificación de Assets:**
  - `ffprobe` / `ls -lh` confirmando resoluciones `1280x720`, codecs `vp9` y `h264`, `+faststart`, ausencia de audio y pesos bajo límite (`<= 3.5 MB` WebM, `<= 4.5 MB` MP4, `<= 180 KB` WebP).

---

## 7. Checklist Paso a Paso (Para trello_implementer)

- [x] 1. Crear ramas `feature/TS-98-reposicionamiento-multideporte-homepage-video-legal` desde `main` en `talentus-scout-fe` y `talentus-scout-be`.
- [x] 2. Generar las 6 escenas maestras fotorrealistas sin rostros (Fútbol, Futsal, Voleibol, Básquetbol, Béisbol, Waterpolo) y ensamblar con `ffmpeg` los assets `hero-multisport-loop.webm`, `hero-multisport-loop.mp4` y `hero-multisport-poster.webp` en `talentus-scout-fe/public/assets/videos/`.
- [x] 3. Remover los assets legacy `hero-soccer-loop.*` y `hero-soccer-poster.webp` y validar pesos/codecs con `ffprobe`.
- [x] 4. Renovar `LandingComponent` (`landing.component.ts`, `.html`, `.css`, `.spec.ts`) con el video multideporte, copy de las 6 disciplinas, banda interactiva y tarjeta demo Bento multideporte.
- [x] 5. Actualizar SEO, rutas, footer, branding global, placeholders de formularios y badges administrativos en `talentus-scout-fe`.
- [x] 6. Actualizar términos legales multideporte y federativos en `AthleteTermsModalComponent`, `ScoutTermsModalComponent`, `RegisterTutorComponent`, `TutorActivationComponent` y pantallas de registro/dashboard.
- [x] 7. Actualizar textos en Backend (`EmailService.java`, `CertificationService.java`, `AthleteCvPdfService.java`) y sus pruebas unitarias en `talentus-scout-be`.
- [x] 8. Ejecutar suites completas de compilación y pruebas (`./mvnw test`, `npm test`, `npm run build`).
- [x] 9. Redactar plan de pruebas en `test/TS-98-test-plan-reposicionamiento-multideporte-homepage-video-legal.md` y marcar checkboxes en este plan.
- [x] 10. Hacer commit, push y abrir Pull Requests hacia `main` en `talentus-scout-fe` y `talentus-scout-be`; commitear/pushear `plans/` y `test/` en `main` del orquestador; mover `TS-98` a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] El homepage reproduce `hero-multisport-loop.webm` / `.mp4` + `hero-multisport-poster.webp` con pesos optimizados (`<= 3.5 MB` WebM, `<= 4.5 MB` MP4, `<= 180 KB` WebP) y soporte `prefers-reduced-motion`.
- [x] Copy de Landing, SEO, navegación, footer, placeholders de formularios y correos transaccionales refleja las 6 disciplinas sin referencias residuales exclusivas a fútbol.
- [x] Términos legales de tutores, atletas mayores de edad y scouts reflejan el alcance multideporte y normativas federativas aplicables junto a LOPNNA Art. 65.
- [x] Tests unitarios FE/BE (`landing.component.spec.ts`, `app.component.spec.ts`, `EmailServiceTest`, `CertificationServiceTest`, `AthleteCvPdfServiceTest`) y build SSR de producción en verde.
