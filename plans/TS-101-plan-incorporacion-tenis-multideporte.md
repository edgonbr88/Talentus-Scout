# Plan de Implementación: [TS-101] Incorporación de Tenis al Ecosistema Multideporte, Atributos Técnicos JSONB, Filtros y Video Hero

**ID Tarea:** TS-101  
**Tarjeta Trello:** [https://trello.com/c/jLCJyDx0](https://trello.com/c/jLCJyDx0) (ID: `6b248e72537ea0acb18ab0bd`)  
**Fecha:** 2026-12-19  
**Estado del Plan:** LISTO PARA IMPLEMENTACIÓN  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación

* **Problema que resuelve:** Talentus Scout soporta actualmente 6 disciplinas de equipo (**Fútbol, Futsal, Voleibol, Básquetbol, Béisbol y Waterpolo**). Para ampliar la captación hacia deportes individuales y de raqueta de alta proyección internacional y becas universitarias (NCAA / NAIA), se requiere incorporar **Tenis (`TENNIS`)** de extremo a extremo para tutores legales, atletas mayores de edad (+18), scouts acreditados, clubes/academias, carga masiva, SEO y homepage.
* **Diferencial de dominio (Primer deporte individual):** A diferencia de los deportes de equipo, el Tenis no utiliza posiciones de campo. Para no alterar la restricción estructural `NOT NULL` de `athletes.primary_position` ni romper compatibilidad con el resto del sistema:
  * El catálogo registra una posición técnica interna por defecto (`"Tennis"`) que el backend/frontend asignan automáticamente al seleccionar `TENNIS` (`secondaryPosition = null`).
  * La interfaz **oculta completamente** cualquier selector, badge, fila de tabla, meta-tag o línea de PDF de posición para atletas de `TENNIS`.
  * En su lugar, se incorpora una columna `JSONB` extensible (`athletes.sport_attributes`) con 6 atributos opcionales específicos de Tenis (**Tipo de revés**, **Superficie favorita**, **Ranking UTR**, **Ranking ITF / COSAT / Nacional**, **Modalidad principal** y **Estilo de juego**), visibles en cards del directorio, ficha pública Bento y CV PDF, y filtrables en el directorio de scouts por **Tipo de revés** y **Superficie favorita**.
* **Impacto en usuarios:**
  * **Tutores y Atletas (+18):** Pueden crear/editar cédulas de Tenis con etiqueta `Mano hábil`, sin campos irrelevantes de posición y con perfil técnico especializado de Tenis.
  * **Scouts y Clubes:** Pueden suscribirse a `Tenis` como deporte de interés, filtrar el directorio de talentos por `Tenis`, `Tipo de revés` y `Superficie favorita`, y gestionar clubes/cargas masivas de Tenis.
  * **Visitantes públicos:** Perciben las **7 disciplinas federadas** desde el primer segundo en la homepage (banda interactiva + tarjeta demo Bento + video hero actualizado con 7ª escena de Tenis).
* **Restricciones legales y de salvaguarda (LOPNNA Art. 65 y Normativa Federativa ITF):**
  * Se mantiene intacto el flujo de consentimiento legal verificable de patria potestad (LOPNNA Art. 65) y la canalización exclusiva de contactos de menores al WhatsApp verificado del tutor legal.
  * Se agrega **ITF** (Federación Internacional de Tenis) junto a FIFA/FVF, FIBA, FIVB, WBSC y World Aquatics en los textos legales de salvaguarda y cláusulas de no-intermediación (conservando la regla de `TS-22` de no exponer la sigla `LOPNNA` en el texto visible de la landing pública regional).
  * La 7ª escena de Tenis del video hero y el póster regenerado deben respetar el encuadre estricto **sin rostros identificables de menores** (acción enfocada en mano/empuñadura, raqueta, pelota amarilla, pista/arcilla y red).

---

## 2. Alcance Técnico y Arquitectura

### 2.1. Repositorios y Política de Ramas (Arquitectura de Submódulos)
* **`talentus-scout-migrations`** — rama `feature/TS-101-incorporacion-tenis-multideporte` desde `main` → PR hacia `main`.
  * **PROHIBIDO** ejecutar migraciones en Neon productivo. Ejecutar y validar exclusivamente en PostgreSQL local (`dbmate up` / `dbmate rollback`).
* **`talentus-scout-be`** — rama `feature/TS-101-incorporacion-tenis-multideporte` desde `main` → PR hacia `main`.
* **`talentus-scout-fe`** — rama `feature/TS-101-incorporacion-tenis-multideporte` desde `main` → PR hacia `main`.
* **`Talentus-Scout` (orquestador raíz):** Sin ramas `feature/...` ni PRs. Commit y push directo a `origin main` solo para `plans/TS-101-plan-*.md` y `test/TS-101-test-plan-*.md`.

### 2.2. Dependencias
* `TS-94` (Catálogo multideporte y clubes polideportivos)
* `TS-95` (Atletas multideporte, Bento y CV PDF)
* `TS-96` (Scouts multideporte, directorio y red de scouts)
* `TS-97` (Carga masiva multideporte)
* `TS-98` (Reposicionamiento multideporte de homepage, video hero y textos legales)

---

## 3. Modelo de Datos y Migraciones (PostgreSQL 16 / Dbmate — Solo Local)

* **Archivo de migración:** `talentus-scout-migrations/migrations/20261219120000_add_tennis_sport_and_sport_attributes.sql`

```sql
-- migrate:up
-- 1. Registrar Tenis como 7a disciplina oficial con lateralidad 'Mano hábil'
INSERT INTO public.sports (code, name, laterality_label, display_order, is_active)
VALUES ('TENNIS', 'Tenis', 'Mano hábil', 7, TRUE)
ON CONFLICT (code) DO NOTHING;

-- 2. Registrar posición técnica por defecto 'Tennis' (oculta en UI, preserva athletes.primary_position NOT NULL)
INSERT INTO public.sport_positions (sport_code, name, display_order, is_active)
VALUES ('TENNIS', 'Tennis', 1, TRUE)
ON CONFLICT (sport_code, name) DO NOTHING;

-- 3. Columna extensible JSONB para atributos técnicos específicos por deporte (Tenis y futuros deportes individuales)
ALTER TABLE public.athletes
    ADD COLUMN IF NOT EXISTS sport_attributes JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_athletes_sport_attributes_gin
    ON public.athletes USING GIN (sport_attributes);

-- migrate:down
DROP INDEX IF EXISTS public.idx_athletes_sport_attributes_gin;
ALTER TABLE public.athletes DROP COLUMN IF EXISTS sport_attributes;
DELETE FROM public.sport_positions WHERE sport_code = 'TENNIS';
DELETE FROM public.sports WHERE code = 'TENNIS';
```

### 3.1. Contrato Canónico de `athletes.sport_attributes` para `TENNIS`
Todos los campos son **opcionales**. Si un campo viene vacío o nulo, se omite del objeto JSON almacenado (si ninguno se informa, se guarda `{}`):

| Clave JSON | Etiqueta UI | Valores Canónicos / Tipo | Validación Backend |
| :--- | :--- | :--- | :--- |
| `backhandType` | Tipo de revés | `"UNA_MANO"` \| `"DOS_MANOS"` | Normaliza sinónimos (`UNA MANO`, `1 MANO`, `ONE HANDED`, `DOS MANOS`, `2 MANOS`, `TWO HANDED`); lanza `IllegalArgumentException` si el valor no es reconocido. |
| `preferredSurface` | Superficie favorita | `"ARCILLA"` \| `"CANCHA_DURA"` \| `"CESPED"` \| `"INDISTINTA"` | Normaliza sinónimos (`CLAY`, `POLVO DE LADRILLO`, `HARD`, `DURA`, `RAPIDA`, `GRASS`, `HIERBA`, `TODAS`, `ALL`). |
| `utrRanking` | Ranking UTR | Decimal (`BigDecimal` o número JSON, ej. `8.50`) | Rango válido `1.00` a `16.50` inclusive, redondeado/escala máx. 2 decimales. |
| `federationRanking` | Ranking ITF / COSAT / Nacional | `String` (ej. `"ITF #420"`, `"COSAT #18"`) | Trim, máx. `80` caracteres. |
| `playModality` | Modalidad principal | `"SINGLES"` \| `"DOBLES"` \| `"AMBAS"` | Normaliza sinónimos (`INDIVIDUAL`, `DOUBLES`, `SINGLES Y DOBLES`, `BOTH`). |
| `playStyle` | Estilo de juego | `"FONDO"` \| `"ALL_COURT"` \| `"SAQUE_Y_VOLEA"` | Normaliza sinónimos (`BASELINE`, `JUGADOR DE FONDO`, `ALL COURT`, `TODOTERRENO`, `SERVE AND VOLLEY`, `SAQUE Y VOLEA`). |

* Si el atleta cambia de `TENNIS` a otro deporte en `PUT /api/v1/athletes/{id}`, se limpia `sportAttributes` a `{}` para evitar arrastrar atributos de tenis a un deporte de equipo.
* Si un cliente envía `sportAttributes` con claves desconocidas o cuando el deporte no es `TENNIS`, el normalizador ignora/filtra limpiamente o devuelve `{}` según el deporte (evitando inyección de claves arbitrarias en JSONB).

---

## 4. Backend: Spring Boot / Java 21 (`talentus-scout-be`)

* **Directivas obligatorias:**
  * Usar Project Lombok (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`, `@Builder.Default`) en entidades y DTOs.
  * **Cero nombres completamente calificados (FQN) inline** en cualquier archivo tocado (siempre `import` explícitos en cabecera).
  * Preservar comentarios existentes no relacionados.

### 4.1. Catálogo y Normalizador (`src/main/java/com/talentus/scout/util/AthleteFieldNormalizer.java`)
1. Añadir constantes:
   * `public static final String TENNIS_SPORT_CODE = "TENNIS";`
   * `public static final String TENNIS_DEFAULT_POSITION = "Tennis";`
2. Actualizar colecciones canónicas:
   * `CANONICAL_SPORT_CODES`: añadir `"TENNIS"` en posición 7.
   * `SPORT_LATERALITY_LABELS`: `"TENNIS" -> "Mano hábil"`.
   * `SPORT_DISPLAY_NAMES`: `"TENNIS" -> "Tenis"`.
   * `CANONICAL_POSITIONS_BY_SPORT`: `"TENNIS" -> List.of("Tennis")`.
   * `SPORT_CODE_MAP`: agregar `"TENNIS"`, `"TENIS"`, `"TENIS DE CAMPO"`, `"LAWN TENNIS"` → `"TENNIS"`.
   * Bloque `static`: `registerPosition("TENNIS", "Tennis", List.of("TENNIS", "TENIS", "SINGLES", "DOBLES", "GENERAL", "N/A"));`.
3. Añadir helper `public static boolean isTennisSport(String sportCode)` y ajustar `normalizePosition(String rawPosition, String sportCode, boolean required)`:
   * Si `isTennisSport(sportCode)`:
     * Para `required == true` (posición principal): si `rawPosition` es nulo/vacío o coincide con algún alias/nombre de tenis, devolver `"Tennis"` (evitando fallos si un cliente o fila CSV omite `primaryPosition` para Tenis).
     * Para `required == false` (posición secundaria): devolver siempre `null`.
4. Añadir normalizadores y traductores legibles para atributos de Tenis:
   * `normalizeTennisBackhandType(String raw)` → `"UNA_MANO"` | `"DOS_MANOS"` | `null`
   * `normalizeTennisPreferredSurface(String raw)` → `"ARCILLA"` | `"CANCHA_DURA"` | `"CESPED"` | `"INDISTINTA"` | `null`
   * `normalizeTennisPlayModality(String raw)` → `"SINGLES"` | `"DOBLES"` | `"AMBAS"` | `null`
   * `normalizeTennisPlayStyle(String raw)` → `"FONDO"` | `"ALL_COURT"` | `"SAQUE_Y_VOLEA"` | `null`
   * `normalizeSportAttributes(String sportCode, Map<String, Object> rawAttributes)` → devuelve un `Map<String, Object>` limpio, tipado y validado (para `TENNIS` valida los 6 atributos opcionales incluyendo `utrRanking` en `[1.00, 16.50]` y `federationRanking` <= 80 chars; para otros deportes devuelve `Map.of()`).
   * Helpers de etiqueta humana para PDF (`formatTennisBackhandLabel`, `formatTennisSurfaceLabel`, `formatTennisModalityLabel`, `formatTennisPlayStyleLabel`).

### 4.2. Entidad JPA (`src/main/java/com/talentus/scout/domain/entity/Athlete.java`)
* Agregar campo JSONB validado por Hibernate (`hibernate.ddl-auto: validate`):
  ```java
  @Builder.Default
  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "sport_attributes", columnDefinition = "JSONB", nullable = false)
  private Map<String, Object> sportAttributes = new HashMap<>();
  ```
  *(Nota técnica: `talentus-scout-be` usa Spring Boot 4.1.3 / Hibernate 7 con `jackson-databind` presente en el classpath. Verificar en la primera prueba `@SpringBootTest` que Hibernate serializa/deserializa `Map<String, Object>` directamente contra la columna `JSONB`; si existiera cualquier conflicto de `FormatMapper` con Jackson 2/3, encapsular la persistencia como `String` JSONB al igual que `ScoutTechnicalAnalysis` con helper de conversión a `Map<String, Object>` en los DTOs).*

### 4.3. DTOs (Lombok + Validación)
1. **`CreateAthleteRequest.java`:**
   * Cambiar `@NotBlank` de `primaryPosition` a validación condicional en `AthleteService` (o permitir omitirlo cuando `sportCode == "TENNIS"` y mantener error claro `"La posición principal es obligatoria"` para los demás deportes). *Mantener `@Size(max = 50)`.*
   * Añadir `private Map<String, Object> sportAttributes;`.
2. **`UpdateAthleteRequest.java`:**
   * Añadir `private Map<String, Object> sportAttributes;`.
3. **`RegisterAdultAthleteRequest.java`:**
   * Retirar `@NotBlank` estático de `primaryPosition` (validación condicional en `AuthService`: obligatorio salvo `TENNIS`, donde se asigna `"Tennis"`).
   * Añadir `private Map<String, Object> sportAttributes;` (para JSON) **y** `private String sportAttributesJson;` (para `multipart/form-data`, ya que `RegisterAthleteComponent` envía `FormData` vía `@ModelAttribute`). En `AuthService`, parsear `sportAttributesJson` con `ObjectMapper` si `sportAttributes` viene nulo.
4. **`AthleteResponse.java`:**
   * Añadir `private Map<String, Object> sportAttributes;` y poblarlo en el constructor desde `athlete.getSportAttributes()` (copia defensiva no nula o mapa vacío).
5. **`PublicAthleteResponse.java`:**
   * Añadir `private Map<String, Object> sportAttributes;`.
6. **`ScoutDirectoryAthleteItem.java`:**
   * Añadir `private Map<String, Object> sportAttributes;`.
7. **`AthleteFilterCriteria.java`:**
   * Añadir `private String backhandType;` y `private String preferredSurface;`.
8. **`ScoutIndividualAthleteRequest.java` y `BulkImportRowDto.java`:**
   * En `ScoutIndividualAthleteRequest`: retirar `@NotBlank` estático de `posicionPrincipal` (validar condicionalmente en `BulkImportService`: si `TENNIS` asigna `"Tennis"`, para otros deportes exige posición) y añadir `private Map<String, Object> sportAttributes;`.
   * En `BulkImportRowDto`: añadir `private Map<String, Object> sportAttributes;`.

### 4.4. Servicios, Specifications y Controllers
1. **`AthleteService.java`:**
   * `createAthlete`: validar `primaryPosition` (para `TENNIS` resolver automáticamente `"Tennis"` y `secondaryPosition = null`), normalizar `sportAttributes = AthleteFieldNormalizer.normalizeSportAttributes(resolvedSport.getCode(), request.getSportAttributes())` y asignarlo en `Athlete.builder()...sportAttributes(normalizedAttrs).build()`.
   * `updateAthlete`:
     * Al cambiar `sportCode` hacia `TENNIS`: asignar `primaryPosition = "Tennis"`, `secondaryPosition = null` y normalizar `sportAttributes`.
     * Al cambiar `sportCode` desde `TENNIS` hacia otro deporte: limpiar `sportAttributes` a `new HashMap<>()` y exigir/normalizar `primaryPosition` válida para el nuevo deporte.
     * Si `sportCode` sigue siendo `TENNIS` y llega `request.getSportAttributes() != null`: actualizar con `AthleteFieldNormalizer.normalizeSportAttributes("TENNIS", request.getSportAttributes())`.
   * `getPublicAthleteBySlug`: incluir `.sportAttributes(...)` al construir `PublicAthleteResponse`.
2. **`AuthService.java` (`registerAdultAthlete`):**
   * Soportar `TENNIS` autocompletando `primaryPosition = "Tennis"` y `secondaryPosition = null`.
   * Resolver `sportAttributes` desde `request.getSportAttributes()` o deserializando `request.getSportAttributesJson()` (para requests `multipart/form-data`), normalizar con `AthleteFieldNormalizer.normalizeSportAttributes(...)` y persistir en `Athlete`.
3. **`AthleteSpecifications.java`:**
   * Añadir Specification JSONB para PostgreSQL 16 (usando `import` explícitos, cero FQNs inline):
     ```java
     public static Specification<Athlete> withSportAttribute(String attributeKey, String expectedValue) {
         if (attributeKey == null || attributeKey.isBlank() || expectedValue == null || expectedValue.isBlank()) {
             return null;
         }
         String normalizedExpected = expectedValue.trim().toUpperCase(Locale.ROOT);
         return (root, query, cb) -> cb.equal(
                 cb.upper(cb.function(
                         "jsonb_extract_path_text",
                         String.class,
                         root.get("sportAttributes"),
                         cb.literal(attributeKey)
                 )),
                 normalizedExpected
         );
     }
     ```
   * *(Opcionalmente aprovechar limpieza de FQNs preexistentes si se toca el archivo, sin alterar lógica no relacionada).*
4. **`ScoutDirectoryController.java` y `ScoutDirectoryService.java`:**
   * En `GET /api/v1/scouts/directory`: añadir `@RequestParam(required = false) String backhandType` y `@RequestParam(required = false) String preferredSurface` y pasarlos a `AthleteFilterCriteria`.
   * En `ScoutDirectoryService.searchDirectory`:
     * Si `backhandType` viene informado: normalizar con `AthleteFieldNormalizer.normalizeTennisBackhandType(...)` y aplicar `AthleteSpecifications.withSportAttribute("backhandType", normalized)`.
     * Si `preferredSurface` viene informado: normalizar con `AthleteFieldNormalizer.normalizeTennisPreferredSurface(...)` y aplicar `AthleteSpecifications.withSportAttribute("preferredSurface", normalized)`.
     * Ignorar `primaryPosition` cuando el filtro activo es `TENNIS` (defensa en profundidad).
   * En `mapToItem`: poblar `.sportAttributes(...)` en `ScoutDirectoryAthleteItem`.
5. **`AthleteCvPdfService.java`:**
   * En `addHeroSection`: si `AthleteFieldNormalizer.isTennisSport(athlete.getSportCode())`, construir el subtítulo **sin `primaryPosition`**:
     `TENIS • Categoría Sub-XX (Año YYYY) • XX AÑOS` (o incluir modalidad/UTR si existe, nunca `"TENNIS"` duplicado).
   * En `addTechnicalDataGrid`:
     * Para deportes de equipo: mantener exactamente el grid actual (`Posición Principal`, `Posición Secundaria`, `lateralityLabel`, `Nacionalidad`, etc.).
     * Para `TENNIS`: omitir por completo `Posición Principal` y `Posición Secundaria`. Renderizar en su lugar `Disciplina` (`Tenis`), `Mano hábil`, `Nacionalidad`, `Pasaportes / Comunitario`, `Estatura Oficial`, `Peso Corporal`, `Fecha de Nacimiento`, y los atributos técnicos de Tenis completados (`Tipo de revés`, `Superficie favorita`, `Modalidad principal`, `Estilo de juego`, `Ranking UTR`, `Ranking ITF / COSAT / Nacional`), completando celdas vacías de fila si es necesario para mantener el grid de 4 columnas perfectamente alineado.
6. **`BulkImportService.java`, `BulkImportParser.java`, `BulkImportProcessor.java`:**
   * En `BulkImportParser`:
     * Añadir alias de cabecera `MANO HABIL` a `LATERALITY_HEADER_ALIASES`.
     * Añadir soporte de columnas **opcionales** de Tenis en CSV/Excel (no requeridas en `REQUIRED_BASE_HEADERS` para no romper plantillas existentes): `tipo_reves`, `superficie_favorita`, `ranking_utr`, `ranking_federativo`, `modalidad_juego`, `estilo_juego` (con alias tolerantes).
     * Cuando la fila sea `TENNIS` y `posicion_principal` venga vacía, asignar `"Tennis"` sin marcar error de validación, y normalizar las columnas opcionales de Tenis en `row.sportAttributes`.
   * En `BulkImportService.downloadTemplate(format, "TENNIS")`:
     * Generar plantilla CSV/Excel de Tenis con ejemplo coherente (`Tenis`, `Tennis`, `""`, `Derecho`, y columnas opcionales de Tenis `Dos manos`, `Arcilla`, `8.50`, `ITF #420`, `Singles`, `All-Court`, con desplegables Excel para `tipo_reves`, `superficie_favorita`, `modalidad_juego` y `estilo_juego`).
   * En `BulkImportService.registerIndividualAthlete` y `BulkImportProcessor`: persistir `sportAttributes` normalizados y autocompletar `primaryPosition = "Tennis"` para `TENNIS`.

---

## 5. Frontend: Angular 18+ Standalone & SSR (`talentus-scout-fe`)

* **Directivas obligatorias:**
  * Aplicar `fe-desing.md` (`frontend-design`).
  * **Separación estricta de plantillas:** Todos los componentes usan `templateUrl: './<nombre>.component.html'` y `.component.css` (prohibido `template:` inline).

### 5.1. Plan de Diseño Visual (`fe-desing.md` — Revisión en 2 Pasos)
* **Paso 1 — Sistema de Tokens (consistente con el lenguaje visual de Talentus Scout):**
  * **Paleta (6 tokens):**
    * `#0A0F1D` (Obsidian Pitch — fondo base)
    * `#0E1527` (Arena Surface — tarjetas Bento y paneles)
    * `#10B981` (Signal Emerald — acción primaria / verificado)
    * `#C8E64A` (Court Volt — acento específico de Tenis / pelota óptica en pill de superficie/UTR y tarjeta demo de Tenis, reservado como punto focal único en contextos de tenis)
    * `#F59E0B` (Floodlight Amber — jerarquía de scouts y rankings destacados)
    * `#F8FAFC` / `#94A3B8` (Chalk White / Slate — tipografía primaria y secundaria)
  * **Tipografía:** `Outfit` (display/titulares 700–800) + `Inter` (cuerpo y formularios en sentence case, líneas `< 72ch`, sin abuso de ALL-CAPS en etiquetas de atributos de Tenis).
  * **Concepto de Layout (Formularios, Cards y Ficha Bento de Tenis):**
    * **Bloque opcional en formularios:** Panel colapsable/integrado con borde sutil (`1px solid rgba(200, 230, 74, 0.25)`), grilla de 2 columnas en desktop / 1 columna en móvil, etiquetas claras en lenguaje de tenis (`Tipo de revés`, `Superficie favorita`, `Modalidad principal`, `Estilo de juego`, `Ranking UTR`, `Ranking ITF / COSAT / Nacional`), todos marcados como opcionales sin clutter visual.
    * **Cards del Directorio (`scout-directory`):** Para `TENNIS`, el `card-topbar` reemplaza el badge de posición por el badge de disciplina `Tenis` (con acento `Court Volt`) + chip de ranking UTR/ITF o modalidad si existen (y nunca renderiza `"Tennis"` como posición). Los atributos técnicos disponibles se muestran como tags compactos (`Revés: Dos manos`, `Arcilla`, `Singles`).
    * **Ficha Pública Bento (`bento-profile`):** Para `TENNIS`, la cabecera omite `pill-primary-position` y `pill-secondary-position`; muestra `Tenis` + pills compactos de `Modalidad` y `Ranking UTR` si existen, y despliega una sección técnica integrada ("Perfil de Cancha") con los atributos completados (si todos están vacíos, no muestra una caja vacía).
    * **Landing (`landing`):** Banda interactiva ampliada a **7 disciplinas** (`Fútbol`, `Futsal`, `Voleibol`, `Básquetbol`, `Béisbol`, `Waterpolo`, `Tenis`) con `flex-wrap` limpio en móvil; al seleccionar `Tenis`, la tarjeta demo Bento oculta la línea de posición de equipo y muestra `Mano hábil`, `Revés`, `Superficie` y `UTR`.
* **Paso 2 — Autocrítica contra clichés de IA:**
  * *Revisión:* Evitar renderizar 6 tarjetas vacías con `"No especificado"` cuando un atleta de tenis no completó atributos opcionales (ruido visual típico de dashboards genéricos). Solo se muestran los atributos realmente informados; si el atleta no completó ninguno, la UI mantiene una jerarquía limpia mostrando `Tenis`, edad, `Mano hábil` y nacionalidad. En las etiquetas nuevas usar sentence case limpio y evitar emojis redundantes en el bloque técnico de tenis.

### 5.2. Producción del Video Hero Multideporte (7 Disciplinas — Escena de Tenis)
* **Guion de la 7ª Escena (Tenis — 16:9, fotorrealista, cero rostros de menores):**
  * **Escena 7 · Tenis:** Plano cerrado dinámico de impacto de raqueta de grafito oscura sobre pelota de tenis amarilla óptica cruzando sobre pista dura azul-oscuro / arcilla iluminada bajo reflectores nocturnos, polvo/partículas y líneas blancas nítidas en contraluz (encuadre estricto en mano/empuñadura, raqueta, pelota y red — **cero rostros identificables**).
* **Pipeline de recomposición con `image-generator` + `ffmpeg`:**
  * Conservar las 6 escenas maestras anteriores o regenerar de forma uniforme las 7 escenas 16:9 coherentes bajo la misma estética nocturna/editorial de `TS-98`, componiendo un loop fluido de **~14 segundos** (7 × 2.0s con crossfade suave de 0.35s y retorno limpio a la escena 1, `1280x720`, `30fps`, `-an`):
    * `talentus-scout-fe/public/assets/videos/hero-multisport-loop.webm` (VP9, objetivo `<= 3.5 MB`)
    * `talentus-scout-fe/public/assets/videos/hero-multisport-loop.mp4` (H.264 Main L3.1 `+faststart`, objetivo `<= 4.5 MB`)
    * `talentus-scout-fe/public/assets/videos/hero-multisport-poster.webp` (1280x720 WebP optimizado, objetivo `<= 180 KB` para LCP `< 1.8s` y fallback `prefers-reduced-motion`).

### 5.3. Archivos Frontend a Crear / Modificar (`talentus-scout-fe`)
1. **Modelos y Utilidades Compartidas:**
   * `src/app/core/models/sport.model.ts`:
     * Agregar `'TENNIS'` al tipo unión `SportCode`.
     * Definir interfaces y constantes tipadas: `TennisBackhandType`, `TennisPreferredSurface`, `TennisPlayModality`, `TennisPlayStyle`, `TennisSportAttributes`, `SportAttributesMap`, junto con arreglos de opciones (`TENNIS_BACKHAND_OPTIONS`, `TENNIS_SURFACE_OPTIONS`, `TENNIS_MODALITY_OPTIONS`, `TENNIS_PLAY_STYLE_OPTIONS`) y helpers de formateo (`isTennisSport`, `formatTennisAttributeLabel`, `getTennisAttributeSummaryChips`).
   * `src/app/core/models/athlete.model.ts`: agregar `sportAttributes?: TennisSportAttributes | null;` en `AthleteSummary`, `CreateAthleteRequest`, `UpdateAthleteRequest` y `PublicAthleteResponse`.
   * `src/app/core/models/scout-directory.model.ts`: agregar `sportAttributes?: TennisSportAttributes | null;` en `ScoutDirectoryAthleteItem`, y `backhandType?: string | null; preferredSurface?: string | null;` en `ScoutDirectoryFilters`.
   * `src/app/core/services/sport-catalog.service.ts`: agregar `TENNIS: 'Tenis'` en `FALLBACK_SPORT_NAMES`, y en `getLateralityLabel` retornar `'Mano hábil'` si `resolvedCode === 'TENNIS'` en el fallback sin red.
   * `src/app/core/services/scout-directory.service.ts`: enviar `backhandType` y `preferredSurface` como `HttpParams` cuando estén definidos en `ScoutDirectoryFilters`.
2. **Formularios de Atleta (Tutor, Edición, Atleta +18 y Carga Masiva):**
   * `src/app/features/dashboard/register-athlete-modal/` (`.ts`, `.html`, `.css`):
     * Agregar `Tenis` al fallback de deportes; al elegir `TENNIS`, deshabilitar/ocultar `primaryPosition` y `secondaryPosition` asignando `'Tennis'` / `''`, mostrar `Mano hábil` y renderizar el bloque condicional opcional **Perfil Técnico de Tenis** (6 campos), enviando `sportAttributes` limpios en el payload.
   * `src/app/features/dashboard/edit-athlete-modal/` (`.ts`, `.html`, `.css`):
     * Precargar `sportAttributes` existentes cuando el atleta es de `TENNIS`; gestionar el cambio dinámico hacia/desde `TENNIS` limpiando validadores de posición y enviando `sportAttributes` en `PUT /api/v1/athletes/{id}`.
   * `src/app/features/dashboard/tutor-dashboard.component.html` y `.ts`:
     * En la tarjeta de cada atleta en el dashboard, ocultar `<span class="spec-position">{{ athlete.primaryPosition }}</span>` cuando `athlete.sportCode === 'TENNIS'` (y mostrar resumen compacto de tenis si hay atributos cargados).
   * `src/app/features/auth/register-athlete/` (`.ts`, `.html`, `.css`):
     * Soportar `TENNIS` en el paso 2 del registro de atleta mayor de edad (+18), ocultando selectores de posición, mostrando bloque opcional de Tenis y anexando `sportAttributesJson` al `FormData` enviado a `POST /api/v1/auth/register-athlete`.
   * `src/app/features/scout-bulk-import/` (`.ts`, `.html`, `.css`):
     * Agregar `Tenis` en selector de descarga de plantilla y en formulario de carga individual; en carga individual ocultar posición para `TENNIS`, mostrar bloque opcional de Tenis y enviar `sportAttributes` + `posicionPrincipal: 'Tennis'`.
3. **Directorio de Scouts, Red de Scouts y Panel Admin:**
   * `src/app/features/scout-directory/` (`.ts`, `.html`, `.css`):
     * Computed/getter `isTennisFilterActive`: `true` cuando `selectedSport() === 'TENNIS'` o cuando el scout no es admin y su único deporte de interés es `TENNIS`.
     * Cuando `isTennisFilterActive` es `true`: ocultar el filtro `Posición táctica`, resetear `selectedPosition = ''`, y mostrar los filtros dinámicos `Tipo de revés` (`selectedBackhandType`) y `Superficie favorita` (`selectedPreferredSurface`). Al cambiar a otro deporte, limpiar esos dos filtros.
     * En cada card de atleta: cuando `athlete.sportCode === 'TENNIS'`, **no renderizar** `position-badge` con `"Tennis"` ni `Alt: secondaryPosition`; en su lugar mostrar el badge `Tenis` (acento tenis) y chips compactos con los atributos técnicos de Tenis completados (ej. `UTR 8.50`, `Revés: Dos manos`, `Arcilla`, `Singles`).
     * Incluir los nuevos filtros en `hasActiveFilters()` y `resetFilters()`.
   * Verificar `scout-network`, `register-scout` y `admin-clubs` (ya consumen dinámicamente `SportCatalogService`, verificar tests y placeholders).
4. **Ficha Pública Bento y SEO SSR:**
   * `src/app/features/public-profile/bento-profile.component.html`, `.ts`, `.css`:
     * Para `a.sportCode === 'TENNIS'`: ocultar `pill-primary-position` y `pill-secondary-position` en la cabecera; si existen atributos técnicos en `a.sportAttributes`, renderizar el bloque **Perfil Técnico de Tenis** (solo los campos con valor: Tipo de revés, Superficie favorita, Modalidad principal, Estilo de juego, Ranking UTR, Ranking ITF/COSAT/Nacional).
   * `src/app/core/services/seo.service.ts`:
     * Cuando `athlete.sportCode === 'TENNIS'`, construir `<title>`, `description`, `og:title` y `twitter:title` **sin `primaryPosition`** (ej. `${athlete.fullName}${categoryInfo} — Tenis${clubInfo} | Talentus Scout` o anexando modalidad/UTR si existen).
5. **Landing, Copy Global y Textos Legales:**
   * `src/app/features/landing/landing.component.ts`, `.html`, `.css`:
     * Añadir `'TENNIS'` a `LandingSportCode` y el 7º objeto a `sportShowcases` (ej. `Camila Herrera`, `Cat. 2009`, `Academia Caracas Tenis`, `lateralityLabel: 'Mano hábil'`, `lateralityValue: 'Diestra · Revés 2 manos'`, `position: ''`, `tennisMeta: 'Singles · Arcilla · UTR 8.40'`, `highlightMetric: '172 cm · ITF #412'`, `accentClass: 'accent-volt'`).
     * Actualizar `landing.component.html`: `7 Disciplinas Federadas`, `7 Deportes`, descripción con las 7 disciplinas (incluyendo Tenis, sin sigla `LOPNNA`), y en la tarjeta demo Bento ocultar la fila/chip de posición cuando `activeSportShowcase().code === 'TENNIS'` mostrando los datos de cancha/revés/superficie.
   * `src/index.html` y `src/app/app.component.html`: actualizar lista de disciplinas a **Fútbol, Futsal, Voleibol, Básquetbol, Béisbol, Waterpolo y Tenis**.
   * `src/app/features/auth/register-athlete/athlete-terms-modal/athlete-terms-modal.component.html`, `src/app/features/auth/register-scout/scout-terms-modal/scout-terms-modal.component.html` y `src/app/features/auth/register-scout/register-scout.component.html`: añadir **ITF** junto a FIFA/FVF, FIBA, FIVB, WBSC y World Aquatics.

---

## 6. Pruebas y Verificación

### 6.1. Pruebas Automatizadas Backend (`./mvnw test`)
1. `AthleteFieldNormalizerMultiSportTest`:
   * Verificar 7 deportes canónicos (`TENNIS` incluido con `"Tenis"`, `"Mano hábil"`, posición `"Tennis"`).
   * Verificar sinónimos de deporte (`Tenis`, `Tennis`, `Tenis de campo`).
   * Verificar autocompletado de `primaryPosition = "Tennis"` y `secondaryPosition = null` para `TENNIS`.
   * Verificar normalización/validación de los 6 atributos de Tenis (`UNA_MANO`/`DOS_MANOS`, `ARCILLA`/`CANCHA_DURA`/`CESPED`/`INDISTINTA`, `utrRanking` válido y fuera de rango, `federationRanking` <= 80 chars, `playModality`, `playStyle`).
2. `SportCatalogAndMultiSportClubsIntegrationTest`:
   * Verificar que `GET /api/v1/sports` retorna 7 deportes ordenados con `TENNIS` en `displayOrder = 7` y `lateralityLabel = "Mano hábil"`.
   * Verificar creación/consulta de club con `sportCodes: ["TENNIS"]`.
3. `AthleteMultiSportIntegrationTest`:
   * Tutor crea atleta de `TENNIS` omitiendo `primaryPosition` y enviando `sportAttributes` -> HTTP `201`, `primaryPosition = "Tennis"`, `secondaryPosition = null`, `lateralityLabel = "Mano hábil"`, `sportAttributes` persistidos en JSONB.
   * Edición de atributos de Tenis y cambio de `TENNIS` a `FOOTBALL` (limpia `sportAttributes`).
   * Registro de atleta mayor de edad (+18) de `TENNIS` tanto vía JSON como vía `multipart/form-data` (`sportAttributesJson`).
   * Perfil público `GET /api/v1/athletes/public/{slug}` expone `sportAttributes`.
4. `ScoutDirectoryIntegrationTest` (nuevo o ampliación del existente):
   * Scout con `TENNIS` en `interestedSportCodes` filtra por `sportCode=TENNIS&backhandType=DOS_MANOS&preferredSurface=ARCILLA` y obtiene exactamente los atletas coincidentes con `sportAttributes` en la respuesta.
5. `BulkImportParserTest` y `AthleteCvPdfServiceTest`:
   * Parseo de filas de `TENNIS` con `posicion_principal` vacía y columnas opcionales de tenis + descarga de plantilla CSV/Excel para `TENNIS`.
   * Generación de CV PDF para atleta de `TENNIS`: validar texto extraído/generación exitosa sin imprimir `"Posición Principal"` ni `"TENNIS"` como posición, mostrando `"Mano hábil"` y los atributos de Tenis completados.

### 6.2. Pruebas Automatizadas Frontend (`npm test` y `npm run build`)
* `sport-catalog.service.spec.ts`: verificar `TENNIS` → `'Tenis'` y `'Mano hábil'`.
* `seo.service.spec.ts`: verificar que para `TENNIS` el título y descripción SEO no contienen `"Tennis"` como posición.
* `landing.component.spec.ts`: verificar las 7 disciplinas, selección interactiva de `Tenis` en tarjeta demo Bento y ausencia de `LOPNNA`.
* `scout-directory.component.spec.ts`: verificar ocultamiento de filtro de posición y despliegue de filtros `backhandType` y `preferredSurface` al elegir `TENNIS`, así como ausencia de `position-badge` con `"Tennis"` en las cards de tenis.
* `app.component.spec.ts` y specs de formularios/bento actualizados.

### 6.3. Verificación Manual cURL (Ejemplos)
```bash
# 1. Catálogo público con 7 disciplinas
curl -s http://localhost:8080/api/v1/sports | jq '.[] | {code, name, lateralityLabel, displayOrder}'

# 2. Crear atleta de Tenis sin posición explícita y con atributos opcionales (JWT Tutor)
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

# 3. Buscar en directorio de scouts filtrando por Tenis + Revés + Superficie (JWT Scout/Admin)
curl -s "http://localhost:8080/api/v1/scouts/directory?sportCode=TENNIS&backhandType=DOS_MANOS&preferredSurface=ARCILLA" \
  -H "Authorization: Bearer $SCOUT_JWT" | jq '.content[] | {firstName, sportCode, lateralityLabel, sportAttributes}'
```

---

## 7. Checklist Paso a Paso (Para `trello_implementer`)

- [x] **Paso 1 (Migraciones — `talentus-scout-migrations`):** Crear rama `feature/TS-101-incorporacion-tenis-multideporte` desde `main`, agregar `migrations/20261219120000_add_tennis_sport_and_sport_attributes.sql`, validar `dbmate up`, `dbmate rollback` y `dbmate up` exclusivamente en PostgreSQL local (nunca en Neon).
- [x] **Paso 2 (Backend — Catálogo, Entidad y Normalizador):** En `talentus-scout-be` (rama `feature/TS-101-incorporacion-tenis-multideporte` desde `main`), actualizar `AthleteFieldNormalizer` con `TENNIS`, posición por defecto `"Tennis"`, `"Mano hábil"` y normalizadores/validadores de los 6 atributos opcionales; mapear `sportAttributes` JSONB en `Athlete.java`.
- [x] **Paso 3 (Backend — DTOs, Servicios y Endpoints):** Actualizar `CreateAthleteRequest`, `UpdateAthleteRequest`, `RegisterAdultAthleteRequest`, `AthleteResponse`, `PublicAthleteResponse`, `ScoutDirectoryAthleteItem`, `AthleteFilterCriteria`, `ScoutIndividualAthleteRequest`, `BulkImportRowDto`, `AthleteService`, `AuthService`, `AthleteSpecifications`, `ScoutDirectoryController`, `ScoutDirectoryService`, `BulkImportParser`, `BulkImportService`, `BulkImportProcessor` y `AthleteCvPdfService`. Verificar cero FQNs inline y uso estricto de Lombok.
- [x] **Paso 4 (Backend — Tests):** Actualizar y añadir pruebas unitarias e integración; ejecutar `./mvnw test` y verificar 100% en verde contra PostgreSQL local migrado.
- [x] **Paso 5 (Frontend — Video Hero Multideporte 7 Escenas):** En `talentus-scout-fe` (rama `feature/TS-101-incorporacion-tenis-multideporte` desde `main`), generar la 7ª escena fotorrealista de Tenis (sin rostros de menores) y recomponer `public/assets/videos/hero-multisport-loop.webm` (<= 3.5 MB), `hero-multisport-loop.mp4` (<= 4.5 MB) y `hero-multisport-poster.webp` (<= 180 KB).
- [x] **Paso 6 (Frontend — Modelos, Catálogo y Formularios):** Actualizar `sport.model.ts`, `athlete.model.ts`, `scout-directory.model.ts`, `SportCatalogService`, `ScoutDirectoryService`, `register-athlete-modal`, `edit-athlete-modal`, `tutor-dashboard`, `register-athlete` (+18) y `scout-bulk-import` (ocultando posiciones para `TENNIS` y mostrando el bloque opcional de Tenis).
- [x] **Paso 7 (Frontend — Directorio, Ficha Bento, SEO, Landing y Legal):** Actualizar `scout-directory` (filtros dinámicos `Tipo de revés` y `Superficie favorita`, ocultar posición en filtros y cards para Tenis), `bento-profile`, `SeoService`, `LandingComponent` (7 disciplinas + demo Bento Tenis), `index.html`, `app.component.html` y modales legales (`ITF`). Mantener plantillas `.component.html` separadas y diseño según `fe-desing.md`.
- [x] **Paso 8 (Frontend — Tests y Build):** Actualizar y ejecutar `npm test` y `npm run build` (incluyendo SSR) hasta quedar 100% en verde.
- [x] **Paso 9 (Documentación de Pruebas, PRs y Trello):** Generar `test/TS-101-test-plan-incorporacion-tenis-multideporte.md`, hacer commit/push y abrir PR hacia `main` en `talentus-scout-migrations`, `talentus-scout-be` y `talentus-scout-fe`, commitear/pushear documentación en `main` del orquestador raíz, mover la tarjeta en Trello a `in testing` con comentario y enlaces a los PRs.

---

## 8. Criterios de Aceptación (Definition of Done - DoD)

- [x] Migración Dbmate ejecutada y revertible limpiamente en PostgreSQL local (sin tocar Neon productivo).
- [x] `GET /api/v1/sports` expone las 7 disciplinas activas ordenadas con `TENNIS` (`Tenis`, `Mano hábil`, `displayOrder = 7`).
- [x] Tutores, atletas (+18) y scouts (carga individual y masiva) pueden registrar y editar atletas de `TENNIS` sin campos de posición visibles (`primary_position = "Tennis"` interno automático) y con los 6 atributos opcionales persistidos en `athletes.sport_attributes` (JSONB).
- [x] Directorio de scouts oculta el filtro de posición cuando `Tenis` está activo, habilita filtros funcionales por `Tipo de revés` y `Superficie favorita`, y las cards de Tenis nunca muestran `"Tennis"` como posición.
- [x] Ficha pública Bento, Dashboard del tutor, SEO SSR y CV Deportivo PDF ocultan posición para atletas de Tenis y presentan `Mano hábil` junto a los atributos técnicos de Tenis completados.
- [x] Homepage muestra las 7 disciplinas interactivas (con demo Bento de Tenis), video hero multideporte actualizado con 7ª escena de Tenis sin rostros de menores dentro de presupuestos de tamaño, y textos legales/SEO actualizados con Tenis e `ITF`.
- [x] Compilación y suites automatizadas 100% en verde (`./mvnw test`, `npm test`, `npm run build`).
- [x] Plan de pruebas generado en `test/`, PRs abiertos hacia `main` en los 3 submódulos y tarjeta movida a `in testing` en Trello.
