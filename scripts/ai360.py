"""Build AI-extended 360 panoramas from the archive photographs.

The source photograph is projected into a 2:1 equirectangular canvas at a
chosen horizontal field of view. The rest of the canvas is masked and filled
with FLUX.1 [pro] Fill on fal.ai. The original photograph is composited back
over the result so the archive pixels stay untouched.

Preprocess only (no API key needed):
    python scripts/ai360.py --skip-generate --only ana-bina-girisi

Generate (needs FAL_KEY in .env.local or the environment):
    python scripts/ai360.py --only ana-bina-girisi --force
    python scripts/ai360.py --force

Estimated cost: 2048x1024 = 2 MP x $0.05/MP = about $0.10 per panorama.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
import time
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
GENERATED_PATH = ROOT / "content" / "scenes.generated.json"
PUBLIC_DIR = ROOT / "public"
CACHE_DIR = ROOT / ".cache" / "ai360"
INPUT_DIR = CACHE_DIR / "input"
MASK_DIR = CACHE_DIR / "mask"
RAW_DIR = CACHE_DIR / "raw"
PREVIEW_DIR = ROOT / "docs" / "ai360-previews"

CANVAS_WIDTH = 2048
CANVAS_HEIGHT = 1024
SOURCE_HFOV = 60.0

SDXL_SPACE = "diffusers/stable-diffusion-xl-inpainting"
SDXL_STEPS = 25
SDXL_GUIDANCE = 8.5
SDXL_NEGATIVE = (
    "mosque, dome, minaret, mausoleum, church, cathedral, religious architecture, "
    "Ottoman palace, modern buildings, modern cars, text, watermark, border, frame, "
    "fisheye, duplicate people, distorted faces, blurry, low quality, blank, gray "
    "background, seam"
)
SDXL_BASE_PROMPT = (
    "1970s Turkish high school campus, {subject}. Seamless 360 degree equirectangular "
    "panorama, the same secular public school architecture, trees, ground and overcast "
    "sky continuing naturally around the viewer. Vintage black-and-white archival "
    "photograph, natural film grain, documentary style. No mosque, no dome, no minaret, "
    "no church, no modern buildings, no modern cars, no text, no watermark, no border."
)
POLLINATIONS_BASE_PROMPT = (
    "1970s Turkish high school campus, {subject}. Vintage {style} archival photograph, "
    "natural film grain, wide 360 degree equirectangular panorama, seamless, no text, "
    "no watermark, no border, no modern buildings, no modern cars, no mosque, no dome, "
    "no minaret, no church."
)
COLOR_SCENES = {"yemekhane-toren"}

STYLE = "vintage 1970s black-and-white 35mm archive photograph with a subtle warm sepia tone and natural film grain"
BASE_PROMPT = (
    "Extend this {style} into a seamless 360 degree equirectangular panorama of a "
    "1970s Turkish high school campus. Keep the central photograph unchanged. "
    "Continue {subject} naturally around the viewer: the same architecture, trees, "
    "ground, sky and overcast daylight. Documentary archive photography, consistent "
    "grain and contrast, no text, no watermark, no border, no modern buildings, no "
    "modern cars, no duplicate people, no fisheye distortion, no visible seam."
)

SCENE_PROMPTS = {
    "ana-bina-girisi": (
        "the main school building entrance with palm trees and a stone Atatürk monument, "
        "a paved courtyard and planted beds"
    ),
    "ana-bina-bahce": (
        "the garden-facing façade of the main school building, palm trees, lawn and hedges"
    ),
    "yemekhane-toren": (
        "the dining hall, main building and ceremony area around a wide open courtyard"
    ),
    "kampus-yolu": (
        "a tree-lined campus road with tall palm trees, hedges and a distant school building"
    ),
    "koru-cardak": (
        "a wooden gazebo in a wooded school grove, tall trees and a quiet path"
    ),
    "derslik": (
        "a 1970s school classroom with wooden desks, large windows and a blackboard, "
        "continuing the room around the viewer"
    ),
    "ogretmenler-1970ler": (
        "teachers standing in front of the school building, a paved entrance and garden"
    ),
    "voleybol-1983": (
        "a school volleyball team on an outdoor court, surrounding school buildings and trees"
    ),
    "tiyatro-1960lar": (
        "a school theatre group on a small stage, curtain and hall continuing around the viewer"
    ),
    "su-kulesi": (
        "a panoramic view over the school campus from a water tower, roofs, trees and distant hills"
    ),
}


def load_hf_token() -> str | None:
    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGING_FACE_HUB_TOKEN")
    if token:
        return token.strip()

    for env_path in (ROOT / ".env.local", ROOT / ".env"):
        if not env_path.exists():
            continue
        for line in env_path.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if stripped.startswith("HF_TOKEN=") or stripped.startswith(
                "HUGGING_FACE_HUB_TOKEN="
            ):
                return stripped.split("=", 1)[1].strip().strip('"').strip("'")
    return None


def load_fal_key() -> str | None:
    key = os.environ.get("FAL_KEY") or os.environ.get("FAL_API_KEY")
    if key:
        return key.strip()

    for env_path in (ROOT / ".env.local", ROOT / ".env"):
        if not env_path.exists():
            continue
        for line in env_path.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if stripped.startswith("FAL_KEY=") or stripped.startswith("FAL_API_KEY="):
                return stripped.split("=", 1)[1].strip().strip('"').strip("'")
    return None


def background_prior(source: Image.Image, width: int, height: int) -> np.ndarray:
    """A soft sky/ground gradient derived from the photo's own palette."""
    w, h = source.size
    top = np.asarray(source.crop((0, 0, w, max(1, h // 5))), dtype=np.float32)
    bottom = np.asarray(
        source.crop((0, h - max(1, h // 5), w, h)), dtype=np.float32
    )
    top_color = top.reshape(-1, 3).mean(axis=0)
    bottom_color = bottom.reshape(-1, 3).mean(axis=0)

    t = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None, None]
    row = top_color[None, None, :] * (1.0 - t) + bottom_color[None, None, :] * t
    canvas = np.repeat(row, width, axis=1)
    return np.clip(canvas, 0, 255).astype(np.uint8)


def project_to_equirect(
    source: Image.Image,
    width: int = CANVAS_WIDTH,
    height: int = CANVAS_HEIGHT,
    hfov_deg: float = SOURCE_HFOV,
) -> tuple[np.ndarray, np.ndarray]:
    """Project a rectilinear photograph into the centre of an equirect canvas."""
    source_rgb = np.asarray(source.convert("RGB"), dtype=np.uint8)
    src_h, src_w = source_rgb.shape[:2]
    aspect = src_w / src_h

    lon = ((np.arange(width, dtype=np.float32) + 0.5) / width - 0.5) * (2 * math.pi)
    lat = (0.5 - (np.arange(height, dtype=np.float32) + 0.5) / height) * math.pi
    lon_grid, lat_grid = np.meshgrid(lon, lat)

    dx = np.cos(lat_grid) * np.sin(lon_grid)
    dy = np.sin(lat_grid)
    dz = -np.cos(lat_grid) * np.cos(lon_grid)

    tan_h = math.tan(math.radians(hfov_deg) / 2)
    tan_v = tan_h / aspect

    with np.errstate(divide="ignore", invalid="ignore"):
        u = dx / (-dz)
        v = dy / (-dz)

    valid = (dz < 0) & (np.abs(u) <= tan_h) & (np.abs(v) <= tan_v)

    map_x = ((u / tan_h) * 0.5 + 0.5) * (src_w - 1)
    map_y = (0.5 - (v / tan_v) * 0.5) * (src_h - 1)
    map_x = np.nan_to_num(map_x, nan=0.0).astype(np.float32)
    map_y = np.nan_to_num(map_y, nan=0.0).astype(np.float32)

    remapped = cv2.remap(
        source_rgb,
        map_x,
        map_y,
        interpolation=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_REPLICATE,
    )

    canvas = background_prior(source, width, height)
    alpha = cv2.GaussianBlur(valid.astype(np.uint8) * 255, (0, 0), 3).astype(
        np.float32
    ) / 255.0
    canvas = (
        canvas.astype(np.float32) * (1.0 - alpha[..., None])
        + remapped.astype(np.float32) * alpha[..., None]
    ).clip(0, 255).astype(np.uint8)

    mask = np.where(valid, 0, 255).astype(np.uint8)
    return canvas, mask


def make_preview(
    scene_id: str,
    source: Image.Image,
    canvas: np.ndarray,
    mask: np.ndarray,
) -> None:
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    target_h = 360
    source_w = max(1, round(source.width * target_h / source.height))
    source_small = source.convert("RGB").resize(
        (source_w, target_h), Image.Resampling.LANCZOS
    )
    canvas_small = Image.fromarray(canvas).resize((720, 360), Image.Resampling.LANCZOS)
    mask_small = Image.fromarray(mask).convert("RGB").resize(
        (720, 360), Image.Resampling.LANCZOS
    )

    width = source_w + 720 + 720 + 32
    sheet = Image.new("RGB", (width, target_h), (14, 13, 11))
    sheet.paste(source_small, (0, 0))
    sheet.paste(canvas_small, (source_w + 16, 0))
    sheet.paste(mask_small, (source_w + 736, 0))
    sheet.save(PREVIEW_DIR / f"{scene_id}-projection.jpg", quality=88)


def build_input(scene_id: str, source_path: Path) -> tuple[Path, Path]:
    source = Image.open(source_path).convert("RGB")
    canvas, mask = project_to_equirect(source)
    INPUT_DIR.mkdir(parents=True, exist_ok=True)
    MASK_DIR.mkdir(parents=True, exist_ok=True)

    input_path = INPUT_DIR / f"{scene_id}.png"
    mask_path = MASK_DIR / f"{scene_id}.png"
    Image.fromarray(canvas).save(input_path)
    Image.fromarray(mask).save(mask_path)
    make_preview(scene_id, source, canvas, mask)
    return input_path, mask_path


def tone_match(
    generated: np.ndarray,
    projected: np.ndarray,
    source_mask: np.ndarray,
    strength: float = 0.85,
) -> np.ndarray:
    """Pull the generated area toward the photograph's tone."""
    out = generated.astype(np.float32).copy()
    src = projected.astype(np.float32)
    mask = source_mask.astype(bool)

    src_pixels = src[mask]
    if src_pixels.size == 0:
        return generated

    src_mean = src_pixels.mean(axis=0)
    src_std = src_pixels.std(axis=0) + 1e-6

    gen_mask = ~mask
    gen_pixels = out[gen_mask]
    if gen_pixels.size == 0:
        return generated

    gen_mean = gen_pixels.mean(axis=0)
    gen_std = gen_pixels.std(axis=0) + 1e-6

    adjusted = (out - gen_mean[None, None, :]) * (src_std / gen_std)[
        None, None, :
    ] + src_mean[None, None, :]
    out = out * (1.0 - strength) + adjusted * strength
    return np.clip(out, 0, 255).astype(np.uint8)


def grade_output(
    generated: np.ndarray,
    projected: np.ndarray,
    source_mask: np.ndarray,
    grain: float = 3.0,
) -> np.ndarray:
    """Make the generated band share the archive photograph's palette.

    Black-and-white sources are mapped to a sepia tint sampled from the photo;
    colour sources are gently desaturated. A little grain hides the seam between
    the sharp source and the softer generated area.
    """
    image = generated.copy()
    mask = source_mask.astype(bool)
    src = projected[mask]

    saturation = 0.0
    mean = np.array([140.0, 126.0, 108.0], dtype=np.float32)
    if src.size:
        saturation = float((src.max(axis=1) - src.min(axis=1)).mean())
        mean = src.mean(axis=0)

    if saturation < 35:
        tint = mean / max(float(mean.mean()), 1.0)
    else:
        # A consistent warm archive tint for the rare colour source. The
        # original colour remains available in Sergi and Portal 360.
        tint = np.array([1.12, 0.98, 0.82], dtype=np.float32)

    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY).astype(np.float32)
    image = np.clip(
        gray[..., None] * tint[None, None, :], 0, 255
    ).astype(np.uint8)

    if grain > 0:
        rng = np.random.default_rng(1970)
        noise = rng.normal(0, grain, image.shape[:2]).astype(np.float32)
        image = np.clip(
            image.astype(np.float32) + noise[..., None], 0, 255
        ).astype(np.uint8)

    return image


def composite_source(
    generated: np.ndarray,
    projected: np.ndarray,
    source_mask: np.ndarray,
    feather: int = 7,
) -> np.ndarray:
    mask = source_mask.astype(np.float32) / 255.0
    if feather > 0:
        mask = cv2.GaussianBlur(mask, (0, 0), feather)
    mask = mask[..., None]
    out = generated.astype(np.float32) * (1.0 - mask) + projected.astype(
        np.float32
    ) * mask
    return np.clip(out, 0, 255).astype(np.uint8)


def blend_seam(image: np.ndarray, strip: int = 96) -> np.ndarray:
    """Crossfade the wrap-around edges so the 360 seam is not a hard cut."""
    out = image.copy()
    width = out.shape[1]
    strip = min(strip, width // 4)
    ramp = np.linspace(0.0, 1.0, strip, dtype=np.float32)[None, :, None]
    left = out[:, -strip:].astype(np.float32)
    right = out[:, :strip].astype(np.float32)
    blended = left * (1.0 - ramp) + right * ramp
    out[:, -strip:] = blended.astype(np.uint8)
    out[:, :strip] = blended.astype(np.uint8)
    return out


def generate_with_fal(
    scene_id: str,
    input_path: Path,
    mask_path: Path,
    prompt: str,
    seed: int,
    force: bool,
) -> Path:
    import fal_client

    raw_path = RAW_DIR / f"{scene_id}.png"
    if raw_path.exists() and not force:
        return raw_path

    image_url = fal_client.upload_file(str(input_path))
    mask_url = fal_client.upload_file(str(mask_path))

    result = fal_client.subscribe(
        "fal-ai/flux-pro/v1/fill",
        arguments={
            "prompt": prompt,
            "image_url": image_url,
            "mask_url": mask_url,
            "output_format": "png",
            "safety_tolerance": "5",
            "seed": seed,
            "num_images": 1,
        },
        with_logs=True,
    )

    images = result.get("images") or []
    if not images:
        raise RuntimeError("fal returned no images")

    import requests

    response = requests.get(images[0]["url"], timeout=180)
    response.raise_for_status()
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    raw_path.write_bytes(response.content)
    return raw_path


def build_square_inputs(
    scene_id: str, input_path: Path, mask_path: Path
) -> tuple[Path, Path]:
    """Adapt the 2:1 canvas to the free SDXL Space's fixed 1024x1024 editor.

    The 2:1 band sits in the vertical centre; the top and bottom are a blurred
    continuation of the same palette. After generation the centre band is
    cropped back out. The source region is still black in the mask.
    """
    band = Image.open(input_path).convert("RGB").resize(
        (1024, 512), Image.Resampling.LANCZOS
    )
    mask_band = Image.open(mask_path).convert("L").resize(
        (1024, 512), Image.Resampling.LANCZOS
    )

    prior = band.resize((1024, 1024), Image.Resampling.LANCZOS).filter(
        ImageFilter.GaussianBlur(60)
    )
    square = prior.copy()
    square.paste(band, (0, 256))

    mask_square = Image.new("L", (1024, 1024), 255)
    mask_square.paste(mask_band, (0, 256))

    pixels = np.zeros((1024, 1024, 4), dtype=np.uint8)
    pixels[..., 0:3] = 255
    pixels[..., 3] = np.asarray(mask_square, dtype=np.uint8)

    square_dir = CACHE_DIR / "square"
    square_dir.mkdir(parents=True, exist_ok=True)
    square_input = square_dir / f"{scene_id}-input.png"
    square_layer = square_dir / f"{scene_id}-layer.png"
    square.save(square_input)
    Image.fromarray(pixels, mode="RGBA").save(square_layer)
    return square_input, square_layer


_SDXL_CLIENT = None


def get_sdxl_client():
    global _SDXL_CLIENT
    if _SDXL_CLIENT is None:
        from gradio_client import Client

        token = load_hf_token()
        _SDXL_CLIENT = (
            Client(SDXL_SPACE, token=token, verbose=False)
            if token
            else Client(SDXL_SPACE, verbose=False)
        )
    return _SDXL_CLIENT


def generate_with_sdxl(
    scene_id: str,
    input_path: Path,
    mask_path: Path,
    prompt: str,
) -> Path:
    """Free inpainting via the public diffusers SDXL Space (no API key)."""
    from gradio_client import handle_file

    square_input, square_layer = build_square_inputs(
        scene_id, input_path, mask_path
    )
    client = get_sdxl_client()

    result = client.predict(
        input_image={
            "background": handle_file(str(square_input)),
            "layers": [handle_file(str(square_layer))],
            "composite": None,
            "id": None,
        },
        prompt=prompt,
        negative_prompt=SDXL_NEGATIVE,
        guidance_scale=SDXL_GUIDANCE,
        steps=SDXL_STEPS,
        strength=0.99,
        scheduler="EulerDiscreteScheduler",
        api_name="/predict",
    )

    candidate = result[1] if isinstance(result, (list, tuple)) and len(result) > 1 else result
    if isinstance(candidate, (list, tuple)):
        candidate = candidate[0]
    if isinstance(candidate, dict):
        candidate = candidate.get("path") or candidate.get("url")

    generated = Image.open(candidate).convert("RGB")
    if generated.size != (1024, 1024):
        generated = generated.resize((1024, 1024), Image.Resampling.LANCZOS)
    band = generated.crop((0, 256, 1024, 768))

    raw_path = RAW_DIR / f"{scene_id}-sdxl.png"
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    band.save(raw_path)
    time.sleep(1.5)
    return raw_path


def generate_with_pollinations(
    scene_id: str,
    prompt: str,
    seed: int,
) -> Path:
    """Free no-key text-to-image fallback for scenes where the free SDXL run is weak."""
    import urllib.parse

    import requests

    url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt)
    response = None
    for model in ("flux", "turbo"):
        response = requests.get(
            url,
            params={
                "width": 1024,
                "height": 512,
                "nologo": "true",
                "seed": seed,
                "model": model,
            },
            timeout=240,
        )
        if response.status_code == 200:
            break
        if response.status_code != 402:
            response.raise_for_status()

    if response is None or response.status_code != 200:
        raise RuntimeError("Pollinations did not return an image")
    image = Image.open(BytesIO(response.content)).convert("RGB")

    # The free endpoint can still stamp a small logo in the bottom-right.
    image = image.crop((0, 0, image.width, max(1, image.height - 24)))
    image = image.resize((1024, 512), Image.Resampling.LANCZOS)

    raw_path = RAW_DIR / f"{scene_id}-pollinations.png"
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    image.save(raw_path)
    time.sleep(2)
    return raw_path


def finalise(
    scene_id: str,
    raw_path: Path,
    input_path: Path,
    mask_path: Path,
    prompt: str,
    seed: int,
    provider: str = "fal-ai/flux-pro/v1/fill",
    no_seam: bool = False,
) -> None:
    generated = np.asarray(Image.open(raw_path).convert("RGB"), dtype=np.uint8)
    projected = np.asarray(Image.open(input_path).convert("RGB"), dtype=np.uint8)
    mask = np.asarray(Image.open(mask_path).convert("L"), dtype=np.uint8)

    generated = cv2.resize(
        generated,
        (CANVAS_WIDTH, CANVAS_HEIGHT),
        interpolation=cv2.INTER_LANCZOS4,
    )
    source_mask = 255 - mask
    generated = tone_match(generated, projected, source_mask)
    final = composite_source(generated, projected, source_mask)
    final = grade_output(final, projected, source_mask)
    if not no_seam:
        final = blend_seam(final)

    target = PUBLIC_DIR / "archive" / scene_id
    target.mkdir(parents=True, exist_ok=True)
    Image.fromarray(final).save(
        target / "ai360.webp", format="WEBP", quality=86, method=6
    )
    Image.fromarray(final).resize((1024, 512), Image.Resampling.LANCZOS).save(
        target / "ai360-preview.webp", format="WEBP", quality=80, method=6
    )
    Image.fromarray(final).resize((960, 480), Image.Resampling.LANCZOS).save(
        PREVIEW_DIR / f"{scene_id}-final.jpg", quality=88
    )

    generated_json = json.loads(GENERATED_PATH.read_text(encoding="utf-8"))
    record = generated_json.setdefault(scene_id, {})
    record["ai360"] = f"/archive/{scene_id}/ai360.webp"
    record["ai360Preview"] = f"/archive/{scene_id}/ai360-preview.webp"
    record["ai360Width"] = CANVAS_WIDTH
    record["ai360Height"] = CANVAS_HEIGHT
    record["ai360Status"] = "ready"
    record["ai360Prompt"] = prompt
    record["ai360Provider"] = provider
    record["ai360SourceHfov"] = SOURCE_HFOV
    record["ai360GeneratedAt"] = datetime.now(timezone.utc).isoformat()
    if provider == "fal-ai/flux-pro/v1/fill":
        record["ai360Seed"] = seed
    else:
        record.pop("ai360Seed", None)
    GENERATED_PATH.write_text(
        json.dumps(generated_json, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def make_contact_sheet() -> None:
    files = sorted(PREVIEW_DIR.glob("*-final.jpg"))
    if not files:
        return
    columns = 2
    cell_w, cell_h = 480, 260
    rows = math.ceil(len(files) / columns)
    sheet = Image.new("RGB", (columns * cell_w, rows * cell_h), (14, 13, 11))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("arial.ttf", 14)
    except OSError:
        font = ImageFont.load_default()

    for index, path in enumerate(files):
        image = Image.open(path).convert("RGB")
        image.thumbnail((cell_w - 12, cell_h - 30), Image.Resampling.LANCZOS)
        x = (index % columns) * cell_w + 6
        y = (index // columns) * cell_h + 6
        sheet.paste(image, (x, y))
        draw.text((x, y + cell_h - 24), path.stem, fill=(220, 215, 205), font=font)

    sheet.save(PREVIEW_DIR / "contact-sheet.jpg", quality=88)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", help="One scene id")
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--force", action="store_true", help="Regenerate existing")
    parser.add_argument(
        "--skip-generate",
        action="store_true",
        help="Only build the projection inputs and masks",
    )
    parser.add_argument("--no-seam", action="store_true")
    parser.add_argument(
        "--provider",
        choices=["sdxl", "pollinations", "fal"],
        default="sdxl",
        help="sdxl = free Space (default); pollinations = free no-key fallback; fal = paid FLUX Fill",
    )
    args = parser.parse_args()

    scenes = json.loads((ROOT / "content" / "scenes.json").read_text(encoding="utf-8"))
    selected = [
        scene
        for scene in scenes
        if (not args.only or scene["id"] == args.only)
    ]
    if args.limit:
        selected = selected[: args.limit]

    fal_key = load_fal_key() if args.provider == "fal" else None
    if fal_key:
        os.environ["FAL_KEY"] = fal_key
    elif args.provider == "fal" and not args.skip_generate:
        print(
            "FAL_KEY is missing. Add it to .env.local or use --provider sdxl (free).",
            file=sys.stderr,
        )

    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    generated = json.loads(GENERATED_PATH.read_text(encoding="utf-8"))

    if args.provider == "sdxl" and not args.skip_generate and not load_hf_token():
        print(
            "No HF_TOKEN. The free Space allows only a few anonymous ZeroGPU runs; "
            "add a free Hugging Face token to .env.local for the full set.",
            file=sys.stderr,
        )

    for scene in selected:
        scene_id = scene["id"]
        record = generated.get(scene_id, {})
        target = PUBLIC_DIR / "archive" / scene_id / "ai360.webp"
        print(f"\n=== {scene_id} ===")

        source_path = ROOT / "resimler" / scene["sourceFile"]
        if not source_path.exists():
            print(f"Missing source: {source_path}", file=sys.stderr)
            continue

        input_path, mask_path = build_input(scene_id, source_path)
        print(f"projection: {input_path}")
        print(f"mask:       {mask_path}")

        if args.skip_generate:
            continue

        if target.exists() and not args.force:
            print(f"exists, skipping: {target}")
            continue

        subject = SCENE_PROMPTS.get(scene_id, scene["title"]["en"])
        seed = 1970 + (scene.get("order", 0) * 17)

        if args.provider == "sdxl":
            prompt = SDXL_BASE_PROMPT.format(subject=subject)
            print("generating: free SDXL Space, no key")
            raw_path = generate_with_sdxl(
                scene_id, input_path, mask_path, prompt
            )
            finalise(
                scene_id,
                raw_path,
                input_path,
                mask_path,
                prompt,
                seed,
                provider=SDXL_SPACE,
                no_seam=args.no_seam,
            )
        elif args.provider == "pollinations":
            style = "faded colour" if scene_id in COLOR_SCENES else "black and white"
            prompt = POLLINATIONS_BASE_PROMPT.format(
                subject=subject, style=style
            )
            print("generating: Pollinations, free, no key")
            raw_path = generate_with_pollinations(scene_id, prompt, seed)
            finalise(
                scene_id,
                raw_path,
                input_path,
                mask_path,
                prompt,
                seed,
                provider="pollinations.ai",
                no_seam=args.no_seam,
            )
        else:
            if not fal_key:
                print("No FAL_KEY; stopping after preprocessing.", file=sys.stderr)
                continue
            prompt = BASE_PROMPT.format(style=STYLE, subject=subject)
            print(f"generating: FLUX Fill, ~$0.10 estimated, seed {seed}")
            raw_path = generate_with_fal(
                scene_id, input_path, mask_path, prompt, seed, args.force
            )
            finalise(
                scene_id,
                raw_path,
                input_path,
                mask_path,
                prompt,
                seed,
                provider="fal-ai/flux-pro/v1/fill",
                no_seam=args.no_seam,
            )

        print(f"wrote public/archive/{scene_id}/ai360.webp")

    if not args.skip_generate:
        make_contact_sheet()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
