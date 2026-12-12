#!/usr/bin/env python3
"""Surface-anchored placement prototype.

Instead of asking for four blind corners, this proposes a quad from one seed
point on the target surface. It estimates the local horizontal/vertical axes
from detected line segments, builds a photo-aspect rectangle, and snaps its
edges to nearby parallel lines. The result is still human-approved, but the
initial placement is algorithmic.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np


def unit(angle_deg: float) -> np.ndarray:
    rad = math.radians(angle_deg)
    return np.array([math.cos(rad), math.sin(rad)], dtype=np.float32)


def line_angle(line: np.ndarray) -> float:
    x1, y1, x2, y2 = line
    angle = math.degrees(math.atan2(y2 - y1, x2 - x1)) % 180
    return angle


def line_length(line: np.ndarray) -> float:
    x1, y1, x2, y2 = line
    return float(math.hypot(x2 - x1, y2 - y1))


def detect_lines(gray: np.ndarray, min_length: float = 25.0) -> np.ndarray:
    detector = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    raw = detector.detect(gray)[0]
    if raw is None:
        return np.zeros((0, 4), dtype=np.float32)
    lines = raw.reshape(-1, 4).astype(np.float32)
    lengths = np.array([line_length(line) for line in lines])
    return lines[lengths >= min_length]


def circular_median(angles: list[float], weights: list[float]) -> float:
    if not angles:
        return 0.0
    radians = np.radians(np.array(angles, dtype=np.float64) * 2)
    weight = np.array(weights, dtype=np.float64)
    x = float((np.cos(radians) * weight).sum())
    y = float((np.sin(radians) * weight).sum())
    return (math.degrees(math.atan2(y, x)) / 2) % 180


def estimate_axes(lines: np.ndarray, seed: tuple[float, float], shape: tuple[int, int]) -> tuple[float, float]:
    height, width = shape
    h_angles: list[float] = []
    h_weights: list[float] = []
    v_angles: list[float] = []
    v_weights: list[float] = []
    for line in lines:
        angle = line_angle(line)
        length = line_length(line)
        mid = np.array([(line[0] + line[2]) / 2, (line[1] + line[3]) / 2])
        distance = float(np.linalg.norm(mid - np.array(seed)))
        weight = length * math.exp(-distance / (0.45 * min(width, height)))
        if angle < 35 or angle > 145:
            h_angles.append(angle)
            h_weights.append(weight)
        elif 55 < angle < 125:
            v_angles.append(angle)
            v_weights.append(weight)
    horizontal = circular_median(h_angles, h_weights) if h_angles else 0.0
    vertical = circular_median(v_angles, v_weights) if v_angles else 90.0
    return horizontal, vertical


def quad_from_seed(
    seed: tuple[float, float],
    aspect: float,
    width: float,
    horizontal: float,
    vertical: float,
    shape: tuple[int, int],
) -> np.ndarray:
    height, image_width = shape
    right = unit(horizontal)
    up = unit(vertical - 180 if vertical >= 0 else vertical)
    half_w = width / 2
    half_h = (width / aspect) / 2
    center = np.array(seed, dtype=np.float32)
    return np.array(
        [
            center - right * half_w + up * half_h,
            center + right * half_w + up * half_h,
            center + right * half_w - up * half_h,
            center - right * half_w - up * half_h,
        ],
        dtype=np.float32,
    )


def line_equation(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    # ax + by + c = 0, normalized.
    normal = np.array([b[1] - a[1], a[0] - b[0]], dtype=np.float64)
    norm = float(np.linalg.norm(normal))
    if norm < 1e-6:
        return np.array([0.0, 0.0, 1.0])
    normal /= norm
    c = -float(normal @ a)
    return np.array([normal[0], normal[1], c])


def intersect(l1: np.ndarray, l2: np.ndarray) -> np.ndarray | None:
    cross = l1[0] * l2[1] - l1[1] * l2[0]
    if abs(cross) < 1e-6:
        return None
    x = (l1[1] * l2[2] - l1[2] * l2[1]) / cross
    y = (l1[2] * l2[0] - l1[0] * l2[2]) / cross
    return np.array([x, y], dtype=np.float32)


def snap_quad(quad: np.ndarray, lines: np.ndarray, shape: tuple[int, int]) -> tuple[np.ndarray, int]:
    height, width = shape
    equations = []
    snapped = 0
    for index in range(4):
        a = quad[index]
        b = quad[(index + 1) % 4]
        edge = line_equation(a, b)
        edge_length = float(np.linalg.norm(b - a))
        edge_angle = line_angle(np.array([a[0], a[1], b[0], b[1]]))
        best = None
        for line in lines:
            angle = line_angle(line)
            diff = min(abs(angle - edge_angle), 180 - abs(angle - edge_angle))
            if diff > 12:
                continue
            mid = np.array([(line[0] + line[2]) / 2, (line[1] + line[3]) / 2])
            candidate = line_equation(np.array(line[:2]), np.array(line[2:]))
            distance = abs(float(candidate @ np.array([mid[0], mid[1], 1.0])))
            if distance > 0.18 * edge_length:
                continue
            score = distance + edge_length * 0.02 * diff
            if best is None or score < best[0]:
                best = (score, candidate)
        if best is not None:
            equations.append(best[1])
            snapped += 1
        else:
            equations.append(edge)
    corners = []
    for index in range(4):
        point = intersect(equations[index], equations[(index + 1) % 4])
        if point is None:
            return quad, 0
        corners.append(point)
    result = np.array(corners, dtype=np.float32)
    if cv2.contourArea(result) < 0.02 * width * height:
        return quad, 0
    return result, snapped


def edge_support(quad: np.ndarray, edges: np.ndarray) -> float:
    height, width = edges.shape
    mask = np.zeros((height, width), np.uint8)
    cv2.polylines(mask, [quad.astype(np.int32)], True, 255, 3)
    return float((edges > 0)[mask > 0].mean()) if (mask > 0).any() else 0.0


def quad_aspect(quad: np.ndarray) -> float:
    top = float(np.linalg.norm(quad[1] - quad[0]))
    bottom = float(np.linalg.norm(quad[2] - quad[3]))
    left = float(np.linalg.norm(quad[3] - quad[0]))
    right = float(np.linalg.norm(quad[2] - quad[1]))
    return ((top + bottom) / 2) / max(1e-3, (left + right) / 2)


def score_quad(quad: np.ndarray, seed: tuple[float, float], aspect: float, edges: np.ndarray) -> float:
    height, width = edges.shape
    area = abs(cv2.contourArea(quad)) / (width * height)
    if area < 0.02 or area > 0.55:
        return -1.0
    if not cv2.pointPolygonTest(quad.reshape(-1, 1, 2), seed, False) >= 0:
        return -1.0
    if quad.min() < -8 or quad[:, 0].max() > width + 8 or quad[:, 1].max() > height + 8:
        return -1.0
    measured = quad_aspect(quad)
    aspect_error = abs(math.log(max(0.1, measured) / aspect))
    support = edge_support(quad, edges)
    return 2.2 * support + 1.2 * min(area, 0.35) - 1.4 * aspect_error


def place(photo: np.ndarray, view: np.ndarray, seed: tuple[float, float], width_ratio: float = 0.42):
    gray = cv2.cvtColor(view, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 50, 130)
    lines = detect_lines(gray)
    horizontal, vertical = estimate_axes(lines, seed, gray.shape)
    aspect = photo.shape[1] / photo.shape[0]
    width = width_ratio * min(view.shape[0], view.shape[1])
    base = quad_from_seed(seed, aspect, width, horizontal, vertical, gray.shape)
    snapped, count = snap_quad(base, lines, gray.shape)

    candidates = []
    for label, quad, snapped_count in (("seed", base, 0), ("snapped", snapped, count)):
        candidates.append((score_quad(quad, seed, aspect, edges), label, quad, snapped_count))
    candidates.sort(key=lambda item: item[0], reverse=True)
    best = candidates[0]
    return {
        "quad": best[2].tolist(),
        "score": round(float(best[0]), 4),
        "kind": best[1],
        "snappedEdges": best[3],
        "axes": {"horizontal": round(horizontal, 1), "vertical": round(vertical, 1)},
        "lines": int(len(lines)),
        "candidates": [
            {"score": round(float(score), 4), "kind": label, "quad": quad.tolist(), "snappedEdges": count}
            for score, label, quad, count in candidates
        ],
    }, best[2]


def warp(photo: np.ndarray, quad: np.ndarray, view: np.ndarray, alpha: float = 0.92):
    width, height = view.shape[1], view.shape[0]
    target = np.array(
        [[0, 0], [photo.shape[1] - 1, 0], [photo.shape[1] - 1, photo.shape[0] - 1], [0, photo.shape[0] - 1]],
        dtype=np.float32,
    )
    matrix = cv2.getPerspectiveTransform(target, quad.astype(np.float32))
    warped = cv2.warpPerspective(photo, matrix, (width, height), flags=cv2.INTER_LINEAR)
    mask = cv2.warpPerspective(np.ones(photo.shape[:2], np.uint8) * 255, matrix, (width, height))
    result = view.copy()
    result[mask > 0] = (alpha * warped[mask > 0] + (1 - alpha) * view[mask > 0]).astype(np.uint8)
    cv2.polylines(result, [quad.astype(np.int32)], True, (224, 173, 114), 2, cv2.LINE_AA)
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--photo", required=True)
    parser.add_argument("--view", required=True)
    parser.add_argument("--seed", required=True, help="x,y in view pixels")
    parser.add_argument("--out", required=True)
    parser.add_argument("--width-ratio", type=float, default=None)
    args = parser.parse_args()

    photo = cv2.imread(args.photo)
    view = cv2.imread(args.view)
    if photo is None or view is None:
        raise SystemExit("photo or view not found")
    x, y = (float(value) for value in args.seed.split(","))
    ratios = [args.width_ratio] if args.width_ratio else [0.24, 0.30, 0.36, 0.42, 0.50, 0.58]
    attempts = []
    for ratio in ratios:
        candidate_result, candidate_quad = place(photo, view, (x, y), ratio)
        candidate_result["widthRatio"] = ratio
        attempts.append((candidate_result["score"], candidate_result, candidate_quad))
    attempts.sort(key=lambda item: item[0], reverse=True)
    _, result, quad = attempts[0]
    result["attempts"] = [{"widthRatio": item[1]["widthRatio"], "score": item[0]} for item in attempts]
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out / "overlay.jpg"), warp(photo, quad, view), [cv2.IMWRITE_JPEG_QUALITY, 88])
    candidates = view.copy()
    for index, item in enumerate(result["candidates"]):
        color = (60, 220, 120) if index == 0 else (120, 120, 220)
        cv2.polylines(candidates, [np.array(item["quad"], dtype=np.int32)], True, color, 2)
        cv2.putText(candidates, f"{index + 1}:{item['kind']}", tuple(np.array(item["quad"][0], dtype=int)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1, cv2.LINE_AA)
    cv2.imwrite(str(out / "candidates.jpg"), candidates, [cv2.IMWRITE_JPEG_QUALITY, 88])
    (out / "result.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: result[key] for key in ("score", "kind", "snappedEdges", "axes", "lines")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
