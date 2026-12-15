# Plan de Implementación: [TS-94] Arquitectura Multideporte: Modelo de Datos, Catálogo de Deportes/Posiciones y Clubes Polideportivos

**ID Tarea:** TS-94  
**Tarjeta Trello:** https://trello.com/c/vwUR3n73  
**Sprint Asignado:** Expansión Multideporte — Fase 1 (Cimientos de Datos, Catálogo y Clubes)  
**Fecha:** 2026-12-15  
**Estado del Plan:** IMPLEMENTADO Y VERIFICADO  
**Agente Revisor/Planificador:** `trello_planner`  

---

## 1. Identificación

* **ID:** `TS-94`
* **Título:** `[TS-94] Arquitectura Multideporte: Modelo de Datos, Catálogo de Deportes/Posiciones y Clubes Polideportivos`
* **Enlace Trello:** [https://trello.com/c/vwUR3n73](https://trello.com/c/vwUR3n73)
* **Repositorios Afectados:**
  * Migraciones DDL: `edgonbr88/talentus-scout-migrations` (`feature/TS-94-arquitectura-multideporte`)
  * Backend: `edgonbr88/talentus-scout-be` (`feature/TS-94-arquitectura-multideporte`)
  * Frontend: `edgonbr88/talentus-scout-fe` (`feature/TS-94-arquitectura-multideporte`)

---

## 2. Resumen y Contexto de Negocio

* **Justificación y Propuesta de Valor:**
  * Talentus Scout evoluciona de una plataforma exclusiva de fútbol juvenil a una plataforma **multideporte** abarcando inicialmente **6 disciplinas**: **Fútbol (`FOOTBALL`)**, **Futsal (`FUTSAL`)**, **Voleibol (`VOLLEYBALL`)**, **Básquetbol (`BASKETBALL`)**, **Béisbol (`BASEBALL`)** y **Waterpolo (`WATER_POLO`)**.
  * Esta tarea establece la base relacional, el catálogo oficial de 6 deportes y 42 posiciones canónicas, la regla de terminología dinámica de lateralidad (`"Pierna hábil"` en Fútbol/Futsal vs `"Perfil hábil"` en el resto), el soporte de **clubes polideportivos** (`N:M`) y la relación de deportes de interés para scouts (`N:M`), garantizando **100% retrocompatibilidad** mediante backfill automático a `FOOTBALL` para todos los atletas, clubes y scouts preexistentes.
* **Protección de Menores (LOPNNA Art. 65) e Integridad:**
  * Ningún atleta ni scout pierde visibilidad, consentimientos LOPNNA ni asociaciones históricas durante la migración.
  * El catálogo de deportes y posiciones (`GET /api/v1/sports`) es público (sin datos personales de menores) para hidratar formularios y filtros en SSR/CSR.

---

## 3. Arquitectura y Modelo de Datos (`talentus-scout-migrations`)

* **Política Estricta:** La migración `dbmate` se ejecuta y valida **EXCLUSIVAMENTE en PostgreSQL local (`talentus-postgres-dev`)**, jamás contra Neon DB productivo.
* **Archivo de Migración:** `talentus-scout-migrations/migrations/20261215120000_create_multisport_catalog_and_relations.sql`

```sql
-- migrate:up
CREATE TABLE IF NOT EXISTS public.sports (
    code VARCHAR(30) PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    laterality_label VARCHAR(40) NOT NULL,
    display_order INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.sport_positions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    sport_code VARCHAR(30) NOT NULL REFERENCES public.sports(code) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    display_order INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_sport_positions_sport_name UNIQUE (sport_code, name)
);

CREATE INDEX IF NOT EXISTS idx_sport_positions_sport_order
    ON public.sport_positions (sport_code, display_order);

-- Seed de los 6 deportes iniciales
INSERT INTO public.sports (code, name, laterality_label, display_order, is_active) VALUES
    ('FOOTBALL',   'Fútbol',     'Pierna hábil', 1, TRUE),
    ('FUTSAL',     'Futsal',     'Pierna hábil', 2, TRUE),
    ('VOLLEYBALL', 'Voleibol',   'Perfil hábil', 3, TRUE),
    ('BASKETBALL', 'Básquetbol', 'Perfil hábil', 4, TRUE),
    ('BASEBALL',   'Béisbol',    'Perfil hábil', 5, TRUE),
    ('WATER_POLO', 'Waterpolo',  'Perfil hábil', 6, TRUE)
ON CONFLICT (code) DO NOTHING;

-- Seed de las 42 posiciones canónicas (10 Fútbol, 6 Futsal, 5 Voleibol, 5 Básquetbol, 10 Béisbol, 6 Waterpolo)
INSERT INTO public.sport_positions (sport_code, name, display_order, is_active) VALUES
    ('FOOTBALL', 'Portero', 1, TRUE),
    ('FOOTBALL', 'Defensa Central', 2, TRUE),
    ('FOOTBALL', 'Lateral Derecho', 3, TRUE),
    ('FOOTBALL', 'Lateral Izquierdo', 4, TRUE),
    ('FOOTBALL', 'Mediocampista Defensivo', 5, TRUE),
    ('FOOTBALL', 'Mediocampista Central', 6, TRUE),
    ('FOOTBALL', 'Mediocampista Ofensivo', 7, TRUE),
    ('FOOTBALL', 'Extremo Derecho', 8, TRUE),
    ('FOOTBALL', 'Extremo Izquierdo', 9, TRUE),
    ('FOOTBALL', 'Delantero Centro', 10, TRUE),
    ('FUTSAL', 'Portero', 1, TRUE),
    ('FUTSAL', 'Cierre (Fijo)', 2, TRUE),
    ('FUTSAL', 'Ala Derecho', 3, TRUE),
    ('FUTSAL', 'Ala Izquierdo', 4, TRUE),
    ('FUTSAL', 'Pívot', 5, TRUE),
    ('FUTSAL', 'Universal', 6, TRUE),
    ('VOLLEYBALL', 'Levantador (Armador)', 1, TRUE),
    ('VOLLEYBALL', 'Opuesto', 2, TRUE),
    ('VOLLEYBALL', 'Punta Receptor (Atacante Exterior)', 3, TRUE),
    ('VOLLEYBALL', 'Central (Bloqueador Central)', 4, TRUE),
    ('VOLLEYBALL', 'Líbero', 5, TRUE),
    ('BASKETBALL', 'Base (Armador)', 1, TRUE),
    ('BASKETBALL', 'Escolta', 2, TRUE),
    ('BASKETBALL', 'Alero', 3, TRUE),
    ('BASKETBALL', 'Ala-Pívot', 4, TRUE),
    ('BASKETBALL', 'Pívot (Centro)', 5, TRUE),
    ('BASEBALL', 'Lanzador (Pitcher)', 1, TRUE),
    ('BASEBALL', 'Receptor (Catcher)', 2, TRUE),
    ('BASEBALL', 'Primera Base (1B)', 3, TRUE),
    ('BASEBALL', 'Segunda Base (2B)', 4, TRUE),
    ('BASEBALL', 'Tercera Base (3B)', 5, TRUE),
    ('BASEBALL', 'Campocorto (Shortstop)', 6, TRUE),
    ('BASEBALL', 'Jardinero Izquierdo (LF)', 7, TRUE),
    ('BASEBALL', 'Jardinero Central (CF)', 8, TRUE),
    ('BASEBALL', 'Jardinero Derecho (RF)', 9, TRUE),
    ('BASEBALL', 'Bateador Designado / Utility', 10, TRUE),
    ('WATER_POLO', 'Portero', 1, TRUE),
    ('WATER_POLO', 'Boya (Centro Atacante)', 2, TRUE),
    ('WATER_POLO', 'Defensa de Boya (Marcador Central)', 3, TRUE),
    ('WATER_POLO', 'Extremo Derecho', 4, TRUE),
    ('WATER_POLO', 'Extremo Izquierdo', 5, TRUE),
    ('WATER_POLO', 'Lateral / Armador', 6, TRUE)
ON CONFLICT (sport_code, name) DO NOTHING;

-- Columna sport_code en athletes (default FOOTBALL para retrocompatibilidad)
ALTER TABLE public.athletes
    ADD COLUMN IF NOT EXISTS sport_code VARCHAR(30) NOT NULL DEFAULT 'FOOTBALL'
        REFERENCES public.sports(code);

CREATE INDEX IF NOT EXISTS idx_athletes_sport_directory
    ON public.athletes (sport_code, birth_date, primary_position, current_club_id);

-- Tabla puente N:M clubes polideportivos
CREATE TABLE IF NOT EXISTS public.club_organization_sports (
    club_id UUID NOT NULL REFERENCES public.clubs_organizations(id) ON DELETE CASCADE,
    sport_code VARCHAR(30) NOT NULL REFERENCES public.sports(code) ON DELETE RESTRICT,
    PRIMARY KEY (club_id, sport_code)
);

CREATE INDEX IF NOT EXISTS idx_club_organization_sports_sport
    ON public.club_organization_sports (sport_code);

INSERT INTO public.club_organization_sports (club_id, sport_code)
SELECT id, 'FOOTBALL' FROM public.clubs_organizations
ON CONFLICT DO NOTHING;

-- Tabla puente N:M deportes de interés por scout
CREATE TABLE IF NOT EXISTS public.scout_profile_sports (
    scout_profile_id UUID NOT NULL REFERENCES public.scout_profiles(id) ON DELETE CASCADE,
    sport_code VARCHAR(30) NOT NULL REFERENCES public.sports(code) ON DELETE RESTRICT,
    PRIMARY KEY (scout_profile_id, sport_code)
);

CREATE INDEX IF NOT EXISTS idx_scout_profile_sports_sport
    ON public.scout_profile_sports (sport_code);

INSERT INTO public.scout_profile_sports (scout_profile_id, sport_code)
SELECT id, 'FOOTBALL' FROM public.scout_profiles
ON CONFLICT DO NOTHING;

-- migrate:down
DROP INDEX IF EXISTS public.idx_scout_profile_sports_sport;
DROP TABLE IF EXISTS public.scout_profile_sports;
DROP INDEX IF EXISTS public.idx_club_organization_sports_sport;
DROP TABLE IF EXISTS public.club_organization_sports;
DROP INDEX IF EXISTS public.idx_athletes_sport_directory;
ALTER TABLE public.athletes DROP COLUMN IF EXISTS sport_code;
DROP INDEX IF EXISTS public.idx_sport_positions_sport_order;
DROP TABLE IF EXISTS public.sport_positions;
DROP TABLE IF EXISTS public.sports;
```

---

## 4. Especificación Backend (Spring Boot / Java 21 / Project Lombok)

Todas las entidades y DTOs usan obligatoriamente Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`).

### 4.1. Nuevas Clases a Crear en `talentus-scout-be`
1. **`com.talentus.scout.domain.entity.Sport`:** Entidad `@Entity @Table(name = "sports")` (`code`, `name`, `lateralityLabel`, `displayOrder`, `active`, `createdAt`, `@OneToMany` ordenada `positions`).
2. **`com.talentus.scout.domain.entity.SportPosition`:** Entidad `@Entity @Table(name = "sport_positions")` (`id`, `sport`, `name`, `displayOrder`, `active`).
3. **`com.talentus.scout.repository.SportRepository` y `SportPositionRepository`:** Consultas ordenadas (`findByActiveTrueOrderByDisplayOrderAsc()`, `findBySportCodeAndActiveTrueOrderByDisplayOrderAsc(String sportCode)`, `findByCodeInAndActiveTrue(Collection<String> codes)`).
4. **`com.talentus.scout.web.dto.sport.SportPositionDto` y `SportResponse`:** DTOs Lombok `@Builder` con `code`, `name`, `lateralityLabel`, `displayOrder`, `positions`.
5. **`com.talentus.scout.service.SportCatalogService`:**
   * `getActiveSports()`: retorna los 6 deportes con sus posiciones ordenadas.
   * `resolveSportOrDefault(String sportCode)`: normaliza/resuelve a `Sport` (`FOOTBALL` si nulo/vacío, `400 IllegalArgumentException` si el código no existe o está inactivo).
   * `resolveSportsOrDefault(Collection<String> sportCodes)`: resuelve conjunto no vacío de `Sport` activos (por defecto `{FOOTBALL}` cuando la lista viene nula/vacía en llamadas legacy, validando cada código cuando viene informada).
6. **`com.talentus.scout.web.controller.SportController`:**
   * `GET /api/v1/sports` → `200 OK` `List<SportResponse>`.

### 4.2. Clases Existentes a Modificar en `talentus-scout-be`
1. **`SecurityConfig.java`:** Permitir acceso público a `"/api/v1/sports/**"`.
2. **`Athlete.java`:** Agregar columna `sport_code` (`@Builder.Default @Column(name = "sport_code", nullable = false, length = 30) private String sportCode = "FOOTBALL";` + `@ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "sport_code", insertable = false, updatable = false) private Sport sport;`) para mantener 100% retrocompatibilidad en builders/tests existentes sin requerir que cada test construya un `Sport` en memoria.
3. **`ClubOrganization.java`:** Agregar relación `@ManyToMany(fetch = FetchType.EAGER) @JoinTable(name = "club_organization_sports", joinColumns = @JoinColumn(name = "club_id"), inverseJoinColumns = @JoinColumn(name = "sport_code")) @Builder.Default private Set<Sport> sports = new LinkedHashSet<>();` y helper `getSportCodes()` ordenado por `displayOrder`.
4. **`ScoutProfile.java`:** Agregar relación `@ManyToMany(fetch = FetchType.LAZY) @JoinTable(name = "scout_profile_sports", joinColumns = @JoinColumn(name = "scout_profile_id"), inverseJoinColumns = @JoinColumn(name = "sport_code")) @Builder.Default private Set<Sport> interestedSports = new LinkedHashSet<>();`.
5. **`ClubOrganizationRepository.java`, `ClubService.java`, `ClubController.java`, `ClubResponse.java`:**
   * `GET /api/v1/clubs?sportCode={opcional}`: si `sportCode` viene informado, valida el deporte y devuelve únicamente clubes asociados a ese deporte ordenados alfabéticamente; si no viene, devuelve todos los clubes.
   * `ClubResponse` expone `List<String> sportCodes` (y al crear un club comunitario en `getOrCreateCustomClub`, asocia por defecto `FOOTBALL` o el deporte indicado).
6. **`AdminClubController.java`, `AdminClubService.java`, `CreateClubRequest.java`, `UpdateClubRequest.java`, `AdminClubResponse.java`:**
   * `GET /api/v1/admin/clubs?search=&status=&sportCode=`: agrega filtro opcional por `sportCode` vía `Specification` con `JOIN` sobre `sports` + `query.distinct(true)`.
   * `CreateClubRequest` y `UpdateClubRequest`: aceptan `List<String> sportCodes` (si viene vacío/nulo en `createClub` aplica `FOOTBALL` por defecto; si se envía una lista vacía explícita en actualización o códigos inválidos devuelve `400 Bad Request`).
   * `AdminClubResponse`: incluye `List<String> sportCodes` y `List<String> sportNames`.
7. **`AthleteFieldNormalizer.java`:**
   * Registrar los 6 deportes y sus 42 posiciones canónicas con sinónimos en español/inglés por deporte (`normalizePosition(String raw, String sportCode)`, `normalizeSportCode(String raw)`, `getCanonicalPositionsForSport(String sportCode)`, `getLateralityLabel(String sportCode)`, `getEquivalentPositionFilterValues(String raw, String sportCode)`), manteniendo 100% retrocompatibilidad en los métodos existentes de 1 argumento (`normalizePosition(raw)` delegando a `FOOTBALL`).

---

## 5. Especificación Frontend (Angular 21.2 LTS — Standalone & `frontend-design`)

### 5.1. Modelos y Servicios Centralizados (`src/app/core/`)
1. **`src/app/core/models/sport.model.ts`:**
   * `export type SportCode = 'FOOTBALL' | 'FUTSAL' | 'VOLLEYBALL' | 'BASKETBALL' | 'BASEBALL' | 'WATER_POLO' | string;`
   * `export interface SportPositionDto { id: string; name: string; displayOrder: number; }`
   * `export interface SportDto { code: SportCode; name: string; lateralityLabel: string; displayOrder: number; positions: SportPositionDto[]; }`
2. **`src/app/core/services/sport-catalog.service.ts`:**
   * Carga y cachea `GET /api/v1/sports` usando `shareReplay(1)` + signals reactivas (`sports`, `isLoaded`), exponiendo:
     * `loadSports(): Observable<SportDto[]>`
     * `getPositionsForSport(sportCode: string): string[]`
     * `getLateralityLabel(sportCode?: string | null): string` (`"Pierna hábil"` para `FOOTBALL`/`FUTSAL`; `"Perfil hábil"` para los demás)
     * `getSportName(sportCode?: string | null): string`
3. **`src/app/core/models/admin-club.model.ts` y `src/app/core/services/admin-club.service.ts`:**
   * Añadir `sportCodes?: string[];` y `sportNames?: string[];` en `AdminClub`, `sportCodes?: string[];` en `CreateClubPayload` / `UpdateClubPayload`, y parámetro opcional `sportCode?: string` en `AdminClubService.getClubs(...)`.
   * Añadir `sportCodes?: string[];` en `ClubDto` (`athlete.model.ts`) y parámetro opcional `sportCode?: string` en `AthleteService.getClubs(sportCode?: string)`.

### 5.2. Actualización UI en `AdminClubsComponent` (`fe-desing.md` & Separación `.html`/`.ts`)
* **Diseño y Contención (`frontend-design`):**
  * **Tabla de Clubes:** Bajo el nombre y código federativo del club (o en fila dedicada de metadatos `.club-sports-row` con `display: flex; flex-wrap: wrap; gap: 5px;`), mostrar badges compactos por deporte (paleta semántica sobria: fondo `#0F1B33`, borde `#273B63`, texto `#CBD5E1`, sin saturar ni deformar filas).
  * **Toolbar:** Añadir selector compacto de filtro por deporte (`Todos los deportes` + los 6 deportes) alineado con `.filter-pills` (`flex-wrap: wrap`).
  * **Modal Crear / Editar Club:** Añadir bloque `"Disciplinas Deportivas *"` con grilla de botones toggle multi-selección (`display: flex; flex-wrap: wrap; gap: 8px;`, foco visible `:focus-visible`, estado activo en verde cancha `#10B981` sobre `#0F2922`) permitiendo marcar 1 o más deportes (con validación de mínimo 1 deporte seleccionado y `FOOTBALL` preseleccionado al crear un nuevo club).
  * **Contención de Modal:** Garantizar que el modal de `AdminClubsComponent` cumpla `max-height: calc(100dvh - 2rem)`, header/footer fijos y scroll interno en `.modal-body` con `Escape` para cerrar.

---

## 6. Plan de Pruebas y Validación

1. **Migración Local (`dbmate` sobre `talentus-postgres-dev`):**
   * Ejecutar `dbmate up`, verificar las 6 filas en `sports`, 42 filas en `sport_positions`, backfill `FOOTBALL` en `athletes`, `club_organization_sports` y `scout_profile_sports`.
   * Validar reversibilidad (`dbmate down` + `dbmate up`) en PostgreSQL local.
2. **Backend (`./mvnw test`):**
   * `AthleteFieldNormalizerMultiSportTest`: pruebas unitarias de los 6 deportes, sinónimos por disciplina, rechazo de posiciones cruzadas (ej. `Líbero` en `FOOTBALL`) y etiquetas `"Pierna hábil"` vs `"Perfil hábil"`.
   * `SportCatalogAndMultiSportClubsIntegrationTest` (`@SpringBootTest` + `MockMvc`):
     * `GET /api/v1/sports` público devuelve los 6 deportes con 42 posiciones y `lateralityLabel` exacto.
     * `POST /api/v1/admin/clubs` y `PUT /api/v1/admin/clubs/{id}` con múltiples `sportCodes` (`["FOOTBALL", "FUTSAL", "BASKETBALL"]`), validación `400` ante código de deporte inválido.
     * `GET /api/v1/clubs?sportCode=BASKETBALL` y `GET /api/v1/admin/clubs?sportCode=BASKETBALL` retornan únicamente los clubes asociados a Básquetbol.
   * Ejecución de `AdminClubControllerTest` y suite de regresión backend.
3. **Frontend (`npm test` + `npm run build -- --configuration=production`):**
   * `sport-catalog.service.spec.ts`: caché HTTP de `/api/v1/sports`, `getPositionsForSport` y `getLateralityLabel`.
   * `admin-clubs.component.spec.ts`: renderizado de badges de deporte por club, filtro por deporte en toolbar, selección múltiple de deportes en modal crear/editar y validación de mínimo 1 deporte.

---

## 7. Checklist de Implementación Paso a Paso (Para el Agente Implementador)

- [x] **Paso 1 (Migración DDL Local):** Crear `20261215120000_create_multisport_catalog_and_relations.sql` en `talentus-scout-migrations/migrations/`, ejecutar `dbmate up` (y probar `down` + `up`) exclusivamente contra `talentus-postgres-dev` local y verificar conteos de tablas y backfill.
- [x] **Paso 2 (Backend — Entidades, Repositorios y Catálogo):** Crear `Sport`, `SportPosition`, `SportRepository`, `SportPositionRepository`, `SportPositionDto`, `SportResponse`, `SportCatalogService`, `SportController` y habilitar `/api/v1/sports/**` en `SecurityConfig`.
- [x] **Paso 3 (Backend — Normalizador y Relaciones Multideporte):** Evolucionar `AthleteFieldNormalizer` con los 6 deportes y 42 posiciones + sinónimos; actualizar `Athlete`, `ClubOrganization` y `ScoutProfile` con sus relaciones de deporte.
- [x] **Paso 4 (Backend — Clubes Polideportivos):** Actualizar `ClubOrganizationRepository`, `ClubService`, `ClubController`, `ClubResponse`, `AdminClubController`, `AdminClubService`, `CreateClubRequest`, `UpdateClubRequest` y `AdminClubResponse` con soporte `sportCodes` y filtro `?sportCode=`.
- [x] **Paso 5 (Backend — Pruebas Automatizadas):** Escribir `AthleteFieldNormalizerMultiSportTest` y `SportCatalogAndMultiSportClubsIntegrationTest`, ejecutar `./mvnw test` y confirmar 0 fallos.
- [x] **Paso 6 (Frontend — Catálogo y Modelos):** Crear `sport.model.ts`, `sport-catalog.service.ts` (+ spec), actualizar `admin-club.model.ts`, `admin-club.service.ts`, `athlete.model.ts` y `athlete.service.ts`.
- [x] **Paso 7 (Frontend — Mantenedor Admin de Clubes Polideportivos):** Actualizar `AdminClubsComponent` (`.ts`, `.html`, `.css`, `.spec.ts`) siguiendo `fe-desing.md` y separación estricta `.html`/`.ts`; validar `npm test` y `npm run build -- --configuration=production`.
- [x] **Paso 8 (Plan de Pruebas, PRs y Trello):** Generar `test/TS-94-test-plan-arquitectura-multideporte-catalogo-clubes.md`, marcar checkboxes de este plan, abrir Pull Requests hacia `main` en `talentus-scout-migrations`, `talentus-scout-be` y `talentus-scout-fe`, registrar `plans/` y `test/` en `main` del orquestador `Talentus-Scout`, y mover `TS-94` a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Migración `dbmate` validada (`up` y `down`) en PostgreSQL local (nunca Neon), creando `sports` (6), `sport_positions` (42), `athletes.sport_code`, `club_organization_sports` y `scout_profile_sports` con backfill a `'FOOTBALL'`.
- [x] `GET /api/v1/sports` público devuelve los 6 deportes con sus 42 posiciones oficiales ordenadas y la etiqueta exacta (`Pierna hábil` en Fútbol/Futsal; `Perfil hábil` en Voleibol, Básquetbol, Béisbol y Waterpolo).
- [x] `GET /api/v1/clubs?sportCode=...` y `GET /api/v1/admin/clubs?sportCode=...` filtran correctamente clubes polideportivos; Admin puede crear/editar clubes con 1 o más disciplinas desde `AdminClubsComponent`.
- [x] `AthleteFieldNormalizer` valida y normaliza posiciones por deporte sin romper compatibilidad con sinónimos históricos de fútbol.
- [x] Pruebas automatizadas en verde (`./mvnw test`, `npm test`, `npm run build -- --configuration=production`), plan de pruebas en `test/`, PRs abiertos en los 3 submódulos y tarjeta Trello movida a `in testing`.
