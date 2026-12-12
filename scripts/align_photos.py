#!/usr/bin/env python3
"""Estimate the panorama yaw of catalogued archive photos.

Coarse pass: SIFT matching against perspective crops of the 1024x512
panorama preview, yaw sweep every 20 degrees.
Refine pass: 5-degree sweep around the coarse winner on the 2560x1280 mid
panorama.

The output is a candidate angle plus inlier/diagnostic data, not a final
historical placement. Low/medium results need a human check.
"""

from __future__ import annotations

import argparse
import datetime
import json
import math
import re
import sys
from pathlib import Path

import cv2
import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "content" / "archive-catalog.json"
ASSIGNMENTS_PATH = ROOT / "content" / "photo-locations.json"
OUTPUT_PATH = ROOT / "content" / "photo-alignments.json"
REPORT_PATH = ROOT / "docs" / "hizalama-sonuclari.md"
PREVIEW_DIR = ROOT / "docs" / "alignment-previews"

SIFT = cv2.SIFT_create(nfeatures=5000)
BF = cv2.BFMatcher(cv2.NORM_L2)
cv2.setNumThreads(4)


def load_locations() -> list[dict]:
    text = (ROOT / "lib" / "tour-data.ts").read_text(encoding="utf-8")
    panoramas = [int(value) for value in re.findall(r"panoramaId:\s*(\d+)", text)]
    names = re.findall(r'name:\s*\{\s*tr:\s*"([^"]+)"', text)
    if len(panoramas) != 44:
        raise RuntimeError(f"Expected 44 locations, parsed {len(panoramas)}")
    return [
        {
            "index": index,
            "name": names[index] if index < len(names) else str(index),
            "panoramaId": panorama_id,
        }
        for index, panorama_id in enumerate(panoramas)
    ]


def read_image(path: Path) -> np.ndarray | None:
    image = cv2.imread(str(path), cv2.IMREAD_COLOR)
    return image


def to_gray(image: np.ndarray) -> np.ndarray:
    return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)


def perspective_crop(
    equirect: np.ndarray,
    yaw_deg: float,
    fov_deg: float,
    out_w: int,
    out_h: int,
) -> np.ndarray:
    height, width = equirect.shape[:2]
    focal = 0.5 * out_w / math.tan(math.radians(fov_deg) / 2)
    xs = (np.arange(out_w) - out_w / 2) / focal
    ys = (np.arange(out_h) - out_h / 2) / focal
    xx, yy = np.meshgrid(xs, ys)
    zz = np.ones_like(xx)
    norm = np.sqrt(xx * xx + yy * yy + zz * zz)
    x, y, z = xx / norm, yy / norm, zz / norm

    lon = np.arctan2(x, z) + math.radians(yaw_deg)
    lat = np.arctan2(-y, np.sqrt(x * x + z * z))
    map_x = ((lon / (2 * math.pi)) % 1.0) * width
    map_y = (0.5 - lat / math.pi) * height
    return cv2.remap(
        equirect,
        map_x.astype(np.float32),
        map_y.astype(np.float32),
        cv2.INTER_LINEAR,
    )


def old_features(gray: np.ndarray):
    keypoints, descriptors = SIFT.detectAndCompute(gray, None)
    return keypoints, descriptors


def crop_match(
    old_keypoints,
    old_descriptors,
    crop_gray: np.ndarray,
    old_shape: tuple[int, int],
    method: int = cv2.RANSAC,
):
    if old_descriptors is None or len(old_keypoints) < 20:
        return None

    crop_keypoints, crop_descriptors = SIFT.detectAndCompute(crop_gray, None)
    if crop_descriptors is None or len(crop_keypoints) < 40:
        return None

    good = []
    for pair in BF.knnMatch(old_descriptors, crop_descriptors, k=2):
        if len(pair) == 2 and pair[0].distance < 0.72 * pair[1].distance:
            good.append(pair[0])

    if len(good) < 10:
        return None

    src = np.float32([old_keypoints[item.queryIdx].pt for item in good]).reshape(-1, 1, 2)
    dst = np.float32([crop_keypoints[item.trainIdx].pt for item in good]).reshape(-1, 1, 2)
    homography, mask = cv2.findHomography(src, dst, method, 3.0)
    if homography is None or mask is None:
        return None

    inlier_mask = mask.ravel().astype(bool)
    inliers = int(inlier_mask.sum())
    if inliers < 12:
        return None

    ratio = inliers / len(good)
    inlier_old_points = src.reshape(-1, 2)[inlier_mask]
    inlier_crop_points = dst.reshape(-1, 2)[inlier_mask]
    old_h, old_w = old_shape
    crop_h, crop_w = crop_gray.shape[:2]

    quadrants = set()
    for x, y in inlier_old_points:
        quadrants.add((0 if x < old_w / 2 else 2) + (0 if y < old_h / 2 else 1))

    old_x_span = float(inlier_old_points[:, 0].max() - inlier_old_points[:, 0].min())
    old_y_span = float(inlier_old_points[:, 1].max() - inlier_old_points[:, 1].min())

    # Reject homographies that only explain a tiny or stretched patch.
    old_corners = np.float32(
        [[0, 0], [old_w - 1, 0], [old_w - 1, old_h - 1], [0, old_h - 1]]
    ).reshape(-1, 1, 2)
    projected = cv2.perspectiveTransform(old_corners, homography).reshape(-1, 2)
    area = abs(cv2.contourArea(projected.astype(np.float32)))
    area_ratio = area / float(crop_w * crop_h)
    edges = [
        float(np.linalg.norm(projected[(index + 1) % 4] - projected[index]))
        for index in range(4)
    ]
    min_edge = min(edges)

    if area_ratio < 0.06 or area_ratio > 4.0:
        return None
    if min_edge < 0.10 * min(crop_w, crop_h):
        return None
    if old_x_span < 0.25 * old_w or old_y_span < 0.25 * old_h:
        return None

    return {
        "inliers": inliers,
        "matches": len(good),
        "ratio": ratio,
        "homography": homography,
        "inlier_points": inlier_crop_points,
        "inlier_old_points": inlier_old_points,
        "quadrants": len(quadrants),
        "old_x_span": old_x_span,
        "old_y_span": old_y_span,
        "area_ratio": area_ratio,
        "min_edge": min_edge,
    }


def crop_yaw_metrics(
    homography: np.ndarray,
    old_shape: tuple[int, int],
    crop_width: int,
    crop_height: int,
    fov_deg: float,
    crop_yaw: float,
):
    old_h, old_w = old_shape
    focal = 0.5 * crop_width / math.tan(math.radians(fov_deg) / 2)

    def to_yaw(point: np.ndarray) -> float:
        value = cv2.perspectiveTransform(
            np.float32([[point]]).reshape(-1, 1, 2), homography
        )[0][0]
        offset = math.degrees(math.atan2(float(value[0]) - crop_width / 2, focal))
        return (crop_yaw + offset) % 360

    center = to_yaw((old_w / 2, old_h / 2))
    corners = [
        (0, 0),
        (old_w - 1, 0),
        (old_w - 1, old_h - 1),
        (0, old_h - 1),
    ]
    yaws = [to_yaw(corner) for corner in corners]
    # Unwrap around the center so the span does not jump at 0/360.
    unwrapped = [center + ((value - center + 180) % 360) - 180 for value in yaws]
    span = max(unwrapped) - min(unwrapped)
    return center, span, unwrapped


def confidence_for(inliers: int, ratio: float, quadrants: int, span: float) -> str:
    if inliers >= 35 and ratio >= 0.45 and quadrants >= 3 and 25 <= span <= 120:
        return "high"
    if inliers >= 15 and ratio >= 0.32 and quadrants >= 2 and 15 <= span <= 160:
        return "medium"
    return "low"


def interval_union(intervals: list[tuple[float, float]]) -> float:
    if not intervals:
        return 0.0
    # Split at 0/360 and merge each side.
    normalized = []
    for start, end in intervals:
        start %= 360
        end %= 360
        if end < start:
            normalized.append((start, 360))
            normalized.append((0, end))
        elif end > start:
            normalized.append((start, end))
    if not normalized:
        return 0.0
    normalized.sort()
    total = 0.0
    current_start, current_end = normalized[0]
    for start, end in normalized[1:]:
        if start <= current_end:
            current_end = max(current_end, end)
        else:
            total += current_end - current_start
            current_start, current_end = start, end
    total += current_end - current_start
    return total


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="*", help="Only these catalog IDs")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    catalog = {entry["id"]: entry for entry in json.loads(CATALOG_PATH.read_text(encoding="utf-8"))}
    assignments = json.loads(ASSIGNMENTS_PATH.read_text(encoding="utf-8"))
    locations = load_locations()
    by_location = {location["index"]: location for location in locations}

    work = [
        (photo_id, assignment)
        for photo_id, assignment in assignments.items()
        if isinstance(assignment, int) and photo_id in catalog
    ]
    if args.only:
        wanted = set(args.only)
        work = [item for item in work if item[0] in wanted]
    work.sort()
    if args.limit:
        work = work[: args.limit]

    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    results: dict[str, dict] = {}
    started = datetime.datetime.now()
    print(f"Processing {len(work)} assigned photos...")

    for position, (photo_id, location_index) in enumerate(work, start=1):
        entry = catalog[photo_id]
        location = by_location.get(location_index)
        if location is None:
            continue

        old_image = read_image(ROOT / "public" / "archive-all" / photo_id / "display.webp")
        preview_image = read_image(
            ROOT / "public" / "panoramas" / "v2" / "preview" / f"{location['panoramaId']}.webp"
        )
        mid_image = read_image(
            ROOT / "public" / "panoramas" / "v2" / "mid" / f"{location['panoramaId']}.webp"
        )
        if old_image is None or preview_image is None or mid_image is None:
            print(f"[{position}/{len(work)}] {photo_id}: image missing")
            continue

        old_h, old_w = old_image.shape[:2]
        scale = min(1.0, 1400 / max(old_h, old_w))
        if scale < 1:
            old_image = cv2.resize(
                old_image, (int(old_w * scale), int(old_h * scale)), interpolation=cv2.INTER_AREA
            )
        old_gray = to_gray(old_image)
        old_keypoints, old_descriptors = old_features(old_gray)
        if old_descriptors is None:
            print(f"[{position}/{len(work)}] {photo_id}: no old features")
            continue

        best = None
        preview_gray = to_gray(preview_image)
        for yaw in range(0, 360, 20):
            crop = perspective_crop(preview_gray, yaw, 100, 800, 600)
            match = crop_match(old_keypoints, old_descriptors, crop, old_gray.shape)
            if match is None:
                continue
            score = (match["inliers"], match["ratio"])
            if best is None or score > (best["match"]["inliers"], best["match"]["ratio"]):
                best = {
                    "match": match,
                    "yaw": float(yaw),
                    "crop": crop,
                    "fov": 100.0,
                    "width": 800,
                    "height": 600,
                }

        if best is None:
            results[photo_id] = {
                "location": location_index,
                "locationName": location["name"],
                "panoramaId": location["panoramaId"],
                "confidence": "low",
                "needsManual": True,
                "reason": "no feature match",
            }
            print(f"[{position}/{len(work)}] {photo_id}: no match")
            continue

        # Refine on the mid panorama. 5-degree steps around the coarse winner.
        mid_gray = to_gray(mid_image)
        coarse_yaw = best["yaw"]
        for offset in range(-15, 16, 5):
            yaw = (coarse_yaw + offset) % 360
            crop = perspective_crop(mid_gray, yaw, 90, 1000, 750)
            match = crop_match(old_keypoints, old_descriptors, crop, old_gray.shape)
            if match is None:
                continue
            score = (match["inliers"], match["ratio"])
            if score > (best["match"]["inliers"], best["match"]["ratio"]):
                best = {
                    "match": match,
                    "yaw": yaw,
                    "crop": crop,
                    "fov": 90.0,
                    "width": 1000,
                    "height": 750,
                }

        match = best["match"]
        center, span, corners = crop_yaw_metrics(
            match["homography"],
            old_gray.shape,
            best["width"],
            best["height"],
            best["fov"],
            best["yaw"],
        )
        confidence = confidence_for(match["inliers"], match["ratio"], match["quadrants"], span)

        result = {
            "location": location_index,
            "locationName": location["name"],
            "panoramaId": location["panoramaId"],
            "yaw": round(center, 1),
            "span": round(span, 1),
            "corners": [round(value % 360, 1) for value in corners],
            "inliers": match["inliers"],
            "matches": match["matches"],
            "ratio": round(match["ratio"], 3),
            "quadrants": match["quadrants"],
            "confidence": confidence,
            "needsManual": confidence != "high",
        }
        results[photo_id] = result

        # Save a visual match for human review.
        overlay = cv2.cvtColor(best["crop"], cv2.COLOR_GRAY2BGR)
        warped = cv2.warpPerspective(old_image, match["homography"], (best["width"], best["height"]))
        mask = cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY) > 0
        blended = cv2.addWeighted(overlay, 0.35, warped, 0.65, 0)
        overlay[mask] = blended[mask]
        for x, y in match["inlier_points"]:
            cv2.circle(overlay, (int(x), int(y)), 4, (0, 255, 0), -1)
        cv2.putText(
            overlay,
            f"{photo_id} yaw {center:.0f} span {span:.0f} in {match['inliers']}",
            (12, 28),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.65,
            (0, 255, 0),
            2,
            cv2.LINE_AA,
        )
        cv2.imwrite(str(PREVIEW_DIR / f"{photo_id}.jpg"), overlay, [cv2.IMWRITE_JPEG_QUALITY, 82])

        print(
            f"[{position}/{len(work)}] {photo_id} {location['name']}: "
            f"yaw {center:.1f} span {span:.1f} inliers {match['inliers']} "
            f"ratio {match['ratio']:.2f} {confidence}"
        )

    generated_at = datetime.datetime.now().isoformat(timespec="seconds")
    OUTPUT_PATH.write_text(
        json.dumps(
            {
                "generatedAt": generated_at,
                "method": "SIFT + ratio test + RANSAC homography; preview yaw sweep, mid refine",
                "photos": results,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )

    high = [key for key, value in results.items() if value.get("confidence") == "high"]
    medium = [key for key, value in results.items() if value.get("confidence") == "medium"]
    low = [key for key, value in results.items() if value.get("confidence") == "low"]
    auto_locations = {
        value["location"]
        for value in results.values()
        if value.get("confidence") in {"high", "medium"}
    }
    intervals: dict[int, list[tuple[float, float]]] = {}
    for value in results.values():
        if value.get("confidence") not in {"high", "medium"}:
            continue
        yaw = value["yaw"]
        span = value["span"]
        intervals.setdefault(value["location"], []).append((yaw - span / 2, yaw + span / 2))
    coverage_by_location = {
        location_index: interval_union(values) / 360 for location_index, values in intervals.items()
    }
    mean_angular_coverage = (
        sum(coverage_by_location.values()) / 44 if coverage_by_location else 0.0
    )

    rows = []
    for photo_id in sorted(results, key=lambda key: (results[key]["location"], key)):
        value = results[photo_id]
        rows.append(
            f"| `{photo_id}` | {value['location']} Â· {value['locationName']} | "
            f"{value.get('yaw', 'â€”')} | {value.get('span', 'â€”')} | "
            f"{value.get('inliers', 'â€”')} | {value.get('ratio', 'â€”')} | "
            f"{value.get('confidence', 'â€”')} |"
        )

    REPORT_PATH.write_text(
        "\n".join(
            [
                "# Otomatik Hizalama SonuÃ§larÄ±",
                "",
                f"Ãœretim: {generated_at}",
                f"YÃ¶ntem: SIFT + oran testi + RANSAC homografi; Ã¶nizlemede 20Â° yaw taramasÄ±, orta Ã§Ã¶zÃ¼nÃ¼rlÃ¼kte 5Â° hassaslaÅŸtÄ±rma.",
                "",
                "## Ã–zet",
                "",
                f"- Ä°ÅŸlenen atanmÄ±ÅŸ fotoÄŸraf: **{len(results)}**",
                f"- YÃ¼ksek gÃ¼ven: **{len(high)}**",
                f"- Orta gÃ¼ven: **{len(medium)}**",
                f"- DÃ¼ÅŸÃ¼k gÃ¼ven / manuel kontrol: **{len(low)}**",
                f"- En az bir orta/yÃ¼ksek hizalamaya sahip konum: **{len(auto_locations)} / 44**",
                f"- Konum baÅŸÄ±na ortalama aÃ§Ä±sal kapsama: **{mean_angular_coverage * 100:.1f}%**",
                "",
                "## SonuÃ§lar",
                "",
                "| FotoÄŸraf | Konum | Yaw (Â°) | AÃ§Ä±klÄ±k (Â°) | Inlier | Oran | GÃ¼ven |",
                "|---|---|---:|---:|---:|---:|---|",
                *rows,
                "",
                "## Not",
                "",
                "Bu Ã§Ä±ktÄ± otomatik bir **Ã¶neridir**. Ã–zellikle `low` ve `medium` sonuÃ§lar",
                "panorama yaw'Ä±, Ã¶rtÃ¼ÅŸen dokular ve dÃ¶nem farkÄ± nedeniyle yanlÄ±ÅŸ olabilir.",
                "YÃ¼ksek gÃ¼venli sonuÃ§lar bile bir insan tarafÄ±ndan `docs/alignment-previews/`",
                "gÃ¶rÃ¼ntÃ¼leriyle doÄŸrulanmalÄ±dÄ±r. AÃ§Ä±, panorama gÃ¶rÃ¼ntÃ¼sÃ¼nÃ¼n kendi koordinatÄ±ndadÄ±r",
                "(0â€“360, gÃ¶rÃ¼ntÃ¼ merkezi 0Â°); tur kamerasÄ±nÄ±n dÃ¼nya yaw'Ä± deÄŸildir.",
                "",
                f"GÃ¶rsel Ã¶nizlemeler: `docs/alignment-previews/` ({len(results)} JPEG).",
                "",
            ]
        ),
        encoding="utf-8",
    )

    print(f"\nWrote {OUTPUT_PATH}")
    print(f"Wrote {REPORT_PATH}")
    print(f"High {len(high)}, medium {len(medium)}, low {len(low)}")
    print(f"Auto-covered locations {len(auto_locations)}/44; mean angular coverage {mean_angular_coverage*100:.1f}%")


if __name__ == "__main__":
    main()

