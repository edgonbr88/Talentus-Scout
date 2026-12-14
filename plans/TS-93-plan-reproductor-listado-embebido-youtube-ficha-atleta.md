# Plan de Implementación: [TS-93] Reproductor y listado embebido de videos de YouTube en la ficha del atleta sin salir del aplicativo

**ID Tarea:** TS-93  
**Tarjeta Trello:** https://trello.com/c/E7g2C1cV  
**Sprint Asignado:** Post-MVP — Experiencia de Scouting Audiovisual, Retención y Privacidad LOPNNA  
**Fecha:** 2026-12-14  
**Estado del Plan:** IMPLEMENTADO Y VERIFICADO  
**Agente Revisor/Planificador:** `trello_planner`  

---

## 1. Identificación

* **ID:** `TS-93`
* **Título:** `[TS-93] Reproductor y listado embebido de videos de YouTube en la ficha del atleta sin salir del aplicativo`
* **Enlace Trello:** [https://trello.com/c/E7g2C1cV](https://trello.com/c/E7g2C1cV)
* **Repositorios Afectados:**
  * Backend: `edgonbr88/talentus-scout-be` (`talentus-scout-be/`, rama `feature/TS-93-reproductor-listado-embebido-youtube`)
  * Frontend: `edgonbr88/talentus-scout-fe` (`talentus-scout-fe/`, rama `feature/TS-93-reproductor-listado-embebido-youtube`)

---

## 2. Resumen y Contexto de Negocio

* **Justificación y Valor de Producto:**
  * Numerosas familias y atletas juveniles centralizan partidos completos y compilados de temporada en enlaces de YouTube (video individual, playlist o canal completo) registrados en `TS-86`.
  * Hasta ahora, pulsar el tile de YouTube abría una nueva pestaña hacia `youtube.com`, expulsando al reclutador del flujo de evaluación en Talentus Scout e impidiendo registrar dicho interés audiovisual en el Radar de Scouts.
  * Con `TS-93`, todo enlace de YouTube (sea un clip único, playlist o canal) se lista y reproduce **100% dentro de Talentus Scout** en un visor modal dedicado y alimenta el Radar de Interacciones del tutor/atleta.
* **Protección Legal del Menor (LOPNNA Art. 65 y Normativa FIFA):**
  * **Aislamiento estricto de audiencia:** Ni `socialLinks` ni el endpoint de medios de YouTube se exponen jamás en SSR, a visitantes anónimos, a otros tutores/atletas no titulares ni a scouts pendientes o rechazados (`401` / `403`).
  * **Roles autorizados:** Exclusivamente `SCOUT` acreditado (`APPROVED` + `ACTIVE`), `ADMIN` y el **propietario autenticado de la ficha** (`TUTOR` representante legal o `ATHLETE` mayor de edad titular) en modo vista previa.
  * **Privacidad reforzada y anti-XSS:** La reproducción embebida utiliza exclusivamente `https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1` validando `videoId` contra `^[A-Za-z0-9_-]{11}$`, sin ningún botón o enlace que redirija fuera de Talentus Scout (incluso si el video tiene `embeddable = false`).
  * **Integridad del Radar:** Solo los `SCOUT` aprobados registran eventos `YOUTUBE_VIDEO_PLAY` (con ventana anti-ruido de 5 minutos por par `(scout, atleta)`), evitando inflar métricas cuando el propietario o un administrador previsualiza la ficha.

---

## 3. Arquitectura y Modelo de Datos

* **Impacto DDL / Migraciones (`dbmate` / PostgreSQL / Neon):** **Ninguno.**
  * Reutiliza `athletes.youtube_url` (`VARCHAR(500)`, creada en `TS-86`).
  * Reutiliza `scout_activity_logs` (`activity_type VARCHAR(50)` almacena `'YOUTUBE_VIDEO_PLAY'` con `video_id = NULL`).
  * Se respeta estrictamente la prohibición de ejecutar migraciones contra Neon DB.
* **Configuración de Propiedades (`application.yml` y `application-prod.yml`):**
  ```yaml
  talentus:
    youtube:
      api-key: ${YOUTUBE_API_KEY:}
      api-base-url: ${YOUTUBE_API_BASE_URL:https://www.googleapis.com/youtube/v3}
      oembed-url: ${YOUTUBE_OEMBED_URL:https://www.youtube.com/oembed}
      feed-base-url: ${YOUTUBE_FEED_BASE_URL:https://www.youtube.com/feeds/videos.xml}
      cache-ttl-minutes: ${YOUTUBE_CACHE_TTL_MINUTES:30}
      max-results: ${YOUTUBE_MAX_RESULTS:20}
  ```

---

## 4. Especificación Backend (Spring Boot 3/4 / Java 21 / Project Lombok)

Todas las clases de modelo y DTO utilizan obligatoriamente anotaciones de Project Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`).

### 4.1. Nuevas Clases a Crear en `talentus-scout-be`

1. **`src/main/java/com/talentus/scout/domain/enums/YouTubeSourceMode.java`**
   * Enum: `SINGLE_VIDEO`, `PLAYLIST`, `CHANNEL`.
2. **`src/main/java/com/talentus/scout/web/dto/youtube/YouTubeVideoItemDto.java`** (Lombok `@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder`)
   * `String videoId` (validado contra `^[A-Za-z0-9_-]{11}$`)
   * `String title`
   * `String thumbnailUrl`
   * `Instant publishedAt`
   * `Integer durationSeconds`
   * `@Builder.Default boolean embeddable = true`
3. **`src/main/java/com/talentus/scout/web/dto/youtube/YouTubeMediaResponse.java`** (Lombok `@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder`)
   * `YouTubeSourceMode mode`
   * `String sourceTitle`
   * `@Builder.Default List<YouTubeVideoItemDto> videos = List.of()`
   * `String nextPageToken`
   * `boolean hasMore`
4. **`src/main/java/com/talentus/scout/exception/YouTubeIntegrationException.java`**
   * Excepción tipada con `HttpStatus status` (`502 Bad Gateway` / `503 Service Unavailable`) y `String errorCode`, manejada en `GlobalExceptionHandler` devolviendo `ProblemDetail` (RFC 7807) con `title`, `detail`, `errorCode`, `message` y `timestamp`.
5. **`src/main/java/com/talentus/scout/service/youtube/YouTubeUrlParser.java`**
   * Parsea y clasifica de forma determinística cualquier URL HTTPS oficial (`youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`):
     * Prioridad `PLAYLIST` cuando es `/playlist?list={id}` o `/watch?v={vid}&list={listId}`.
     * `SINGLE_VIDEO` para `/watch?v={id}`, `youtu.be/{id}`, `/shorts/{id}`, `/live/{id}`, `/embed/{id}` validando `^[A-Za-z0-9_-]{11}$`.
     * `CHANNEL` para `/@handle`, `/channel/UC...`, `/c/{custom}`, `/user/{username}` (soportando sufijos como `/videos`, `/featured`, `/shorts`, `/streams`).
6. **`src/main/java/com/talentus/scout/service/youtube/YouTubeMediaService.java`**
   * Caché concurrente en memoria con TTL configurable (`30 min` por defecto, límite acotado de entradas con limpieza de expirados) indexada por `(normalizedYoutubeUrl, pageToken)`.
   * **Estrategia Híbrida Resiliente (acordada con PO):**
     * **Con `YOUTUBE_API_KEY` configurada:**
       * `SINGLE_VIDEO`: `GET /videos?part=snippet,contentDetails,status&id={videoId}` → extrae `title`, miniatura óptima (`maxres`/`high`/`medium`), `publishedAt`, `durationSeconds` (parseo ISO-8601 `PT#H#M#S`) y `status.embeddable`.
       * `PLAYLIST`: `GET /playlistItems?part=snippet,contentDetails&playlistId={listId}&maxResults=20&pageToken={token}` + `GET /videos?part=snippet,contentDetails,status&id={csvIds}` para enriquecer duración exacta y `status.embeddable` filtrando videos privados/eliminados.
       * `CHANNEL`: resuelve `uploads` playlist ID vía `GET /channels?part=snippet,contentDetails&...` (`id=UC...`, `forHandle=@handle` o `forUsername=...`, con fallback `search?type=channel` para `/c/{custom}`) y delega en la consulta paginada de `playlistItems` + `videos`.
     * **Sin `YOUTUBE_API_KEY` configurada (fallback local / pre-secret):**
       * `SINGLE_VIDEO`: consulta `oEmbed` público (`https://www.youtube.com/oembed`) para título y miniatura (o fallback seguro con `videoId` validado y `https://i.ytimg.com/vi/{id}/hqdefault.jpg`), `embeddable = true`.
       * `PLAYLIST` o `CHANNEL` con `UC...` ID directo: consulta feed Atom público (`https://www.youtube.com/feeds/videos.xml?playlist_id=...` o `?channel_id=...`) con parser XML endurecido contra XXE (`disallow-doctype-decl`), devolviendo hasta 15 videos recientes.
       * `CHANNEL` por `@handle` / `/c/` / `/user/` sin API key: lanza `YouTubeIntegrationException` (`503 Service Unavailable`, `errorCode = "YOUTUBE_API_KEY_REQUIRED"`) con mensaje claro para el usuario.
   * Validación estricta de `pageToken` (`^[A-Za-z0-9_-]{1,120}$`) para impedir inyección de parámetros hacia la API externa.

### 4.2. Clases Existentes a Modificar en `talentus-scout-be`

1. **`PublicAthleteResponse.java` y `AthleteService.java`:**
   * Agregar `Boolean ownerPreview` en `PublicAthleteResponse` (`true` únicamente cuando el usuario autenticado es el propietario de la ficha — `athlete.getTutor().getEmail().equalsIgnoreCase(authentication.getName())` y no es `ADMIN`/`SCOUT`).
   * Actualizar `buildPublicSocialLinksIfAuthorized(Athlete athlete, Authentication authentication)` en `AthleteService` para autorizar a `scoutSecurity.isApprovedScoutOrAdmin(authentication) || isAthleteOwner(athlete, authentication)`, manteniendo `null` para anónimos, SSR, scouts pendientes/rechazados y cualquier otro tutor/atleta ajeno.
2. **`AthleteSecurity.java`:**
   * Agregar método `canAccessYouTubeMedia(UUID athleteId, Authentication authentication)` que retorna `true` únicamente si `scoutSecurity.isApprovedScoutOrAdmin(authentication) || isOwner(athleteId, authentication)` (inyectando `ScoutSecurity`).
3. **`AthleteController.java`:**
   * Nuevo endpoint `GET /api/v1/athletes/{id}/youtube-media`:
     * `@PreAuthorize("@athleteSecurity.canAccessYouTubeMedia(#id, authentication)")`
     * Parámetro opcional `@RequestParam(value = "pageToken", required = false) String pageToken`
     * Retorna `ResponseEntity<YouTubeMediaResponse>` (`200 OK`), o `404 Not Found` si el atleta no existe, está eliminado o no tiene `youtubeUrl`.
4. **`ScoutActivityLogRepository.java`, `ScoutContactService.java` y `ScoutDirectoryController.java`:**
   * En `ScoutActivityLogRepository`: agregar `boolean existsByScoutIdAndAthleteIdAndActivityTypeAndCreatedAtAfter(UUID scoutId, UUID athleteId, String activityType, Instant after)`.
   * En `ScoutContactService`: agregar `recordYouTubeVideoPlay(String scoutEmail, UUID athleteId)`:
     * Verifica que el actor tenga `UserRole.SCOUT` (nunca registra si es `ADMIN` o propietario) y que el atleta exista.
     * Aplica ventana anti-ruido de **5 minutos** por `(scoutId, athleteId, "YOUTUBE_VIDEO_PLAY")`: si no existe evento reciente, guarda `ScoutActivityLog.builder().scout(scoutUser).athlete(athlete).activityType("YOUTUBE_VIDEO_PLAY").build()`.
   * En `ScoutDirectoryController`: agregar `POST /api/v1/scouts/athletes/{athleteId}/youtube-play` con `@PreAuthorize("hasRole('SCOUT') and @scoutSecurity.isVerifiedScout(authentication)")` devolviendo `204 No Content`.
5. **`GlobalExceptionHandler.java`, `application.yml` y `application-prod.yml`:**
   * Manejador `@ExceptionHandler(YouTubeIntegrationException.class)` retornando `ResponseEntity<ProblemDetail>` (RFC 7807).
   * Propiedades `talentus.youtube.*` configuradas en ambos YAML.

---

## 5. Especificación Frontend (Angular 21.2 LTS — Standalone, SSR & `frontend-design`)

Se cumplen estrictamente las directrices de [fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md) / `frontend-design` y la separación obligatoria `.component.ts` + `.component.html` (`templateUrl`).

### 5.1. Modelos y Servicios HTTP

1. **`src/app/core/models/youtube-media.model.ts`:**
   * `export type YouTubeSourceMode = 'SINGLE_VIDEO' | 'PLAYLIST' | 'CHANNEL';`
   * `export interface YouTubeVideoItem { videoId: string; title: string; thumbnailUrl?: string | null; publishedAt?: string | null; durationSeconds?: number | null; embeddable: boolean; }`
   * `export interface YouTubeMediaResponse { mode: YouTubeSourceMode; sourceTitle?: string | null; videos: YouTubeVideoItem[]; nextPageToken?: string | null; hasMore: boolean; }`
2. **`src/app/core/models/athlete.model.ts`:**
   * Añadir `ownerPreview?: boolean;` en `PublicAthleteResponse`.
3. **`src/app/core/services/athlete.service.ts`:**
   * Añadir `getAthleteYouTubeMedia(athleteId: string, pageToken?: string | null): Observable<YouTubeMediaResponse>`.
4. **`src/app/core/services/scout-directory.service.ts`:**
   * Añadir `logYouTubeVideoPlay(athleteId: string): Observable<void>` → `POST /api/v1/scouts/athletes/${athleteId}/youtube-play`.

### 5.2. Nuevo Componente Modal: `YouTubeViewerModalComponent`

* **Archivos independientes (`src/app/shared/components/youtube-viewer-modal/`):**
  * `youtube-viewer-modal.component.ts` (`templateUrl: './youtube-viewer-modal.component.html'`, `styleUrls: ['./youtube-viewer-modal.component.css']`)
  * `youtube-viewer-modal.component.html`
  * `youtube-viewer-modal.component.css`
  * `youtube-viewer-modal.component.spec.ts`
* **Diseño Visual, Contención y UX (`frontend-design`):**
  * **Backdrop y Contención de Altura:** `position: fixed; inset: 0; overflow: hidden; overscroll-behavior: contain;`, tarjeta con `display: flex; flex-direction: column; max-height: calc(100dvh - 2rem); overflow: hidden;`, header y footer fijos (`flex-shrink: 0`) y cuerpo con scroll interno (`flex: 1 1 auto; min-height: 0; overflow-y: auto;`), bloqueo SSR-safe de `document.body.style.overflow` y cierre con `Escape` o clic en backdrop.
  * **Seguridad Anti-XSS:** Validación estricta `private static readonly YT_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;` antes de construir `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1` con `DomSanitizer.bypassSecurityTrustResourceUrl`. Si un ID no cumple la regex, jamás se renderiza el `<iframe>`.
  * **Modos de Visualización:**
    * `SINGLE_VIDEO`: Sala de proyección limpia 16:9 con título, fecha y duración formateada.
    * `PLAYLIST` / `CHANNEL`: Grilla de 2 columnas en desktop (`minmax(0, 1.65fr) minmax(290px, 1fr)`) y apilada en móvil (`<= 900px`), con lista seleccionable de videos (miniatura 16:9, badge de duración, título e indicador `"Reproduciendo"`) y botón de ancho completo `"Cargar más videos"` al final de la cola cuando `hasMore === true`.
    * **Videos no embebibles (`embeddable === false`):** Panel informativo integrado en el marco 16:9 explicando que el autor del video desactivó la reproducción embebida en su configuración de YouTube, **sin ningún enlace ni redirección hacia `youtube.com`**.
  * **Telemetría Radar:** Emite `(videoPlayed)` hacia `BentoProfileComponent` (o invoca `logYouTubeVideoPlay` únicamente cuando el usuario actual es `ROLE === 'SCOUT'` aprobado, jamás cuando es `ADMIN` o propietario).

### 5.3. Actualización de `BentoProfileComponent` y `TutorDashboardComponent`

1. **`bento-profile.component.ts` / `.html` / `.css`:**
   * Actualizar `canViewSocialLinks` para permitir visualización en navegador (`isPlatformBrowser`) cuando `canViewTechnicalAnalyses()` (scout aprobado o admin) **o** `Boolean(this.athlete()?.ownerPreview)`.
   * Mostrar en la cabecera de la tarjeta `"Vista Previa Titular"` cuando `a.ownerPreview` sea `true`, o `"Acceso Scout Acreditado"` para scouts/admins.
   * Reemplazar el `<a class="social-link-tile tile-youtube" target="_blank">` por `<button type="button" class="social-link-tile tile-youtube tile-youtube-button" (click)="openYouTubeModal()">` con indicador `"Reproducir"` (`▶`) en lugar de `↗`, manteniendo cero desbordamiento y alineación idéntica al resto de tiles.
   * Integrar `<app-youtube-viewer-modal>` vinculado a `showYouTubeModal()`.
2. **`tutor-dashboard.component.html`:**
   * En el feed de **Radar de Interacciones de Scouts**, renderizar el evento `activityType === 'YOUTUBE_VIDEO_PLAY'` con ícono `▶️` y copy claro: `"Reprodujo videos de YouTube de <athleteName>"`.

---

## 6. Plan de Pruebas y Validación

* **Backend (`./mvnw test`):**
  1. `YouTubeUrlParserTest`: pruebas unitarias exhaustivas de todos los formatos (`watch?v=`, `youtu.be/`, `shorts/`, `live/`, `embed/`, `playlist?list=`, `watch?v=&list=`, `@handle`, `@handle/videos`, `/channel/UC...`, `/c/custom`, `/user/name`, URLs inválidas o dominios no permitidos).
  2. `YouTubeMediaServiceTest`: pruebas con llamadas HTTP mockeadas para YouTube Data API v3 (`SINGLE_VIDEO`, `PLAYLIST`, `CHANNEL` con `@handle`, paginación `nextPageToken`, `embeddable=false`, caché de 30 minutos verificando que una segunda llamada no golpee la red, fallbacks sin API key vía `oEmbed` y Atom RSS, y error `503 ProblemDetail` para `@handle` sin API key).
  3. `YouTubeAthleteControllerIntegrationTest` / `ScoutContactServiceTest`: pruebas de autorización RBAC y ownership (`401`/`403` para anónimo, otro tutor, otro atleta y scout `PENDING`/`REJECTED`; `200 OK` para scout `APPROVED`, `ADMIN`, `TUTOR` propietario y `ATHLETE` titular), exposición selectiva de `socialLinks` + `ownerPreview`, y registro `YOUTUBE_VIDEO_PLAY` con deduplicación de 5 minutos solo para `SCOUT` aprobado.
* **Frontend (`npm test` + `npm run build -- --configuration=production`):**
  1. `youtube-viewer-modal.component.spec.ts`: modo `SINGLE_VIDEO`, modo `CHANNEL`/`PLAYLIST` con cambio de video activo, paginación `"Cargar más videos"`, bloqueo de `embeddable: false` sin enlaces externos a `youtube.com`, rechazo anti-XSS de `videoId` malformado, cierre con `Escape` y restauración de scroll del `body`.
  2. `bento-profile.component.spec.ts`: apertura del modal al pulsar el botón de YouTube (verificando ausencia de `<a href="...youtube...">` externo), visibilidad para `ownerPreview: true` vs ocultamiento para anónimos/SSR/scouts pendientes/tutores ajenos, y disparo de telemetría `logYouTubeVideoPlay` solo para scout aprobado.

---

## 7. Checklist de Implementación Paso a Paso (Para el Agente Implementador)

- [x] **Paso 1:** Sincronizar ramas `feature/TS-93-reproductor-listado-embebido-youtube` desde `main` en `talentus-scout-be` y `talentus-scout-fe`.
- [x] **Paso 2 (Backend — Parser, DTOs y Excepciones):** Implementar `YouTubeSourceMode`, `YouTubeVideoItemDto`, `YouTubeMediaResponse`, `YouTubeIntegrationException` (+ handler `ProblemDetail` en `GlobalExceptionHandler`) y `YouTubeUrlParser`.
- [x] **Paso 3 (Backend — Servicio YouTube y Caché 30 min):** Implementar `YouTubeMediaService` con integración YouTube Data API v3 (`channels`, `playlistItems`, `videos`), caché TTL 30 min, paginación de 20 ítems, fallbacks resilientes (`oEmbed` / Atom RSS seguro) y configurar `talentus.youtube.*` en `application.yml` y `application-prod.yml`.
- [x] **Paso 4 (Backend — Seguridad, Ownership y Telemetría Radar):** Actualizar `AthleteSecurity.canAccessYouTubeMedia`, `AthleteService.getPublicAthleteBySlug` (`socialLinks` + `ownerPreview`), `AthleteController` (`GET /api/v1/athletes/{id}/youtube-media`), `ScoutContactService.recordYouTubeVideoPlay` (ventana anti-ruido 5 min) y `ScoutDirectoryController` (`POST /api/v1/scouts/athletes/{athleteId}/youtube-play`).
- [x] **Paso 5 (Backend — Pruebas Automatizadas):** Escribir y ejecutar tests unitarios y de integración en `talentus-scout-be` (`./mvnw test`).
- [x] **Paso 6 (Frontend — Modelos, Servicios y `YouTubeViewerModalComponent`):** Crear `youtube-media.model.ts`, métodos en `AthleteService` y `ScoutDirectoryService`, e implementar `YouTubeViewerModalComponent` (`.ts`, `.html`, `.css`) siguiendo `fe-desing.md` y validación estricta `youtube-nocookie.com/embed/{id}`.
- [x] **Paso 7 (Frontend — Integración en Bento Profile y Radar Tutor):** Actualizar `BentoProfileComponent` (botón in-app YouTube, soporte `ownerPreview`, modal embebido y telemetría de scout) y `TutorDashboardComponent` (evento `YOUTUBE_VIDEO_PLAY` en el Radar).
- [x] **Paso 8 (Frontend — Pruebas y Build SSR):** Escribir `youtube-viewer-modal.component.spec.ts`, ampliar `bento-profile.component.spec.ts`, y validar `npm test` (`247/247 SUCCESS`) y `npm run build -- --configuration=production`.
- [x] **Paso 9 (Documentación, PRs y Trello):** Generar `test/TS-93-test-plan-reproductor-listado-embebido-youtube-ficha-atleta.md`, marcar checkboxes de este plan, abrir Pull Requests hacia `main` en `talentus-scout-be` y `talentus-scout-fe`, hacer commit/push de `plans/` y `test/` en `main` del orquestador `Talentus-Scout`, y mover `TS-93` a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Enlaces de **video único** (`watch?v=`, `youtu.be/`, `shorts/`, `live/`, `embed/`) abren el modal y reproducen vía `youtube-nocookie.com` sin salir de Talentus Scout.
- [x] Enlaces de **playlist** o **canal** (`@handle`, `/channel/UC...`, `/c/...`, `/user/...`) listan hasta 20 videos recientes con caché de 30 min, paginación `"Cargar más videos"` y reproducción embebida al seleccionar cualquier clip.
- [x] Cero enlaces o redirecciones hacia `youtube.com` en el tile de YouTube y dentro del modal (incluyendo aviso in-app cuando `embeddable === false`).
- [x] Cumplimiento LOPNNA Art. 65: anónimos, SSR, scouts pendientes/rechazados y tutores/atletas no propietarios no reciben `socialLinks` ni acceso a `GET /api/v1/athletes/{id}/youtube-media` (`401`/`403`); `APPROVED SCOUT`, `ADMIN` y el propietario autenticado sí acceden.
- [x] Reproducción por `SCOUT` aprobado registra `YOUTUBE_VIDEO_PLAY` (con deduplicación de 5 min) visible en el Radar de Scouts del tutor, sin registrar eventos cuando previsualiza el propietario o un `ADMIN`.
- [x] Validación anti-XSS estricta (`^[A-Za-z0-9_-]{11}$` sobre `https://www.youtube-nocookie.com/embed/`) y separación 100% `.component.ts` / `.component.html`.
- [x] `./mvnw test`, `npm test` y `npm run build -- --configuration=production` 100% en verde, plan de pruebas en `test/`, PRs abiertos en ambos submódulos y tarjeta en `in testing`.
