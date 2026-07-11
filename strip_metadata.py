#!/usr/bin/env python3
"""Strip EXIF/location/personal metadata from images before posting to SNS.

Usage:
    python3 strip_metadata.py <input_folder> [-o OUTPUT_FOLDER] [--in-place]

By default, cleaned copies are written to <input_folder>/cleaned/ so the
originals are left untouched. Pass --in-place to overwrite the originals
instead.

Supported formats: JPEG, PNG, WebP, TIFF, BMP, GIF, HEIC/HEIF (if
pillow-heif is installed).
"""

import argparse
import sys
from pathlib import Path

from PIL import Image

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except ImportError:
    pass

SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".bmp", ".gif", ".heic", ".heif"}


def strip_metadata(src_path: Path, dst_path: Path) -> None:
    with Image.open(src_path) as img:
        # Rebuilding the image from raw pixel data drops EXIF, GPS, XMP,
        # ICC profile, PNG text chunks, and any other embedded metadata.
        clean = Image.new(img.mode, img.size)
        clean.paste(img)

        save_kwargs = {}
        fmt = img.format
        if fmt == "JPEG":
            save_kwargs["quality"] = 95
        clean.save(dst_path, format=fmt)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("input_folder", type=Path, help="Folder containing images to clean")
    parser.add_argument("-o", "--output", type=Path, default=None, help="Output folder (default: <input_folder>/cleaned)")
    parser.add_argument("--in-place", action="store_true", help="Overwrite original files instead of writing copies")
    args = parser.parse_args()

    input_folder = args.input_folder
    if not input_folder.is_dir():
        print(f"Error: {input_folder} is not a folder", file=sys.stderr)
        sys.exit(1)

    if args.in_place:
        output_folder = None
    else:
        output_folder = args.output or (input_folder / "cleaned")
        output_folder.mkdir(parents=True, exist_ok=True)

    image_paths = sorted(p for p in input_folder.iterdir() if p.suffix.lower() in SUPPORTED_EXTS and p.is_file())

    if not image_paths:
        print(f"No supported images found in {input_folder}")
        return

    count = 0
    for src_path in image_paths:
        dst_path = src_path if args.in_place else output_folder / src_path.name
        try:
            strip_metadata(src_path, dst_path)
            print(f"Cleaned: {src_path.name}")
            count += 1
        except Exception as e:
            print(f"Failed: {src_path.name} ({e})", file=sys.stderr)

    print(f"\nDone. {count}/{len(image_paths)} image(s) cleaned.")
    if not args.in_place:
        print(f"Output folder: {output_folder}")


if __name__ == "__main__":
    main()
