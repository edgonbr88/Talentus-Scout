# Plan de Implementación: [TS-97] Soporte Multideporte en Carga Masiva de Atletas (Excel, CSV y Google Sheets)

**ID Tarea:** TS-97  
**Tarjeta Trello:** https://trello.com/c/0uaE4Pd3  
**Sprint Asignado:** Expansión Multideporte — Fase 4 (Carga Masiva y Registro Individual Multideporte)  
**Fecha:** 2026-12-15  
**Estado del Plan:** IMPLEMENTADO Y VERIFICADO  
**Agente Revisor/Planificador:** `trello_planner`  

---

## 1. Identificación

* **ID:** `TS-97`
* **Título:** `[TS-97] Soporte Multideporte en Carga Masiva de Atletas (Excel, CSV y Google Sheets)`
* **Dependencias:** `TS-94` (Catálogo de 6 deportes y 42 posiciones), `TS-95` (Atletas multideporte).
* **Repositorios afectados:**
  * `talentus-scout-be` → rama `feature/TS-97-bulk-import-multideporte`
  * `talentus-scout-fe` → rama `feature/TS-97-bulk-import-multideporte`
  * `talentus-scout-migrations` → Sin cambios DDL (reutiliza `athletes.sport_code` de `TS-94`).

---

## 2. Resumen y Contexto de Negocio

* Los clubes, academias y asociaciones deportivas utilizan la carga masiva (Excel `.xlsx`, `.csv`, Google Sheets) y el registro individual de scout para incorporar planteles completos.
* Con la expansión a 6 disciplinas (`Fútbol`, `Futsal`, `Voleibol`, `Básquetbol`, `Béisbol`, `Waterpolo`), el importador debe:
  1. Generar plantillas Excel/CSV por disciplina con desplegables Apache POI (`DataValidation`) de las posiciones oficiales de ese deporte, la columna `deporte` y la cabecera inclusiva `pierna_o_perfil_habil` (`Pierna / Perfil Hábil`).
  2. Reconocer la columna `deporte` con sinónimos (con/sin tilde) y mantener 100% de retrocompatibilidad con plantillas antiguas de fútbol de 17 columnas (`pie_dominante` sin columna `deporte`, asignando el deporte por defecto seleccionado o `FOOTBALL`).
  3. Validar estrictamente la coherencia `(Deporte, Posición Principal, Posición Secundaria)` por fila, rechazando filas incompatibles con mensaje descriptivo (incluyendo número de fila) sin abortar las filas válidas del lote.

---

## 3. Arquitectura y Modelo de Datos

* Sin migraciones DDL nuevas. Se reutiliza `athletes.sport_code` (`NOT NULL DEFAULT 'FOOTBALL'`) creado en `TS-94`.

---

## 4. Especificación Backend (Spring Boot / Java 21 / Lombok)

1. **DTOs (`src/main/java/com/talentus/scout/web/dto/bulkimport/`):**
   * `BulkImportRowDto`: añadir `sportCode`.
   * `GoogleSheetImportRequestDto`: añadir `defaultSportCode` opcional.
   * `ScoutIndividualAthleteRequest`: añadir `sportCode` opcional (default `FOOTBALL`).
2. **Parser (`BulkImportParser.java`):**
   * Definir `EXPECTED_HEADERS` de 18 columnas para nuevas plantillas: incluye `deporte` y `pierna_o_perfil_habil`.
   * Aceptar alias retrocompatibles de encabezados (`deporte`/`disciplina`/`sport`/`sport_code`; `pierna_o_perfil_habil`/`pie_dominante`/`pierna_habil`/`perfil_habil`/`pie_habil`/`pierna / perfil habil`).
   * Si falta la columna `deporte` o viene vacía en una fila, aplicar `defaultSportCode` (default `FOOTBALL`).
   * Validar `sportCode`, `posicion_principal` y `posicion_secundaria` contra `AthleteFieldNormalizer`; si una posición no pertenece al deporte, registrar error descriptivo con número de fila (`"Fila X: la posición '...' no es válida para <Deporte>..."`).
3. **Processor (`BulkImportProcessor.java`):**
   * Validar defensivamente coherencia `(sportCode, posicionPrincipal, posicionSecundaria)` si una fila llega directamente sin error de parseo.
   * Persistir `athlete.sportCode` en `createAndSaveAthlete(...)`.
4. **Service y Controller (`BulkImportService.java`, `BulkImportController.java`):**
   * `GET /api/v1/scout/bulk-import/template?format=xlsx|csv&sportCode=...`: genera plantilla Excel/CSV adaptada al deporte solicitado con validaciones desplegables de deporte, posiciones oficiales del deporte y fila ejemplo coherente.
   * `POST /api/v1/scout/bulk-import/upload`: acepta param opcional `sportCode` (deporte por defecto si el archivo omite columna `deporte`).
   * `POST /api/v1/scout/bulk-import/google-sheet`: pasa `defaultSportCode` al parser.
   * `POST /api/v1/scout/bulk-import/individual`: normaliza `sportCode` y valida posiciones contra ese deporte.
   * Regla estricta: **cero FQNs inline**, todos los imports explícitos en cabecera.

---

## 5. Especificación Frontend (Angular 18+ Standalone / `templateUrl` / `fe-desing.md`)

1. **Modelos y Servicio (`bulk-import.model.ts`, `bulk-import.service.ts`):**
   * Soportar `sportCode` en `downloadTemplate(format, sportCode)`, `uploadFile(file, sportCode)`, `importGoogleSheet(sheetUrlOrId, defaultSportCode)` y `ScoutIndividualAthleteRequest`.
2. **Componente (`ScoutBulkImportComponent` — `.ts`, `.html`, `.css`):**
   * Inyectar `SportCatalogService` y cargar el catálogo de los 6 deportes.
   * Selector de disciplina en cabecera junto a botones de descarga de plantilla Excel/CSV (`Plantilla para: <Deporte>`), precargado con el primer deporte de interés del scout (o `FOOTBALL`).
   * Selector opcional de deporte por defecto en pestañas de Archivo Local y Google Sheets para compatibilidad con hojas antiguas sin columna `deporte`.
   * Pestaña **Registro Individual**: añadir selector `Disciplina deportiva *`, adaptar dinámicamente posiciones y etiqueta `Pierna hábil` / `Perfil hábil`.

---

## 6. Plan de Pruebas y Validación

1. **Backend (`./mvnw test`):**
   * `BulkImportServiceTemplateTest`: validar generación de plantillas `.xlsx` y `.csv` para `BASEBALL`, `VOLLEYBALL` y `FOOTBALL` (desplegables de posiciones oficiales, columna `deporte`, cabecera `pierna_o_perfil_habil`).
   * `BulkImportParserTest`: validar archivos multideporte con sinónimos (`Basquet`, `Beisbol`, `Futbol Sala`, `Voley`, `Waterpolo`), retrocompatibilidad con plantillas legacy de 17 columnas (`pie_dominante` sin `deporte`), y rechazo por fila de posición incompatible (`"Fila 4: la posición 'Líbero' no es válida para Fútbol"`).
   * `BulkImportProcessorTest`: validar persistencia de `sportCode` en atletas multideporte y omisión aislada de filas con posición incompatible sin abortar filas válidas.
   * Suite completa `./mvnw test`.
2. **Frontend (`npm test` + `npm run build -- --configuration=production`):**
   * Actualizar `scout-bulk-import.component.spec.ts` verificando descarga de plantilla por deporte, envío de `sportCode` en carga de archivo/Google Sheet y formulario individual multideporte.

---

## 7. Checklist de Implementación Paso a Paso

- [x] **Paso 1 (Backend — DTOs, Parser y Processor):** Actualizar `BulkImportRowDto`, `GoogleSheetImportRequestDto`, `ScoutIndividualAthleteRequest`, `BulkImportParser` y `BulkImportProcessor`.
- [x] **Paso 2 (Backend — Plantillas Excel/CSV y Controller):** Actualizar `BulkImportService` y `BulkImportController` (`?sportCode=`, `DataValidation` dinámico por deporte, imports limpios sin FQN).
- [x] **Paso 3 (Backend — Pruebas Automatizadas):** Actualizar/ampliar `BulkImportParserTest`, `BulkImportProcessorTest` y `BulkImportServiceTemplateTest`, y ejecutar `./mvnw test` con 0 fallos.
- [x] **Paso 4 (Frontend — Modelos, Servicio y UI):** Actualizar `bulk-import.model.ts`, `bulk-import.service.ts` y `ScoutBulkImportComponent` (`.ts`, `.html`, `.css`).
- [x] **Paso 5 (Frontend — Pruebas y Build SSR):** Actualizar `scout-bulk-import.component.spec.ts`, ejecutar `npm test` y `npm run build -- --configuration=production`.
- [x] **Paso 6 (Documentación, PRs y Trello):** Crear `test/TS-97-test-plan-carga-masiva-multideporte.md`, marcar checklist `[x]`, abrir PRs a `main` en `talentus-scout-be` y `talentus-scout-fe`, subir docs a `main` del orquestador y mover `TS-97` a `in testing`.

---

## 8. Criterios de Aceptación (DoD)

- [x] Descargar la plantilla Excel para `Béisbol` o `Voleibol` incluye en sus desplegables las posiciones oficiales de ese deporte, la columna `deporte` y la cabecera inclusiva `pierna_o_perfil_habil` (`Pierna / Perfil Hábil`).
- [x] Cargar un archivo Excel/CSV/Google Sheet con atletas de distintos deportes crea correctamente cada atleta con su `sport_code` y posiciones normalizadas.
- [x] Filas con una posición incompatible con el deporte declarado son rechazadas con error descriptivo sin abortar las filas válidas.
- [x] Plantillas antiguas de fútbol sin columna `deporte` continúan importándose correctamente con `FOOTBALL` por defecto.
- [x] Pruebas unitarias e integración en verde en Backend y Frontend, build SSR limpio, plan de pruebas en `test/`, PRs abiertos y Trello en `in testing`.
