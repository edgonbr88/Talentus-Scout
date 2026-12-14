# Plan de Pruebas: [TS-93] Reproductor y listado embebido de videos de YouTube en la ficha del atleta sin salir del aplicativo

**ID Tarea:** TS-93  
**Título:** `[TS-93] Reproductor y listado embebido de videos de YouTube en la ficha del atleta sin salir del aplicativo`  
**Tarjeta Trello:** https://trello.com/c/E7g2C1cV  
**Sprint:** Post-MVP — Experiencia de Scouting Audiovisual, Retención y Privacidad LOPNNA  
**Fecha:** 2026-12-14  
**Repositorios Evaluados:**  
* Backend: `edgonbr88/talentus-scout-be` (`feature/TS-93-reproductor-listado-embebido-youtube`)  
* Frontend: `edgonbr88/talentus-scout-fe` (`feature/TS-93-reproductor-listado-embebido-youtube`)  

---

## 1. Alcance de Pruebas

* **Backend (`talentus-scout-be` — Spring Boot / Java 21 / Lombok):**
  * **Parser y Clasificador (`YouTubeUrlParser`):** Soporte de formatos HTTPS oficiales `watch?v=`, `youtu.be/`, `shorts/`, `live/`, `embed/` (`SINGLE_VIDEO`), `playlist?list=` y `watch?v=&list=` (`PLAYLIST`), y `@handle`, `/channel/UC...`, `/c/{custom}`, `/user/{username}` (`CHANNEL`), rechazando protocolos inseguros, dominios ajenos e IDs que no cumplan `^[A-Za-z0-9_-]{11}$`.
  * **Servicio Híbrido y Caché (`YouTubeMediaService`):** Integración con YouTube Data API v3 (`channels`, `playlistItems`, `videos`) con caché concurrente TTL de **30 minutos** por `(urlNormalizada, pageToken)`, paginación de hasta **20 videos recientes**, detección de `status.embeddable` y degradación resiliente cuando `YOUTUBE_API_KEY` está vacía (`oEmbed` para video único, feed Atom seguro anti-XXE para `playlist_id`/`channel_id`, y `503 ProblemDetail` RFC 7807 para `@handle` sin API key).
  * **Seguridad, Ownership y LOPNNA (`AthleteSecurity`, `AthleteService`, `AthleteController`):**
    * `GET /api/v1/athletes/{id}/youtube-media?pageToken={opcional}` protegido con `@PreAuthorize("@athleteSecurity.canAccessYouTubeMedia(#id, authentication)")`.
    * `GET /api/v1/athletes/public/{slug}` expone `socialLinks` únicamente a `SCOUT` acreditados (`APPROVED` + `ACTIVE`), `ADMIN` y el **propietario autenticado** (`TUTOR` dueño o `ATHLETE` mayor de edad titular, señalizado con `ownerPreview: true`), devolviendo `null` a visitantes anónimos, SSR, otros tutores/atletas y scouts pendientes o rechazados.
  * **Telemetría de Radar (`ScoutContactService`, `ScoutDirectoryController`, `ScoutActivityLogRepository`):**
    * `POST /api/v1/scouts/athletes/{athleteId}/youtube-play` exclusivo para `ROLE_SCOUT` aprobado, registrando `YOUTUBE_VIDEO_PLAY` en `scout_activity_logs` con **ventana anti-ruido de 5 minutos** por par `(scout, atleta)` e impidiendo registros falsos cuando previsualiza el dueño o un `ADMIN`.
* **Frontend (`talentus-scout-fe` — Angular 21.2 LTS Standalone & SSR):**
  * **`YouTubeViewerModalComponent` (`src/app/shared/components/youtube-viewer-modal/`):** Separación estricta `.component.ts` / `.component.html` / `.component.css`, contención de altura `max-height: calc(100dvh - 2rem)` con header/footer fijos y scroll interno, bloqueo SSR-safe de `document.body.style.overflow`, cierre con `Escape`, validación anti-XSS `^[A-Za-z0-9_-]{11}$` sobre `https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1`, cola seleccionable en modo canal/playlist con botón `"Cargar más videos"` y aviso in-app cuando `embeddable === false` (cero enlaces hacia `youtube.com`).
  * **`BentoProfileComponent` y `TutorDashboardComponent`:** Botón in-app de YouTube en lugar de enlace externo, badge `"Vista Previa Titular"` para el propietario autenticado, disparo de telemetría solo para scouts aprobados y visualización del evento `YOUTUBE_VIDEO_PLAY` en el Radar de Interacciones del tutor.

---

## 2. Pruebas Automatizadas Ejecutadas

### 2.1. Backend (`./mvnw test`)
* **`YouTubeUrlParserTest` (4 tests — PASS):** Validación de extracción de `videoId` de 11 caracteres en todas las variantes de video único, clasificación de playlists, resolución de identificadores de canal y rechazo de URLs maliciosas o no-HTTPS.
* **`YouTubeMediaServiceTest` (4 tests — PASS):** Llamadas HTTP mockeadas (`MockRestServiceServer`) verificando mapeo de duración ISO-8601 (`PT4M15S` → `255s`), `embeddable: false`, filtrado de `"Private video"`, resolución `@handle` → `uploads`, caché TTL de 30 minutos (`0` peticiones adicionales en segunda consulta), fallbacks sin API key (`oEmbed` y Atom XML) y respuesta `503 YOUTUBE_API_KEY_REQUIRED` / `YOUTUBE_QUOTA_EXCEEDED`.
* **`YouTubeMediaIntegrationTest` (3 tests — PASS):** Validación integral con `@SpringBootTest` + `MockMvc` de los 9 escenarios RBAC/LOPNNA (`401`/`403` para anónimos, tutores/atletas no dueños y scouts `PENDING`/`REJECTED`; `200 OK` para dueño `TUTOR`, `ATHLETE` titular, `APPROVED SCOUT` y `ADMIN`), `404` cuando el atleta no tiene `youtubeUrl`, y registro + deduplicación de 5 min de `YOUTUBE_VIDEO_PLAY` visible en `/api/v1/athletes/radar`.
* **`AthleteSocialLinksIntegrationTest` (5 tests — PASS):** Validación de visibilidad `socialLinks` + `ownerPreview: true` para el propietario autenticado y bloqueo estricto (`null`) para anónimos, tutores ajenos, atletas ajenos y scouts pendientes.
* **Suite Completa Backend (`./mvnw test`):** **PASS** (0 regresiones en toda la suite de backend).

### 2.2. Frontend (`npm test` + `npm run build -- --configuration=production`)
* **`youtube-viewer-modal.component.spec.ts` (5 specs — PASS):** Modo `SINGLE_VIDEO` (`youtube-nocookie.com`), modo `CHANNEL` con cambio de video activo y paginación `"Cargar más videos"`, bloqueo de `embeddable: false` sin enlaces salientes, filtrado anti-XSS de `videoId` inválido y cierre con `Escape` restaurando scroll del `body`.
* **`bento-profile.component.spec.ts` (12 specs — PASS):** Renderizado de botón YouTube in-app (cero `<a href="...youtu...">`), apertura del modal y registro `logYouTubeVideoPlay` para `SCOUT` aprobado, y modo `"Vista Previa Titular"` sin telemetría para el propietario.
* **Suite Completa Frontend (`npm test`) y Build SSR (`npm run build -- --configuration=production`):** **PASS** (`247/247 SUCCESS`, `0 FAILED`).

---

## 3. Guía de Verificación Manual Paso a Paso (cURL y UI)

### 3.1. Consultar Listado / Video de YouTube de un Atleta (Scout Aprobado, Admin o Titular)

```bash
# 1) Obtener primera página de videos de YouTube del atleta
curl -i -X GET "http://localhost:8080/api/v1/athletes/<ATHLETE_UUID>/youtube-media" \
  -H "Authorization: Bearer <JWT_SCOUT_APROBADO_O_TITULAR>"
```
* **Respuesta esperada (`200 OK`):**
```json
{
  "mode": "CHANNEL",
  "sourceTitle": "Canal Oficial Gabriel Pérez",
  "videos": [
    {
      "videoId": "dQw4w9WgXcQ",
      "title": "Highlights Torneo Apertura Sub-17",
      "thumbnailUrl": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      "publishedAt": "2026-11-10T18:30:00Z",
      "durationSeconds": 255,
      "embeddable": true
    }
  ],
  "nextPageToken": "CAUQAA",
  "hasMore": true
}
```

```bash
# 2) Paginar siguiente bloque ("Cargar más videos")
curl -i -X GET "http://localhost:8080/api/v1/athletes/<ATHLETE_UUID>/youtube-media?pageToken=CAUQAA" \
  -H "Authorization: Bearer <JWT_SCOUT_APROBADO_O_TITULAR>"
```

### 3.2. Validar Bloqueo LOPNNA para Visitantes Anónimos o Scouts No Aprobados

```bash
# Visitante sin token -> 401/403
curl -i -X GET "http://localhost:8080/api/v1/athletes/<ATHLETE_UUID>/youtube-media"

# Scout en estado PENDING o tutor no propietario -> 403 Forbidden
curl -i -X GET "http://localhost:8080/api/v1/athletes/<ATHLETE_UUID>/youtube-media" \
  -H "Authorization: Bearer <JWT_SCOUT_PENDIENTE_U_OTRO_TUTOR>"
```

### 3.3. Registrar Reproducción en el Radar de Scouts y Consultar Radar del Tutor

```bash
# Registrar reproducción como SCOUT aprobado -> 204 No Content
curl -i -X POST "http://localhost:8080/api/v1/scouts/athletes/<ATHLETE_UUID>/youtube-play" \
  -H "Authorization: Bearer <JWT_SCOUT_APROBADO>"

# Verificar aparición en el Radar del Tutor -> 200 OK con activityType: "YOUTUBE_VIDEO_PLAY"
curl -s -X GET "http://localhost:8080/api/v1/athletes/radar" \
  -H "Authorization: Bearer <JWT_TUTOR_PROPIETARIO>"
```

### 3.4. Flujo Visual en UI (Angular)
1. Iniciar sesión como **Scout aprobado** (o como **Tutor propietario** de un atleta con `youtubeUrl` configurada) y abrir `/atleta/<slug>`.
2. En la tarjeta **Redes y Videos Externos**, pulsar el botón **YouTube (`Ver videos aquí ▶`)**.
3. Verificar que se abre el visor modal dentro de Talentus Scout reproduciendo el video vía `youtube-nocookie.com` sin abrir pestañas externas.
4. En enlaces de canal o playlist, alternar entre videos de la lista lateral y pulsar **Cargar más videos** si existen más de 20 clips.
5. Cerrar con `Escape` o `Cerrar visor` y, desde la cuenta del **Tutor**, comprobar en **Radar de Interacciones de Scouts** el evento `▶️ Reprodujo un video de YouTube de <Atleta>`.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

- [x] Enlaces de **video único** (`watch?v=`, `youtu.be/`, `shorts/`, `live/`, `embed/`) abren el modal in-app y se reproducen vía `youtube-nocookie.com` sin salir del aplicativo.
- [x] Enlaces de **playlist** o **canal** (`@handle`, `/channel/...`, `/c/...`, `/user/...`) obtienen y cachean (30 min) hasta 20 videos recientes, muestran lista seleccionable con paginación `"Cargar más videos"` y reproducen cada clip embebido.
- [x] Ningún flujo del visor (incluyendo `embeddable: false` o errores de cuota) redirige ni muestra enlaces hacia `youtube.com`.
- [x] Cumplimiento LOPNNA Art. 65: anónimos, SSR, scouts pendientes/rechazados y usuarios no propietarios no reciben `socialLinks` ni acceso al endpoint (`401`/`403`); `APPROVED SCOUT`, `ADMIN` y el propietario titular sí acceden.
- [x] La reproducción por un scout aprobado registra `YOUTUBE_VIDEO_PLAY` (con ventana anti-ruido de 5 min) en `scout_activity_logs` y se muestra en el Radar del tutor, sin registrar eventos para dueño ni `ADMIN`.
- [x] Validación anti-XSS estricta (`^[A-Za-z0-9_-]{11}$` sobre `https://www.youtube-nocookie.com/embed/`) y separación 100% `.component.ts` / `.component.html`.
- [x] Suites automatizadas de Backend y Frontend 100% en verde.

---

## 5. Casos Borde y Consideraciones de Seguridad Validadas

1. **Prevención de XSS e Inyección de `iframe` / Parámetros:** Tanto `YouTubeUrlParser` en backend como `YouTubeViewerModalComponent` en frontend validan estrictamente que cada `videoId` cumpla `^[A-Za-z0-9_-]{11}$` antes de construir la URL fija `https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1`, y `pageToken` se valida contra `^[A-Za-z0-9_-]{1,120}$`.
2. **Prevención de XXE en Fallback Atom RSS:** El parser DOM XML para feeds públicos sin API key deshabilita explícitamente `DOCTYPE`, entidades externas generales/parametrizadas y `XInclude`.
3. **Protección de Cuota YouTube Data API v3 y Anti-Ruido en Radar:** La caché en memoria de 30 minutos evita agotar los 10.000 créditos diarios gratuitos de Google Cloud ante tráfico concurrente de scouts, y la ventana de 5 minutos en `recordYouTubeVideoPlay` evita inflar artificialmente el Radar del tutor cuando un scout explora varios clips del mismo jugador.
