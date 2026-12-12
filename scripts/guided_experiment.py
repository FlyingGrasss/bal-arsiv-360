#!/usr/bin/env python3
"""Ground-truth guided matching experiment.

Renders the panorama exactly as the tour does (including panoramaRotation and
the mirrored sphere) at the manual yaw/pitch/span recorded in
content/photo-angles.json. The only thing under test is whether a matcher can
recover the correspondence at the correct view.
"""

from __future__ import annotations

import json
import math
import re
import sys
from pathlib import Path

import cv2
import numpy as np
import torch
from kornia.feature import DISK, LightGlue

ROOT = Path(__file__).resolve().parents[1]
ANGLES = json.loads((ROOT / "content" / "photo-angles.json").read_text(encoding="utf-8-sig"))
OUT = ROOT / "content" / "guided-results.json"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def load_locations() -> list[dict]:
    text = (ROOT / "lib" / "tour-data.ts").read_text(encoding="utf-8")
    rows = re.findall(
        r'name:\s*\{\s*tr:\s*"([^"]+)"\s*,\s*en:\s*"[^"]*"\s*\},\s*panoramaId:\s*(\d+)',
        text,
    )
    rotations = [0.0] * len(rows)
    for index, block in enumerate(re.split(r"\n  \{\n    name:", text)[1:]):
        match = re.search(r"panoramaRotation:\s*\[0,\s*Math\.PI\s*\*\s*([\d.]+)", block)
        if index < len(rotations) and match:
            rotations[index] = float(match.group(1)) * math.pi
    return [
        {"index": index, "name": name, "panoramaId": int(pano), "rotation": rotations[index]}
        for index, (name, pano) in enumerate(rows)
    ]


LOCATIONS = load_locations()


def world_view(equirect, yaw, pitch, fov, out_w, out_h, rotation_y=0.0):
    h, w = equirect.shape[:2]
    focal = 0.5 * out_w / math.tan(math.radians(fov) / 2)
    xs = (np.arange(out_w) - out_w / 2) / focal
    ys = -(np.arange(out_h) - out_h / 2) / focal
    xx, yy = np.meshgrid(xs, ys)

    yaw_r, pitch_r = math.radians(yaw), math.radians(pitch)
    center = np.array(
        [math.sin(yaw_r) * math.cos(pitch_r), math.sin(pitch_r), math.cos(yaw_r) * math.cos(pitch_r)]
    )
    right = np.array([math.cos(yaw_r), 0.0, -math.sin(yaw_r)])
    up = np.array(
        [-math.sin(yaw_r) * math.sin(pitch_r), math.cos(pitch_r), -math.cos(yaw_r) * math.sin(pitch_r)]
    )
    dirs = center[:, None, None] + right[:, None, None] * xx[None] + up[:, None, None] * yy[None]
    dirs /= np.linalg.norm(dirs, axis=0, keepdims=True)

    c, s = math.cos(-rotation_y), math.sin(-rotation_y)
    lx = -(c * dirs[0] + s * dirs[2])
    lz = -s * dirs[0] + c * dirs[2]
    ly = dirs[1]

    psi = np.arctan2(lx, lz)
    u = ((psi + math.pi / 2) / (2 * math.pi)) % 1.0
    v = 0.5 - np.arcsin(np.clip(ly, -1, 1)) / math.pi
    return cv2.remap(
        equirect,
        (u * w).astype(np.float32),
        (v * h).astype(np.float32),
        cv2.INTER_AREA,
        borderMode=cv2.BORDER_WRAP,
    )


def load_pair(photo_id: str):
    angle = ANGLES[photo_id]
    location = LOCATIONS[angle["location"]]
    old = cv2.imread(str(ROOT / "public" / "archive-all" / photo_id / "display.webp"))
    pano_path = ROOT / "public" / "panoramas" / "v2" / "high" / f"{location['panoramaId']}.webp"
    if not pano_path.exists():
        pano_path = ROOT / "public" / "panoramas" / "v2" / "mid" / f"{location['panoramaId']}.webp"
    pano = cv2.imread(str(pano_path))
    return old, pano, angle, location


def tensor_rgb(image: np.ndarray) -> torch.Tensor:
    rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    return torch.from_numpy(rgb).float().permute(2, 0, 1)[None].to(DEVICE) / 255.0


def sift_match(old_gray, view_gray):
    detector = cv2.SIFT_create(nfeatures=8000)
    kp0, des0 = detector.detectAndCompute(old_gray, None)
    kp1, des1 = detector.detectAndCompute(view_gray, None)
    if des0 is None or des1 is None or len(kp0) < 20 or len(kp1) < 20:
        return None
    good = [
        pair[0]
        for pair in cv2.BFMatcher(cv2.NORM_L2).knnMatch(des0, des1, k=2)
        if len(pair) == 2 and pair[0].distance < 0.75 * pair[1].distance
    ]
    if len(good) < 10:
        return None
    src = np.float32([kp0[g.queryIdx].pt for g in good]).reshape(-1, 1, 2)
    dst = np.float32([kp1[g.trainIdx].pt for g in good]).reshape(-1, 1, 2)
    H, mask = cv2.findHomography(src, dst, getattr(cv2, "USAC_MAGSAC", cv2.RANSAC), 2.5)
    if H is None or mask is None:
        return None
    return {"matches": len(good), "H": H, "mask": mask.ravel().astype(bool), "src": src, "dst": dst}


_disk = None
_lightglue = None


def disk_lightglue(old_bgr, view_bgr):
    global _disk, _lightglue
    if _disk is None:
        _disk = DISK.from_pretrained("depth", device=DEVICE).eval()
        _lightglue = LightGlue(features="disk").to(DEVICE).eval()

    def features(image):
        h, w = image.shape[:2]
        scale = 1.0
        if max(h, w) > 1024:
            scale = 1024 / max(h, w)
            image = cv2.resize(image, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        pad_h = (16 - image.shape[0] % 16) % 16
        pad_w = (16 - image.shape[1] % 16) % 16
        padded = cv2.copyMakeBorder(image, 0, pad_h, 0, pad_w, cv2.BORDER_REFLECT)
        with torch.no_grad():
            f = _disk(tensor_rgb(padded))[0]
        in_bounds = (f.keypoints[:, 0] < w * scale) & (f.keypoints[:, 1] < h * scale)
        return f, scale, (int(w * scale), int(h * scale)), in_bounds

    f0, s0, size0, keep0 = features(old_bgr)
    f1, s1, size1, keep1 = features(view_bgr)
    data = {
        "image0": {
            "keypoints": (f0.keypoints[keep0] / s0)[None],
            "descriptors": f0.descriptors[keep0][None],
            "image_size": torch.tensor([size0], device=DEVICE),
        },
        "image1": {
            "keypoints": (f1.keypoints[keep1] / s1)[None],
            "descriptors": f1.descriptors[keep1][None],
            "image_size": torch.tensor([size1], device=DEVICE),
        },
    }
    with torch.no_grad():
        out = _lightglue(data)
    matches = out["matches"][0].cpu().numpy() if out["matches"] else np.zeros((0, 2), dtype=np.int64)
    if len(matches) < 10:
        return None
    src = data["image0"]["keypoints"][0].cpu().numpy()[matches[:, 0]].reshape(-1, 1, 2).astype(np.float32)
    dst = data["image1"]["keypoints"][0].cpu().numpy()[matches[:, 1]].reshape(-1, 1, 2).astype(np.float32)
    H, mask = cv2.findHomography(src, dst, cv2.USAC_MAGSAC, 3.0)
    if H is None or mask is None:
        return None
    return {"matches": len(matches), "H": H, "mask": mask.ravel().astype(bool), "src": src, "dst": dst}


def photometric(old_bgr, view_bgr, H):
    h, w = view_bgr.shape[:2]
    warped = cv2.warpPerspective(old_bgr, H, (w, h), flags=cv2.INTER_LINEAR)
    valid = cv2.warpPerspective(np.ones(old_bgr.shape[:2], np.uint8), H, (w, h)) > 0
    view_gray = cv2.cvtColor(view_bgr, cv2.COLOR_BGR2GRAY)
    warp_gray = cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY)
    valid &= view_gray > 0
    overlap = float(valid.sum()) / float(h * w)
    if valid.sum() < 200:
        return {"overlap": round(overlap, 3), "ncc": 0.0}
    a = warp_gray[valid].astype(np.float32)
    b = view_gray[valid].astype(np.float32)
    a -= a.mean()
    b -= b.mean()
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    ncc = float((a * b).sum() / denom) if denom > 0 else 0.0
    return {"overlap": round(overlap, 3), "ncc": round(ncc, 3)}


def evaluate(name: str, result, old_bgr, view_bgr):
    if result is None:
        return {"method": name, "matches": 0, "inliers": 0, "ratio": 0.0, "rmse": 0.0, "overlap": 0.0, "ncc": 0.0}
    mask = result["mask"]
    src = result["src"].reshape(-1, 2)[mask]
    dst = result["dst"].reshape(-1, 2)[mask]
    if len(src) >= 4:
        projected = cv2.perspectiveTransform(src.reshape(-1, 1, 2), result["H"]).reshape(-1, 2)
        rmse = float(np.sqrt(np.mean(np.sum((projected - dst) ** 2, axis=1))))
    else:
        rmse = 0.0
    photo = photometric(old_bgr, view_bgr, result["H"])
    return {
        "method": name,
        "matches": result["matches"],
        "inliers": int(mask.sum()),
        "ratio": round(float(mask.mean()), 3),
        "rmse": round(rmse, 2),
        "overlap": photo["overlap"],
        "ncc": photo["ncc"],
        "H": result["H"].tolist(),
    }


def main():
    rows = []
    for photo_id, angle in ANGLES.items():
        old, pano, angle, location = load_pair(photo_id)
        if old is None or pano is None:
            print(f"{photo_id}: missing image")
            continue
        h, w = old.shape[:2]
        out_w = 1000
        out_h = max(400, int(round(out_w * h / w)))
        view = world_view(
            pano, angle["yaw"], angle["pitch"], angle["span"], out_w, out_h, location["rotation"]
        )
        view_path = ROOT / "docs" / "guided" / f"{photo_id}-gt-view.jpg"
        view_path.parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(view_path), view, [cv2.IMWRITE_JPEG_QUALITY, 88])

        old_gray = cv2.cvtColor(old, cv2.COLOR_BGR2GRAY)
        view_gray = cv2.cvtColor(view, cv2.COLOR_BGR2GRAY)
        row = {
            "photoId": photo_id,
            "location": angle["location"],
            "locationName": location["name"],
            "panoramaId": location["panoramaId"],
            "yaw": angle["yaw"],
            "pitch": angle["pitch"],
            "span": angle["span"],
            "view": str(view_path.relative_to(ROOT)).replace("\\", "/"),
            "methods": {},
        }
        for name, fn in (
            ("sift", lambda: sift_match(old_gray, view_gray)),
            ("disk-lightglue", lambda: disk_lightglue(old, view)),
        ):
            try:
                result = fn()
                row["methods"][name] = evaluate(name, result, old, view)
            except Exception as exc:  # noqa: BLE001
                row["methods"][name] = {"method": name, "error": f"{type(exc).__name__}: {exc}"}
        rows.append(row)
        print(
            f"{photo_id} loc={angle['location']} pano={location['panoramaId']} "
            f"yaw={angle['yaw']} pitch={angle['pitch']} span={angle['span']}"
        )
        for name, value in row["methods"].items():
            print("   ", name, {k: value.get(k) for k in ("matches", "inliers", "ratio", "rmse", "overlap", "ncc", "error")})

    OUT.write_text(
        json.dumps({"generatedAt": "2026-12-12", "pairs": rows}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
