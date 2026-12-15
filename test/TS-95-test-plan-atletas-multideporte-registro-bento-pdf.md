# Plan de Pruebas — `[TS-95]` Registro, Edición, Ficha Pública Bento y CV PDF Multideporte para Atletas y Tutores

* **ID de Historia:** `TS-95`
* **Tarjeta Trello:** `[TS-95] Registro, Edición, Ficha Pública Bento y CV PDF Multideporte para Atletas y Tutores` (`https://trello.com/c/pIU3UpFO`)
* **Plan de Implementación:** [TS-95-plan-atletas-multideporte-registro-bento-pdf.md](file:///home/edgar/Talentus%20Scout/plans/TS-95-plan-atletas-multideporte-registro-bento-pdf.md)
* **Fecha de Validación:** `2026-12-15`
* **Repositorios Impactados:** `talentus-scout-be`, `talentus-scout-fe` (sin cambios DDL adicionales; reutiliza `TS-94`).

---

## 1. Alcance de las Pruebas

### 1.1. Backend (`talentus-scout-be` — Spring Boot 4.1.3 / Java 21 / Lombok)
* **Normalizador y DTOs:** `AthleteFieldNormalizer.getSportDisplayName`, `CreateAthleteRequest`, `UpdateAthleteRequest`, `RegisterAdultAthleteRequest` (`sportCode`), `AthleteResponse` y `PublicAthleteResponse` (`sportCode`, `sportName`, `lateralityLabel`).
* **Servicios:**
  * `AthleteService.createAthlete` y `AthleteService.updateAthlete`: validación estricta de `sportCode` activo vía `SportCatalogService`, validación/normalización de `primaryPosition` y `secondaryPosition` contra dicho deporte, rechazo `400 Bad Request` ante posiciones cruzadas de otro deporte, asociación automática de deporte al crear club comunitario y enriquecimiento de `PublicAthleteResponse`.
  * `AuthService.registerAdultAthlete`: soporte de `sportCode` y validación de posiciones oficiales en autoregistro de mayores de edad (`JSON` y `multipart/form-data`).
  * `AthleteCvPdfService`: inclusión de la disciplina deportiva en el hero del PDF y etiqueta dinámica `"Pierna hábil"` / `"Perfil hábil"` en la grilla técnica.

### 1.2. Frontend (`talentus-scout-fe` — Angular 21.2 LTS SSR)
* **Modelos y SEO:** `athlete.model.ts` (`sportCode`, `sportName`, `lateralityLabel`) y `SeoService.setAthleteProfileMeta(...)` incluyendo el deporte del atleta en `<title>`, `og:title`, `twitter:title` y `description`.
* **Formularios Multideporte:** `RegisterAthleteModalComponent` (tutor), `EditAthleteModalComponent` (edición) y `RegisterAthleteComponent` (autoregistro mayor de edad) con selector de 6 deportes, recarga dinámica de posiciones oficiales, filtrado de clubes por deporte y conmutación `"Pierna hábil"` ↔ `"Perfil hábil"`.
* **Visualización:** `TutorDashboardComponent` y `BentoProfileComponent` mostrando badge de disciplina deportiva y etiqueta dinámica de lateralidad sin regresiones de privacidad LOPNNA.

---

## 2. Pruebas Automatizadas Ejecutadas

| Capa | Suite / Comando | Resultado | Detalle |
| :--- | :--- | :---: | :--- |
| **Backend (TS-95 + Atletas + PDF)** | `./mvnw test -Dtest="AthleteControllerTest,AthleteMultiSportIntegrationTest,AthleteCvPdfServiceTest"` | **PASS** | Pruebas de creación/edición multideporte, autoregistro mayor de edad, perfil público Bento, rechazo `400` de posiciones cruzadas y generación PDF para Fútbol y Voleibol. |
| **Backend (Regresión Completa)** | `./mvnw test` | **PASS** | 388/388 pruebas en verde (tras actualizar 2 aserciones legacy en `AthleteControllerTest` a nombres canónicos normalizados). |
| **Frontend (Unit Tests)** | `npm test` (Karma + ChromeHeadless) | **PASS** | `247 SUCCESS` (incluye tests multideporte en `SeoService`, `RegisterAthleteModalComponent`, `EditAthleteModalComponent`, `RegisterAthleteComponent`). |
| **Frontend (Build SSR Producción)** | `npm run build -- --configuration=production` | **PASS** | Compilación SSR exitosa sin errores ni plantillas inline. |

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Registro de Atleta Multideporte por Tutor (`POST /api/v1/athletes`)
```bash
curl -s -X POST http://localhost:8080/api/v1/athletes \
  -H "Authorization: Bearer $TUTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Valeria",
    "lastName": "Rojas",
    "birthDate": "2011-04-18",
    "gender": "FEMALE",
    "sportCode": "VOLLEYBALL",
    "primaryPosition": "Líbero",
    "secondaryPosition": "Levantador (Armador)",
    "preferredFoot": "DERECHO",
    "nationality": "Venezuela",
    "isPublic": true
  }' | jq '{id, slug, sportCode, sportName, lateralityLabel, primaryPosition}'
```
**Resultado esperado (`201 Created`):** `sportCode: "VOLLEYBALL"`, `sportName: "Voleibol"`, `lateralityLabel: "Perfil hábil"`, `primaryPosition: "Líbero"`.

### 3.2. Rechazo de Posición Incompatible con el Deporte (`400 Bad Request`)
```bash
curl -i -X POST http://localhost:8080/api/v1/athletes \
  -H "Authorization: Bearer $TUTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Mateo",
    "lastName": "Silva",
    "birthDate": "2012-07-10",
    "gender": "MALE",
    "sportCode": "FOOTBALL",
    "primaryPosition": "Lanzador (Pitcher)",
    "preferredFoot": "DERECHO",
    "nationality": "Venezuela"
  }'
```
**Resultado esperado:** `HTTP/1.1 400 Bad Request` indicando que `"Lanzador (Pitcher)"` es inválida para `FOOTBALL`.

### 3.3. Verificar Ficha Pública Bento, SSR Meta-Tags y CV PDF
1. Aprobar verificación legal del atleta y consultar `GET /api/v1/athletes/public/<slug>` → confirmar `sportCode`, `sportName` y `lateralityLabel`.
2. Abrir `/atleta/<slug>` en el navegador:
   * Verificar badge del deporte junto a la posición principal en el hero Bento.
   * Verificar que la etiqueta muestre **`Perfil hábil`** (para Voleibol, Básquetbol, Béisbol y Waterpolo) o **`Pierna hábil`** (para Fútbol y Futsal).
   * Inspeccionar `<title>`, `meta[property="og:title"]` y `meta[property="og:description"]` confirmando que mencionan el deporte y la posición.
3. Descargar el CV PDF (`GET /api/v1/athletes/<id>/cv-pdf`) y confirmar la disciplina deportiva en la cabecera/hero y la etiqueta dinámica `Perfil hábil` / `Pierna hábil` en la tabla técnica.

### 3.4. Verificación en Formularios UI
1. **Modal de Tutor (`RegisterAthleteModalComponent`):** cambiar entre **Fútbol**, **Voleibol**, **Béisbol** y **Waterpolo** → verificar que las listas de Posición Principal/Secundaria, los clubes filtrados y el label `Pierna hábil` ↔ `Perfil hábil` se actualizan instantáneamente.
2. **Autoregistro Mayor de Edad (`/register-athlete`, Paso 2):** seleccionar **Básquetbol** → verificar posiciones (`Base (Armador)`, `Escolta`, `Alero`, `Ala-Pívot`, `Pívot (Centro)`) y label `Perfil hábil *`.
3. **Edición de Atleta (`EditAthleteModalComponent`):** cambiar disciplina y guardar → verificar persistencia y actualización inmediata en `TutorDashboardComponent`.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| # | Criterio de Aceptación | Estado | Evidencia |
| :-: | :--- | :---: | :--- |
| 1 | Tutores y atletas mayores de edad seleccionan el deporte y las posiciones/clubes disponibles cambian dinámicamente. | **Cumplido** | `RegisterAthleteModalComponent`, `RegisterAthleteComponent`, `EditAthleteModalComponent` + specs unitarios. |
| 2 | El backend rechaza con `400 Bad Request` posiciones incompatibles con el deporte indicado. | **Cumplido** | `AthleteMultiSportIntegrationTest#createAndUpdateAthlete_crossSportPosition_returns400` y `registerAdultAthleteMultiSport_successAndValidation`. |
| 3 | Formularios, dashboard, ficha Bento y CV PDF muestran `"Pierna hábil"` (Fútbol/Futsal) y `"Perfil hábil"` (Voleibol, Básquetbol, Béisbol, Waterpolo). | **Cumplido** | `AthleteCvPdfService`, `BentoProfileComponent`, `TutorDashboardComponent`, `RegisterAthleteModalComponent`, `EditAthleteModalComponent`, `RegisterAthleteComponent`. |
| 4 | El SSR de `/atleta/:slug` genera meta-tags Open Graph con deporte y posición sin regresiones LOPNNA. | **Cumplido** | `SeoService` + `seo.service.spec.ts` + `AthleteMultiSportIntegrationTest`. |
| 5 | Pruebas unitarias/integración verdes, 0 plantillas inline, plan en `test/`, PRs abiertos y Trello en `in testing`. | **Cumplido** | `./mvnw test` (388/388), `npm test` (247/247), `ng build --configuration=production` PASS. |

---

## 5. Casos Borde y Seguridad Validados

* **Cambio de deporte sin cambiar posición en `PUT /api/v1/athletes/{id}`:** Si un cliente envía un nuevo `sportCode` sin actualizar `primaryPosition` y la posición previa no pertenece al nuevo deporte, el backend rechaza la operación con `400 Bad Request` para impedir inconsistencias en BD.
* **Retrocompatibilidad Legacy:** Clientes que omitan `sportCode` en `POST /api/v1/athletes` o `POST /api/v1/auth/register-athlete` reciben automáticamente `FOOTBALL` y aceptan sinónimos históricos (ej. `PORTERO` → `Portero`, `DELANTERO_CENTRO` → `Delantero Centro`).
* **Privacidad LOPNNA Art. 65:** El endpoint público `/api/v1/athletes/public/{slug}` mantiene el bloqueo para perfiles sin verificación legal `APPROVED` y no expone datos personales del menor ni del tutor.
