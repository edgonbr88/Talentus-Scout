# Plan de Implementación: [TS-91] Remover Etiqueta de Categoría (Sub-XX) de las Tarjetas del Directorio de Scouts

**ID Tarea:** TS-91  
**Tarjeta Trello:** https://trello.com/c/ANaEfCSu  
**Fecha:** 2026-12-10  
**Estado del Plan:** IMPLEMENTADO — EN TESTING  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación
- **Problema que resuelve:** En las tarjetas de atletas del Directorio de Scouts (`/scout/directory`) actualmente se renderiza un chip en la esquina superior derecha (`.category-chip`) con una etiqueta hardcodeada (`Sub-15`, `Sub-17`, `Sub-20`, `Senior`) calculada por rangos fijos de año de nacimiento en `ScoutDirectoryService.resolveCategory(int birthYear)`.
- **Impacto en usuarios:** Ese cálculo fijo produce inconsistencias visibles (por ejemplo, atletas nacidos en 2017 etiquetados como `Sub-15`) y genera confusión porque las categorías cambian por país y federación, mientras que la propia tarjeta ya muestra de manera clara e inequívoca el año de nacimiento exacto (`Nacimiento: 2017`).
- **Solución:** Eliminar por completo el chip `.category-chip` de la cabecera superior de las tarjetas del directorio (dejando la esquina superior derecha limpia, sin reemplazo) y remover el campo `category` junto con el método obsoleto `resolveCategory(int birthYear)` en backend y modelo TypeScript del directorio.
- **Restricciones legales (LOPNNA / FIFA):** Sin impacto en reglas de privacidad, consentimiento ni visibilidad por rol (`SCOUT` / `ADMIN`).

---

## 2. Alcance Técnico y Arquitectura
- **Submódulos afectados:**
  - `talentus-scout-be` (`feature/TS-91-remover-etiqueta-categoria-directorio`)
  - `talentus-scout-fe` (`feature/TS-91-remover-etiqueta-categoria-directorio`)
- **Dependencias:** `TS-13` (Directorio de Scouts).
- **Fuera de alcance (se mantienen sin cambios):**
  - El badge `Cat. YYYY` en el Perfil Público (`/atleta/:slug`).
  - La etiqueta del Portal de Certificación (`/certify/:token`).
  - Las categorías de videos (`VideoCategory`) y logros deportivos (`AchievementCategory`).

---

## 3. Modelo de Datos y Migraciones (PostgreSQL / Neon)
- **No aplica.** No existen columnas de categoría derivadas en base de datos ni se requieren migraciones `dbmate` en `talentus-scout-migrations`.

---

## 4. Backend: Spring Boot 3 (Java 21)
- **Paquetes afectados:** `com.talentus.scout.web.dto`, `com.talentus.scout.service`, `com.talentus.scout.web.controller` (tests).
- **Directiva de Modelado:** Mantener anotaciones de Project Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`) en `ScoutDirectoryAthleteItem`.
- **Clases a modificar:**
  1. `talentus-scout-be/src/main/java/com/talentus/scout/web/dto/ScoutDirectoryAthleteItem.java`
     - Eliminar el campo `private String category;`.
  2. `talentus-scout-be/src/main/java/com/talentus/scout/service/ScoutDirectoryService.java`
     - Eliminar la línea `String category = resolveCategory(birthYear);` y `.category(category)` dentro de `mapToItem(Athlete athlete, boolean isAdmin)`.
     - Eliminar el método privado `private String resolveCategory(int birthYear)`.
  3. `talentus-scout-be/src/test/java/com/talentus/scout/web/controller/ScoutDirectoryIntegrationTest.java`
     - Verificar explícitamente que `GET /api/v1/scouts/directory` **no** expone la propiedad `category` en los ítems retornados (`jsonPath("$.content[*].category").isEmpty()` / `doesNotExist()`) mientras mantiene intacto `birthYear`.

---

## 5. Frontend: Angular 18+ (Standalone & SSR)
- **Directiva de Diseño:** Aplicar [fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md) / `frontend-design` (contención sin desbordamiento horizontal, jerarquía limpia y cero código muerto).
- **Separación Obligatoria de Plantillas:** Mantener archivos `.ts`, `.html` y `.css` independientes con `templateUrl`.
- **Análisis Visual de `.card-topbar` (Diseño en 2 pasos):**
  - Al retirar `.category-chip`, `.card-topbar` aloja exclusivamente `.position-badge` alineado a la izquierda (`justify-content: flex-start`), dejando la esquina superior derecha limpia y respirando visualmente antes del bloque de identidad del atleta.
  - Los badges administrativos de `TS-90` permanecen en su fila dedicada `.admin-status-row` (separados de acciones y de `.card-topbar`), manteniendo cero colisiones en desktop y móvil.
  - Reforzar contención en `.card-topbar` (`min-width: 0`) y `.position-badge` (`display: inline-flex; align-items: center; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`) para prevenir overflow con nombres de posición extensos en pantallas estrechas.
- **Archivos a modificar:**
  1. `talentus-scout-fe/src/app/core/models/scout-directory.model.ts`
     - Eliminar la propiedad `category: string;` de la interfaz `ScoutDirectoryAthleteItem`.
  2. `talentus-scout-fe/src/app/features/scout-directory/scout-directory.component.html`
     - Eliminar `<span class="category-chip">{{ athlete.category }}</span>` dentro de `.card-topbar`.
  3. `talentus-scout-fe/src/app/features/scout-directory/scout-directory.component.css`
     - Eliminar la regla huérfana `.category-chip`.
     - Ajustar `.card-topbar` (`justify-content: flex-start; min-width: 0;`) y asegurar contención segura en `.position-badge`.
  4. `talentus-scout-fe/src/app/features/scout-directory/scout-directory.component.spec.ts`
     - Eliminar `category` de los fixtures mock de `ScoutDirectoryAthleteItem`.
     - Actualizar y ampliar los specs para verificar explícitamente que no se renderiza ningún `.category-chip` ni las etiquetas `Sub-15`, `Sub-17`, `Sub-20` o `Senior` en las tarjetas, y que `birthYear` y `.position-badge` se siguen mostrando correctamente.

---

## 6. Pruebas y Verificación
- **Backend:**
  - `./mvnw clean compile`
  - `./mvnw test` (incluyendo `ScoutDirectoryIntegrationTest`)
- **Frontend:**
  - `npm test -- --watch=false --browsers=ChromeHeadless` (o suite Karma configurada)
  - `npm run build` (Browser + SSR)
- **Verificación de Contrato cURL:**
  - `GET /api/v1/scouts/directory` con token de `SCOUT` aprobado o `ADMIN`: confirmar HTTP `200`, presencia de `birthYear` y ausencia total de la clave `"category"` en cada elemento de `content`.

---

## 7. Checklist Paso a Paso (Para trello_implementer)
- [x] Paso 1: Crear rama `feature/TS-91-remover-etiqueta-categoria-directorio` desde `main` en `talentus-scout-be` y `talentus-scout-fe`.
- [x] Paso 2: Eliminar `category` de `ScoutDirectoryAthleteItem.java` y `resolveCategory` / `.category(...)` de `ScoutDirectoryService.java`.
- [x] Paso 3: Añadir verificación de ausencia de `category` en `ScoutDirectoryIntegrationTest.java` y ejecutar `./mvnw clean compile` y `./mvnw test`.
- [x] Paso 4: Eliminar `category` de `scout-directory.model.ts`, remover `.category-chip` de `scout-directory.component.html` y limpiar/ajustar estilos en `scout-directory.component.css`.
- [x] Paso 5: Actualizar `scout-directory.component.spec.ts` (fixtures sin `category` y aserciones negativas sobre `.category-chip` y `Sub-15`/`Sub-17`/`Sub-20`/`Senior`) y ejecutar `npm test` y `npm run build`.
- [x] Paso 6: Verificar que vistas fuera de alcance (`/atleta/:slug`, `/certify/:token`, `VideoCategory`, `AchievementCategory`) permanecen intactas.
- [x] Paso 7: Generar plan de pruebas en `test/TS-91-test-plan-remover-etiqueta-categoria-directorio.md`, marcar checklist `[x]` en este plan, abrir PRs en ambos submódulos, sincronizar docs en `main` del orquestador y mover TS-91 a `in testing` en Trello.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)
- [x] Ninguna card en `/scout/directory` muestra el chip de categoría (`Sub-15`, `Sub-17`, `Sub-20`, `Senior`) ni elementos residuales en la esquina superior derecha; el año de nacimiento sigue mostrándose claramente en la ficha de la card.
- [x] El endpoint `GET /api/v1/scouts/directory` ya no retorna la propiedad `category` en los ítems y el método `resolveCategory` ha sido eliminado de `ScoutDirectoryService`.
- [x] La interfaz `ScoutDirectoryAthleteItem` y los estilos CSS de `scout-directory` quedan libres de código muerto (`.category-chip`).
- [x] Las demás vistas (`/atleta/:slug`, `/certify/:token`, categorías de videos y logros) permanecen intactas.
- [x] Suites de pruebas verdes en backend (`ScoutDirectoryIntegrationTest`: 21/21 PASS; 370/371 en suite completa con 1 fallo preexistente en `AdminClubControllerTest` por paginación de datos acumulados en BD local) y frontend (`ScoutDirectoryComponent`: 18/18 PASS y `npm run build` Browser + SSR en verde).
