"""Clean cut-out character sprites and encode transparent WebP with Pillow and NumPy."""

import argparse
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


PROJECT = Path(__file__).resolve().parents[1]
ORIGINALS = PROJECT / "identidade-visual-personagens" / "sprites-originais"
PUBLIC = PROJECT / "client" / "public" / "assets" / "characters"


@dataclass
class Region:
    runs: list[tuple[int, int, int]] = field(default_factory=list)
    area: int = 0

    def bounds(self):
        return (
            min(start for _, start, _ in self.runs),
            self.runs[0][0],
            max(stop for _, _, stop in self.runs),
            self.runs[-1][0] + 1,
        )


def connected_regions(mask):
    # Label runs of neighbouring pixels, joining diagonals as well as shared edges.
    transitions = np.diff(
        np.pad(mask.astype(np.int8), ((0, 0), (1, 1))), axis=1
    )
    starts = defaultdict(list)
    stops = defaultdict(list)
    for y, x in zip(*np.where(transitions == 1)):
        starts[y].append(int(x))
    for y, x in zip(*np.where(transitions == -1)):
        stops[y].append(int(x))

    parents = []
    runs = []
    previous = []

    def root(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    for y in range(mask.shape[0]):
        current = []
        first_neighbour = 0
        for start, stop in zip(starts[y], stops[y]):
            index = len(runs)
            parents.append(index)
            runs.append((y, start, stop))
            current.append((start, stop, index))

            while first_neighbour < len(previous) and previous[first_neighbour][1] < start:
                first_neighbour += 1
            neighbour = first_neighbour
            while neighbour < len(previous) and previous[neighbour][0] <= stop:
                parents[root(previous[neighbour][2])] = root(index)
                neighbour += 1
        previous = current

    regions = defaultdict(Region)
    for index, (y, start, stop) in enumerate(runs):
        region = regions[root(index)]
        region.runs.append((y, start, stop))
        region.area += stop - start
    return sorted(regions.values(), key=lambda region: region.area, reverse=True)


def is_edge_island(region, width, height):
    left, top, right, bottom = region.bounds()
    shallow_horizontal = right - left <= width * 0.065
    shallow_vertical = bottom - top <= height * 0.065
    short_horizontal = right - left <= width * 0.26
    short_vertical = bottom - top <= height * 0.26
    at_side = left <= 1 or right >= width - 1
    at_end = top <= 1 or bottom >= height - 1
    return region.area <= width * height * 0.01 and (
        (at_side and shallow_horizontal and short_vertical)
        or (at_end and shallow_vertical and short_horizontal)
    )


def expand(mask, radius):
    image = Image.fromarray(mask.astype(np.uint8) * 255)
    return np.asarray(image.filter(ImageFilter.MaxFilter(2 * radius + 1))) > 0


def remove_edge_islands(alpha, threshold):
    mask = alpha >= threshold
    height, width = mask.shape
    # Always retain the largest silhouette, even if the crop touches the border.
    regions = connected_regions(mask)
    fragments = [
        region for region in regions[1:] if is_edge_island(region, width, height)
    ]
    if not fragments:
        return []

    islands = np.zeros_like(mask)
    for region in fragments:
        for y, start, stop in region.runs:
            islands[y, start:stop] = True
    protected = expand(mask & ~islands, 2)
    fringe = expand(islands, 4) & ~protected
    alpha[islands | fringe] = 0
    return [region.bounds() for region in fragments]


def clean_sprite(image):
    alpha = np.array(image.getchannel("A"))
    # The Craque Filho exports have a translucent matte even in all four corners.
    # Locate clipped fragments before clearing it, when their edge extents are known.
    corners = alpha[0, 0], alpha[0, -1], alpha[-1, 0], alpha[-1, -1]
    has_matte = min(corners) >= 48
    fragments = remove_edge_islands(alpha, 192) if has_matte else []
    if has_matte:
        foreground = expand(alpha >= 224, 3)
        coverage = np.clip((alpha.astype(np.float32) - 180) / 54, 0, 1)
        alpha = np.round(alpha * coverage * foreground).astype(np.uint8)
    else:
        fragments = remove_edge_islands(alpha, 64)
        # Some cut-off pieces touch the main art only via a faint translucent halo.
        fragments.extend(remove_edge_islands(alpha, 192))

    alpha[alpha <= 7] = 0
    cleaned = image.copy()
    cleaned.putalpha(Image.fromarray(alpha))
    return cleaned, fragments, has_matte


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ORIGINALS)
    parser.add_argument("--output", type=Path, default=PUBLIC)
    parser.add_argument("--quality", type=int, choices=range(1, 101), default=94, metavar="1–100")
    args = parser.parse_args()
    originals = sorted(args.source.glob("*/*.png"))
    if not originals:
        parser.error(f"No PNGs found in {args.source}")

    original_bytes = 0
    webp_bytes = 0
    fragment_count = 0
    for original in originals:
        relative = original.relative_to(args.source)
        destination = args.output / relative.with_suffix(".webp")
        with Image.open(original) as image:
            cleaned, fragments, matte = clean_sprite(image.convert("RGBA"))

        destination.parent.mkdir(parents=True, exist_ok=True)
        temporary = destination.with_suffix(".webp.tmp")
        try:
            cleaned.save(temporary, "WEBP", quality=args.quality, method=5, alpha_quality=100)
            with Image.open(temporary) as encoded:
                if encoded.size != cleaned.size or encoded.getchannel("A").tobytes() != cleaned.getchannel("A").tobytes():
                    raise ValueError(f"RGBA alpha changed during encoding: {relative}")
            temporary.replace(destination)
        finally:
            temporary.unlink(missing_ok=True)

        original_bytes += original.stat().st_size
        webp_bytes += destination.stat().st_size
        fragment_count += len(fragments)
        if fragments or matte:
            print(f"{relative.as_posix()}: {len(fragments)} edge fragments, matte={matte}")

    mib = 1024 ** 2
    print(f"{len(originals)} sprites, {fragment_count} edge fragments removed.")
    print(f"{original_bytes / mib:.2f} MiB PNG -> {webp_bytes / mib:.2f} MiB WebP.")


if __name__ == "__main__":
    main()
