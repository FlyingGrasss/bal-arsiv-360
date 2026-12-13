#!/usr/bin/env python3
"""Export 2D surface-anchor quads as world-space corners for the tour."""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "content" / "photo-placements.json"

SAMPLES = [
    {"id": "f028", "location": 17, "yaw": 183.6, "pitch": 11.1, "fov": 60, "size": (900, 675), "opacity": 0.94},
    {"id": "f020", "location": 43, "yaw": 352.2, "pitch": 2.4, "fov": 44, "size": (1000, 750), "opacity": 0.94},
    {"id": "f090", "location": 42, "yaw": 240.0, "pitch": 3.4, "fov": 55, "size": (900, 675), "opacity": 0.9},
    {"id": "f011", "location": 15, "yaw": 90.0, "pitch": 0.0, "fov": 75, "size": (1000, 750), "opacity": 0.94},
    {"id": "f019", "location": 15, "yaw": 90.0, "pitch": 0.0, "fov": 75, "size": (1000, 750), "opacity": 0.94},
    {"id": "f012", "location": 43, "yaw": 352.2, "pitch": 2.4, "fov": 44, "size": (1000, 750), "opacity": 0.94},
    {"id": "f017", "location": 43, "yaw": 352.2, "pitch": 2.4, "fov": 44, "size": (1000, 750), "opacity": 0.94},
]


def screen_to_world(x: float, y: float, sample: dict) -> list[float]:
    width, height = sample["size"]
    focal = 0.5 * width / math.tan(math.radians(sample["fov"]) / 2)
    yaw = math.radians(sample["yaw"])
    pitch = math.radians(sample["pitch"])
    center = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch)])
    right = np.array([math.cos(yaw), 0.0, -math.sin(yaw)])
    up = np.array(
        [-math.sin(yaw) * math.sin(pitch), math.cos(pitch), -math.cos(yaw) * math.sin(pitch)]
    )
    direction = center + right * ((x - width / 2) / focal) + up * (-(y - height / 2) / focal)
    direction /= np.linalg.norm(direction)
    return [round(float(value), 5) for value in direction]


def main() -> None:
    rows = []
    for sample in SAMPLES:
        result_path = ROOT / "docs" / "surface-anchor" / sample["id"] / "result.json"
        result = json.loads(result_path.read_text(encoding="utf-8-sig"))
        corners = [screen_to_world(x, y, sample) for x, y in result["quad"]]
        rows.append(
            {
                "photoId": sample["id"],
                "location": sample["location"],
                "corners": [{"x": c[0], "y": c[1], "z": c[2]} for c in corners],
                "opacity": sample["opacity"],
            }
        )
        print(sample["id"], "->", corners[0])
    OUT.write_text(
        json.dumps({"generatedAt": "2026-12-13", "placements": rows}, ensure_ascii=False, indent=2)
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
