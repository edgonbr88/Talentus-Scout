# Plan de Pruebas: [TS-89] Descarga de Videos MP4 de Jugadores para Admins y Scouts Acreditados

**ID Tarea:** TS-89  
**Tarjeta Trello:** https://trello.com/c/dg1fzgGa  
**Plan de Implementación:** [TS-89-plan-descarga-videos-mp4.md](file:///home/edgar/Talentus%20Scout/plans/TS-89-plan-descarga-videos-mp4.md)  
**Fecha:** 2026-12-09  

---

## 1. Alcance de las Pruebas
- **Backend (`talentus-scout-be`):**
  - `VideoStreamProvider.resolveDownload(AthleteVideo)` en `CloudflareStreamProvider` y `MockLocalVideoStreamProvider`.
  - `VideoService.prepareVideoDownload(UUID, String)` (autorización estricta `ADMIN` / `SCOUT APPROVED`, validación `READY`, nombre de archivo sanitizado `<slug>-<titulo>.mp4`, auditoría `VIDEO_DOWNLOAD`).
  - `VideoController` (`GET /api/v1/videos/{videoId}/download`).
  - `ScoutContactService.recordVideoDownload(...)` y `getTutorRadarMetrics(...)` (distinción de actor `ADMIN` como `"Equipo Talentus Scout"` y `videoTitle`).
  - `ScoutDirectoryAthleteItem` y `ScoutDirectoryService` (`featuredVideoId`).
- **Frontend (`talentus-scout-fe`):**
  - `VideoUploadService.downloadVideo(videoId, fallbackFilename)` (manejo de `200 video/mp4`, `200 application/json` Cloudflare y `202 Accepted`).
  - `BentoProfileComponent` (`/atleta/:slug`): botón **"Descargar video (MP4)"** visible solo para `ADMIN` / `SCOUT APPROVED`.
  - `ScoutDirectoryComponent` (`/scout/directory`): botón **"Descargar video (MP4)"** en el modal de video usando `featuredVideoId`.
  - `TutorDashboardComponent` (`/dashboard`): renderizado de `VIDEO_DOWNLOAD` en el Radar de Actividad.

---

## 2. Pruebas Automatizadas Ejecutadas
- **Backend (`./mvnw test -Dtest=VideoDownloadServiceTest,VideoServiceTest,ScoutContactServiceTest,ScoutDirectoryServiceTest`):**
  - ✅ **18 tests ejecutados, 0 fallos, 0 errores (`BUILD SUCCESS`).**
  - Casos cubiertos en `VideoDownloadServiceTest`:
    1. `ADMIN` autorizado descarga y registra auditoría `VIDEO_DOWNLOAD` con nombre sanitizado.
    2. `SCOUT APPROVED` autorizado descarga (Cloudflare URL) y registra auditoría.
    3. `SCOUT PENDING` rechazado con `AccessDeniedException` sin auditoría.
    4. `TUTOR` rechazado con `AccessDeniedException` sin auditoría.
    5. Estado `PROCESSING` (Cloudflare generando MP4) retorna `PROCESSING` sin registrar auditoría prematura.
    6. Video en estado distinto a `READY` lanza `IllegalStateException`.
    7. Video inexistente lanza `ResourceNotFoundException`.
- **Frontend (`npm run build`):**
  - ✅ Compilación Angular 18+ (SSR + Browser) validada sin errores.

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Descarga vía cURL (Entorno Local / Mock)
```bash
# Como ADMIN o SCOUT APPROVED (reemplazar <TOKEN> y <VIDEO_ID>)
curl -i -J -O \
  -H "Authorization: Bearer <TOKEN>" \
  "http://localhost:8080/api/v1/videos/<VIDEO_ID>/download"
```
**Respuesta esperada:** `200 OK`, `Content-Type: video/mp4`, `Content-Disposition: attachment; filename="<slug>-<titulo>.mp4"`.

### 3.2. Verificación de Bloqueo de Seguridad (LOPNNA)
```bash
# Sin token -> 401 Unauthorized
curl -i "http://localhost:8080/api/v1/videos/<VIDEO_ID>/download"

# Con token de TUTOR o SCOUT PENDING -> 403 Forbidden
curl -i -H "Authorization: Bearer <TUTOR_OR_PENDING_TOKEN>" \
  "http://localhost:8080/api/v1/videos/<VIDEO_ID>/download"
```

### 3.3. Verificación en Interfaz Web
1. Iniciar sesión como `ADMIN` o `SCOUT APPROVED`.
2. Abrir `/atleta/:slug` de un atleta con video `READY` → verificar botón **"Descargar video (MP4)"**, hacer clic y confirmar descarga del `.mp4`.
3. Abrir `/scout/directory`, abrir el modal de video de un atleta → verificar botón **"Descargar video (MP4)"** en el pie del modal y confirmar descarga.
4. Iniciar sesión como `TUTOR` del atleta y abrir `/dashboard` → confirmar que el Radar de Actividad muestra el evento **"Descargó el video de <Atleta> (<Título>)"**.
5. Abrir `/atleta/:slug` en ventana incógnita o como `TUTOR` → confirmar que el botón de descarga **no** se renderiza.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| Criterio de Aceptación | Estado | Evidencia |
|---|---|---|
| `ADMIN` y `SCOUT APPROVED` ven botón y descargan MP4 en `/atleta/:slug` y `/scout/directory` | ✅ Cumplido | Implementado en `BentoProfileComponent` y `ScoutDirectoryComponent` |
| Anónimos, tutores, atletas y scouts `PENDING`/`REJECTED` bloqueados en UI y backend (`401`/`403`) | ✅ Cumplido | `@PreAuthorize` + validación en `VideoService` + `canDownloadVideo()` |
| Funciona en `mock` local y `cloudflare` (incluyendo `202 Accepted`) | ✅ Cumplido | `MockLocalVideoStreamProvider`, `CloudflareStreamProvider`, `VideoUploadService` |
| Auditoría `VIDEO_DOWNLOAD` en `scout_activity_logs` y visible en Radar del tutor | ✅ Cumplido | `ScoutContactService.recordVideoDownload` + `TutorDashboardComponent` |
| Pruebas automatizadas y build en verde | ✅ Cumplido | `./mvnw test` (18/18) y `ng build` exitosos |
