# Plan de Pruebas y Verificación: [TS-101] Incorporación de Tenis al Ecosistema Multideporte, Atributos Técnicos JSONB, Filtros y Video Hero

**ID Tarea:** TS-101  
**Tarjeta Trello:** [https://trello.com/c/jLCJyDx0](https://trello.com/c/jLCJyDx0) (ID: `6b248e72537ea0acb18ab0bd`)  
**Plan de Implementación:** [TS-101-plan-incorporacion-tenis-multideporte.md](file:///home/edgar/Talentus%20Scout/plans/TS-101-plan-incorporacion-tenis-multideporte.md)  
**Fecha:** 2026-12-19  
**Responsable:** `trello_implementer`  

---

## 1. Alcance de las Pruebas

* **Base de datos (`talentus-scout-migrations` — PostgreSQL 16 local / Dbmate):**
  * Migración `20261219120000_add_tennis_sport_and_sport_attributes.sql`: inserción de `TENNIS` (`Tenis`, `Mano hábil`, `display_order = 7`), posición interna `'Tennis'` en `sport_positions`, columna `athletes.sport_attributes` (`JSONB NOT NULL DEFAULT '{}'::jsonb`) e índice `GIN` (`idx_athletes_sport_attributes_gin`).
* **Backend (`talentus-scout-be` — Spring Boot / Java 21):**
  * `AthleteFieldNormalizer`: catálogo de 7 deportes, 43 posiciones, normalización de sinónimos de Tenis, autocompletado `primaryPosition = "Tennis"` / `secondaryPosition = null`, normalización y validación de los 6 atributos opcionales (`backhandType`, `preferredSurface`, `utrRanking`, `federationRanking`, `playModality`, `playStyle`).
  * `Athlete` + DTOs (`CreateAthleteRequest`, `UpdateAthleteRequest`, `RegisterAdultAthleteRequest`, `AthleteResponse`, `PublicAthleteResponse`, `ScoutDirectoryAthleteItem`, `AthleteFilterCriteria`, `ScoutIndividualAthleteRequest`, `BulkImportRowDto`).
  * Servicios y Controllers: `AthleteService`, `AuthService` (`sportAttributes` y `sportAttributesJson` en `multipart/form-data`), `AthleteSpecifications.withSportAttribute` (`jsonb_extract_path_text`), `ScoutDirectoryController` / `ScoutDirectoryService` (`backhandType` y `preferredSurface`), `BulkImportParser` / `BulkImportService` / `BulkImportProcessor`, `AthleteCvPdfService`.
* **Frontend (`talentus-scout-fe` — Angular Standalone & SSR):**
  * Modelos y servicios: `sport.model.ts`, `athlete.model.ts`, `scout-directory.model.ts`, `bulk-import.model.ts`, `SportCatalogService`, `ScoutDirectoryService`, `SeoService`.
  * Formularios y Dashboard: `register-athlete-modal`, `edit-athlete-modal`, `tutor-dashboard`, `register-athlete` (+18), `scout-bulk-import` (ocultamiento de posición y bloque opcional de Tenis).
  * Directorio, Ficha Pública y Landing: `scout-directory` (filtros dinámicos `Tipo de revés` y `Superficie favorita`, tarjetas de Tenis sin posición `"Tennis"`), `bento-profile`, `LandingComponent` (7 disciplinas + demo Tenis), `index.html`, `app.component.html`, modales legales con `ITF` y video hero actualizado (`hero-multisport-loop.webm` / `.mp4` / `hero-multisport-poster.webp`).

---

## 2. Pruebas Automatizadas Ejecutadas

### 2.1. Migraciones Locales (PostgreSQL 16 + Dbmate)
* Comando ejecutado contra PostgreSQL local (`talentus_scout_dev`):
  ```bash
  DATABASE_URL="postgres://postgres:postgrespassword2026@localhost:5432/talentus_scout_dev?sslmode=disable" dbmate --migrations-dir "talentus-scout-migrations/migrations" --schema-file "talentus-scout-migrations/schema.sql" up
  DATABASE_URL="postgres://postgres:postgrespassword2026@localhost:5432/talentus_scout_dev?sslmode=disable" dbmate --migrations-dir "talentus-scout-migrations/migrations" --schema-file "talentus-scout-migrations/schema.sql" rollback
  DATABASE_URL="postgres://postgres:postgrespassword2026@localhost:5432/talentus_scout_dev?sslmode=disable" dbmate --migrations-dir "talentus-scout-migrations/migrations" --schema-file "talentus-scout-migrations/schema.sql" up
  ```
* **Resultado:** **PASS** (aplicación, rollback limpio y re-aplicación sin errores; Neon productivo no fue tocado).

### 2.2. Backend (`talentus-scout-be`)
* **Suite focalizada TS-101 (`./mvnw test -Dtest=AthleteFieldNormalizerMultiSportTest,SportCatalogAndMultiSportClubsIntegrationTest,AthleteMultiSportIntegrationTest,ScoutDirectoryIntegrationTest,BulkImportParserTest,AthleteCvPdfServiceTest`):**
  * `AthleteFieldNormalizerMultiSportTest`: **7/7 PASS** (7 deportes, 43 posiciones, `"Mano hábil"`, `TENNIS` round-trip, normalización y rango `utrRanking`).
  * `SportCatalogAndMultiSportClubsIntegrationTest`: **2/2 PASS** (`GET /api/v1/sports` retorna 7 deportes ordenados con `TENNIS` al final).
  * `AthleteMultiSportIntegrationTest`: **4/4 PASS** (creación/edición de atleta `TENNIS` sin `primaryPosition` explícito, persistencia JSONB, exposición en perfil público y limpieza de `sportAttributes` al cambiar de deporte).
  * `ScoutDirectoryIntegrationTest`: **21/21 PASS** (incluyendo filtro `sportCode=TENNIS&backhandType=DOS_MANOS&preferredSurface=ARCILLA` sobre `jsonb_extract_path_text`).
  * `BulkImportParserTest`: **10/10 PASS** (parseo CSV de Tenis con `posicion_principal` vacía y 6 columnas opcionales de Tenis).
  * `AthleteCvPdfServiceTest`: **5/5 PASS** (generación de CV PDF para atleta de Tenis con atributos técnicos sin imprimir posición).
  * **Total suite TS-101:** **50/50 PASS** (0 fallos, 0 errores).
* **Nota sobre corrida completa previa (`./mvnw test`, 423 tests):** 421/423 PASS; se detectó 1 fallo preexistente en `AdminPaymentGatewayConfigControllerTest.updateGatewaySettings_asAdmin_success:149` ajeno a TS-101 (causado por `GEOIP_DEV_DEFAULT_COUNTRY: CL` introducido en `TS-99` donde Zelle está deshabilitado por defecto para Chile).

### 2.3. Frontend (`talentus-scout-fe`)
* **Tests unitarios Karma / ChromeHeadless (`npm test -- --watch=false --browsers=ChromeHeadless`):**
  * **258/258 PASS** (`sport-catalog.service.spec.ts`, `seo.service.spec.ts`, `landing.component.spec.ts`, `scout-directory.component.spec.ts`, `app.component.spec.ts` y resto de la suite).
* **Build de Producción + SSR (`npm run build`):**
  * **PASS** (generación de bundles y prerenderizado estático sin errores de compilación).
* **Activos de Video Hero:**
  * `hero-multisport-loop.mp4`: `1.9 MB` (<= 4.5 MB).
  * `hero-multisport-loop.webm`: `2.0 MB` (<= 3.5 MB).
  * `hero-multisport-poster.webp`: `82 KB` (<= 180 KB).

---

## 3. Guía de Pruebas Manuales y Verificación Paso a Paso

### 3.1. Endpoints REST (`cURL`)

```bash
# 1. Verificar catálogo público con 7 disciplinas (TENNIS en displayOrder 7)
curl -s http://localhost:8080/api/v1/sports | jq '.[] | {code, name, lateralityLabel, displayOrder}'

# 2. Tutor registra atleta de Tenis sin enviar posición y con atributos técnicos opcionales
curl -s -X POST http://localhost:8080/api/v1/athletes \
  -H "Authorization: Bearer $TUTOR_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Camila",
    "lastName": "Herrera",
    "birthDate": "2010-06-15",
    "gender": "FEMALE",
    "sportCode": "TENNIS",
    "preferredFoot": "DERECHO",
    "nationality": "Venezuela",
    "sportAttributes": {
      "backhandType": "DOS_MANOS",
      "preferredSurface": "ARCILLA",
      "utrRanking": 8.40,
      "federationRanking": "ITF #412",
      "playModality": "SINGLES",
      "playStyle": "ALL_COURT"
    }
  }' | jq
# Esperado: HTTP 201 Created, primaryPosition="Tennis", lateralityLabel="Mano hábil", sportAttributes poblado.

# 3. Filtrar en el directorio de scouts por Tenis + Tipo de revés + Superficie favorita
curl -s "http://localhost:8080/api/v1/scouts/directory?sportCode=TENNIS&backhandType=DOS_MANOS&preferredSurface=ARCILLA" \
  -H "Authorization: Bearer $SCOUT_JWT" | jq '.content[] | {firstName, sportCode, lateralityLabel, sportAttributes}'
# Esperado: HTTP 200 OK con los atletas coincidentes.

# 4. Descargar plantilla CSV de carga masiva para Tenis
curl -s -H "Authorization: Bearer $SCOUT_JWT" \
  "http://localhost:8080/api/v1/scouts/bulk-import/template?format=csv&sportCode=TENNIS"
```

### 3.2. Flujos de Interfaz Web (Angular SSR)
1. **Homepage (`/`):** Verificar que el badge indica `7 Disciplinas Federadas`, el copy incluye **Tenis**, la banda interactiva lista las 7 disciplinas, al pulsar `Tenis` la tarjeta demo Bento muestra `Camila Herrera` con `Mano hábil: Diestra` y `UTR 8.40`, y el video hero reproduce la escena de Tenis sin rostros de menores.
2. **Registro de Atleta por Tutor (`/dashboard` → `+ Registrar Atleta`) y Edición:** Seleccionar `Tenis`, confirmar que los campos de posición desaparecen, la etiqueta cambia a `Mano hábil` y aparece el panel opcional `Perfil Técnico de Tenis`. Guardar y verificar que en la tarjeta del dashboard no se muestra `"Tennis"` como posición.
3. **Registro Atleta +18 (`/register-athlete`):** En el paso 2, seleccionar `Tenis`, completar campos opcionales y enviar; verificar creación exitosa.
4. **Directorio de Scouts (`/scout/directory`):** Seleccionar `Tenis` (o usar un scout suscrito a Tenis), abrir `Filtros tácticos` y verificar que `Posición táctica` está oculto y aparecen `Tipo de revés` y `Superficie favorita`. Confirmar que las cards de atletas de Tenis nunca muestran `"Tennis"` como posición, sino chips de atributos técnicos.
5. **Ficha Pública Bento (`/atleta/:slug`) y CV PDF:** Verificar que no muestra `"Tennis"` como posición, sino `Tenis`, `Mano hábil` y el bloque `Perfil técnico de tenis` con los datos informados; descargar CV PDF y confirmar ausencia de filas de posición.

---

## 4. Matriz de Criterios de Aceptación (DoD)

- [x] Migración Dbmate ejecutada y revertible limpiamente en PostgreSQL local (sin tocar Neon productivo).
- [x] `GET /api/v1/sports` expone las 7 disciplinas activas ordenadas con `TENNIS` (`Tenis`, `Mano hábil`, `displayOrder = 7`).
- [x] Tutores, atletas (+18) y scouts (carga individual y masiva) pueden registrar y editar atletas de `TENNIS` sin campos de posición visibles (`primary_position = "Tennis"` interno automático) y con los 6 atributos opcionales persistidos en `athletes.sport_attributes` (JSONB).
- [x] Directorio de scouts oculta el filtro de posición cuando `Tenis` está activo, habilita filtros funcionales por `Tipo de revés` y `Superficie favorita`, y las cards de Tenis nunca muestran `"Tennis"` como posición.
- [x] Ficha pública Bento, Dashboard del tutor, SEO SSR y CV Deportivo PDF ocultan posición para atletas de Tenis y presentan `Mano hábil` junto a los atributos técnicos de Tenis completados.
- [x] Homepage muestra las 7 disciplinas interactivas (con demo Bento de Tenis), video hero multideporte actualizado con 7ª escena de Tenis sin rostros de menores dentro de presupuestos de tamaño, y textos legales/SEO actualizados con Tenis e `ITF`.
- [x] Compilación y suites automatizadas en verde (`50/50` en suite TS-101 Backend, `258/258` en Frontend + `npm run build`).

---

## 5. Casos Borde y Validaciones Críticas

* **Seguridad y Protección de Menores (LOPNNA Art. 65 / ITF):** El registro de menores permanece exclusivo bajo cuenta de tutor legal con consentimiento registrado y contacto canalizado solo vía WhatsApp del tutor. El video hero mantiene encuadre estricto en raqueta/pelota/pista sin rostros de menores.
* **Validación de `sport_attributes` JSONB:** Claves desconocidas fuera de los 6 atributos permitidos de Tenis son ignoradas; `utrRanking` fuera de `[1.00, 16.50]` y `federationRanking` > 80 caracteres retornan `400 Bad Request`; cambiar de `TENNIS` a un deporte de equipo limpia `sport_attributes` a `{}`.
* **Retrocompatibilidad de Carga Masiva:** Las 6 columnas de Tenis en CSV/Excel son opcionales; las plantillas previas de otros deportes mantienen su estructura original sin rupturas.
