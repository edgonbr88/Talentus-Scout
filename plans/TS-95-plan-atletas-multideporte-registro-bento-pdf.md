# Plan de Implementación: [TS-95] Registro, Edición, Ficha Pública Bento y CV PDF Multideporte para Atletas y Tutores

**ID Tarea:** TS-95  
**Tarjeta Trello:** https://trello.com/c/pIU3UpFO  
**Sprint Asignado:** Expansión Multideporte — Fase 2 (Atletas, Tutores, Ficha Bento y CV PDF)  
**Fecha:** 2026-12-15  
**Estado del Plan:** IMPLEMENTADO Y VERIFICADO  
**Agente Revisor/Planificador:** `trello_planner`  

---

## 1. Identificación

* **ID:** `TS-95`
* **Título:** `[TS-95] Registro, Edición, Ficha Pública Bento y CV PDF Multideporte para Atletas y Tutores`
* **Enlace Trello:** [https://trello.com/c/pIU3UpFO](https://trello.com/c/pIU3UpFO)
* **Dependencias:** `TS-94` (Completada y fusionada en `main` en los 3 submódulos).
* **Repositorios Afectados:**
  * Backend: `edgonbr88/talentus-scout-be` (`feature/TS-95-atletas-multideporte`)
  * Frontend: `edgonbr88/talentus-scout-fe` (`feature/TS-95-atletas-multideporte`)
  * Migraciones DDL: **Sin cambios** (reutiliza `sports`, `sport_positions` y `athletes.sport_code` de `TS-94`).

---

## 2. Resumen y Contexto de Negocio

* Permite que tutores (representantes de menores de edad) y atletas mayores de edad seleccionen el deporte al crear o editar una ficha deportiva, eligiendo posiciones oficiales de la disciplina correspondiente.
* Garantiza terminología deportiva coherente en toda la experiencia (formularios, dashboard, ficha pública Bento y CV PDF):
  * **`"Pierna hábil"`** para `FOOTBALL` (Fútbol) y `FUTSAL` (Futsal).
  * **`"Perfil hábil"`** para `VOLLEYBALL` (Voleibol), `BASKETBALL` (Básquetbol), `BASEBALL` (Béisbol) y `WATER_POLO` (Waterpolo).
* **LOPNNA Art. 65 y SEO:** Mantiene intacto el aislamiento de datos privados de menores y la canalización de contacto exclusivo al tutor legal, actualizando el perfil público Bento (`/atleta/:slug`), sus meta-tags Open Graph SSR (`SeoService`) y el CV PDF para reflejar el deporte del atleta.

---

## 3. Arquitectura y Modelo de Datos

Reutiliza directamente el esquema creado en `TS-94` (`sports`, `sport_positions`, `athletes.sport_code`, `club_organization_sports`). No requiere migraciones DDL adicionales.

---

## 4. Especificación Backend (Spring Boot 4.1.3 / Java 21 / Lombok / Imports Limpios)

> Todas las clases modificadas respetan Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`) y **prohibición estricta de FQNs inline** (siempre usar `import` explícitos).

### 4.1. Utilidad y DTOs
1. **`AthleteFieldNormalizer.java`:**
   * Agregar mapa `SPORT_DISPLAY_NAMES` y método `getSportDisplayName(String sportCode)` (`FOOTBALL → Fútbol`, `FUTSAL → Futsal`, `VOLLEYBALL → Voleibol`, `BASKETBALL → Básquetbol`, `BASEBALL → Béisbol`, `WATER_POLO → Waterpolo`).
2. **`CreateAthleteRequest.java`, `UpdateAthleteRequest.java`, `RegisterAdultAthleteRequest.java`:**
   * Agregar campo `@Size(max = 30) private String sportCode;` (opcional en clientes legacy, con fallback automático a `'FOOTBALL'` en creación).
3. **`AthleteResponse.java` y `PublicAthleteResponse.java`:**
   * Agregar `private String sportCode;`, `private String sportName;`, `private String lateralityLabel;`.
   * Poblarlos automáticamente en `AthleteResponse(Athlete)` y en `AthleteService.getPublicAthleteBySlug(...)` usando `AthleteFieldNormalizer`.

### 4.2. Servicios de Dominio y PDF
1. **`AthleteService.java`:**
   * Inyectar `SportCatalogService`.
   * En `createAthlete(...)`:
     * Resolver deporte activo vía `sportCatalogService.resolveSportOrDefault(request.getSportCode())` (`400 Bad Request` si es inválido/inactivo).
     * Validar y normalizar `primaryPosition` (obligatoria) y `secondaryPosition` (opcional) con `AthleteFieldNormalizer.normalizePosition(..., sport.getCode(), ...)`, rechazando con `400 Bad Request` posiciones de otros deportes.
     * Pasar `sport.getCode()` a `clubService.getOrCreateCustomClub(...)` cuando se registre un club comunitario.
     * Persistir `athlete.setSportCode(sport.getCode())`.
   * En `updateAthlete(...)`:
     * Si viene `request.getSportCode()`, validar con `sportCatalogService.resolveSportOrDefault(...)` y actualizar `athlete.setSportCode(...)`.
     * Validar y normalizar `primaryPosition` y `secondaryPosition` contra el deporte efectivo del atleta (si cambia el deporte y no se envía `primaryPosition`, validar que la posición actual siga siendo válida en el nuevo deporte).
   * En `getPublicAthleteBySlug(...)`: incluir `sportCode`, `sportName` y `lateralityLabel` en `PublicAthleteResponse`.
2. **`AuthService.java`:**
   * Inyectar `SportCatalogService`.
   * En `registerAdultAthlete(...)`: resolver `Sport` activo vía `sportCatalogService.resolveSportOrDefault(request.getSportCode())`, validar/normalizar `primaryPosition` y `secondaryPosition` contra dicho deporte y asignar `.sportCode(sport.getCode())` en `Athlete`.
3. **`AthleteCvPdfService.java`:**
   * Mostrar la disciplina deportiva en la cabecera/hero del CV PDF (`<DEPORTE> • <POSICIÓN> • Categoría ...`).
   * Reemplazar la etiqueta fija `"Pierna Hábil"` en `addTechnicalDataGrid(...)` por la etiqueta dinámica del deporte (`"Pierna hábil"` vs `"Perfil hábil"`).

---

## 5. Especificación Frontend (Angular 21.2 LTS — Standalone, `templateUrl` & `fe-desing.md`)

1. **`src/app/core/models/athlete.model.ts`:**
   * Agregar `sportCode?: string; sportName?: string; lateralityLabel?: string;` en `AthleteSummary`, `PublicAthleteResponse`, `CreateAthleteRequest` y `UpdateAthleteRequest`.
2. **`RegisterAthleteModalComponent` (Tutor):**
   * Inyectar `SportCatalogService`.
   * Selector visual de los 6 deportes (`sportCode`, por defecto `'FOOTBALL'`) con botones accesibles (`aria-pressed`, `:focus-visible`, `flex-wrap: wrap`).
   * Al cambiar deporte: actualizar dinámicamente `availablePositions`, ajustar `primaryPosition`, limpiar `secondaryPosition`, conmutar la etiqueta de lateralidad (`Pierna hábil` ↔ `Perfil hábil`) y recargar clubes filtrados vía `athleteService.getClubs(sportCode)`.
3. **`RegisterAthleteComponent` (Autoregistro Atleta Mayor de Edad):**
   * Inyectar `SportCatalogService`, implementar `OnInit`.
   * Agregar `sportCode: ['FOOTBALL', [Validators.required]]` en `sportsForm`, selector visual de 6 deportes, posiciones dinámicas canónicas por deporte, etiqueta dinámica `lateralityLabel` y envío de `sportCode` en `FormData`.
4. **`EditAthleteModalComponent`:**
   * Inyectar `SportCatalogService`.
   * Agregar `sportCode` en `editForm`, precargar desde `athlete.sportCode || 'FOOTBALL'`, actualizar posiciones/clubes/etiqueta de lateralidad dinámicamente y enviar `sportCode` en `UpdateAthleteRequest`.
5. **`TutorDashboardComponent`:**
   * Mostrar badge de disciplina deportiva en cada card de atleta y reemplazar `"Pie:"` por la etiqueta dinámica (`Pierna hábil:` / `Perfil hábil:`).
6. **`BentoProfileComponent` y `SeoService`:**
   * Mostrar badge de disciplina en el hero de la ficha Bento (`.positions-row`) y reemplazar `"Pie Hábil"` por `a.lateralityLabel || 'Pierna hábil'` en `.specs-grid`.
   * Actualizar `SeoService.setAthleteProfileMeta(...)` para incluir el deporte del atleta en `<title>`, `og:title`, `twitter:title` y `description`.

---

## 6. Plan de Pruebas y Validación

1. **Backend (`./mvnw test`):**
   * Pruebas de integración multideporte (`AthleteMultiSportIntegrationTest`): creación de atleta tutor (`VOLLEYBALL` + `Líbero`, `BASEBALL` + `Campocorto (Shortstop)`), autoregistro mayor de edad (`BASKETBALL` + `Base (Armador)`), edición de deporte/posición, rechazo `400` ante posición de otro deporte y validación de `GET /api/v1/athletes/public/{slug}` con `sportCode`, `sportName`, `lateralityLabel`.
   * Pruebas unitarias en `AthleteCvPdfServiceTest` validando generación para Fútbol (`Pierna hábil`) y Voleibol/Básquetbol (`Perfil hábil`).
   * Suite completa `./mvnw test`.
2. **Frontend (`npm test` + `npm run build -- --configuration=production`):**
   * Actualizar specs de `register-athlete-modal`, `register-athlete`, `edit-athlete-modal`, `bento-profile`, `tutor-dashboard` y `seo.service`.
   * Confirmar 0 plantillas inline, 0 errores de compilación SSR y cumplimiento de presupuestos CSS.

---

## 7. Checklist de Implementación Paso a Paso (Para el Agente Implementador)

- [x] **Paso 1 (Backend — Normalizador y DTOs):** Agregar `getSportDisplayName` en `AthleteFieldNormalizer` y campos `sportCode`/`sportName`/`lateralityLabel` en `CreateAthleteRequest`, `UpdateAthleteRequest`, `RegisterAdultAthleteRequest`, `AthleteResponse` y `PublicAthleteResponse`.
- [x] **Paso 2 (Backend — Servicios y PDF):** Actualizar `AthleteService`, `AuthService` y `AthleteCvPdfService` con validación estricta de deporte/posición, etiqueta dinámica de lateralidad y uso de `import` explícitos.
- [x] **Paso 3 (Backend — Pruebas Automatizadas):** Agregar `AthleteMultiSportIntegrationTest`, ampliar `AthleteCvPdfServiceTest` y ejecutar `./mvnw test` hasta confirmar 0 fallos.
- [x] **Paso 4 (Frontend — Modelos, `SeoService`, `BentoProfileComponent` y `TutorDashboardComponent`):** Actualizar `athlete.model.ts`, `SeoService`, `BentoProfileComponent` y `TutorDashboardComponent` con badge de deporte, etiqueta dinámica de lateralidad y meta-tags Open Graph SSR.
- [x] **Paso 5 (Frontend — Formularios Multideporte):** Actualizar `RegisterAthleteModalComponent`, `RegisterAthleteComponent` y `EditAthleteModalComponent` con selector de 6 deportes, posiciones dinámicas, clubes compatibles y etiqueta de lateralidad dinámica.
- [x] **Paso 6 (Frontend — Pruebas y Build SSR):** Actualizar specs unitarios, ejecutar `npm test` y `npm run build -- --configuration=production`.
- [x] **Paso 7 (Plan de Pruebas, PRs y Trello):** Generar `test/TS-95-test-plan-atletas-multideporte-registro-bento-pdf.md`, marcar checkboxes `[x]` en este plan, abrir PRs hacia `main` en `talentus-scout-be` y `talentus-scout-fe`, registrar docs en `main` del orquestador y mover `TS-95` a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Tutores y atletas mayores de edad seleccionan obligatoriamente el deporte al registrarse y las posiciones/clubes disponibles cambian dinámicamente según el deporte elegido.
- [x] El backend rechaza con `400 Bad Request` cualquier intento de registrar o actualizar una posición que no corresponda al deporte indicado.
- [x] En formularios, dashboard, ficha pública Bento y CV PDF se muestra `"Pierna hábil"` para Fútbol/Futsal y `"Perfil hábil"` para Voleibol, Básquetbol, Béisbol y Waterpolo.
- [x] El SSR de `/atleta/:slug` genera meta-tags Open Graph mencionando el deporte y posición correctos sin regresiones de privacidad LOPNNA.
- [x] Pruebas unitarias e integración verdes en backend y frontend, plan de pruebas en `test/`, PRs abiertos en ambos submódulos y tarjeta Trello en `in testing`.
