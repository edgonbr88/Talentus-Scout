# Plan de Implementación: [TS-88] Activo QR Oficial de Registro de Representantes (PNG Alta Resolución con Isotipo)

**ID Tarea:** TS-88  
**Tarjeta Trello:** https://trello.com/c/vMiwmziO  
**Fecha:** 2026-12-09  
**Estado del Plan:** LISTO PARA IMPLEMENTACIÓN  
**Agente Revisor/Planificador:** trello_planner  

---

## 1. Contexto de Negocio y Justificación
- **Problema que resuelve:** En jornadas presenciales (canchas, torneos, escuelas de fútbol), flyers, pendones y difusión por WhatsApp/redes sociales, los padres y representantes necesitan una forma directa y sin fricción de abrir el formulario de registro de tutores de Talentus Scout.
- **Impacto:** Facilita la captación presencial y digital por parte del equipo administrador (`ADMIN`) y operaciones de crecimiento/marketing sin requerir pantallas adicionales dentro de la aplicación web.
- **Restricciones legales (LOPNNA / FIFA):** El código QR apunta exclusivamente a la ruta pública de registro de adultos responsables (`https://talentusscout.com/register-tutor`), donde se ejecuta el onboarding legal y el consentimiento LOPNNA Art. 65. No expone ni codifica datos personales de menores ni parámetros sensibles o de tracking dinámico.

---

## 2. Alcance Técnico y Arquitectura
- **Componentes afectados:** Únicamente el repositorio orquestador raíz (`Talentus-Scout`), incorporando el activo estático de marketing y su script generador reproducible.
- **Componentes NO afectados:** `talentus-scout-migrations`, `talentus-scout-be`, `talentus-scout-fe`.
- **Dependencias:** `TS-04` (Onboarding de Tutor `/register-tutor`), `TS-54` (Identidad Visual y Logos Oficiales).

---

## 3. Modelo de Datos y Migraciones (PostgreSQL / Neon)
- **No aplica.** No se requieren nuevas tablas, columnas ni migraciones `dbmate`.

---

## 4. Backend: Spring Boot 3 (Java 21)
- **No aplica.** No se requieren nuevos endpoints ni cambios en `talentus-scout-be`.

---

## 5. Frontend: Angular 18+ (Standalone & SSR)
- **No aplica.** No se requieren nuevas pantallas ni componentes en `talentus-scout-fe`; el QR apunta a la ruta pública existente `/register-tutor`.

---

## 6. Especificación del Activo Estático y Script Generador
- **Directorio de salida:** `marketing/qr/`
- **Entregables:**
  1. `marketing/qr/generate_register_tutor_qr.py`: Script Python reproducible (usando `qrcode` y `Pillow`) que genera el PNG oficial.
  2. `marketing/qr/qr-registro-representante.png`: Activo final en alta resolución.
- **Parámetros técnicos obligatorios:**
  - **URL destino:** `https://talentusscout.com/register-tutor` (exacta, sin UTM ni parámetros dinámicos).
  - **Resolución final:** `2048×2048 px` (`PNG`, modo `RGB` o `RGBA` con fondo blanco `#FFFFFF`, 300 DPI en metadata para impresión).
  - **Nivel de corrección de errores (ECC):** `ERROR_CORRECT_H` (30%).
  - **Contraste y paleta:** Módulos en color oscuro de marca `#0A0F1D` sobre fondo blanco puro `#FFFFFF`.
  - **Quiet zone:** Mínimo `4` módulos (`border=4`).
  - **Isotipo central:** `logo/TS - Isotipo a color.png` (fallback a `talentus-scout-fe/public/assets/branding/ts-isotipo-color.png`), convertido a `RGBA`, recortado a su *bounding box* visible (`getbbox()`) para centrado óptico exacto, y colocado sobre un *safe pad* blanco redondeado centrado que ocupe ~20% del lado del QR (dentro del rango 18%–22% para garantizar escaneabilidad con ECC nivel H).

---

## 7. Pruebas y Verificación
- **Verificación de metadatos e imagen:** Confirmar formato `PNG`, dimensiones exactas `2048×2048 px`, modo de color y existencia del archivo.
- **Verificación automatizada de decodificación:** Decodificar `marketing/qr/qr-registro-representante.png` y verificar que el payload sea exactamente `https://talentusscout.com/register-tutor`.
- **Verificación visual:** Inspeccionar la imagen generada para confirmar quiet zone uniforme, alto contraste, isotipo nítido y centrado.
- **Verificación de integridad de repositorios:** Confirmar que `talentus-scout-fe`, `talentus-scout-be` y `talentus-scout-migrations` no presentan cambios.

---

## 8. Checklist Paso a Paso (Para trello_implementer)
- [ ] Paso 1: Crear `marketing/qr/generate_register_tutor_qr.py` con soporte CLI opcional, valores por defecto oficiales y validación de rutas del isotipo.
- [ ] Paso 2: Ejecutar `python3 marketing/qr/generate_register_tutor_qr.py` para generar `marketing/qr/qr-registro-representante.png`.
- [ ] Paso 3: Validar dimensiones (`2048×2048 px`), formato `PNG`, decodificación exacta a `https://talentusscout.com/register-tutor` e inspección visual del activo.
- [ ] Paso 4: Generar el plan de pruebas en `test/TS-88-test-plan-qr-registro-representante.md`.
- [ ] Paso 5: Confirmar cambios y hacer push directo a `main` en el repositorio orquestador `Talentus-Scout`.
- [ ] Paso 6: Mover la tarjeta TS-88 a `in testing` en Trello con comentario resumen.

---

## 9. Criterios de Aceptación (Definition of Done - DoD)
- [ ] Existe `marketing/qr/qr-registro-representante.png` en formato PNG de alta resolución (`>= 2048×2048 px`) con el isotipo oficial de Talentus Scout centrado y margen limpio (*quiet zone*).
- [ ] El código QR está generado con nivel de corrección de errores `H` (30%) y alto contraste (`#0A0F1D` sobre `#FFFFFF`).
- [ ] La validación automatizada confirma que el QR resuelve exactamente a `https://talentusscout.com/register-tutor`.
- [ ] Se incluye el script reproducible en `marketing/qr/generate_register_tutor_qr.py` sin modificaciones en `talentus-scout-fe`, `talentus-scout-be` ni `talentus-scout-migrations`.
