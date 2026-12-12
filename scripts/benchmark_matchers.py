#!/usr/bin/env python3
"""Compare classical matchers on archive-photo vs panorama pairs.

This is a benchmark, not the production alignment tool. It records both raw
candidate strength and whether the candidate survives the geometry checks used
by scripts/align_photos.py.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "content" / "archive-catalog.json").read_text(encoding="utf-8"))
CATALOG_BY_ID = {entry["id"]: entry for entry in CATALOG}
OUTPUT = ROOT / "content" / "matcher-benchmark.json"
REPORT = ROOT / "docs" / "matcher-benchmark.md"

# Ground-truth/manual-angle photos first, then three additional assigned photos.
PAIRS = [
    ("f020", 45),
    ("f028", 19),
    ("f090", 44),
    ("f021", 42),
    ("f083", 11),
    ("f074", 1),
]

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def clahe(gray: np.ndarray) -> np.ndarray:
    return cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)


def perspective_crop(equirect, yaw, fov, out_w, out_h):
    h, w = equirect.shape[:2]
    focal = 0.5 * out_w / math.tan(math.radians(fov) / 2)
    xs = (np.arange(out_w) - out_w / 2) / focal
    ys = (np.arange(out_h) - out_h / 2) / focal
    xx, yy = np.meshgrid(xs, ys)
    zz = np.ones_like(xx)
    norm = np.sqrt(xx * xx + yy * yy + zz * zz)
    x, y, z = xx / norm, yy / norm, zz / norm
    lon = np.arctan2(x, z) + math.radians(yaw)
    lat = np.arctan2(-y, np.sqrt(x * x + z * z))
    return cv2.remap(
        equirect,
        (((lon / (2 * math.pi)) % 1.0) * w).astype(np.float32),
        ((0.5 - lat / math.pi) * h).astype(np.float32),
        cv2.INTER_LINEAR,
    )


def make_detector(name: str):
    if name.startswith("sift"):
        return cv2.SIFT_create(nfeatures=5000), cv2.NORM_L2
    if name == "orb":
        return cv2.ORB_create(nfeatures=5000), cv2.NORM_HAMMING
    if name == "akaze":
        return cv2.AKAZE_create(), cv2.NORM_HAMMING
    raise ValueError(name)


def match(
    detector,
    norm,
    old_gray,
    crop_gray,
    old_shape,
    crop_size,
    method: int = cv2.RANSAC,
):
    old_kp, old_des = detector.detectAndCompute(old_gray, None)
    crop_kp, crop_des = detector.detectAndCompute(crop_gray, None)
    if old_des is None or crop_des is None or len(old_kp) < 20 or len(crop_kp) < 40:
        return None

    bf = cv2.BFMatcher(norm)
    good = []
    for pair in bf.knnMatch(old_des, crop_des, k=2):
        if len(pair) == 2 and pair[0].distance < 0.72 * pair[1].distance:
            good.append(pair[0])
    if len(good) < 10:
        return None

    src = np.float32([old_kp[item.queryIdx].pt for item in good]).reshape(-1, 1, 2)
    dst = np.float32([crop_kp[item.trainIdx].pt for item in good]).reshape(-1, 1, 2)
    homography, mask = cv2.findHomography(src, dst, method, 3.0)
    if homography is None or mask is None:
        return None

    inlier_mask = mask.ravel().astype(bool)
    inliers = int(inlier_mask.sum())
    if inliers < 8:
        return None

    old_h, old_w = old_shape
    crop_h, crop_w = crop_size
    old_x_span = float(src.reshape(-1, 2)[inlier_mask][:, 0].max() - src.reshape(-1, 2)[inlier_mask][:, 0].min())
    old_y_span = float(src.reshape(-1, 2)[inlier_mask][:, 1].max() - src.reshape(-1, 2)[inlier_mask][:, 1].min())
    quadrants = set()
    for x, y in src.reshape(-1, 2)[inlier_mask]:
        quadrants.add((0 if x < old_w / 2 else 2) + (0 if y < old_h / 2 else 1))

    corners = np.float32([[0, 0], [old_w - 1, 0], [old_w - 1, old_h - 1], [0, old_h - 1]]).reshape(-1, 1, 2)
    projected = cv2.perspectiveTransform(corners, homography).reshape(-1, 2)
    area = abs(cv2.contourArea(projected.astype(np.float32))) / float(crop_w * crop_h)
    min_edge = min(
        float(np.linalg.norm(projected[(index + 1) % 4] - projected[index]))
        for index in range(4)
    )

    focal = 0.5 * crop_w / math.tan(math.radians(90) / 2)
    yaws = []
    for x, y in projected:
        yaws.append(math.degrees(math.atan2(float(x) - crop_w / 2, focal)))
    span = max(yaws) - min(yaws)

    valid = (
        inliers >= 12
        and inliers / len(good) >= 0.32
        and len(quadrants) >= 2
        and old_x_span >= 0.25 * old_w
        and old_y_span >= 0.25 * old_h
        and 0.06 <= area <= 4.0
        and min_edge >= 0.10 * min(crop_w, crop_h)
        and 15 <= span <= 160
    )

    return {
        "inliers": inliers,
        "matches": len(good),
        "ratio": inliers / len(good),
        "quadrants": len(quadrants),
        "oldX": old_x_span,
        "oldY": old_y_span,
        "area": area,
        "minEdge": min_edge,
        "span": span,
        "valid": valid,
    }


def run_pair(photo_id: str, panorama_id: int):
    entry = CATALOG_BY_ID[photo_id]
    old = cv2.imread(str(ROOT / "public" / "archive-all" / photo_id / "display.webp"))
    preview = cv2.imread(str(ROOT / "public" / "panoramas" / "v2" / "preview" / f"{panorama_id}.webp"))
    mid = cv2.imread(str(ROOT / "public" / "panoramas" / "v2" / "mid" / f"{panorama_id}.webp"))
    if old is None or preview is None or mid is None:
        return None

    h, w = old.shape[:2]
    scale = min(1.0, 1400 / max(h, w))
    if scale < 1:
        old = cv2.resize(old, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    old_gray = cv2.cvtColor(old, cv2.COLOR_BGR2GRAY)
    old_shape = old_gray.shape

    methods = [
        ("sift", old_gray, cv2.RANSAC),
        ("sift-clahe", clahe(old_gray), cv2.RANSAC),
        ("sift-magsac", old_gray, getattr(cv2, "USAC_MAGSAC", cv2.RANSAC)),
        ("orb", old_gray, cv2.RANSAC),
    ]

    results = {}
    for name, source_gray, method in methods:
        detector, norm = make_detector(name.replace("-clahe", "").replace("-magsac", ""))
        best = None
        preview_gray = cv2.cvtColor(preview, cv2.COLOR_BGR2GRAY)
        for yaw in range(0, 360, 30):
            crop = perspective_crop(preview_gray, yaw, 100, 800, 600)
            match_result = match(detector, norm, source_gray, crop, old_shape, (600, 800), cv2.RANSAC)
            if match_result is None:
                continue
            score = (match_result["inliers"], match_result["ratio"])
            if best is None or score > (best["raw"]["inliers"], best["raw"]["ratio"]):
                best = {"raw": match_result, "yaw": float(yaw)}

        if best is None:
            results[name] = {"valid": False, "reason": "no match"}
            continue

        coarse_yaw = best["yaw"]
        mid_gray = cv2.cvtColor(mid, cv2.COLOR_BGR2GRAY)
        for offset in range(-15, 16, 5):
            yaw = (coarse_yaw + offset) % 360
            crop = perspective_crop(mid_gray, yaw, 90, 1000, 750)
            match_result = match(detector, norm, source_gray, crop, old_shape, (750, 1000), method)
            if match_result is None:
                continue
            score = (match_result["inliers"], match_result["ratio"])
            if score > (best["raw"]["inliers"], best["raw"]["ratio"]):
                best = {"raw": match_result, "yaw": float(yaw)}

        raw = best["raw"]
        results[name] = {
            "valid": bool(raw["valid"]),
            "yaw": round(best["yaw"], 1),
            "inliers": raw["inliers"],
            "matches": raw["matches"],
            "ratio": round(raw["ratio"], 3),
            "quadrants": raw["quadrants"],
            "span": round(raw["span"], 1),
            "area": round(raw["area"], 3),
            "oldX": round(raw["oldX"], 1),
            "oldY": round(raw["oldY"], 1),
        }

    return {
        "photoId": photo_id,
        "title": entry["title"],
        "panoramaId": panorama_id,
        "methods": results,
    }


def main():
    rows = []
    for photo_id, panorama_id in PAIRS:
        print(f"Benchmarking {photo_id} / panorama {panorama_id}...")
        result = run_pair(photo_id, panorama_id)
        if result:
            rows.append(result)
            for name, value in result["methods"].items():
                print(
                    f"  {name:12} valid={value.get('valid')} "
                    f"inliers={value.get('inliers', '-')} yaw={value.get('yaw', '-')}"
                )

    OUTPUT.write_text(
        json.dumps({"generatedAt": "2026-12-12", "pairs": rows}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    methods = ["sift", "sift-clahe", "sift-magsac", "orb"]
    summary = []
    for name in methods:
        values = [row["methods"].get(name, {}) for row in rows]
        tested = [value for value in values if "inliers" in value]
        valid = [value for value in tested if value.get("valid")]
        med = sorted([value["inliers"] for value in tested])[len(tested) // 2] if tested else 0
        summary.append((name, len(tested), len(valid), med))

    lines = [
        "# Matcher Benchmark",
        "",
        "| Yöntem | Denenen çift | Geometri kontrolünü geçen | Medyan ham inlier |",
        "|---|---:|---:|---:|",
        *[f"| {name} | {tested} | {valid} | {med} |" for name, tested, valid, med in summary],
        "",
        "Ham inlier, geometri kontrolü uygulanmadan önceki en iyi adaydır.",
        "Geçen sayısı; alan, eski görüntü yayılımı, köşe/açıklık kontrollerini geçen aday sayısıdır.",
        "Ayrıntılar: `content/matcher-benchmark.json`.",
        "",
    ]
    REPORT.write_text("\n".join(lines), encoding="utf-8")
    print(f"\nWrote {OUTPUT}")
    print(f"Wrote {REPORT}")


if __name__ == "__main__":
    main()
