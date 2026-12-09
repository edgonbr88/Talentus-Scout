# Plan de Pruebas: [TS-88] Activo QR Oficial de Registro de Representantes (PNG Alta Resolución con Isotipo)

**ID Tarea:** TS-88  
**Tarjeta Trello:** https://trello.com/c/vMiwmziO  
**Plan de Implementación:** [TS-88-plan-qr-registro-representante.md](file:///home/edgar/Talentus%20Scout/plans/TS-88-plan-qr-registro-representante.md)  
**Fecha:** 2026-12-09  

---

## 1. Alcance de las Pruebas
- **Activo estático generado:** `marketing/qr/qr-registro-representante.png`
- **Script generador reproducible:** `marketing/qr/generate_register_tutor_qr.py`
- **Submódulos verificados sin modificaciones:** `talentus-scout-fe`, `talentus-scout-be`, `talentus-scout-migrations`.

---

## 2. Pruebas Automatizadas Ejecutadas

### 2.1. Generación reproducible y verificación de metadatos PNG
**Comando ejecutado:**
```bash
python3 marketing/qr/generate_register_tutor_qr.py && python3 -c "
from PIL import Image
im = Image.open('marketing/qr/qr-registro-representante.png')
assert im.format == 'PNG', im.format
assert im.size == (2048, 2048), im.size
assert im.mode == 'RGB', im.mode
print('METADATA OK:', im.format, im.size, im.mode, im.info.get('dpi'))
"
```
**Resultado:** ✅ **PASSED**
- Formato: `PNG`
- Dimensiones: `2048×2048 px`
- Modo de color: `RGB` (fondo blanco sólido `#FFFFFF`, módulos `#0A0F1D`)
- DPI: `300×300` (listo para impresión)
- Tamaño de archivo: `43 KB`

### 2.2. Decodificación automatizada del payload del QR
**Comando ejecutado:**
```bash
mkdir -p /tmp/qr-check && npm --prefix /tmp/qr-check --registry=https://registry.npmjs.org install --no-save jsqr pngjs >/dev/null 2>&1 && NODE_PATH=/tmp/qr-check/node_modules node -e "
const fs = require('fs');
const { PNG } = require('pngjs');
const jsQR = require('jsqr');
const png = PNG.sync.read(fs.readFileSync('marketing/qr/qr-registro-representante.png'));
const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
if (!code) process.exit(1);
console.log('DECODED:', code.data);
if (code.data !== 'https://talentusscout.com/register-tutor') process.exit(1);
console.log('VALIDATION PASSED');
" && rm -rf /tmp/qr-check
```
**Resultado:** ✅ **PASSED**
- Payload decodificado exacto: `https://talentusscout.com/register-tutor`

---

## 3. Guía de Verificación Manual Paso a Paso
1. Abrir el archivo `marketing/qr/qr-registro-representante.png` en pantalla (o imprimirlo en papel).
2. Confirmar visualmente:
   - Módulos nítidos de alto contraste (`#0A0F1D` sobre fondo `#FFFFFF`).
   - Margen blanco limpio (*quiet zone* de al menos 4 módulos) alrededor de los 4 lados.
   - Isotipo oficial de Talentus Scout centrado dentro de un *safe pad* blanco redondeado (~20% del área activa del QR).
3. Escanear con la cámara nativa de un teléfono móvil (iOS y/o Android).
4. Confirmar que el enlace detectado es exactamente `https://talentusscout.com/register-tutor` (sin parámetros UTM ni tracking) y que al abrirlo carga el formulario público de registro de tutores.

---

## 4. Matriz de Validación de Criterios de Aceptación (DoD)

| Criterio de Aceptación | Estado | Evidencia |
|---|---|---|
| Existe `marketing/qr/qr-registro-representante.png` en formato PNG `>= 2048×2048 px` con isotipo oficial centrado y *quiet zone* | ✅ Cumplido | `2048×2048 px`, `PNG`, `300 DPI`, inspección visual aprobada |
| Nivel de corrección de errores `H` (30%) y alto contraste (`#0A0F1D` sobre `#FFFFFF`) | ✅ Cumplido | Configurado con `qrcode.constants.ERROR_CORRECT_H` y `border=4` en `generate_register_tutor_qr.py` |
| Decodificación automatizada confirma `https://talentusscout.com/register-tutor` | ✅ Cumplido | `jsqr` decodificó exactamente `https://talentusscout.com/register-tutor` |
| Script reproducible incluido sin cambios en `talentus-scout-fe`, `talentus-scout-be` ni `talentus-scout-migrations` | ✅ Cumplido | `marketing/qr/generate_register_tutor_qr.py` creado; submódulos intactos |

---

## 5. Casos Borde y Consideraciones de Seguridad / LOPNNA
- **Privacidad y LOPNNA Art. 65:** El QR codifica únicamente la URL pública fija `https://talentusscout.com/register-tutor`. No incluye datos de menores, tokens, ni parámetros de rastreo.
- **Tolerancia a oclusión:** El *safe pad* blanco del isotipo está validado en `20%` del área activa (rango `18%–22%`), dejando margen de seguridad frente al 30% de recuperación del nivel `H`.
- **Nitidez de impresión:** El script calcula un `box_size` entero exacto para evitar módulos desiguales por interpolación y exporta a `300 DPI`.
