#!/usr/bin/env python3
"""Run the surface-anchor prototype on the three validation photos."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from guided_experiment import LOCATIONS, world_view  # noqa: E402
from surface_anchor import place, warp  # noqa: E402

SAMPLES = [
    {
        "id": "f028",
        "location": 17,
        "yaw": 183.6,
        "pitch": 11.1,
        "fov": 60,
        "size": (900, 675),
        "seed": (450, 330),
        "note": "Sınıf duvarı; baskı yüzeyi.",
    },
    {
        "id": "f020",
        "location": 43,
        "yaw": 352.2,
        "pitch": 2.4,
        "fov": 44,
        "size": (1000, 750),
        "seed": (310, 370),
        "note": "Sahne arkası; baskı yüzeyi.",
    },
    {
        "id": "f090",
        "location": 42,
        "yaw": 240.0,
        "pitch": 3.4,
        "fov": 55,
        "size": (900, 675),
        "seed": (230, 300),
        "note": "Bina görünümü; düzlem modeli sınırlı.",
    },
    {
        "id": "f011",
        "location": 15,
        "yaw": 90.0,
        "pitch": 0.0,
        "fov": 75,
        "size": (1000, 750),
        "seed": (340, 310),
        "width": 0.21,
        "note": "Koridor panosu; öğretmenler fotoğrafı.",
    },
    {
        "id": "f019",
        "location": 15,
        "yaw": 90.0,
        "pitch": 0.0,
        "fov": 75,
        "size": (1000, 750),
        "seed": (780, 310),
        "width": 0.21,
        "note": "Koridor panosu; Bal Tarihi panosu.",
    },
    {
        "id": "f012",
        "location": 43,
        "yaw": 352.2,
        "pitch": 2.4,
        "fov": 44,
        "size": (1000, 750),
        "seed": (170, 370),
        "width": 0.21,
        "note": "Sahne sol; müzik grubu.",
    },
    {
        "id": "f017",
        "location": 43,
        "yaw": 352.2,
        "pitch": 2.4,
        "fov": 44,
        "size": (1000, 750),
        "seed": (830, 370),
        "width": 0.21,
        "note": "Sahne sağ; ödüller.",
    },
]


def main() -> None:
    rows = []
    for sample in SAMPLES:
        location = LOCATIONS[sample["location"]]
        panorama = cv2.imread(
            str(ROOT / "public" / "panoramas" / "v2" / "high" / f"{location['panoramaId']}.webp")
        )
        photo = cv2.imread(str(ROOT / "public" / "archive-all" / sample["id"] / "display.webp"))
        width, height = sample["size"]
        view = world_view(
            panorama,
            sample["yaw"],
            sample["pitch"],
            sample["fov"],
            width,
            height,
            location["rotation"],
        )
        out = ROOT / "docs" / "surface-anchor" / sample["id"]
        out.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(out / "view.jpg"), view, [cv2.IMWRITE_JPEG_QUALITY, 90])

        ratios = [sample["width"]] if sample.get("width") else [0.24, 0.30, 0.36, 0.42, 0.50, 0.58]
        attempts = []
        for ratio in ratios:
            result, quad = place(photo, view, sample["seed"], ratio)
            result["widthRatio"] = ratio
            attempts.append((result["score"], result, quad))
        attempts.sort(key=lambda item: item[0], reverse=True)
        _, result, quad = attempts[0]
        result["attempts"] = [{"widthRatio": item[1]["widthRatio"], "score": item[0]} for item in attempts]
        result.update(
            {
                "photoId": sample["id"],
                "location": sample["location"],
                "locationName": location["name"],
                "panoramaId": location["panoramaId"],
                "seed": list(sample["seed"]),
                "note": sample["note"],
                "view": str((out / "view.jpg").relative_to(ROOT)).replace("\\", "/"),
                "overlay": str((out / "overlay.jpg").relative_to(ROOT)).replace("\\", "/"),
            }
        )
        cv2.imwrite(str(out / "overlay.jpg"), warp(photo, quad, view), [cv2.IMWRITE_JPEG_QUALITY, 88])
        candidates = view.copy()
        for index, item in enumerate(result["candidates"]):
            color = (60, 220, 120) if index == 0 else (120, 120, 220)
            cv2.polylines(candidates, [np.array(result["candidates"][index]["quad"], dtype=np.int32)], True, color, 2)
        cv2.imwrite(str(out / "candidates.jpg"), candidates, [cv2.IMWRITE_JPEG_QUALITY, 88])
        (out / "result.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        rows.append(result)
        print(
            f"{sample['id']}: score={result['score']} kind={result['kind']} "
            f"ratio={result['widthRatio']} snapped={result['snappedEdges']} "
            f"axes={result['axes']}"
        )

    payload = {"generatedAt": "2026-12-12", "samples": rows}
    (ROOT / "content" / "surface-anchor.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Wrote {ROOT / 'content' / 'surface-anchor.json'}")


if __name__ == "__main__":
    main()
