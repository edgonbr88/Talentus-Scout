# Plan de Implementación: [TS-89] Descarga de Videos MP4 de Jugadores para Admins y Scouts Acreditados

**ID Tarea:** TS-89  
**Tarjeta Trello:** https://trello.com/c/dg1fzgGa  
**Fecha:** 2026-12-09  
**Estado del Plan:** LISTO PARA IMPLEMENTACIÓN  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación
- **Problema que resuelve:** Los Scouts acreditados y los Administradores necesitan descargar los videos de jugadas destacadas (highlights) de los atletas en formato MP4 para evaluarlos offline, compartirlos internamente con cuerpos técnicos/directores deportivos o integrarlos en reportes de seguimiento.
- **Impacto:** Aumenta el valor operativo para scouts/clubes y fortalece el loop de retención de las familias al reflejar cada descarga en el Radar de Actividad del representante.
- **Restricciones legales (LOPNNA Art. 65 / FIFA):**
  - Estrictamente restringido a usuarios `ADMIN` o `SCOUT` con acreditación `APPROVED` y cuenta `ACTIVE`. Prohibido para usuarios anónimos, tutores, atletas y scouts `PENDING` o `REJECTED`.
  - Toda descarga exitosa queda auditada en `scout_activity_logs` (`activity_type = 'VIDEO_DOWNLOAD'`, `scout_id`, `athlete_id`, `video_id`) y visible en el Radar de Actividad del tutor.
  - Aplica exclusivamente a videos alojados en la plataforma (`athlete_videos` en estado `READY`).

---

## 2. Alcance Técnico y Arquitectura
- **Repositorios afectados:** `talentus-scout-be` (rama `feature/TS-89-descarga-videos-mp4`) y `talentus-scout-fe` (rama `feature/TS-89-descarga-videos-mp4`).
- **Repositorios NO afectados:** `talentus-scout-migrations` (la tabla `scout_activity_logs` ya soporta `video_id` y `activity_type VARCHAR(50)`).
- **Dependencias:** `TS-07`, `TS-09`, `TS-13`, `TS-14`, `TS-46`.

---

## 3. Modelo de Datos y Migraciones (PostgreSQL / Neon)
- **Sin migraciones DDL requeridas.** `scout_activity_logs` ya incluye `scout_id`, `athlete_id`, `video_id` y `activity_type VARCHAR(50)`, admitiendo el nuevo valor `'VIDEO_DOWNLOAD'`.

---

## 4. Backend: Spring Boot 3 (Java 21)
- **Directiva Lombok:** Usar `@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder` en todos los DTOs/modelos nuevos.
- **Contrato `VideoStreamProvider`:**
  - Nuevo modelo `com.talentus.scout.service.video.model.VideoDownloadResolution` (`@Getter`, `@Builder`): `status` (`READY` | `PROCESSING`), `downloadUrl`, `localFilePath`.
  - Extender `VideoStreamProvider` con `VideoDownloadResolution resolveDownload(AthleteVideo video)`.
  - **`CloudflareStreamProvider`:** Invocar `POST https://api.cloudflare.com/client/v4/accounts/{accountId}/stream/{uid}/downloads` (y/o leer `result.default.status` y `result.default.url`). Si `status == "ready"`, retornar `READY` con `downloadUrl`; si `inprogress`, retornar `PROCESSING`.
  - **`MockLocalVideoStreamProvider`:** Resolver el archivo local en `uploads/videos/` a partir de `video.getPlaybackUrl()` o prefijo `video.getId() + "_"`.
- **Servicio `VideoService`:**
  - Nuevo método `prepareVideoDownload(UUID videoId, String currentUserEmail)`:
    - Valida existencia del video (`404 ResourceNotFoundException`) y que `video.getStatus() == VideoStatus.READY` (`409 Conflict` / `IllegalStateException` si no está listo).
    - Valida rol `ADMIN` o `SCOUT` con `ScoutProfile.verificationStatus == APPROVED` (`403 AccessDeniedException`).
    - Invoca `videoStreamProvider.resolveDownload(video)`.
    - Construye nombre de archivo sanitizado `<slug-atleta>-<titulo-sanitizado>.mp4`.
    - Si está `READY`, registra auditoría `VIDEO_DOWNLOAD` en `scout_activity_logs` vía `ScoutContactService.recordVideoDownload(currentUserEmail, video)`.
- **Controlador `VideoController`:**
  - `GET /api/v1/videos/{videoId}/download` con `@PreAuthorize("hasAnyRole('ADMIN', 'SCOUT') and @scoutSecurity.isVerifiedScout(authentication)")`.
  - Si `PROCESSING`: retorna `202 Accepted` con `VideoDownloadResponse` (`status = "PROCESSING"`, `message`, `filename`).
  - Si `READY` con archivo local (`mock`): retorna `200 OK` con `Content-Type: video/mp4`, `Content-Disposition: attachment; filename="..."` y `FileSystemResource`.
  - Si `READY` con URL externa (`cloudflare`): retorna `200 OK` con `VideoDownloadResponse` (`status = "READY"`, `downloadUrl`, `filename`).
- **Auditoría y Radar (`ScoutContactService` y `ScoutInteractionItem`):**
  - Nuevo método `recordVideoDownload(String userEmail, AthleteVideo video)`.
  - Añadir `videoTitle` opcional a `ScoutInteractionItem`.
  - En `getTutorRadarMetrics`: si el actor tiene rol `ADMIN`, etiquetar `scoutClub = "Equipo Talentus Scout"` y `scoutRole = "Administrador"` para no confundir al tutor con un club externo.
- **Directorio de Scouts (`ScoutDirectoryAthleteItem` y `ScoutDirectoryService`):**
  - Añadir `UUID featuredVideoId` a `ScoutDirectoryAthleteItem` y poblarlo con `primaryVideo.getId()`.

---

## 5. Frontend: Angular 18+ (Standalone & SSR)
- **Separación de plantillas:** Mantener archivos `.component.ts` y `.component.html` separados (`templateUrl`).
- **Servicio `VideoUploadService`:**
  - Nuevo método `downloadVideo(videoId: string, fallbackFilename?: string): Observable<VideoDownloadResult>` que realiza `GET /api/v1/videos/${videoId}/download` con `observe: 'response'` y `responseType: 'blob'`, manejando:
    - `202 Accepted`: retorna `{ status: 'PROCESSING', message }`.
    - `200 OK` (`application/json`): parsea `{ downloadUrl, filename }` y dispara descarga directa.
    - `200 OK` (`video/mp4` / blob): extrae `filename` de `Content-Disposition` (o usa fallback) y dispara descarga del Blob.
- **Modelo `ScoutDirectoryAthleteItem`:** Añadir `featuredVideoId?: string;`.
- **Perfil del Atleta (`BentoProfileComponent`):**
  - Mostrar botón **"Descargar video (MP4)"** en la barra del reproductor de video activo únicamente cuando `canDownloadVideo()` es `true` (`ADMIN` o `SCOUT` con `scoutVerificationStatus === 'APPROVED'`).
  - Estados de UI: cargando (`Preparando descarga...`), aviso de procesamiento (`El video se está preparando para descarga, intenta de nuevo en unos segundos`) y error.
- **Directorio de Scouts (`ScoutDirectoryComponent`):**
  - Añadir botón **"Descargar video (MP4)"** en el pie del modal `activeVideoModal` usando `featuredVideoId`, visible para `ADMIN` y `SCOUT` aprobados, con feedback de carga/procesamiento/error.
- **Radar de Actividad (`TutorDashboardComponent`):**
  - Actualizar el feed de `recentInteractions` para mostrar `"Descargó el video de"` (y el título del video si está presente) cuando `item.activityType === 'VIDEO_DOWNLOAD'`.

---

## 6. Pruebas y Verificación
- **Backend (`./mvnw test`):**
  - Pruebas unitarias en `VideoServiceTest` / `VideoDownloadTest`: descarga autorizada para `ADMIN` y `SCOUT APPROVED`, rechazo `403` para `SCOUT PENDING`/`REJECTED` y `TUTOR`, manejo de `404`/`409`, manejo de `PROCESSING` (`202`), registro en `scout_activity_logs` con `VIDEO_DOWNLOAD`.
  - Pruebas en `ScoutContactServiceTest` / `ScoutDirectoryServiceTest` para `VIDEO_DOWNLOAD` en radar y `featuredVideoId`.
- **Frontend (`npm test` / `ng build`):**
  - Compilación limpia (`npm run build`) y tests unitarios verdes.

---

## 7. Checklist Paso a Paso (Para trello_implementer)
- [ ] Paso 1: Crear rama `feature/TS-89-descarga-videos-mp4` en `talentus-scout-be`.
- [ ] Paso 2: Implementar `VideoDownloadResolution`, `VideoDownloadResponse`, `resolveDownload` en `VideoStreamProvider`, `CloudflareStreamProvider` y `MockLocalVideoStreamProvider`.
- [ ] Paso 3: Implementar `prepareVideoDownload` en `VideoService`, endpoint `GET /api/v1/videos/{videoId}/download` en `VideoController`, `recordVideoDownload` en `ScoutContactService` y `featuredVideoId` en `ScoutDirectoryService`.
- [ ] Paso 4: Escribir y ejecutar pruebas unitarias/integración en `talentus-scout-be` (`./mvnw test`).
- [ ] Paso 5: Crear rama `feature/TS-89-descarga-videos-mp4` en `talentus-scout-fe`.
- [ ] Paso 6: Implementar `downloadVideo` en `VideoUploadService`, actualizar `ScoutDirectoryAthleteItem`, `BentoProfileComponent`, `ScoutDirectoryComponent` y `TutorDashboardComponent`.
- [ ] Paso 7: Validar compilación y pruebas en `talentus-scout-fe` (`npm run build` y `npm test`).
- [ ] Paso 8: Crear PRs en `talentus-scout-be` y `talentus-scout-fe` hacia `main`.
- [ ] Paso 9: Generar `test/TS-89-test-plan-descarga-videos-mp4.md`, hacer commit/push directo a `main` en el orquestador y mover TS-89 a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)
- [ ] `ADMIN` y `SCOUT APPROVED` ven el botón y descargan MP4 en `/atleta/:slug` y `/scout/directory`.
- [ ] Anónimos, tutores, atletas y scouts `PENDING`/`REJECTED` no ven el botón y reciben `401`/`403` en backend.
- [ ] Funciona en `mock` local y `cloudflare` (incluyendo `202 Accepted` cuando está en procesamiento).
- [ ] Cada descarga exitosa se registra en `scout_activity_logs` (`VIDEO_DOWNLOAD`) y aparece en el Radar del tutor.
- [ ] `./mvnw test`, `npm run build` y `npm test` en verde.
