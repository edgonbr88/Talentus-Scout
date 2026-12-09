#!/usr/bin/env python3
"""
Generador oficial del código QR de registro de representantes de Talentus Scout.

Genera un archivo PNG en alta resolución (2048x2048 px, 300 DPI) con nivel de
corrección de errores H (30%), alto contraste (#0A0F1D sobre #FFFFFF), quiet zone
mínima reglamentaria de 4 módulos e isotipo oficial centrado sobre un safe pad blanco.

Uso:
    python3 marketing/qr/generate_register_tutor_qr.py
"""

from __future__ import annotations

import argparse
from pathlib import Path

import qrcode
from PIL import Image, ImageDraw


DEFAULT_URL = "https://talentusscout.com/register-tutor"
DEFAULT_SIZE = 2048
DEFAULT_BORDER_MODULES = 4
DEFAULT_FG_COLOR = "#0A0F1D"
DEFAULT_BG_COLOR = "#FFFFFF"
DEFAULT_PAD_RATIO = 0.20  # 20% del área activa del QR (rango recomendado: 18% - 22%)
DEFAULT_LOGO_INNER_RATIO = 0.78  # Margen interno del isotipo dentro del safe pad blanco
DEFAULT_DPI = (300, 300)

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUTPUT = REPO_ROOT / "marketing" / "qr" / "qr-registro-representante.png"
LOGO_CANDIDATES = (
    REPO_ROOT / "logo" / "TS - Isotipo a color.png",
    REPO_ROOT / "talentus-scout-fe" / "public" / "assets" / "branding" / "ts-isotipo-color.png",
)


def resolve_logo_path(explicit_path: Path | None) -> Path:
    if explicit_path is not None:
        if not explicit_path.is_file():
            raise FileNotFoundError(f"No se encontró el isotipo especificado: {explicit_path}")
        return explicit_path

    for candidate in LOGO_CANDIDATES:
        if candidate.is_file():
            return candidate

    checked = ", ".join(str(p) for p in LOGO_CANDIDATES)
    raise FileNotFoundError(f"No se encontró el isotipo oficial de Talentus Scout en: {checked}")


def generate_qr(
    url: str = DEFAULT_URL,
    output_path: Path = DEFAULT_OUTPUT,
    logo_path: Path | None = None,
    size: int = DEFAULT_SIZE,
    border_modules: int = DEFAULT_BORDER_MODULES,
    fg_color: str = DEFAULT_FG_COLOR,
    bg_color: str = DEFAULT_BG_COLOR,
    pad_ratio: float = DEFAULT_PAD_RATIO,
) -> Path:
    if size < 2048:
        raise ValueError(f"La resolución mínima requerida es 2048 px (recibido: {size}).")
    if border_modules < 4:
        raise ValueError(f"La quiet zone mínima reglamentaria es de 4 módulos (recibido: {border_modules}).")
    if not (0.18 <= pad_ratio <= 0.22):
        raise ValueError(f"El safe pad debe estar entre 0.18 y 0.22 (recibido: {pad_ratio}).")

    resolved_logo = resolve_logo_path(logo_path)

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=1,
        border=border_modules,
    )
    qr.add_data(url)
    qr.make(fit=True)

    # Calcular box_size entero exacto para evitar módulos desiguales al escalar
    total_modules = qr.modules_count + (border_modules * 2)
    box_size = size // total_modules
    qr.box_size = box_size

    qr_img = qr.make_image(fill_color=fg_color, back_color=bg_color).convert("RGBA")

    # Centrar sobre un lienzo exacto de `size x size` preservando quiet zone >= 4 módulos
    canvas = Image.new("RGBA", (size, size), bg_color)
    offset_x = (size - qr_img.width) // 2
    offset_y = (size - qr_img.height) // 2
    canvas.paste(qr_img, (offset_x, offset_y))

    # Calcular safe pad blanco centrado (18% - 22% del área activa del QR)
    active_qr_px = qr.modules_count * box_size
    pad_size = int(round(active_qr_px * pad_ratio))
    pad_left = (size - pad_size) // 2
    pad_top = (size - pad_size) // 2
    pad_radius = int(round(pad_size * 0.18))

    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle(
        [pad_left, pad_top, pad_left + pad_size, pad_top + pad_size],
        radius=pad_radius,
        fill=bg_color,
    )

    # Cargar y recortar isotipo a su bounding box visible para centrado óptico
    logo = Image.open(resolved_logo).convert("RGBA")
    bbox = logo.getbbox()
    if bbox:
        logo = logo.crop(bbox)

    max_logo_dim = int(round(pad_size * DEFAULT_LOGO_INNER_RATIO))
    logo.thumbnail((max_logo_dim, max_logo_dim), Image.Resampling.LANCZOS)

    logo_x = (size - logo.width) // 2
    logo_y = (size - logo.height) // 2
    canvas.alpha_composite(logo, (logo_x, logo_y))

    # Exportar como PNG RGB sin canal alfa (fondo blanco sólido para impresión y redes)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    final_img = canvas.convert("RGB")
    final_img.save(output_path, format="PNG", dpi=DEFAULT_DPI, optimize=True)
    return output_path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Genera el código QR oficial de registro de representantes de Talentus Scout."
    )
    parser.add_argument("--url", default=DEFAULT_URL, help=f"URL destino (default: {DEFAULT_URL})")
    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help=f"Ruta del PNG de salida (default: {DEFAULT_OUTPUT})",
    )
    parser.add_argument(
        "--logo",
        type=Path,
        default=None,
        help="Ruta opcional al isotipo PNG (por defecto usa el isotipo oficial del repo)",
    )
    parser.add_argument(
        "--size",
        type=int,
        default=DEFAULT_SIZE,
        help=f"Resolución cuadrada en píxeles (mínimo 2048, default: {DEFAULT_SIZE})",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    output = generate_qr(
        url=args.url,
        output_path=args.output,
        logo_path=args.logo,
        size=args.size,
    )
    print(f"QR generado exitosamente en: {output}")


if __name__ == "__main__":
    main()
