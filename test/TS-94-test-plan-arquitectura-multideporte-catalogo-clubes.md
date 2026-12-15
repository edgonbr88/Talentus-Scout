# Plan de Pruebas — `[TS-94]` Arquitectura Multideporte: Modelo de Datos, Catálogo de Deportes/Posiciones y Clubes Polideportivos

* **ID de Historia:** `TS-94`
* **Tarjeta Trello:** `[TS-94] Arquitectura Multideporte: Modelo de Datos, Catálogo de Deportes/Posiciones y Clubes Polideportivos` (`https://trello.com/c/vwUR3n73`)
* **Plan de Implementación:** [TS-94-plan-arquitectura-multideporte-catalogo-clubes.md](file:///home/edgar/Talentus%20Scout/plans/TS-94-plan-arquitectura-multideporte-catalogo-clubes.md)
* **Fecha de Validación:** `2026-12-15`
* **Repositorios Impactados:** `talentus-scout-migrations`, `talentus-scout-be`, `talentus-scout-fe`

---

## 1. Alcance de las Pruebas

### 1.1. Base de Datos y Migraciones (`talentus-scout-migrations`)
* Migración `migrations/20261215120000_create_multisport_catalog_and_relations.sql` ejecutada exclusivamente en PostgreSQL local (`talentus-postgres-dev`, BD `talentus_scout_dev`).
* Tablas creadas y pobladas:
  * `public.sports`: 6 deportes activos ordenados (`FOOTBALL`, `FUTSAL`, `VOLLEYBALL`, `BASKETBALL`, `BASEBALL`, `WATER_POLO`).
  * `public.sport_positions`: 42 posiciones oficiales distribuidas (`FOOTBALL: 10`, `FUTSAL: 6`, `VOLLEYBALL: 5`, `BASKETBALL: 5`, `BASEBALL: 10`, `WATER_POLO: 6`).
  * Columna `public.athletes.sport_code` (`NOT NULL DEFAULT 'FOOTBALL'`, FK a `sports.code`) + índice compuesto `idx_athletes_sport_directory`.
  * Tablas puente `public.club_organization_sports` y `public.scout_profile_sports` con backfill automático a `'FOOTBALL'`.

### 1.2. Backend (`talentus-scout-be` — Spring Boot 4.1.3 / Java 21 / Hibernate 7)
* **Entidades JPA (Lombok):** `Sport`, `SportPosition`, actualización de `Athlete` (`sportCode` + relación LAZY a `Sport`), `ClubOrganization` (`@ManyToMany Set<Sport> sports`), `ScoutProfile` (`@ManyToMany Set<Sport> interestedSports`).
* **Repositorios:** `SportRepository`, `SportPositionRepository`, actualización de `ClubOrganizationRepository` (`findBySportCodeOrderByNameAsc`).
* **Catálogo y Seguridad:** `SportCatalogService`, `SportController` (`GET /api/v1/sports`), `SecurityConfig` (`permitAll()` en `/api/v1/sports/**`).
* **Normalizador Multideporte:** `AthleteFieldNormalizer` (6 deportes, 42 posiciones oficiales, sinónimos español/inglés por disciplina, etiquetas `"Pierna hábil"` / `"Perfil hábil"` y retrocompatibilidad completa con fútbol).
* **Clubes Polideportivos:** `ClubService`, `ClubController` (`GET /api/v1/clubs?sportCode=`), `ClubResponse` (`sportCodes`), `AdminClubService`, `AdminClubController` (`GET /api/v1/admin/clubs?sportCode=`, `POST`, `PUT`), `CreateClubRequest`, `UpdateClubRequest`, `AdminClubResponse` (`sportCodes`, `sportNames`).

### 1.3. Frontend (`talentus-scout-fe` — Angular 21.2 LTS SSR)
* Modelos y servicios: `sport.model.ts`, `SportCatalogService` (`GET /api/v1/sports` cacheado con `shareReplay(1)` + signals), `admin-club.model.ts`, `AdminClubService`, `athlete.model.ts` (`ClubDto.sportCodes`), `AthleteService.getClubs(sportCode?)`.
* UI de `AdminClubsComponent` (plantilla separada `.component.html`, directivas `fe-desing.md`):
  * Filtro desplegable por disciplina deportiva en toolbar.
  * Badges de disciplinas activas por cada club en la tabla.
  * Selector multi-selección de `"Disciplinas Deportivas *"` en el modal Crear/Editar con validación de mínimo 1 deporte, altura contenida (`calc(100dvh - 2rem)`), header/footer fijos, scroll interno, lock de scroll del `body` y cierre con `Escape`.

---

## 2. Pruebas Automatizadas Ejecutadas

| Capa | Suite / Comando | Resultado | Detalle |
| :--- | :--- | :---: | :--- |
| **Migrations (Local DB)** | `dbmate --no-dump-schema up` → `down` → `up` sobre `talentus-postgres-dev` | **PASS** | 6 deportes, 42 posiciones; backfill 100% verificado (`athletes: 1148/1148`, `clubs: 150/150`, `scouts: 392/392`). Reversibilidad `down`/`up` sin errores. |
| **Backend (TS-94 Unit + Integration)** | `./mvnw test -Dtest="AthleteFieldNormalizerMultiSportTest,SportCatalogAndMultiSportClubsIntegrationTest,AdminClubControllerTest"` | **PASS** | 14/14 pruebas en verde (6 unitarias normalizador multideporte, 3 integración catálogo y clubes polideportivos, 5 integración admin clubes). |
| **Backend (Regresión Completa)** | `./mvnw test` | **PASS** | 384/384 pruebas en verde tras estabilizar `AdminClubControllerTest` con filtro `search` determinista. |
| **Frontend (Unit Tests)** | `npm test` (Karma + ChromeHeadless) | **PASS** | `245 SUCCESS` (incluye `SportCatalogService` + `AdminClubsComponent` multideporte). |
| **Frontend (Build SSR Producción)** | `npm run build -- --configuration=production` | **PASS** | Exit code 0; 0 errores y 0 warnings en los componentes nuevos/modificados; CSS de `AdminClubsComponent` bajo el presupuesto de 20 kB. |

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Verificar el Catálogo Público de Deportes (`GET /api/v1/sports`)
```bash
curl -s http://localhost:8080/api/v1/sports | jq 'map({code, name, lateralityLabel, positionsCount: (.positions | length)})'
```
**Resultado esperado (`200 OK`, sin token JWT):**
```json
[
  { "code": "FOOTBALL",   "name": "Fútbol",     "lateralityLabel": "Pierna hábil", "positionsCount": 10 },
  { "code": "FUTSAL",     "name": "Futsal",     "lateralityLabel": "Pierna hábil", "positionsCount": 6  },
  { "code": "VOLLEYBALL", "name": "Voleibol",   "lateralityLabel": "Perfil hábil", "positionsCount": 5  },
  { "code": "BASKETBALL", "name": "Básquetbol", "lateralityLabel": "Perfil hábil", "positionsCount": 5  },
  { "code": "BASEBALL",   "name": "Béisbol",    "lateralityLabel": "Perfil hábil", "positionsCount": 10 },
  { "code": "WATER_POLO", "name": "Waterpolo",  "lateralityLabel": "Perfil hábil", "positionsCount": 6  }
]
```

### 3.2. Crear un Club Polideportivo desde Administración (`POST /api/v1/admin/clubs`)
*(Requiere `ADMIN_TOKEN` obtenido en `POST /api/v1/auth/login`)*
```bash
curl -s -X POST http://localhost:8080/api/v1/admin/clubs \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Polideportivo Central QA",
    "federationCode": "POLI-QA-01",
    "city": "Caracas",
    "state": "Miranda",
    "country": "Venezuela",
    "verifiedOfficial": true,
    "sportCodes": ["BASKETBALL", "VOLLEYBALL"]
  }' | jq '{id, name, sportCodes, sportNames}'
```
**Resultado esperado (`201 Created`):** `sportCodes: ["VOLLEYBALL", "BASKETBALL"]`, `sportNames: ["Voleibol", "Básquetbol"]`.

### 3.3. Validar Filtrado de Clubes por Deporte (Público y Admin)
```bash
# Público: debe incluir "Polideportivo Central QA"
curl -s "http://localhost:8080/api/v1/clubs?sportCode=BASKETBALL" | jq 'map(select(.name == "Polideportivo Central QA"))'

# Público: NO debe incluir "Polideportivo Central QA" en BASEBALL
curl -s "http://localhost:8080/api/v1/clubs?sportCode=BASEBALL" | jq 'map(select(.name == "Polideportivo Central QA"))'

# Admin: filtra por sportCode + search
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:8080/api/v1/admin/clubs?sportCode=VOLLEYBALL&search=Polideportivo" | jq '.content | map({name, sportNames})'
```

### 3.4. Validación de Rechazo ante Código de Deporte Inválido (`400 Bad Request`)
```bash
curl -i "http://localhost:8080/api/v1/clubs?sportCode=INVALID_SPORT"
```
**Resultado esperado:** `HTTP/1.1 400 Bad Request` con mensaje de error indicando que el deporte es inválido.

### 3.5. Verificación Visual en UI (`AdminClubsComponent`)
1. Ingresar como usuario `ADMIN` a `/admin/clubs`.
2. Confirmar que el selector **"Todos los deportes"** aparece en la barra de herramientas con las 6 disciplinas cargadas desde `/api/v1/sports`.
3. Verificar que cada fila muestra los chips de disciplinas activas del club debajo de su nombre sin desbordamiento horizontal.
4. Abrir **"Registrar Club Oficial"**:
   * Verificar que **"Fútbol"** viene preseleccionado por defecto.
   * Desmarcar todas las disciplinas e intentar guardar → aparece el mensaje `"Debe seleccionar al menos una disciplina deportiva."`.
   * Marcar **Básquetbol** y **Voleibol**, completar los campos y guardar → el club aparece con ambos badges y responde al filtro del toolbar.
5. Presionar tecla `Escape` con el modal abierto → el modal se cierra limpiamente y restaura el scroll de la página.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| # | Criterio de Aceptación | Estado | Evidencia |
| :-: | :--- | :---: | :--- |
| 1 | Migración `dbmate` validada (`up`/`down`) en PostgreSQL local (nunca Neon) con 6 deportes, 42 posiciones y backfill `'FOOTBALL'` en atletas, clubes y scouts. | **Cumplido** | `20261215120000_create_multisport_catalog_and_relations.sql` verificada localmente en `talentus-postgres-dev`. |
| 2 | `GET /api/v1/sports` público devuelve 6 deportes ordenados con sus 42 posiciones y `lateralityLabel` exacto (`Pierna hábil` vs `Perfil hábil`). | **Cumplido** | `SportCatalogAndMultiSportClubsIntegrationTest#getActiveSports_publicEndpoint_returnsSixSportsWithOrderedPositions`. |
| 3 | `GET /api/v1/clubs?sportCode=...` y `GET /api/v1/admin/clubs?sportCode=...` filtran clubes polideportivos; Admin crea/edita clubes con 1+ deportes en `AdminClubsComponent`. | **Cumplido** | `SportCatalogAndMultiSportClubsIntegrationTest`, `AdminClubsComponent` + `admin-clubs.component.spec.ts`. |
| 4 | `AthleteFieldNormalizer` valida y normaliza posiciones por deporte sin romper sinónimos históricos de fútbol. | **Cumplido** | `AthleteFieldNormalizerMultiSportTest` (6/6 tests) + suite histórica de atletas/bulk-import en verde. |
| 5 | Pruebas en verde (`./mvnw test`, `npm test`, `ng build --configuration=production`), documentación en `test/`, PRs en submódulos y Trello en `in testing`. | **Cumplido** | Evidencia de ejecuciones y PRs vinculados en la tarjeta de Trello. |

---

## 5. Casos Borde y Consideraciones de Seguridad Validadas

* **Retrocompatibilidad Legacy:** Llamadas sin `sportCodes` a `POST /api/v1/admin/clubs` y creación de clubes comunitarios vía `ClubService.getOrCreateCustomClub(...)` asignan automáticamente `FOOTBALL`; llamadas a `PUT /api/v1/admin/clubs/{id}` con `sportCodes = null` preservan las disciplinas actuales; enviar `sportCodes = []` explícito devuelve `400 Bad Request`.
* **Validación de Integridad de Posiciones Cruzadas:** `AthleteFieldNormalizer.normalizePosition("Lanzador (Pitcher)", "FOOTBALL")` y `normalizePosition("Delantero Centro", "BASKETBALL")` lanzan `IllegalArgumentException`.
* **Seguridad:** Solo `/api/v1/sports/**` (lectura pública de catálogo no sensible) fue expuesto en `SecurityConfig`; las operaciones administrativas de clubes siguen estrictamente protegidas por `@PreAuthorize("hasRole('ADMIN')")`.
* **Política Neon DB:** Ninguna migración fue ejecutada contra Neon producción; 100% validado contra PostgreSQL local Docker.
