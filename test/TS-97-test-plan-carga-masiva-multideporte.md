# Plan de Pruebas — [TS-97] Soporte Multideporte en Carga Masiva de Atletas (Excel, CSV y Google Sheets)

* **ID de Tarea:** `TS-97`
* **Tarjeta Trello:** [TS-97 en Trello](https://trello.com/c/0uaE4Pd3)
* **Plan de Implementación:** [TS-97-plan-carga-masiva-multideporte.md](../plans/TS-97-plan-carga-masiva-multideporte.md)
* **Ramas de Implementación:**
  * Backend (`talentus-scout-be`): `feature/TS-97-bulk-import-multideporte`
  * Frontend (`talentus-scout-fe`): `feature/TS-97-bulk-import-multideporte`
  * Migraciones (`talentus-scout-migrations`): Sin cambios DDL (reutiliza `athletes.sport_code` de `TS-94`).

---

## 1. Alcance de las Pruebas

### 1.1. Backend (`talentus-scout-be` — Spring Boot 4 / Java 21)
* **DTOs:** `BulkImportRowDto` (`sportCode`), `GoogleSheetImportRequestDto` (`defaultSportCode`), `ScoutIndividualAthleteRequest` (`sportCode`).
* **Parser (`BulkImportParser`):**
  * 18 columnas oficiales incluyendo `deporte` y `pierna_o_perfil_habil`.
  * Alias retrocompatibles (`pie_dominante`, `pierna_habil`, `perfil_habil`, `pie_habil`, `pierna / perfil habil`, `disciplina`, `sport`, `sport_code`).
  * Sinónimos de deporte con/sin tilde (`Basquet`, `Baloncesto`, `Beisbol`, `Futbol Sala`, `Voley`, `Waterpolo`).
  * Validación por fila de `(sportCode, posicionPrincipal, posicionSecundaria)` con mensaje explícito incluyendo número de fila (`"Fila X: la posición '...' no es válida para <Deporte>"`).
* **Processor (`BulkImportProcessor`):**
  * Persistencia de `athlete.sportCode` y validación defensiva de coherencia por fila sin abortar filas válidas.
* **Service & Controller (`BulkImportService`, `BulkImportController`):**
  * `GET /api/v1/scout/bulk-import/template?format=xlsx|csv&sportCode=...` con desplegables Apache POI `DataValidation` para `Deporte`, posiciones oficiales del deporte solicitado y `Pierna / Perfil Hábil`.
  * `POST /api/v1/scout/bulk-import/upload` (`sportCode` opcional), `POST /api/v1/scout/bulk-import/google-sheet` (`defaultSportCode` opcional) y `POST /api/v1/scout/bulk-import/individual` (`sportCode` opcional).

### 1.2. Frontend (`talentus-scout-fe` — Angular 18+ SSR)
* **Modelos y Servicio:** `bulk-import.model.ts`, `bulk-import.service.ts`.
* **Componente:** `ScoutBulkImportComponent` (selector de disciplina para descarga de plantilla Excel/CSV y deporte por defecto, formulario individual multideporte con posiciones y lateralidad dinámicas).

---

## 2. Pruebas Automatizadas Ejecutadas

### 2.1. Backend (`talentus-scout-be`)
* **Comando ejecutado:**
  ```bash
  cd talentus-scout-be && ./mvnw test -Dtest="BulkImportParserTest,BulkImportProcessorTest,BulkImportServiceTemplateTest,BulkImportControllerIntegrationTest"
  ```
* **Resultados:** **22/22 pruebas exitosas (`0 Failures, 0 Errors, 0 Skipped`)**:
  * `BulkImportParserTest` (9/9): incluye multideporte con sinónimos, compatibilidad legacy de 17 columnas y error descriptivo por posición incompatible (`"Fila 5: la posición 'Líbero' no es válida para Fútbol"`).
  * `BulkImportServiceTemplateTest` (3/3): valida 7 reglas `DataValidation` en `.xlsx` (`deporte`, posiciones oficiales por deporte y `pierna_o_perfil_habil`), plantillas específicas para `BASEBALL` y `VOLLEYBALL`, y round-trip completo por `BulkImportParser`.
  * `BulkImportProcessorTest` (5/5): verifica persistencia de `sportCode` (`BASEBALL`) y omisión aislada de filas incompatibles sin abortar el lote.
  * `BulkImportControllerIntegrationTest` (5/5): verifica endpoints de carga masiva e individual de punta a punta.
* **Verificación de imports limpios:** `ZERO FQN VIOLATIONS`.

### 2.2. Frontend (`talentus-scout-fe`)
* **Comando pruebas unitarias:**
  ```bash
  cd talentus-scout-fe && npm test -- --watch=false --browsers=ChromeHeadless
  ```
  * **Resultado:** **252/252 pruebas unitarias exitosas** (incluye nuevo test TS-97 en `scout-bulk-import.component.spec.ts`).
* **Comando build de producción SSR:**
  ```bash
  cd talentus-scout-fe && npm run build -- --configuration=production
  ```
  * **Resultado:** Compilación SSR exitosa sin errores.
* **Verificación de separación HTML/TS:** `ZERO INLINE TEMPLATES`.

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Descarga de Plantillas por Deporte (`cURL`)
```bash
# Plantilla Excel para Béisbol (desplegables con posiciones oficiales de Béisbol)
curl -o plantilla_beisbol.xlsx \
  "http://localhost:8080/api/v1/scout/bulk-import/template?format=xlsx&sportCode=BASEBALL"

# Plantilla Excel para Voleibol
curl -o plantilla_voleibol.xlsx \
  "http://localhost:8080/api/v1/scout/bulk-import/template?format=xlsx&sportCode=VOLLEYBALL"
```

### 3.2. Verificación UI (`/scout/bulk-import`)
1. Seleccionar **Béisbol** en el selector `Disciplina:` de la cabecera y pulsar **Descargar Plantilla Excel** → verificar que el `.xlsx` contiene la columna `deporte`, `pierna_o_perfil_habil` y desplegables de posiciones de Béisbol.
2. Subir un `.xlsx`/`.csv` con filas de distintos deportes (incluyendo una fila con `Fútbol` + `Líbero`) → verificar que los atletas válidos se crean con su `sport_code` y la fila inválida aparece en **Ver detalle de omitidos** con mensaje claro por número de fila.
3. En la pestaña **Registro Individual**, cambiar **Disciplina deportiva** a **Béisbol** → verificar que las opciones de posición cambian a Béisbol y la etiqueta de lateralidad cambia a `Perfil hábil`.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| # | Criterio de Aceptación (DoD) | Evidencia | Estado |
|---|------------------------------|-----------|--------|
| 1 | Plantilla Excel para Béisbol/Voleibol incluye desplegables con posiciones oficiales del deporte, columna `deporte` y cabecera `pierna_o_perfil_habil`. | `BulkImportServiceTemplateTest` | ✅ Cumplido |
| 2 | Archivo Excel/CSV/Google Sheet multideporte crea atletas con `sport_code` y posiciones normalizadas. | `BulkImportParserTest`, `BulkImportProcessorTest` | ✅ Cumplido |
| 3 | Filas con posición incompatible con el deporte se omiten con mensaje descriptivo sin abortar las válidas. | `BulkImportParserTest`, `BulkImportProcessorTest` | ✅ Cumplido |
| 4 | Plantillas antiguas de fútbol (17 columnas sin `deporte`) siguen importándose con `FOOTBALL` por defecto. | `BulkImportParserTest` | ✅ Cumplido |
| 5 | Pruebas BE/FE verdes, build SSR limpio, plan de pruebas en `test/`, PRs abiertos y Trello en `in testing`. | `./mvnw test`, `npm test`, `npm run build` | ✅ Cumplido |
