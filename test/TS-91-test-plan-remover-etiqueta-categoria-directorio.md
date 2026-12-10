# Plan de Pruebas: [TS-91] Remover Etiqueta de Categoría (Sub-XX) de las Tarjetas del Directorio de Scouts

**ID Tarea:** TS-91  
**Tarjeta Trello:** https://trello.com/c/ANaEfCSu  
**Plan de Implementación:** [TS-91-plan-remover-etiqueta-categoria-directorio.md](file:///home/edgar/Talentus%20Scout/plans/TS-91-plan-remover-etiqueta-categoria-directorio.md)  
**Fecha:** 2026-12-10  

---

## 1. Alcance de las Pruebas
- **Backend (`talentus-scout-be`):**
  - Eliminación de la propiedad `category` en `ScoutDirectoryAthleteItem`.
  - Eliminación del método hardcodeado `resolveCategory(int birthYear)` y del mapeo `.category(...)` en `ScoutDirectoryService.mapToItem(...)`.
  - Contrato JSON de `GET /api/v1/scouts/directory` sin el campo `category`, conservando `birthYear` y el resto de atributos del atleta.
- **Frontend (`talentus-scout-fe`):**
  - Eliminación de `category: string` en la interfaz `ScoutDirectoryAthleteItem` (`scout-directory.model.ts`).
  - Remoción de `<span class="category-chip">{{ athlete.category }}</span>` en `scout-directory.component.html`, dejando la esquina superior derecha de `.card-topbar` limpia.
  - Eliminación de estilos huérfanos `.category-chip` y ajuste de contención/alineación de `.card-topbar` y `.position-badge` en `scout-directory.component.css`.
  - Actualización de `scout-directory.component.spec.ts` para verificar ausencia de `.category-chip` y de etiquetas `Sub-15`, `Sub-17`, `Sub-20` y `Senior`.
- **Fuera de alcance verificado sin alteraciones:**
  - Badge `Cat. {{ birthYear() }}` en `bento-profile.component.html` (`/atleta/:slug`).
  - Badge `{{ tokenData.athleteCategory }}` en `public-certifier.component.html` (`/certify/:token`).
  - Categorías de videos (`VideoCategory`) y logros deportivos (`AchievementCategory`).

---

## 2. Pruebas Automatizadas Ejecutadas
- **Backend (`cd talentus-scout-be && ./mvnw test -Dtest=ScoutDirectoryIntegrationTest`):**
  - ✅ **21/21 tests PASS (`BUILD SUCCESS`).**
  - Nuevo caso de integración `getDirectory_DoesNotExposeCategoryFieldAndKeepsBirthYear_TS91`: confirma HTTP `200`, `$.content[0].category` inexistente (`doesNotExist()`), `$.content[*].category` vacío y `birthYear` presente (`2010`, `2008`).
- **Backend — Regresión completa (`cd talentus-scout-be && ./mvnw test`):**
  - **370/371 tests PASS, 0 Errors.**
  - Nota de entorno local: el único fallo (`AdminClubControllerTest.getClubsAndStats_asAdmin_success`) es preexistente e independiente de TS-91 (la BD local `talentus_scout_dev` acumula más de 20 clubes y la página 0 sin filtro de búsqueda no incluyó el club creado en el test).
- **Frontend — Unitarias (`cd talentus-scout-fe && npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/features/scout-directory/scout-directory.component.spec.ts`):**
  - ✅ **18/18 specs PASS (`TOTAL: 18 SUCCESS`).**
  - Aserciones clave verificadas: `0` elementos `.category-chip`, `.card-topbar` contiene únicamente `.position-badge`, ninguna tarjeta muestra `Sub-15`, `Sub-17`, `Sub-20` ni `Senior`, y `.card-metrics` mantiene el año de nacimiento (`2010`, `2008`).
  - Nota: en la corrida global de `ng test` (240 specs) se observaron 13 fallos preexistentes en `BentoProfileComponent` (sin relación con TS-91 ni archivos tocados).
- **Frontend — Build Producción + SSR (`cd talentus-scout-fe && npm run build`):**
  - ✅ Compilación Angular 18+ (Browser + Server SSR) en verde (`Application bundle generation complete`).

---

## 3. Guía de Verificación Manual Paso a Paso

### 3.1. Validación de Contrato API (`cURL`)
```bash
curl -s -X GET "http://localhost:8080/api/v1/scouts/directory?page=0&size=5" \
  -H "Authorization: Bearer <JWT_SCOUT_APROBADO_O_ADMIN>" | jq '.content[0] | {id, firstName, birthYear, hasCategory: has("category")}'
```
- **Resultado esperado:** HTTP `200 OK`, `birthYear` con el año exacto del atleta (ej. `2017`) y `"hasCategory": false`.

### 3.2. Validación Visual en UI (`/scout/directory`)
1. Iniciar sesión como `SCOUT APPROVED` y abrir `/scout/directory`:
   - Confirmar que en cada tarjeta del Bento Grid aparece el badge de posición principal (`.position-badge`) alineado a la izquierda en la cabecera superior y la esquina superior derecha queda completamente limpia (sin chips `Sub-15`, `Sub-17`, `Sub-20` ni `Senior`).
   - Confirmar que el bloque **Nacimiento** en `.card-metrics` sigue mostrando el año exacto del atleta (ej. `2017`).
   - Probar en viewport desktop (`>= 1280px`) y móvil (`<= 375px`): sin desbordamiento horizontal ni recorte roto en posiciones largas (ej. `MEDIOCAMPISTA_OFENSIVO`).
2. Iniciar sesión como `ADMIN` y abrir `/scout/directory`:
   - Confirmar que `.card-topbar` se mantiene limpio y los badges administrativos de `TS-90` (`Plan Activo` / `Sin Pago`, `Legal: ...`, `Privado`) continúan ordenados en su fila dedicada `.admin-status-row` sin superposición.
3. Abrir `/atleta/<slug>` y `/certify/<token>`:
   - Confirmar que las etiquetas `Cat. YYYY` y del portal de certificación siguen funcionando sin cambios.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| Criterio de Aceptación | Estado | Evidencia |
|---|---|---|
| Ninguna card en `/scout/directory` muestra chip `Sub-15`/`Sub-17`/`Sub-20`/`Senior` ni residuos en la esquina superior derecha; el año de nacimiento se mantiene visible | ✅ Cumplido | `scout-directory.component.html`, `scout-directory.component.spec.ts` (18/18 PASS) |
| `GET /api/v1/scouts/directory` no retorna `category` y `resolveCategory` eliminado de `ScoutDirectoryService` | ✅ Cumplido | `ScoutDirectoryAthleteItem.java`, `ScoutDirectoryService.java`, `ScoutDirectoryIntegrationTest` (21/21 PASS) |
| `ScoutDirectoryAthleteItem` (TS) y `scout-directory.component.css` libres de código muerto (`.category-chip`) | ✅ Cumplido | `scout-directory.model.ts`, `scout-directory.component.css`, `npm run build` PASS |
| Vistas fuera de alcance (`/atleta/:slug`, `/certify/:token`, `VideoCategory`, `AchievementCategory`) intactas | ✅ Cumplido | Verificado en diffs y referencias de código |
| Compilación y pruebas en verde | ✅ Cumplido | `./mvnw test -Dtest=ScoutDirectoryIntegrationTest` (21/21), `ng test` (`ScoutDirectoryComponent` 18/18), `npm run build` |

---

## 5. Casos Borde y Validaciones Críticas
- **Posiciones tácticas extensas en móviles (`<= 360px`):** `.card-topbar` con `min-width: 0` y `.position-badge` con `max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` garantizan contención estricta dentro de la tarjeta.
- **Seguridad y cumplimiento LOPNNA / FIFA:** No se modificaron reglas de visibilidad por rol (`SCOUT` / `ADMIN`), filtros de verificación legal ni privacidad `isPublic`.
- **Migraciones DB:** Sin cambios DDL ni ejecución sobre Neon DB.
