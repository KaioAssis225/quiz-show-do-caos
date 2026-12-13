"""Optimize characters, cards, and boss sprites to WebP and generate asset-manifest.json."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

PROJECT = Path(__file__).resolve().parents[1]
TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from optimize_character_sprites import clean_sprite  # noqa: E402

CHARS_ORIGINALS_DIR = PROJECT / "identidade-visual-personagens" / "sprites-originais"
CHARS_RECORTES_DIR = PROJECT / "identidade-visual-personagens" / "recortes"
CHARS_OUT_DIR = PROJECT / "client" / "public" / "assets" / "characters"

CARDS_ORIGINALS_DIR = PROJECT / "identidade-visual-cartas" / "referencias-v2"
CARDS_OUT_DIR = PROJECT / "client" / "public" / "card-art"

BOSSES_ORIGINALS_DIR = PROJECT / "identidade-visual-chefoes"
BOSSES_OUT_DIR = PROJECT / "client" / "public" / "assets" / "bosses"
BOSS_PORTRAITS_SOURCE = BOSSES_ORIGINALS_DIR / "retratos-catalogo.png"
BOSS_PORTRAITS_OUT_DIR = PROJECT / "client" / "public" / "assets" / "boss-portraits"
BOSS_PORTRAIT_IDS = (
    "inflation_dragon", "deadline_octopus", "wifi_hydra",
    "yeti_freeze", "tax_lion", "chaos_joker",
    "sudden_judge", "casino_tycoon", "purple_owl",
)

MENU_HERO_PATH = PROJECT / "client" / "public" / "assets" / "menu" / "quiz-buzzer.jpg"
MANIFEST_PATH = PROJECT / "asset-manifest.json"

VALID_MOODS = ("neutro", "feliz", "triste", "maldoso", "implacavel")
LICENSE_TAG = "proprietary-quiz-do-caos"
PILLOW_TOOL = f"Pillow {Image.__version__} (WEBP, method=6)"

# Calibrated quality profile that keeps exact target dimensions while holding client/dist < 12 MB
CHAR_QUALITY = 75
CHAR_ALPHA_QUALITY = 85
CARD_QUALITY = 66
BOSS_FULL_QUALITY = 68
BOSS_FULL_ALPHA_QUALITY = 72
BOSS_COMPACT_QUALITY = 75
BOSS_COMPACT_ALPHA_QUALITY = 80
MAX_WORKERS = min(8, max(2, (os.cpu_count() or 4) // 2))


def rel_posix(path: Path) -> str:
    return path.relative_to(PROJECT).as_posix()


def trim_alpha_ringing(image: Image.Image, threshold: int = 4) -> Image.Image:
    """Zero faint resampling alpha ringing while keeping smooth edge anti-aliasing."""
    alpha = np.array(image.getchannel("A"))
    alpha[alpha <= threshold] = 0
    out = image.copy()
    out.putalpha(Image.fromarray(alpha))
    return out


def encode_webp(
    image: Image.Image,
    destination: Path,
    *,
    quality: int,
    preserve_alpha: bool,
    alpha_quality: int = 100,
) -> tuple[int, int, int]:
    """Atomically write WebP and verify encoded dimensions and alpha channel."""
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix(".webp.tmp")
    save_kwargs = {"quality": quality, "method": 6}
    if preserve_alpha:
        save_kwargs["alpha_quality"] = alpha_quality

    try:
        image.save(temporary, "WEBP", **save_kwargs)
        with Image.open(temporary) as encoded:
            if encoded.size != image.size:
                raise ValueError(
                    f"Dimension mismatch for {destination}: expected {image.size}, got {encoded.size}"
                )
            if preserve_alpha and "A" not in encoded.getbands():
                raise ValueError(f"Alpha channel missing in {destination}")
        temporary.replace(destination)
    finally:
        temporary.unlink(missing_ok=True)

    return image.width, image.height, destination.stat().st_size


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def collect_character_sources() -> list[tuple[str, str, Path]]:
    """Collect the PNG sources for the active characters and their moods."""
    sources_by_key: dict[tuple[str, str], Path] = {}
    for base_dir in (CHARS_RECORTES_DIR, CHARS_ORIGINALS_DIR):
        if not base_dir.exists():
            continue
        for png in sorted(base_dir.glob("*/*.png")):
            char_id = png.parent.name
            mood = png.stem
            if mood in VALID_MOODS:
                sources_by_key[(char_id, mood)] = png

    expected_sources = 12 * len(VALID_MOODS)
    if len(sources_by_key) != expected_sources:
        raise RuntimeError(
            f"Expected {expected_sources} character PNGs across {CHARS_ORIGINALS_DIR}, found {len(sources_by_key)}"
        )

    return [
        (char_id, mood, path)
        for (char_id, mood), path in sorted(sources_by_key.items())
    ]


def _process_character(item: tuple[str, str, Path]) -> tuple[dict, int, int]:
    char_id, mood, src = item
    dest = CHARS_OUT_DIR / char_id / f"{mood}.webp"
    with Image.open(src) as img:
        cleaned, _fragments, _matte = clean_sprite(img.convert("RGBA"))
        resized = trim_alpha_ringing(cleaned.resize((384, 384), Image.Resampling.LANCZOS))
        width, height, nbytes = encode_webp(
            resized,
            dest,
            quality=CHAR_QUALITY,
            preserve_alpha=True,
            alpha_quality=CHAR_ALPHA_QUALITY,
        )

    old_png = CHARS_OUT_DIR / char_id / f"{mood}.png"
    if old_png.exists() and dest.exists() and nbytes > 0:
        old_png.unlink()

    entry = {
        "path": rel_posix(dest),
        "source": rel_posix(src),
        "tool": f"{PILLOW_TOOL} + clean_sprite (q={CHAR_QUALITY}, alpha_q={CHAR_ALPHA_QUALITY})",
        "license": LICENSE_TAG,
        "width": width,
        "height": height,
        "bytes": nbytes,
        "qa_status": "passed",
    }
    return entry, src.stat().st_size, nbytes


def optimize_characters() -> tuple[list[dict], int, int]:
    sources = collect_character_sources()
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        results = list(pool.map(_process_character, sources))

    for stray_tmp in CHARS_OUT_DIR.glob("*/*.webp.tmp"):
        stray_tmp.unlink(missing_ok=True)
    for stray_png in CHARS_OUT_DIR.glob("*/*.png"):
        stray_png.unlink()

    manifest = [entry for entry, _, _ in results]
    source_bytes = sum(s for _, s, _ in results)
    output_bytes = sum(o for _, _, o in results)
    return manifest, source_bytes, output_bytes


def collect_card_sources() -> list[tuple[str, Path]]:
    """Map all 63 card IDs from cards.json + legendaryCards.json to their source images."""
    normal_cards = load_json(PROJECT / "server" / "data" / "cards.json")
    legendary_cards = load_json(PROJECT / "server" / "data" / "legendaryCards.json")
    expected_ids = sorted({c["id"] for c in (*normal_cards, *legendary_cards)})

    png_by_id = {}
    for png in sorted(CARDS_ORIGINALS_DIR.glob("[0-9][0-9]-*.png")):
        stem = png.stem.split("-", 1)[1]
        card_id = stem.removesuffix("-sem-texto")
        if stem != card_id or card_id not in png_by_id:
            png_by_id[card_id] = png

    resolved: list[tuple[str, Path]] = []
    for card_id in expected_ids:
        src = png_by_id.get(card_id)
        if src is None:
            raise RuntimeError(f"Missing card source art for '{card_id}'")
        resolved.append((card_id, src))

    return resolved


def clean_card_labels(image: Image.Image) -> Image.Image:
    """Keep the painted frame and replace label pixels with their plaque background."""
    if image.size != (1024, 1434):
        raise ValueError(f"Expected the 1024×1434 card template, got {image.size}")

    pixels = np.array(image.convert("RGB"))
    # The two sampling columns are inside each plaque and outside its lettering.
    for left, top, right, bottom in ((242, 38, 784, 126), (230, 140, 797, 209), (95, 1241, 929, 1363)):
        start = pixels[top:bottom, left - 1:left].astype(np.float32)
        end = pixels[top:bottom, right:right + 1].astype(np.float32)
        fraction = np.linspace(0, 1, right - left + 2)[None, 1:-1, None]
        pixels[top:bottom, left:right] = np.rint(start * (1 - fraction) + end * fraction)
    return Image.fromarray(pixels)


def _process_card(item: tuple[str, Path]) -> tuple[dict, int, int]:
    card_id, src = item
    dest = CARDS_OUT_DIR / f"{card_id}.webp"
    src_size = src.stat().st_size
    has_blank_plaques = src.stem.endswith("-sem-texto")
    with Image.open(src) as img:
        rgb = img.convert("RGB") if has_blank_plaques else clean_card_labels(img)
        resized = rgb.resize((480, 672), Image.Resampling.LANCZOS)
        width, height, nbytes = encode_webp(
            resized, dest, quality=CARD_QUALITY, preserve_alpha=False
        )

    old_jpg = CARDS_OUT_DIR / f"{card_id}.jpg"
    if old_jpg.exists() and dest.exists() and nbytes > 0:
        old_jpg.unlink()

    tool = PILLOW_TOOL if has_blank_plaques else f"{PILLOW_TOOL} + clean_card_labels"
    entry = {
        "path": rel_posix(dest),
        "source": rel_posix(src),
        "tool": f"{tool} (q={CARD_QUALITY})",
        "license": LICENSE_TAG,
        "width": width,
        "height": height,
        "bytes": nbytes,
        "qa_status": "passed",
    }
    return entry, src_size, nbytes


def optimize_cards() -> tuple[list[dict], int, int]:
    sources = collect_card_sources()
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        results = list(pool.map(_process_card, sources))

    for stray_jpg in CARDS_OUT_DIR.glob("*.jpg"):
        if (CARDS_OUT_DIR / f"{stray_jpg.stem}.webp").exists():
            stray_jpg.unlink()

    manifest = [entry for entry, _, _ in results]
    source_bytes = sum(s for _, s, _ in results)
    output_bytes = sum(o for _, _, o in results)
    return manifest, source_bytes, output_bytes


def _process_boss(boss: dict) -> tuple[list[dict], int, int]:
    boss_id = boss["id"]
    src = BOSSES_ORIGINALS_DIR / f"{boss_id}.png"
    if not src.exists():
        raise RuntimeError(f"Missing boss PNG source: {src}")

    src_size = src.stat().st_size
    with Image.open(src) as img:
        rgba = img.convert("RGBA")
        full_img = trim_alpha_ringing(
            rgba if rgba.size == (1254, 1254) else rgba.resize((1254, 1254), Image.Resampling.LANCZOS),
            threshold=2,
        )
        half_img = trim_alpha_ringing(rgba.resize((627, 627), Image.Resampling.LANCZOS), threshold=2)

        full_dest = BOSSES_OUT_DIR / f"{boss_id}.webp"
        w_full, h_full, bytes_full = encode_webp(
            full_img,
            full_dest,
            quality=BOSS_FULL_QUALITY,
            preserve_alpha=True,
            alpha_quality=BOSS_FULL_ALPHA_QUALITY,
        )

        half_dest = BOSSES_OUT_DIR / f"{boss_id}@627.webp"
        w_half, h_half, bytes_half = encode_webp(
            half_img,
            half_dest,
            quality=BOSS_COMPACT_QUALITY,
            preserve_alpha=True,
            alpha_quality=BOSS_COMPACT_ALPHA_QUALITY,
        )

    entries = [
        {
            "path": rel_posix(full_dest),
            "source": rel_posix(src),
            "tool": f"{PILLOW_TOOL} (q={BOSS_FULL_QUALITY}, alpha_q={BOSS_FULL_ALPHA_QUALITY})",
            "license": LICENSE_TAG,
            "width": w_full,
            "height": h_full,
            "bytes": bytes_full,
            "qa_status": "passed",
        },
        {
            "path": rel_posix(half_dest),
            "source": rel_posix(src),
            "tool": f"{PILLOW_TOOL} (q={BOSS_COMPACT_QUALITY}, alpha_q={BOSS_COMPACT_ALPHA_QUALITY})",
            "license": LICENSE_TAG,
            "width": w_half,
            "height": h_half,
            "bytes": bytes_half,
            "qa_status": "passed",
        },
    ]
    return entries, src_size, bytes_full + bytes_half


def optimize_bosses() -> tuple[list[dict], int, int]:
    bosses = load_json(PROJECT / "server" / "data" / "bosses.json")
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        results = list(pool.map(_process_boss, bosses))

    manifest = [entry for entries, _, _ in results for entry in entries]
    source_bytes = sum(s for _, s, _ in results)
    output_bytes = sum(o for _, _, o in results)
    return manifest, source_bytes, output_bytes


def optimize_boss_portraits() -> list[dict]:
    bosses = load_json(PROJECT / "server" / "data" / "bosses.json")
    if set(BOSS_PORTRAIT_IDS) != {boss["id"] for boss in bosses}:
        raise ValueError("The catalog portrait sheet must cover every boss.")

    entries = []
    with Image.open(BOSS_PORTRAITS_SOURCE) as source:
        sheet = source.convert("RGB")
        for index, boss_id in enumerate(BOSS_PORTRAIT_IDS):
            row, col = divmod(index, 3)
            # Trim a few pixels on each side to exclude neighboring crops.
            portrait = sheet.crop((
                col * sheet.width // 3 + 3, row * sheet.height // 3 + 3,
                (col + 1) * sheet.width // 3 - 3, (row + 1) * sheet.height // 3 - 3,
            )).resize((384, 384), Image.Resampling.LANCZOS)
            destination = BOSS_PORTRAITS_OUT_DIR / f"{boss_id}.webp"
            width, height, size = encode_webp(portrait, destination, quality=80, preserve_alpha=False)
            entries.append({
                "path": rel_posix(destination),
                "source": rel_posix(BOSS_PORTRAITS_SOURCE),
                "tool": f"{PILLOW_TOOL} + catalog portrait crop (q=80)",
                "license": LICENSE_TAG,
                "width": width,
                "height": height,
                "bytes": size,
                "qa_status": "passed",
            })
    return entries


def menu_hero_entry() -> list[dict]:
    if not MENU_HERO_PATH.exists():
        return []
    with Image.open(MENU_HERO_PATH) as img:
        width, height = img.size
    return [
        {
            "path": rel_posix(MENU_HERO_PATH),
            "source": rel_posix(MENU_HERO_PATH),
            "tool": "preserved_original (JPEG)",
            "license": LICENSE_TAG,
            "width": width,
            "height": height,
            "bytes": MENU_HERO_PATH.stat().st_size,
            "qa_status": "passed",
        }
    ]


def main() -> int:
    char_entries, char_src_b, char_out_b = optimize_characters()
    card_entries, card_src_b, card_out_b = optimize_cards()
    boss_entries, boss_src_b, boss_out_b = optimize_bosses()
    boss_portrait_entries = optimize_boss_portraits()
    menu_entries = menu_hero_entry()

    manifest = [*char_entries, *card_entries, *boss_entries, *boss_portrait_entries, *menu_entries]
    MANIFEST_PATH.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    mb = 1024 * 1024
    webp_count = len(char_entries) + len(card_entries) + len(boss_entries) + len(boss_portrait_entries)
    total_src_b = char_src_b + card_src_b + boss_src_b + BOSS_PORTRAITS_SOURCE.stat().st_size
    total_out_b = char_out_b + card_out_b + boss_out_b + sum(entry["bytes"] for entry in boss_portrait_entries)

    print(f"Characters: {len(char_entries)} WebP | {char_src_b / mb:.2f} MB -> {char_out_b / mb:.2f} MB")
    print(f"Cards:      {len(card_entries)} WebP | {card_src_b / mb:.2f} MB -> {card_out_b / mb:.2f} MB")
    print(f"Bosses:     {len(boss_entries)} WebP | {boss_src_b / mb:.2f} MB -> {boss_out_b / mb:.2f} MB")
    print(f"Total WebP: {webp_count} files | {total_src_b / mb:.2f} MB -> {total_out_b / mb:.2f} MB")
    print(f"Manifest written: {rel_posix(MANIFEST_PATH)} ({len(manifest)} entries)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
