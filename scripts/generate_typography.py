import json
import os
import textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
CONTENT_PATH = ROOT / "src" / "data" / "storyContent.json"
OUT_DIR = ROOT / "public" / "typography"
MANIFEST_PATH = ROOT / "src" / "data" / "typographyManifest.json"

CINZEL_PATH = ROOT / "public" / "fonts" / "cinzel.ttf"
SERIF_PATH = Path("C:/Windows/Fonts/times.ttf")

OUT_DIR.mkdir(parents=True, exist_ok=True)


def load_font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    if path.exists():
        return ImageFont.truetype(str(path), size)
    return ImageFont.truetype(str(CINZEL_PATH), size)


def draw_tracked_line(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    tracking: int = 0,
):
    cx = x
    for ch in text:
        draw.text((cx, y), ch, font=font, fill=fill)
        bbox = draw.textbbox((0, 0), ch, font=font)
        adv = (bbox[2] - bbox[0]) + (tracking if ch != " " else int(font.size * 0.28 + tracking))
        cx += adv


def measure_tracked_width(text: str, font: ImageFont.FreeTypeFont, tracking: int = 0) -> int:
    dummy = Image.new("RGBA", (10, 10))
    draw = ImageDraw.Draw(dummy)
    total = 0
    for ch in text:
        bbox = draw.textbbox((0, 0), ch, font=font)
        total += (bbox[2] - bbox[0]) + (tracking if ch != " " else int(font.size * 0.28 + tracking))
    return max(10, total)


def render_png(
    filename: str,
    lines: list[str],
    font_path: Path,
    font_size: int,
    color_rgb: tuple[int, int, int],
    glow_rgb: tuple[int, int, int],
    tracking: int = 0,
    line_spacing: float = 1.32,
    align: str = "center",
    max_width_px: int = 1240,
    bullet_prefix: str = "",
) -> dict:
    font = load_font(font_path, font_size)
    wrapped: list[str] = []
    # Wrap long lines cleanly to fit max_width_px
    avg_char_w = max(8, font_size * 0.52 + tracking)
    wrap_cols = max(24, int(max_width_px / avg_char_w))
    for line in lines:
        full = f"{bullet_prefix}{line}" if bullet_prefix else line
        parts = textwrap.wrap(full, width=wrap_cols) or [full]
        wrapped.extend(parts)

    line_widths = [measure_tracked_width(l, font, tracking) for l in wrapped]
    content_w = min(max_width_px, max(line_widths) + 40)
    line_h = int(font_size * line_spacing)
    pad_x = 36
    pad_y = 28
    w = max(content_w + pad_x * 2, max(line_widths) + pad_x * 2)
    h = line_h * len(wrapped) + pad_y * 2

    # Base glow layer (soft spectral halo baked into PNG -> zero runtime blur!)
    glow_img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow_img)
    for idx, line in enumerate(wrapped):
        lw = line_widths[idx]
        lx = pad_x if align == "left" else (w - lw) / 2
        ly = pad_y + idx * line_h
        draw_tracked_line(g_draw, lx, ly, line, font, (*glow_rgb, 145), tracking)
    glow_img = glow_img.filter(ImageFilter.GaussianBlur(radius=max(3, font_size // 12)))

    # Crisp sharp Roman serif foreground
    fg_img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    f_draw = ImageDraw.Draw(fg_img)
    for idx, line in enumerate(wrapped):
        lw = line_widths[idx]
        lx = pad_x if align == "left" else (w - lw) / 2
        ly = pad_y + idx * line_h
        draw_tracked_line(f_draw, lx, ly, line, font, (*color_rgb, 255), tracking)

    combined = Image.alpha_composite(glow_img, fg_img)
    bbox = combined.getbbox()
    if bbox:
        # Tightly crop with small 8px margin for soft glow
        crop_box = (
            max(0, bbox[0] - 8),
            max(0, bbox[1] - 8),
            min(w, bbox[2] + 8),
            min(h, bbox[3] + 8),
        )
        combined = combined.crop(crop_box)

    out_file = OUT_DIR / filename
    combined.save(out_file, "PNG", optimize=True)
    return {
        "url": f"/typography/{filename}",
        "width": combined.width,
        "height": combined.height,
        "aspect": round(combined.width / max(1, combined.height), 4),
        "bytes": os.path.getsize(out_file),
    }


def main():
    with open(CONTENT_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    manifest = {}

    IVORY = (244, 240, 230)
    SILVER = (228, 233, 240)
    GOLD = (222, 174, 102)
    CRIMSON_GLOW = (195, 58, 68)
    AMBER_GLOW = (218, 146, 72)
    SILVER_GLOW = (176, 188, 206)

    # Chapter 01 — The Awakening
    manifest["ch01-name"] = render_png(
        "ch01-name.png",
        [data["identity"]["displayName"]],
        CINZEL_PATH,
        136,
        IVORY,
        AMBER_GLOW,
        tracking=18,
        max_width_px=1500,
    )
    manifest["ch01-tagline"] = render_png(
        "ch01-tagline.png",
        [data["identity"]["tagline"]],
        CINZEL_PATH,
        46,
        GOLD,
        AMBER_GLOW,
        tracking=11,
        max_width_px=1100,
    )
    manifest["ch01-role"] = render_png(
        "ch01-role.png",
        [data["identity"]["role"]],
        SERIF_PATH,
        36,
        IVORY,
        AMBER_GLOW,
        tracking=2,
        max_width_px=1140,
    )
    manifest["ch01-statement"] = render_png(
        "ch01-statement.png",
        [data["identity"]["statement"]],
        SERIF_PATH,
        34,
        SILVER,
        SILVER_GLOW,
        tracking=2,
        max_width_px=980,
    )

    # Chapter 02 — Into the Unknown (Skills)
    sk = data["skills"][0]
    manifest["ch02-title"] = render_png(
        "ch02-title.png",
        [sk["chapterTitle"]],
        CINZEL_PATH,
        88,
        IVORY,
        AMBER_GLOW,
        tracking=12,
        max_width_px=1200,
    )
    manifest["ch02-backend"] = render_png(
        "ch02-backend.png",
        ["BACKEND & DATA", sk["lines"][0]],
        SERIF_PATH,
        36,
        IVORY,
        AMBER_GLOW,
        tracking=3,
        max_width_px=900,
    )
    manifest["ch02-ai"] = render_png(
        "ch02-ai.png",
        ["INTELLIGENT SYSTEMS", sk["lines"][1]],
        SERIF_PATH,
        36,
        GOLD,
        AMBER_GLOW,
        tracking=3,
        max_width_px=900,
    )
    manifest["ch02-cloud"] = render_png(
        "ch02-cloud.png",
        ["ARCHITECTURE & CLOUD", sk["lines"][2]],
        SERIF_PATH,
        34,
        SILVER,
        SILVER_GLOW,
        tracking=3,
        max_width_px=960,
    )

    # Chapters 03–06 — All Four Engineering Projects
    accent_map = {
        "tomato-live": CRIMSON_GLOW,
        "gridlock": AMBER_GLOW,
        "ghost-protocol": SILVER_GLOW,
        "local-code-ai": (216, 180, 108),
    }

    for idx, proj in enumerate(data["projects"], start=1):
        pid = proj["id"]
        glow = accent_map.get(pid, AMBER_GLOW)
        manifest[f"{pid}-chapter"] = render_png(
            f"{pid}-chapter.png",
            [f"PROJECT 0{idx} / 04  ·  {proj['chapterTitle']}"],
            CINZEL_PATH,
            36,
            GOLD if pid != "ghost-protocol" else SILVER,
            glow,
            tracking=8,
            max_width_px=1080,
        )
        manifest[f"{pid}-title"] = render_png(
            f"{pid}-title.png",
            [proj["name"]],
            CINZEL_PATH,
            116,
            IVORY,
            glow,
            tracking=14,
            max_width_px=1380,
        )
        manifest[f"{pid}-sub"] = render_png(
            f"{pid}-sub.png",
            [proj["subtitle"]],
            SERIF_PATH,
            44,
            GOLD if pid != "ghost-protocol" else SILVER,
            glow,
            tracking=3,
            max_width_px=1080,
        )
        manifest[f"{pid}-desc"] = render_png(
            f"{pid}-desc.png",
            [proj["description"]],
            SERIF_PATH,
            34,
            IVORY,
            SILVER_GLOW,
            tracking=1,
            line_spacing=1.35,
            align="left",
            max_width_px=860,
        )
        manifest[f"{pid}-highlights"] = render_png(
            f"{pid}-highlights.png",
            proj["highlights"][:5],
            SERIF_PATH,
            30,
            SILVER,
            glow,
            tracking=1,
            line_spacing=1.38,
            align="left",
            max_width_px=860,
            bullet_prefix="— ",
        )

    # Chapter 07 — The Architect — The Man Behind the Machine
    manifest["ch07-chapter"] = render_png(
        "ch07-chapter.png",
        ["THE ARCHITECT  ·  THE MAN BEHIND THE MACHINE"],
        CINZEL_PATH,
        38,
        GOLD,
        AMBER_GLOW,
        tracking=9,
        max_width_px=1260,
    )
    manifest["ch07-name"] = render_png(
        "ch07-name.png",
        [data["identity"]["fullName"]],
        CINZEL_PATH,
        104,
        IVORY,
        AMBER_GLOW,
        tracking=14,
        max_width_px=1420,
    )
    manifest["ch07-tagline"] = render_png(
        "ch07-tagline.png",
        [data["identity"]["tagline"]],
        CINZEL_PATH,
        44,
        GOLD,
        AMBER_GLOW,
        tracking=10,
        max_width_px=1080,
    )
    manifest["ch07-role"] = render_png(
        "ch07-role.png",
        [data["identity"]["role"]],
        SERIF_PATH,
        34,
        SILVER,
        SILVER_GLOW,
        tracking=2,
        max_width_px=1080,
    )
    manifest["ch07-sub"] = render_png(
        "ch07-sub.png",
        [data["identity"]["education"]],
        SERIF_PATH,
        34,
        GOLD,
        AMBER_GLOW,
        tracking=3,
        max_width_px=1080,
    )
    manifest["ch07-bio"] = render_png(
        "ch07-bio.png",
        [data["identity"]["bio"]],
        SERIF_PATH,
        32,
        IVORY,
        SILVER_GLOW,
        tracking=1,
        line_spacing=1.36,
        align="left",
        max_width_px=880,
    )
    manifest["ch07-eng"] = render_png(
        "ch07-eng.png",
        ["ENGINEERING", "Backend systems, artificial intelligence and cloud architecture."],
        SERIF_PATH,
        32,
        IVORY,
        AMBER_GLOW,
        tracking=2,
        align="left",
        max_width_px=760,
    )
    manifest["ch07-disc"] = render_png(
        "ch07-disc.png",
        ["DISCIPLINE", "NCC, leadership and martial arts."],
        SERIF_PATH,
        32,
        SILVER,
        SILVER_GLOW,
        tracking=2,
        align="left",
        max_width_px=760,
    )
    manifest["ch07-creat"] = render_png(
        "ch07-creat.png",
        ["CREATIVITY", "Music, yoga and international scouting."],
        SERIF_PATH,
        32,
        GOLD,
        AMBER_GLOW,
        tracking=2,
        align="left",
        max_width_px=760,
    )
    manifest["ch07-invite"] = render_png(
        "ch07-invite.png",
        ["EVERY SYSTEM BEGINS WITH AN IDEA.", "LET'S BUILD SOMETHING EXTRAORDINARY."],
        CINZEL_PATH,
        44,
        IVORY,
        AMBER_GLOW,
        tracking=7,
        line_spacing=1.42,
        max_width_px=1260,
    )

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    total_kb = sum(v["bytes"] for v in manifest.values()) / 1024
    print(f"Generated {len(manifest)} transparent PNGs -> {total_kb:.1f} KB total")


if __name__ == "__main__":
    main()
