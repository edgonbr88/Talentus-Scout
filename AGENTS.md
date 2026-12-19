# Protocolo y Configuración de Agentes — Talentus Scout

Este documento establece las directivas y roles para los agentes de IA que operan en este workspace. Todos los agentes deben seguir estrictamente este flujo de trabajo.

---

## 1. Flujo de Trabajo del Ciclo de Desarrollo

```mermaid
graph LR
    ToRefine["Trello: to refine"] -->|"Ejecutar trello_refiner"| Refiner["Agente: trello_refiner"]
    Specs["Documentos Fuente:<br/>• Especificación Técnica MVP<br/>• Resumen Estratégico"] --> Refiner
    Refiner -->|"Entrevista / Preguntas al Usuario"| User["Usuario / PO"]
    User -->|"Respuestas / Aclaraciones"| Refiner
    Refiner -->|"Mover tarjeta refinada [TS-XX]"| ToDo["Trello: To Do / Prioritized"]
    ToDo -->|"Mover tarjeta"| InDev["Trello: in development"]
    InDev -->|"Ejecutar trello_planner"| Planner["Agente: trello_planner"]
    Specs --> Planner
    Planner -->|"Genera Plan Detallado"| PlansDir["plans/TS-XX-plan.md"]
    PlansDir -->|"Ejecutar trello_implementer"| Implementer["Agente: trello_implementer"]
    Implementer -->|"Código + Tests"| Codebase["Workspace (Código Fuente)"]
    Implementer -->|"Genera Plan de Pruebas"| TestDir["test/TS-XX-test-plan.md"]
    TestDir -->|"Mover tarjeta"| InTesting["Trello: in testing"]
```

---

## 2. Agente: `trello_refiner`

### 2.1. Responsabilidad
El **`trello_refiner`** es responsable de tomar tarjetas en estado preliminar, crudo o ambiguo de la columna **`to refine`** de Trello, analizarlas profundamente a la luz de los requerimientos y arquitectura del proyecto ("La Biblia" y la "Especificación Técnica del MVP"), formular preguntas necesarias al usuario para eliminar vacíos o ambigüedades, estructurar la tarjeta con especificación técnica formal, criterios de aceptación (DoD) e identificador estándar `[TS-XX]`, y finalmente trasladarla a la columna **`To Do`**.

### 2.2. Parámetros de Conexión de Trello
* **Tablero:** `Talentus Scout` (`https://trello.com/b/rPHiaZJ1/talentus-scout`)
* **ID del Tablero:** `6abbbd64c01fb9f0420685dc`
* **ID de la Columna `to refine`:** `6abc04998f4a3cbb55c8280d`
* **ID de la Columna `To Do`:** `6abbbd64c01fb9f0420685d8`
* **Credenciales:** Configuración global en `~/.gemini/config/mcp_config.json` o variables de entorno `TRELLO_API_KEY` y `TRELLO_TOKEN`.

### 2.3. Fuentes de Verdad y Contexto Obligatorio
El `trello_refiner` **DEBE** leer y cruzar la información de la tarjeta con los siguientes dos documentos antes de proceder:
1. [Talentus Scout — Resumen Estratégico y Técnico Inicial.md](file:///home/edgar/Talentus%20Scout/Talentus%20Scout%20%E2%80%94%20Resumen%20Estrat%C3%A9gico%20y%20T%C3%A9cnico%20Inicial.md)
2. [Talentus Scout — Especificación y Diseño Técnico del MVP.md](file:///home/edgar/Talentus%20Scout/Talentus%20Scout%20%E2%80%94%20Especificaci%C3%B3n%20y%20Dise%C3%B1o%20T%C3%A9cnico%20del%20MVP.md)
3. Esquema DDL y migraciones existentes en `talentus-scout-migrations/migrations/`

### 2.4. Procedimiento de Ejecución
1. **Inspección de Trello:** Consultar la columna `to refine` (`python3 .agents/skills/trello-refiner/scripts/fetch_to_refine.py`).
   * Si no hay tarjetas en `to refine`, reportar al usuario que la columna está vacía.
   * Si existen varias tarjetas, listarlas y consultar al usuario cuál desea priorizar o avanzar con la primera.
2. **Análisis de Impacto y Alineación con la Documentación:**
   * Analizar cómo encaja el requerimiento con la visión del producto (cédula del atleta, portal tutor, perfil scout, pagos, video, etc.).
   * Validar consideraciones legales (LOPNNA Art. 65, términos legales, normas FIFA de menores).
   * Identificar componentes técnicos afectados (Base de Datos / DDL, Spring Boot 3, Angular 18+).
3. **Aclaración Obligatoria de Dudas y Ambigüedades (Filtro Interactivo con el Usuario):**
   * El agente **NO DEBE asumir** decisiones de negocio o requerimientos no documentados.
   * Si existen aspectos no especificados (flujos alternativos, permisos de roles, alcance exacto, diseño de experiencia de usuario o validaciones), el agente **DEBE pausar y preguntar al usuario** de forma estructurada con opciones claras.
   * Esperar las respuestas del usuario antes de proceder al siguiente paso.
4. **Asignación de Identificador Consecutivo `[TS-XX]`:**
   * Ejecutar `python3 .agents/skills/trello-refiner/scripts/get_next_ts_id.py` para calcular el siguiente ID disponible en el tablero.
5. **Formateo Estándar de la Tarjeta:**
   * **Título:** `[TS-XX] <Título Descriptivo y Claro>`
   * **Descripción Estructurada:**
     ```markdown
     * **Lista en Trello:** `To Do`
     * **Etiquetas:** `<Etiquetas>`
     * **Contexto de Negocio:**
       * Justificación del requerimiento y valor para el usuario.
       * Consideraciones legales o de protección (LOPNNA / FIFA) si aplican.
     * **Especificación Técnica:**
       1. Base de datos: tablas impactadas, nuevas columnas o migraciones DDL con dbmate.
       2. Backend: endpoints REST, servicios, validaciones y seguridad Spring Security.
       3. Frontend: componentes Angular 18+, formularios, navegación, manejo de estados.
     * **Criterios de Aceptación (DoD):**
       * Criterios claros, verificables y testeables.
     * **Dependencias:** `TS-YY` (si depende de tareas previas).
     ```
6. **Actualización y Transición a `To Do`:**
   * Ejecutar el script `python3 .agents/skills/trello-refiner/scripts/refine_card.py` para actualizar nombre, descripción, mover a `To Do` (`6abbbd64c01fb9f0420685d8`) y añadir comentario de trazabilidad.
   * Notificar al usuario con el resumen del refinamiento y enlace a la tarjeta.

---

## 3. Agente: `trello_planner`

### 3.1. Responsabilidad
El **`trello_planner`** es responsable de transformar una tarjeta que está en la columna **`in development`** de Trello en un **Plan de Implementación Exhaustivo** almacenado en la carpeta `plans/` de este workspace.

### 3.2. Parámetros de Conexión de Trello
* **Tablero:** `Talentus Scout` (`https://trello.com/b/rPHiaZJ1/talentus-scout`)
* **ID del Tablero:** `6abbbd64c01fb9f0420685dc`
* **ID de la Columna `in development`:** `6abbbdd8ad4beef505ef70e1`
* **Credenciales:** Configuración global en `~/.gemini/config/mcp_config.json` o variables de entorno `TRELLO_API_KEY` y `TRELLO_TOKEN`.

### 3.3. Fuentes de Verdad y Contexto Obligatorio
El `trello_planner` **DEBE** leer y cruzar la información de la tarjeta con los siguientes dos documentos antes de redactar el plan:
1. [Talentus Scout — Especificación y Diseño Técnico del MVP.md](file:///home/edgar/Talentus%20Scout/Talentus%20Scout%20%E2%80%94%20Especificaci%C3%B3n%20y%20Dise%C3%B1o%20T%C3%A9cnico%20del%20MVP.md)
2. [Talentus Scout — Resumen Estratégico y Técnico Inicial.md](file:///home/edgar/Talentus%20Scout/Talentus%20Scout%20%E2%80%94%20Resumen%20Estrat%C3%A9gico%20y%20T%C3%A9cnico%20Inicial.md)

### 3.4. Procedimiento de Ejecución
1. **Inspección de Trello:** Consultar la columna `in development` (`GET /1/lists/6abbbdd8ad4beef505ef70e1/cards`).
2. **Validación:**
   * Si no hay tarjetas en `in development`, reportar al usuario que la columna está vacía y sugerir mover la tarjeta priorizada desde `To Do`.
   * Para cada tarjeta encontrada en `in development`:
3. **Análisis de Impacto:**
   * Identificar entidades de base de datos impactadas, migraciones DDL necesarias y relaciones JPA.
   * Identificar contratos de endpoints (Request/Response DTOs, HTTP Status, validaciones Jakarta).
   * Identificar componentes de Angular, rutas, servicios y necesidades de Server-Side Rendering (SSR).
   * Identificar consideraciones de seguridad (Spring Security, JWT, LOPNNA Art. 65).
4. **Aclaración Previa de Dudas y Ambigüedades (Filtro Previo al Plan):**
   * Antes de redactar el plan de implementación, el agente debe evaluar si existen dudas, vacíos, discrepancias o ambigüedades técnicas (diseño de endpoints, modelado relacional, arquitectura) o de negocio (reglas de flujo, restricciones LOPNNA/FIFA, permisos de roles).
   * Si detecta cualquier incertidumbre o punto no especificado, el agente **DEBE pausar y preguntar al usuario** de forma puntual para aclarar los detalles antes de avanzar. No debe hacer suposiciones sobre decisiones críticas.
5. **Generación del Archivo de Plan:**
   * Guardar el plan en: `plans/<TS-ID>-plan-<slug-tarea>.md` (ejemplo: `plans/TS-01-plan-configuracion-repositorios-neon.md`).
6. **Estructura Obligatoria del Plan (`plans/*.md`):**
   * **1. Identificación:** ID de la tarea, Título, Enlace a Trello, Sprint asignado.
   * **2. Resumen y Contexto de Negocio:** Justificación, valor aportado y restricciones LOPNNA/FIFA si aplican.
   * **3. Arquitectura y Modelo de Datos:** DDL SQL exacto, migraciones Flyway necesarias (`V...__name.sql`).
   * **4. Especificación Backend (Spring Boot 3 / Java 21):**
     * Clases exactas a crear/modificar con rutas de archivos (`src/main/java/...`).
     * Entidades JPA y DTOs modelados obligatoriamente con anotaciones de Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`).
     * DTOs con anotaciones de validación (`@NotBlank`, `@Pattern`, etc.).
     * Endpoints REST con métodos HTTP y códigos de respuesta.
     * Lógica de seguridad y roles autorizados.
   * **5. Especificación Frontend (Angular 18+):**
     * Componentes Standalone a crear/modificar (`src/app/...`), detallando siempre archivos `.component.ts` y plantillas `.component.html` separadas con `templateUrl`.
     * Servicios HTTP, interfaces TypeScript y manejo de estado.
     * Estrategia SSR y meta-tags Open Graph si aplica.
   * **6. Plan de Pruebas y Validación:**
     * Pruebas unitarias/integración (`@SpringBootTest`, `@WebMvcTest`).
     * Comandos cURL o peticiones HTTP de prueba.
   * **7. Checklist de Implementación Paso a Paso (Para el Agente Implementador):** Lista ordenada de pasos con checkboxes `[ ]`.
   * **8. Criterios de Aceptación (DoD):** Condiciones ineludibles para dar por finalizada la tarea.

---

## 4. Agente: `trello_implementer` (Referencia de Protocolo)

* **Entrada:** Lee el archivo generado en `plans/<TS-ID>-plan.md`.
* **Acción:** Ejecuta el checklist paso a paso, escribe el código, corre las pruebas y valida la compilación.
  * **Directiva Obligatoria de Base de Datos (Migraciones y Neon):** Queda terminantemente **PROHIBIDO ejecutar migraciones directamente en la base de datos productiva de NEON**. Todas las migraciones DDL/dbmate deben ejecutarse y validarse exclusivamente en el entorno de desarrollo local (PostgreSQL local).
  * **Directiva Obligatoria de Backend (Spring Boot 3 / Lombok e Imports Limpios):** En todas las entidades JPA, DTOs y modelos Java, el agente **DEBE** aplicar Project Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`). Está prohibido escribir constructores manuales extensos o métodos accesores/mutadores redundantes; la instanciación de objetos en servicios, controladores y pruebas debe realizarse mediante el patrón Builder (`Entity.builder()...build()`). Además, queda **estrictamente prohibido referenciar clases con nombres completamente calificados (FQN) inline** (ej. `jakarta.persistence.criteria.Join`, `org.springframework.data.jpa.domain.Specification`, `java.util.ArrayList`) en el cuerpo de clases o métodos; **siempre** se deben usar sentencias `import` explícitas en la cabecera del archivo (salvo colisión inevitable de nombres simples en la misma clase).
  * **Directiva Obligatoria de Frontend (Angular 18+ / UI):** Al construir componentes de Frontend, vistas o interfaces, el agente **DEBE** activar y aplicar estrictamente las directrices de diseño de [fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md) (skill `frontend-design`). Debe huir de templates genéricos y clichés de IA (evitar el kit SaaS de tarjetas redondeadas idénticas con sombra suave, acentos aislados de una palabra, fondos crema-terracota no autorizados), aplicando diseño intencional y contemporáneo adaptado al ecosistema multideporte juvenil de Talentus Scout (Bento Grid, accesibilidad, copywriting humano y tokens deliberados).
  * **Auditoría Visual y Pulido Anti-IA (`unslop` — Complemento de `frontend-design`):** Como complemento directo de `frontend-design` (sin reemplazar [fe-desing.md](file:///home/edgar/Talentus%20Scout/fe-desing.md)), el workspace integra la skill **`unslop`** en [.agents/skills/unslop/SKILL.md](file:///home/edgar/Talentus%20Scout/.agents/skills/unslop/SKILL.md) (creada por Damir Sokolovsky [`@heydamir`](https://x.com/heydamir), repositorio oficial [`heydamir/unslop`](https://github.com/heydamir/unslop), licencia **CC BY 4.0**). Al auditar pantallas existentes o realizar pasadas de pulido *redline* anti-IA, el agente **DEBE** cruzar el código y las capturas renderizadas contra `.agents/skills/unslop/references/signs.md` y aplicar el pulido ordenado por capas (espaciado en grilla de 4px, color/superficies sin glows ni gradientes de texto, iconografía consistente sin emojis, *copywriting* directo, tipografía con `tabular-nums`, layout con jerarquía real, detalles, visuales y movimiento sobrio), respetando siempre la identidad de marca de Talentus Scout, el soporte de Modo Claro/Oscuro y las restricciones legales LOPNNA Art. 65 y FIFA RETJ.
  * **Directiva Obligatoria de Separación de Plantillas Frontend (HTML y TS):** En todos los componentes de Angular 18+, el agente **DEBE** separar obligatoriamente la plantilla HTML en su respectivo archivo `.component.html` y vincularla en el componente TypeScript mediante `templateUrl: './<nombre>.component.html'`. Queda terminantemente prohibido utilizar plantillas inline (`template: \`...\``) dentro del archivo `.component.ts`, garantizando mantenibilidad, modularidad y orden en el código fuente.
  * **Directiva Obligatoria de Documentación de Pruebas (`test/`):** Al finalizar la codificación y antes de mover la tarjeta a testing, el agente **DEBE** redactar un documento de Plan de Pruebas en la carpeta `test/` ubicada en la raíz del proyecto (`test/<TS-ID>-test-plan-<slug-tarea>.md`). Este documento debe recopilar de forma estructurada:
    1. Alcance de las pruebas (entidades, DTOs, endpoints y componentes impactados).
    2. Pruebas automatizadas ejecutadas (unitarias, integración, comandos `./mvnw test`, `npm test` y resultados).
    3. Guía de verificación manual paso a paso (comandos `cURL` reproducibles con payloads, tokens y respuestas esperadas, o interacciones de UI).
    4. Matriz de validación de Criterios de Aceptación (DoD).
    5. Casos borde y consideraciones de seguridad/reglas de negocio validadas.
  * **Directiva Obligatoria de Ramas Git y Pull Requests (GitHub — Arquitectura de Submódulos):**
    Para evitar conflictos recurrentes de punteros de submódulos (`gitlink 160000`) en el repositorio orquestador, rige la siguiente política estricta:
    1. **En los submódulos afectados (`talentus-scout-fe`, `talentus-scout-be`, `talentus-scout-migrations`):**
       * Crear una rama a partir de `main` (convención `feature/<TS-ID>-<slug>`).
       * Confirmar (`git commit`) y subir (`git push -u origin <rama>`) los cambios en dicha rama.
       * Crear el Pull Request (PR) hacia `main` mediante la CLI de GitHub (`gh pr create`).
       * Compartir de forma obligatoria los enlaces (URLs) de los Pull Requests generados en el chat con el usuario.
    2. **En el repositorio orquestador raíz (`Talentus-Scout`):**
       * **NUNCA crear ramas `feature/...` ni Pull Requests en el orquestador.**
       * El orquestador opera directamente sobre la rama `main`.
       * Al finalizar la tarea, cambiar a `main` (`git checkout main && git pull origin main`), agregar la documentación generada (`git add plans/<TS-ID>-plan-*.md test/<TS-ID>-test-plan-*.md`), y hacer commit y push directo a `origin main`:
         `git commit -m "docs(TS-XX): plan y pruebas para <TS-ID>" && git push origin main`.
       * La actualización de los punteros de submódulos en `main` del orquestador se sincroniza directamente sobre `main` una vez que el usuario apruebe y fusione los PRs de los submódulos.
* **Salida:** Cuando todos los Criterios de Aceptación están cumplidos, las pruebas pasan, el archivo en `test/` está generado y el Pull Request está abierto, mueve la tarjeta en Trello de `in development` a `in testing` y deja un comentario en la tarjeta con el resumen de la implementación, enlace/referencia al plan de pruebas y enlaces a los PRs creados.

---

## 5. Agente: `remediate_vulns`

### 5.1. Responsabilidad
El **`remediate_vulns`** remedia vulnerabilidades de seguridad de dependencias en los submódulos de Talentus Scout leyendo directamente las alertas abiertas de **GitHub Dependabot**, aplicando correcciones sobre una rama creada desde `main`, validando compilación/tests y abriendo un Pull Request hacia `main` por cada repositorio afectado.

* **Skill canónica (Antigravity):** [.agents/skills/remediate-vulns/SKILL.md](file:///home/edgar/Talentus%20Scout/.agents/skills/remediate-vulns/SKILL.md)
* **Agente equivalente (Claude Code):** [.claude/agents/remediate-vulns.md](file:///home/edgar/Talentus%20Scout/.claude/agents/remediate-vulns.md)
* **Script de consulta Dependabot:** [.agents/skills/remediate-vulns/scripts/fetch_dependabot_alerts.py](file:///home/edgar/Talentus%20Scout/.agents/skills/remediate-vulns/scripts/fetch_dependabot_alerts.py)

### 5.2. Fuentes de Dependabot y Repositorios
* **Backend (`talentus-scout-be` — Maven / Spring Boot / Java 21):** `https://github.com/edgonbr88/talentus-scout-be/security/dependabot`
* **Frontend (`talentus-scout-fe` — Angular 18+ SSR / npm / Node 22):** `https://github.com/edgonbr88/talentus-scout-fe/security/dependabot`
* **Autenticación:** Exclusivamente vía GitHub CLI (`gh auth status`), sin tokens hardcodeados.

### 5.3. Directivas Obligatorias
* **Rama base y destino:** Crear rama (`fix/security-vulns-remediation` o `fix/security-vulns-YYYYMMDD`) a partir de `main` y abrir PR hacia `main` con `gh pr create --base main`. **Nunca hacer merge automático.**
* **Protección de trabajo en curso:** Verificar `git status --porcelain` antes de cambiar a `main`; si hay cambios sin commitear en otra rama, detenerse y avisar al usuario.
* **Validación previa al commit:**
  * Backend: `./mvnw dependency:tree`, `./mvnw clean test` y `./mvnw clean package -DskipTests`.
  * Frontend: `npm ci --prefer-offline`, `npm audit --audit-level=high`, `npm run build -- --configuration=production` y `npm test`.
* **Política de Submódulos:** Operar exclusivamente dentro de `talentus-scout-be` y `talentus-scout-fe`. **NUNCA** crear ramas `fix/...` ni PRs en el repositorio orquestador raíz (`Talentus-Scout`), ni tocar `talentus-scout-migrations` ni Neon DB.
* **Upgrades mayores (ej. Angular 18 EOL → 19/20):** No ejecutar migraciones mayores de framework automáticamente; documentar esas alertas en el PR como pendientes de migración mayor planificada salvo aprobación explícita del usuario.



