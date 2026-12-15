# Plan de Implementación: [TS-96] Deportes de Interés para Scouts, Filtro Dinámico en Directorio y Red de Scouts Multideporte

**ID Tarea:** TS-96  
**Tarjeta Trello:** https://trello.com/c/ZCyh4Iwa  
**Sprint Asignado:** Expansión Multideporte — Fase 3 (Scouts, Directorio Acotado y Red de Scouts)  
**Fecha:** 2026-12-15  
**Estado del Plan:** IMPLEMENTADO Y VERIFICADO  
**Agente Revisor/Planificador:** `trello_planner`  

---

## 1. Identificación

* **ID:** `TS-96`
* **Título:** `[TS-96] Deportes de Interés para Scouts, Filtro Dinámico en Directorio y Red de Scouts Multideporte`
* **Enlace Trello:** [https://trello.com/c/ZCyh4Iwa](https://trello.com/c/ZCyh4Iwa)
* **Dependencias:** `TS-94` y `TS-95` (ambas completadas y fusionadas en `main`).
* **Repositorios Afectados:**
  * Backend: `edgonbr88/talentus-scout-be` (`feature/TS-96-scouts-multideporte`)
  * Frontend: `edgonbr88/talentus-scout-fe` (`feature/TS-96-scouts-multideporte`)
  * Migraciones DDL: **Sin cambios** (reutiliza `scout_profile_sports` creado en `TS-94`).

---

## 2. Resumen y Contexto de Negocio

* Todo scout selecciona obligatoriamente **1 o más deportes de interés** al registrarse (`/register-scout` y OAuth `/complete-profile`) y puede editarlos posteriormente desde su perfil/configuración.
* **Directorio de Talentos acotado (Backend-enforced + UI adaptativa):**
  * **Scout con 1 deporte:** El directorio filtra automáticamente por ese único deporte, **oculta el selector de deporte** (mostrando pill informativa del deporte activo), carga solo las posiciones de esa disciplina y muestra la etiqueta `"Pierna hábil"` o `"Perfil hábil"` correspondiente.
  * **Scout con 2+ deportes:** Se muestra un selector acotado únicamente a sus deportes de interés; al elegir un deporte, las posiciones y la etiqueta de lateralidad se adaptan dinámicamente.
  * **ADMIN:** Acceso completo a los 6 deportes con selector libre.
  * **Seguridad Backend:** Si un scout intenta consultar `GET /api/v1/scouts/directory?sportCode=X` donde `X` no está en sus `interestedSports`, el backend rechaza con `403 Forbidden`.
* **Red de Scouts y Auditoría Admin:** Muestran los deportes de interés de cada scout y habilitan filtro por deporte en la Red de Scouts.

---

## 3. Arquitectura y Modelo de Datos

Reutiliza directamente la tabla puente `public.scout_profile_sports` (`scout_profile_id`, `sport_code`) y la relación `@ManyToMany` en `ScoutProfile` (actualizada a `FetchType.EAGER` con helpers ordenados `getInterestedSportCodes()` y `getInterestedSportNames()`).

---

## 4. Especificación Backend (Spring Boot 4.1.3 / Java 21 / Lombok / Imports Limpios)

> Todas las clases respetan Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`) y **prohibición estricta de FQNs inline**.

1. **Entidad `ScoutProfile.java`:**
   * Cambiar `interestedSports` a `FetchType.EAGER` y agregar `getInterestedSportCodes()` y `getInterestedSportNames()` ordenados por `Sport::getDisplayOrder`.
2. **Registro y Onboarding de Scouts (`RegisterScoutRequest`, `CompleteProfileRequest`, `AuthService`, `SocialAuthService`):**
   * Agregar `List<String> interestedSportCodes` a `RegisterScoutRequest` y `CompleteProfileRequest`.
   * En `AuthService.registerScout(...)` y `SocialAuthService.completeProfile(...)` (cuando `role == SCOUT`): validar obligatoriamente al menos 1 deporte activo mediante `sportCatalogService.resolveSportsRequired(...)` (retornando `400 Bad Request` si está vacío o contiene un código inválido) y persistir en `profile.setInterestedSports(...)`.
3. **Perfil y Configuración del Scout (`AuthController`, `UserProfileResponse`, `ScoutProfileController`, `ScoutProfileService`, `ScoutNetworkSettingsResponse`, `UpdateScoutNetworkSettingsRequest`):**
   * Exponer `List<String> interestedSportCodes` y `List<String> interestedSportNames` en `UserProfileResponse` (`/api/v1/auth/me`) y en `ScoutNetworkSettingsResponse`.
   * Soportar actualización de `interestedSportCodes` (validando `>= 1` deporte activo) en `PUT /api/v1/scout/profile/network-settings` y en `PUT /api/v1/scout/profile/sports`.
4. **Directorio de Talentos (`AthleteFilterCriteria`, `ScoutDirectoryAthleteItem`, `AthleteSpecifications`, `ScoutDirectoryController`, `ScoutDirectoryService`):**
   * Agregar `sportCode` en `AthleteFilterCriteria` y `@RequestParam(required = false) String sportCode` en `GET /api/v1/scouts/directory`.
   * Agregar `sportCode`, `sportName` y `lateralityLabel` en `ScoutDirectoryAthleteItem`.
   * Agregar `AthleteSpecifications.withSportCode(String)`, `withSportCodes(Collection<String>)` y sobrecarga `withPrimaryPosition(String, String sportCode)`.
   * En `ScoutDirectoryService.searchDirectory(...)`:
     * Para `ROLE_SCOUT`: resolver `allowedSportCodes` del perfil (fallback seguro a `FOOTBALL` si un registro legacy de prueba no tiene deportes en memoria); si solicita `sportCode` fuera de `allowedSportCodes`, lanzar `AccessDeniedException` (`403 Forbidden`); si no solicita `sportCode`, aplicar `withSportCodes(allowedSportCodes)`.
     * Para `ROLE_ADMIN`: permitir filtrar por cualquier `sportCode` válido o ver todos los deportes.
5. **Red de Scouts y Admin Scouts (`ScoutNetworkController`, `ScoutNetworkService`, `ScoutProfileSpecifications`, `ScoutNetworkItemResponse`, `PendingScoutResponse`, `AdminScoutService`):**
   * Exponer `interestedSportCodes` y `interestedSportNames` en `ScoutNetworkItemResponse` y `PendingScoutResponse`.
   * Agregar `@RequestParam(required = false) String sportCode` en `GET /api/v1/scouts/network` y `ScoutProfileSpecifications.withInterestedSportCode(String)`.

---

## 5. Especificación Frontend (Angular 21.2 LTS — Standalone, `templateUrl` & `fe-desing.md`)

1. **Modelos y Servicios (`auth.model.ts`, `scout-directory.model.ts`, `scout-directory.service.ts`, `scout-network.model.ts`, `scout-network.service.ts`):**
   * Agregar `interestedSportCodes?: string[]; interestedSportNames?: string[];` en `UserProfile`, `ScoutNetworkItem`, `ScoutNetworkSettings`, `UpdateScoutNetworkSettingsPayload` y `PendingScout`.
   * Agregar `sportCode?: string` en `ScoutDirectoryFilters` y `ScoutNetworkSearchParams`, y `sportCode`, `sportName`, `lateralityLabel` en `ScoutDirectoryAthlete`.
   * Agregar `updateInterestedSports(sportCodes: string[])` en `ScoutNetworkService`.
2. **Registro y Onboarding (`RegisterScoutComponent`, `CompleteProfileComponent`):**
   * Selector multi-chip accesible de los 6 deportes de interés (`aria-pressed`, `:focus-visible`, validación mínimo 1 deporte) enviando `interestedSportCodes` en `FormData` (`/register-scout`) y JSON (`/social/complete-profile`).
3. **Directorio de Talentos (`ScoutDirectoryComponent`):**
   * Cargar catálogo desde `SportCatalogService`.
   * Evaluar `interestedSportCodes` del usuario actual (`AuthService.currentUser()`):
     * **ADMIN:** muestra filtro con los 6 deportes + `"Todos los deportes"`.
     * **Scout con 2+ deportes:** muestra filtro acotado a sus deportes de interés + `"Mis deportes"` y acceso rápido para editar deportes.
     * **Scout con 1 deporte:** oculta el selector de deporte y muestra pill informativa del deporte activo + botón para gestionar sus deportes de interés.
   * Adaptar dinámicamente el listado de posiciones y la etiqueta `"Pierna hábil"` / `"Perfil hábil"` según el deporte activo/seleccionado.
   * Mostrar badge compacto de disciplina deportiva en cada card de atleta respetando la contención estricta de `fe-desing.md`.
   * Modal ligero para editar los deportes de interés del scout directamente (llamando a `PUT /api/v1/scout/profile/sports`, actualizando `AuthService.fetchCurrentUser()` y recargando el directorio inmediatamente).
4. **Red de Scouts y Auditoría Admin (`ScoutNetworkComponent`, `AdminScoutsComponent`):**
   * Mostrar badges de deportes de interés en cada tarjeta/fila de scout.
   * En `ScoutNetworkComponent`: agregar filtro desplegable por disciplina deportiva y selector multi-chip de deportes dentro del panel de configuración de red del scout.

---

## 6. Plan de Pruebas y Validación

1. **Backend (`./mvnw test`):**
   * `ScoutMultiSportIntegrationTest`: registro de scout sin deportes (`400 Bad Request`), registro con 1 deporte (`BASKETBALL`), registro con 2 deportes (`FOOTBALL`, `FUTSAL`), validación de directorio acotado (scout de `BASKETBALL` ve solo `BASKETBALL` y recibe `403 Forbidden` al solicitar `FOOTBALL`), actualización de deportes de interés vía `PUT /api/v1/scout/profile/sports`, acceso completo de `ADMIN` a los 6 deportes, y filtro `?sportCode=` en `GET /api/v1/scouts/network`.
   * Suite completa `./mvnw test`.
2. **Frontend (`npm test` + `npm run build -- --configuration=production`):**
   * Actualizar specs de `register-scout`, `scout-directory` y `scout-network`.
   * Confirmar 0 plantillas inline, 0 errores y build SSR de producción limpio.

---

## 7. Checklist de Implementación Paso a Paso (Para el Agente Implementador)

- [x] **Paso 1 (Backend — Entidad, Registro y Perfil de Scout):** Actualizar `ScoutProfile`, `RegisterScoutRequest`, `CompleteProfileRequest`, `UserProfileResponse`, `AuthService`, `SocialAuthService`, `AuthController`, `ScoutProfileService`, `ScoutProfileController`, `ScoutNetworkSettingsResponse` y `UpdateScoutNetworkSettingsRequest`.
- [x] **Paso 2 (Backend — Directorio Acotado, Red de Scouts y Admin Scouts):** Actualizar `AthleteFilterCriteria`, `ScoutDirectoryAthleteItem`, `AthleteSpecifications`, `ScoutDirectoryController`, `ScoutDirectoryService`, `ScoutNetworkItemResponse`, `ScoutProfileSpecifications`, `ScoutNetworkController`, `ScoutNetworkService`, `PendingScoutResponse` y `AdminScoutService`.
- [x] **Paso 3 (Backend — Pruebas Automatizadas):** Crear `ScoutMultiSportIntegrationTest`, ajustar tests legacy de registro scout si aplica y ejecutar `./mvnw test` con 0 fallos.
- [x] **Paso 4 (Frontend — Modelos, Servicios, Registro y Onboarding):** Actualizar modelos/servicios (`auth.model.ts`, `scout-directory.*`, `scout-network.*`, `admin-scout.model.ts`), `RegisterScoutComponent` y `CompleteProfileComponent`.
- [x] **Paso 5 (Frontend — Directorio Acotado, Edición de Deportes, Red de Scouts y Admin Scouts):** Actualizar `ScoutDirectoryComponent`, `ScoutNetworkComponent` y `AdminScoutsComponent` siguiendo `fe-desing.md` y separación `.html`/`.ts`.
- [x] **Paso 6 (Frontend — Pruebas y Build SSR):** Actualizar specs unitarios, ejecutar `npm test` y `npm run build -- --configuration=production`.
- [x] **Paso 7 (Plan de Pruebas, PRs y Trello):** Generar `test/TS-96-test-plan-scouts-multideporte-directorio-red.md`, marcar checkboxes `[x]` en este plan, abrir PRs hacia `main` en `talentus-scout-be` y `talentus-scout-fe`, registrar docs en `main` del orquestador y mover `TS-96` a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Un scout no puede completar su registro sin seleccionar al menos 1 deporte de interés (`400 Bad Request` en backend y validación visual en frontend).
- [x] Un scout registrado únicamente en un deporte (ej. `Básquetbol`) ve solo atletas de ese deporte en el directorio, sin selector de deporte, con posiciones y etiqueta de lateralidad propias de esa disciplina.
- [x] Un scout con 2+ deportes ve el filtro de deporte acotado a sus disciplinas; al editar sus deportes desde su perfil, el directorio refleja el cambio inmediatamente.
- [x] El backend bloquea (`403 Forbidden`) cualquier consulta de un scout sobre deportes fuera de sus `interestedSports`; `ADMIN` mantiene acceso a los 6 deportes.
- [x] La Red de Scouts y la Auditoría Admin muestran los deportes de interés de cada scout y permiten filtrar por deporte en la Red de Scouts.
- [x] Pruebas unitarias e integración verdes en backend y frontend, plan de pruebas en `test/`, PRs abiertos y Trello en `in testing`.
