#!/usr/bin/env python3
"""Coverage report for the archive-photo location/angle data."""

from __future__ import annotations

import datetime
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "docs" / "kapsama.md"
TOTAL_LOCATIONS = 44


def load_locations() -> list[dict]:
    text = (ROOT / "lib" / "tour-data.ts").read_text(encoding="utf-8")
    panoramas = [int(value) for value in re.findall(r"panoramaId:\s*(\d+)", text)]
    names = re.findall(r'name:\s*\{\s*tr:\s*"([^"]+)"', text)
    return [
        {
            "index": index,
            "name": names[index] if index < len(names) else str(index),
            "panoramaId": panorama_id,
        }
        for index, panorama_id in enumerate(panoramas)
    ]


def union_length(intervals: list[tuple[float, float]]) -> float:
    if not intervals:
        return 0.0
    pieces = []
    for start, end in intervals:
        start %= 360
        end %= 360
        if end < start:
            pieces.append((start, 360))
            pieces.append((0, end))
        elif end > start:
            pieces.append((start, end))
    if not pieces:
        return 0.0
    pieces.sort()
    total = 0.0
    current_start, current_end = pieces[0]
    for start, end in pieces[1:]:
        if start <= current_end:
            current_end = max(current_end, end)
        else:
            total += current_end - current_start
            current_start, current_end = start, end
    total += current_end - current_start
    return total


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    locations = load_locations()
    assignments = json.loads(
        (ROOT / "content" / "photo-locations.json").read_text(encoding="utf-8")
    )
    angles = json.loads(
        (ROOT / "content" / "photo-angles.json").read_text(encoding="utf-8")
    )

    assigned_by_location: dict[int, list[str]] = {}
    for photo_id, value in assignments.items():
        if isinstance(value, int):
            assigned_by_location.setdefault(value, []).append(photo_id)

    angles_by_location: dict[int, list[float]] = {}
    for photo_id, angle in angles.items():
        location = angle.get("location")
        if not isinstance(location, int):
            continue
        span = float(angle.get("span", 0))
        yaw = float(angle.get("yaw", 0))
        angles_by_location.setdefault(location, []).append((yaw, span))

    covered_locations = set(assigned_by_location) | set(angles_by_location)
    angular_by_location: dict[int, float] = {}
    for location, values in angles_by_location.items():
        intervals = [
            (yaw - span / 2, yaw + span / 2)
            for yaw, span in values
        ]
        angular_by_location[location] = union_length(intervals) / 360 * 100

    mean_angular_all = (
        sum(angular_by_location.values()) / TOTAL_LOCATIONS
        if angular_by_location
        else 0.0
    )
    mean_angular_covered = (
        sum(angular_by_location.values()) / len(angular_by_location)
        if angular_by_location
        else 0.0
    )

    rows = []
    for index in sorted(covered_locations):
        location = locations[index]
        photos = assigned_by_location.get(index, [])
        angle_count = len(angles_by_location.get(index, []))
        angular = angular_by_location.get(index)
        rows.append(
            f"| {index} · {location['name']} | {len(photos)} | {angle_count} | "
            f"{f'{angular:.1f}%' if angular is not None else '—'} |"
        )

    REPORT.write_text(
        "\n".join(
            [
                "# Kapsama Raporu",
                "",
                f"Üretim: {datetime.datetime.now().isoformat(timespec='seconds')}",
                "",
                "## Özet",
                "",
                f"- Toplam katalog: **90** fotoğraf",
                f"- Konuma atanmış: **{sum(len(v) for v in assigned_by_location.values())}**",
                f"- En az bir fotoğrafı olan konum: **{len(assigned_by_location)} / 44** "
                f"({len(assigned_by_location) / TOTAL_LOCATIONS * 100:.1f}%)",
                f"- Açısı kaydedilmiş fotoğraf: **{len(angles)}**",
                f"- Açısı olan konum: **{len(angles_by_location)} / 44**",
                f"- 44 konum üzerinden ortalama açısal kapsama: **{mean_angular_all:.1f}%**",
                f"- Açısı olan konumlar üzerinden ortalama kapsama: **{mean_angular_covered:.1f}%**",
                "",
                "## Konumlar",
                "",
                "| Konum | Atanan fotoğraf | Açılı fotoğraf | Açısal kapsama |",
                "|---|---:|---:|---:|",
                *rows,
                "",
                "## Yöntem ve sınırlar",
                "",
                "- Açısal kapsama, her fotoğrafın kaydedilen `yaw` ve `span` değerinin",
                "  [0, 360) aralığındaki birleşimidir; yaw **dünya yatay yönüdür**.",
                "- `span` fotoğrafın gerçek görüş açısı değil, kullanıcının girdiği",
                "  varsayımdır (varsayılan 60°). Sonuç bir üst sınırdır; fotoğraflar",
                "  aynı yönü gösteriyorsa birleşim küçülür.",
                "- Konum kapsaması fotoğrafın varlığını sayar; fotoğrafın o konumun",
                "  tamamını veya doğru yönünü kapsadığını garanti etmez.",
                "- Bina durumu (yıkılmış / kullanım dışı / faal) bu raporda yoktur;",
                "  ayrı bir manuel etiket alanı gerektirir.",
                "",
            ]
        ),
        encoding="utf-8",
    )
    print(f"Wrote {REPORT}")
    print(
        f"Assigned {sum(len(v) for v in assigned_by_location.values())}/90; "
        f"locations {len(assigned_by_location)}/44; angles {len(angles)}; "
        f"mean angular {mean_angular_all:.1f}%"
    )


if __name__ == "__main__":
    main()
