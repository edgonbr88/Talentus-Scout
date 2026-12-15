# Plan de Pruebas — [TS-96] Deportes de Interés para Scouts, Filtro Dinámico en Directorio y Red de Scouts Multideporte

* **ID de Tarea:** `TS-96`
* **Tarjeta Trello:** [TS-96 en Trello](https://trello.com/c/ZCyh4Iwa)
* **Plan de Implementación:** [TS-96-plan-scouts-multideporte-directorio-red.md](../plans/TS-96-plan-scouts-multideporte-directorio-red.md)
* **Ramas de Implementación:**
  * Backend (`talentus-scout-be`): `feature/TS-96-scouts-multideporte`
  * Frontend (`talentus-scout-fe`): `feature/TS-96-scouts-multideporte`
  * Migraciones (`talentus-scout-migrations`): Sin cambios DDL (reutiliza `scout_profile_sports` de `TS-94`).

---

## 1. Alcance de las Pruebas

### 1.1. Backend (`talentus-scout-be` — Spring Boot 4 / Java 21)
* **Entidad y DTOs:**
  * `ScoutProfile` (`interestedSports` con `FetchType.EAGER`, helpers ordenados `getInterestedSportCodes()` y `getInterestedSportNames()`).
  * `RegisterScoutRequest`, `CompleteProfileRequest`, `UserProfileResponse`, `ScoutNetworkSettingsResponse`, `UpdateScoutNetworkSettingsRequest`, `UpdateScoutSportsRequest`, `AthleteFilterCriteria`, `ScoutDirectoryAthleteItem`, `ScoutNetworkItemResponse`, `PendingScoutResponse`.
* **Servicios y Especificaciones JPA:**
  * `AuthService` (`registerScout`), `SocialAuthService` (`completeProfile`), `AuthController` (`/api/v1/auth/me`).
  * `ScoutProfileService` / `ScoutProfileController` (`PUT /api/v1/scout/profile/network-settings`, `PUT /api/v1/scout/profile/sports`).
  * `AthleteSpecifications` (`withSportCode`, `withSportCodes`, `withPrimaryPosition`), `ScoutDirectoryService`, `ScoutDirectoryController` (enforcing de deportes permitidos + `403 Forbidden` si consulta deporte no autorizado + acceso completo `ROLE_ADMIN`).
  * `ScoutProfileSpecifications` (`withInterestedSportCode`), `ScoutNetworkService`, `ScoutNetworkController`, `AdminScoutService`.

### 1.2. Frontend (`talentus-scout-fe` — Angular 18+ SSR)
* **Modelos y Servicios:** `user.model.ts`, `auth.model.ts`, `auth.service.ts`, `scout-directory.model.ts`, `scout-directory.service.ts`, `scout-network.model.ts`, `scout-network.service.ts`, `admin-scout.model.ts`.
* **Registro y Onboarding:** `RegisterScoutComponent` y `CompleteProfileComponent` (selector multi-chip de disciplinas con validación mínima de 1 deporte).
* **Directorio de Talentos:** `ScoutDirectoryComponent` (ocultamiento de selector en modo mono-deporte con pill informativa, selector acotado en modo multideporte o 6 deportes para `ADMIN`, posiciones y etiqueta de lateralidad dinámicas, badge de deporte en tarjetas, modal de edición en vivo `"Mis deportes de interés"`).
* **Red de Scouts y Auditoría Admin:** `ScoutNetworkComponent` (filtro `?sportCode=`, badges de disciplinas en tarjetas, chips de edición en modal de privacidad) y `AdminScoutsComponent` (badges de disciplinas en solicitudes pendientes y directorio de scouts).

---

## 2. Pruebas Automatizadas Ejecutadas

### 2.1. Backend (`talentus-scout-be`)
* **Comando suite completa:**
  ```bash
  cd talentus-scout-be && ./mvnw test
  ```
* **Comando pruebas específicas TS-96 y auth scout:**
  ```bash
  cd talentus-scout-be && ./mvnw test -Dtest="ScoutMultiSportIntegrationTest,SocialAuthServiceTest,AuthControllerSocialIntegrationTest,AuthScoutRegistrationTest"
  ```
* **Resultados:**
  * **390/390 pruebas ejecutadas y exitosas (`0 Failures, 0 Errors, 0 Skipped`)** tras actualizar `AuthScoutRegistrationTest` y `AuthControllerSocialIntegrationTest` al nuevo requisito obligatorio de `interestedSportCodes`.
  * Nuevos casos de integración en `ScoutMultiSportIntegrationTest` (7/7 PASS):
    1. Registro tradicional de scout sin deportes → `400 Bad Request`.
    2. Registro tradicional de scout con 1 deporte (`BASKETBALL`) → `201 Created`, persistencia en `scout_profile_sports` y retorno en `/api/v1/auth/me`.
    3. Registro tradicional de scout con 2 deportes (`FOOTBALL`, `FUTSAL`) → `201 Created` y retorno ordenado en `/api/v1/auth/me`.
    4. Onboarding social `SCOUT` sin deportes → `400 Bad Request`.
    5. Directorio de Talentos acotado por deporte: scout de `BASKETBALL` solo recibe atletas de `BASKETBALL`, recibe `403 Forbidden` al consultar `?sportCode=FOOTBALL`, y `ADMIN` accede a todos los deportes.
    6. Edición de deportes de interés vía `PUT /api/v1/scout/profile/sports` amplía inmediatamente el acceso del directorio y rechaza lista vacía con `400 Bad Request`.
    7. Filtro `?sportCode=BASKETBALL` en `GET /api/v1/scouts/network` y exposición de `interestedSportNames` en Red de Scouts y Auditoría Admin.
  * Verificación de imports limpios (cero FQN inline): `ZERO FQN VIOLATIONS`.

### 2.2. Frontend (`talentus-scout-fe`)
* **Comando pruebas unitarias:**
  ```bash
  cd talentus-scout-fe && npm test -- --watch=false --browsers=ChromeHeadless
  ```
  * **Resultado:** **251/251 pruebas unitarias exitosas (`TOTAL: 251 SUCCESS`)**.
  * Incluye nuevos casos TS-96 en `register-scout.component.spec.ts`, `scout-directory.component.spec.ts` y `scout-network.component.spec.ts`.
* **Comando build de producción SSR:**
  ```bash
  cd talentus-scout-fe && npm run build -- --configuration=production
  ```
  * **Resultado:** Compilación de producción y servidor SSR exitosa sin errores.
* **Verificación de separación de plantillas HTML/TS:** `ZERO INLINE TEMPLATES`.

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Verificación API con `cURL` (Entorno Local)

1. **Registro de scout sin deportes (esperado `400 Bad Request`):**
   ```bash
   curl -i -X POST http://localhost:8080/api/v1/auth/register-scout \
     -F "email=scout.nodep@test.com" \
     -F "password=Password123*" \
     -F "fullName=Scout Sin Deporte" \
     -F "phoneNumber=+584121234567" \
     -F "organizationName=Club Prueba" \
     -F "scoutRole=Ojeador" \
     -F "idDocumentType=V" \
     -F "idDocumentNumber=12345678" \
     -F "acceptTerms=true" \
     -F "credentialsFile=@cred.pdf" \
     -F "idDocumentFile=@cedula.pdf" \
     -F "selfieFile=@selfie.jpg"
   ```

2. **Directorio acotado para scout mono-deporte (`BASKETBALL`):**
   ```bash
   # Consulta por defecto -> solo atletas BASKETBALL con sportCode, sportName y lateralityLabel
   curl -s -H "Authorization: Bearer <SCOUT_BK_JWT>" \
     "http://localhost:8080/api/v1/scouts/directory" | jq '.content[] | {firstName, sportCode, sportName, lateralityLabel}'

   # Intento de consultar deporte fuera de su alcance -> 403 Forbidden
   curl -i -H "Authorization: Bearer <SCOUT_BK_JWT>" \
     "http://localhost:8080/api/v1/scouts/directory?sportCode=FOOTBALL"
   ```

3. **Actualización en vivo de deportes de interés del scout:**
   ```bash
   curl -s -X PUT http://localhost:8080/api/v1/scout/profile/sports \
     -H "Authorization: Bearer <SCOUT_BK_JWT>" \
     -H "Content-Type: application/json" \
     -d '{"interestedSportCodes":["FOOTBALL","BASKETBALL"]}' | jq '{interestedSportCodes, interestedSportNames}'
   ```

4. **Filtro por disciplina en Red de Scouts:**
   ```bash
   curl -s -H "Authorization: Bearer <SCOUT_BK_JWT>" \
     "http://localhost:8080/api/v1/scouts/network?sportCode=BASKETBALL" | jq '.content[] | {fullName, interestedSportNames}'
   ```

### 3.2. Verificación UI en Navegador
1. **`/auth/register-scout`:** Verificar selector multi-chip con `Fútbol` preseleccionado; desmarcar todos los deportes e intentar enviar → muestra error de validación y bloquea envío.
2. **`/scout/directory` (Scout mono-deporte `Baloncesto`):** Verificar que NO aparece el desplegable de deporte, aparece la pill `Disciplina: Baloncesto`, el filtro táctico muestra `Perfil hábil` y posiciones de baloncesto, y las tarjetas muestran el badge `Baloncesto`.
3. **`/scout/directory` → botón `Mis deportes`:** Abrir modal, añadir `Fútbol`, guardar → aparece el selector `Mis deportes / Fútbol / Baloncesto` y el listado se actualiza en vivo.
4. **`/scout/network`:** Verificar desplegable `Todos los deportes`, badges de disciplinas en tarjetas de colegas y sección `Deportes de interés *` en el modal `Mi Perfil y Privacidad`.
5. **`/admin/scouts`:** Verificar badges de disciplinas en la cola de scouts pendientes y en la tabla del directorio administrativo.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| # | Criterio de Aceptación (DoD) | Evidencia | Estado |
|---|------------------------------|-----------|--------|
| 1 | Scout no puede registrarse sin seleccionar ≥ 1 deporte (`400` en BE y validación en FE). | `ScoutMultiSportIntegrationTest` + `register-scout.component.spec.ts` | ✅ Cumplido |
| 2 | Scout mono-deporte ve solo atletas de ese deporte sin selector de deporte y con posiciones/lateralidad adaptadas. | `ScoutDirectoryService` + `scout-directory.component.spec.ts` | ✅ Cumplido |
| 3 | Scout con 2+ deportes ve selector acotado y puede editar sus disciplinas en vivo desde su perfil/directorio. | `PUT /api/v1/scout/profile/sports` + modal en `ScoutDirectoryComponent` / `ScoutNetworkComponent` | ✅ Cumplido |
| 4 | Backend retorna `403 Forbidden` ante consulta de deporte no autorizado; `ADMIN` mantiene acceso a los 6 deportes. | `ScoutMultiSportIntegrationTest` | ✅ Cumplido |
| 5 | Red de Scouts y Auditoría Admin muestran deportes de interés y permiten filtrar por deporte en la Red de Scouts. | `ScoutNetworkComponent`, `AdminScoutsComponent`, `ScoutMultiSportIntegrationTest` | ✅ Cumplido |
| 6 | Pruebas BE y FE en verde, build SSR limpio, plan de pruebas en `test/`, PRs abiertos y Trello en `in testing`. | `./mvnw test` (390/390), `npm test` (251/251), `npm run build` | ✅ Cumplido |

---

## 5. Casos Borde y Seguridad Validados
* **Autorización en servidor (Zero Trust):** Aunque un scout manipule el query param `?sportCode=FOOTBALL` desde la URL o API, `ScoutDirectoryService` valida contra `ScoutProfile.getInterestedSportCodes()` y responde `403 Forbidden`.
* **Retrocompatibilidad con perfiles legacy:** Si un registro legacy carece de entradas en `scout_profile_sports`, `ScoutDirectoryService` aplica fallback seguro a `FOOTBALL`.
* **Integridad de catálogos:** Cualquier código de deporte inexistente o inactivo es rechazado con `400 Bad Request` vía `SportCatalogService`.
* **Normalización en actualización:** Al eliminar un deporte que estaba seleccionado en el filtro del directorio, el frontend limpia automáticamente `selectedSport` y `selectedPosition` antes de recargar el radar.
