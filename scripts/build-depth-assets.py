#!/usr/bin/env python3
"""Build 8-bit depth plates with npm run depth -- --episode=<id>."""

from __future__ import annotations

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from unicodedata import normalize

MODEL_ID = "depth-anything/Depth-Anything-V2-Small-hf"
REVISION = "5426e4f0f36572d16453bbda7a8389317b1bef99"
RECIPE = f"{MODEL_ID}@{REVISION}/exif/percentile-2-98.5/gamma-0.92/blur-2.2/v1"
VALID_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def targets(root: Path, episode: str) -> list[tuple[Path, Path]]:
    if not re.fullmatch(r"[A-Za-z0-9_-]+", episode):
        raise ValueError("Use an episode ID without a path.")
    directory = root / "public" / "media" / episode
    if directory.resolve() != directory or not directory.is_dir():
        raise ValueError(f"Expected a local directory at public/media/{episode}.")

    # A jpg and a png with the same stem would share a map. Catch this
    # even when building on a case-sensitive volume for a Mac editor.
    pairs = {}
    for src in sorted(directory.iterdir()):
        if src.suffix.lower() not in VALID_EXTS or src.stem.lower().endswith(".depth"):
            continue
        dst = src.with_suffix(".depth.png")
        for path in (src, dst):
            if path.is_symlink() or (path.exists() and not path.is_file()):
                raise ValueError(f"Expected a regular file for {path.name}.")
        key = normalize("NFC", dst.name.casefold())
        if key in pairs:
            raise ValueError(f"{src.name} and {pairs[key][0].name} share a depth map. Rename one image.")
        pairs[key] = (src, dst)
    if not pairs:
        raise ValueError(f"No source images in public/media/{episode}.")
    return list(pairs.values())


def load_estimator():
    import torch
    from transformers import pipeline

    device = "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"
    print(f"[depth] Loading {MODEL_ID} on {device}")
    model = pipeline("depth-estimation", model=MODEL_ID, revision=REVISION, device=device)

    def predict(image):
        return model(image)["predicted_depth"].detach().float().cpu().numpy()

    return predict


def depth_plate(values, size):
    import numpy as np
    from PIL import Image, ImageFilter

    if values.shape != (size[1], size[0]) or not np.isfinite(values).all():
        raise ValueError(f"Expected a finite {size[0]} by {size[1]} depth array.")
    # Keep float precision until the final conversion. The pipeline's
    # preview has already reduced the full depth range to 256 levels.
    lo, hi = np.percentile(values, [2.0, 98.5])
    if lo == hi:
        lo, hi = values.min(), values.max()
    if lo == hi:
        # The shader pivots at 0.45. A flat plate stays in place.
        return Image.new("L", size, 115)
    norm = np.clip((values - lo) / (hi - lo), 0, 1)
    plate = Image.fromarray((norm ** 0.92 * 255).round().astype(np.uint8))
    return plate.filter(ImageFilter.GaussianBlur(radius=2.2))


def pixel_digest(plate) -> str:
    digest = sha256(str(plate.size).encode())
    digest.update(plate.tobytes())
    return digest.hexdigest()


def cached(dst: Path, source: str) -> bool:
    from PIL import Image

    if not dst.exists():
        return False
    try:
        with Image.open(dst) as plate:
            if (plate.format == "PNG" and plate.mode == "L"
                    and plate.info.get("vapor.pixels") == pixel_digest(plate)):
                return (plate.info.get("vapor.source") == source
                        and plate.info.get("vapor.recipe") == RECIPE)
    except OSError:
        pass
    raise ValueError(f"Cannot verify {dst.name}. Use --force to replace it.")


def write_plate(dst: Path, source: str, plate) -> None:
    from PIL.PngImagePlugin import PngInfo

    info = PngInfo()
    info.add_text("vapor.source", source)
    info.add_text("vapor.recipe", RECIPE)
    info.add_text("vapor.pixels", pixel_digest(plate))
    tmp = NamedTemporaryFile(dir=dst.parent, delete=False)
    staged = Path(tmp.name)
    try:
        with tmp:
            plate.save(tmp, format="PNG", pnginfo=info)
        staged.replace(dst)
    finally:
        staged.unlink(missing_ok=True)


def build(root: Path, episode: str, force=False, load=load_estimator) -> None:
    estimator = None
    for src, dst in targets(root, episode):
        data = src.read_bytes()
        source = sha256(data).hexdigest()
        if not force and cached(dst, source):
            print(f"[depth] Reusing {dst.name}")
            continue

        from PIL import Image, ImageOps

        try:
            with Image.open(BytesIO(data)) as raw:
                if getattr(raw, "is_animated", False):
                    raise ValueError(f"Choose one frame of {src.name} for the depth map.")
                image = ImageOps.exif_transpose(raw).convert("RGB")
        except (OSError, Image.DecompressionBombError) as exc:
            raise ValueError(f"Cannot decode {src.name}. Export a smaller static image.") from exc
        if estimator is None:
            estimator = load()
        result = estimator(image)
        write_plate(dst, source, depth_plate(result, image.size))
        print(f"[depth] Wrote {dst.name} ({image.width}x{image.height})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--episode", required=True, help="Episode ID under public/media/")
    parser.add_argument("--force", action="store_true", help="Replace all depth maps, including unmarked maps")
    args = parser.parse_args()
    try:
        build(Path(__file__).resolve().parents[1], args.episode, args.force)
    except (ValueError, OSError, RuntimeError, ImportError) as exc:
        parser.error(str(exc))
