#!/usr/bin/env python3
"""Build the Turkish findings report HTML (docs/rapor.html)."""

from __future__ import annotations

import base64
import datetime
import html
import json
import math
import re
from collections import Counter
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "rapor.html"


def read_json(path: str):
    return json.loads((ROOT / path).read_text(encoding="utf-8-sig"))


def locations() -> list[dict]:
    text = (ROOT / "lib" / "tour-data.ts").read_text(encoding="utf-8")
    rows = re.findall(
        r'name:\s*\{\s*tr:\s*"([^"]+)"\s*,\s*en:\s*"[^"]*"\s*\},\s*panoramaId:\s*(\d+)',
        text,
    )
    return [
        {"index": index, "name": name, "panoramaId": int(panorama)}
        for index, (name, panorama) in enumerate(rows)
    ]


def image_data(path: Path) -> str:
    image = cv2.imread(str(path))
    if image is None:
        return ""
    height, width = image.shape[:2]
    scale = 1400 / max(height, width)
    if scale < 1:
        image = cv2.resize(image, (int(width * scale), int(height * scale)))
    ok, buffer = cv2.imencode(".jpg", image, [cv2.IMWRITE_JPEG_QUALITY, 84])
    return "data:image/jpeg;base64," + base64.b64encode(buffer).decode("ascii")


def thumb_data(photo_id: str) -> str:
    path = ROOT / "public" / "archive-all" / photo_id / "thumb.webp"
    image = cv2.imread(str(path))
    if image is None:
        return ""
    height, width = image.shape[:2]
    scale = 160 / max(height, width)
    if scale < 1:
        image = cv2.resize(image, (int(width * scale), int(height * scale)))
    ok, buffer = cv2.imencode(".jpg", image, [cv2.IMWRITE_JPEG_QUALITY, 82])
    return "data:image/jpeg;base64," + base64.b64encode(buffer).decode("ascii")


def pct(value: float, digits: int = 1) -> str:
    return f"{value:.{digits}f}%".replace(".", ",")


def main() -> None:
    catalog = read_json("content/archive-catalog.json")
    assignments = read_json("content/photo-locations.json")
    angles = read_json("content/photo-angles.json")
    auto = read_json("content/photo-alignments.json")
    benchmark = read_json("content/matcher-benchmark.json")
    deep = read_json("content/deep-results.json")
    surface = read_json("content/surface-anchor.json")
    status = read_json("content/location-status.json")
    locs = locations()

    kinds = {}
    for entry in catalog:
        kinds[entry["kind"]] = kinds.get(entry["kind"], 0) + 1
    numeric_assignments = {key: value for key, value in assignments.items() if isinstance(value, int)}
    skipped = sum(1 for value in assignments.values() if value == "skipped")
    unassigned = len(catalog) - len(assignments)
    assigned_locations = sorted(set(numeric_assignments.values()))
    location_counts = Counter(numeric_assignments.values())

    auto_photos = auto.get("photos", {})
    auto_counts = {"high": 0, "medium": 0, "low": 0}
    for value in auto_photos.values():
        confidence = value.get("confidence", "low")
        auto_counts[confidence] = auto_counts.get(confidence, 0) + 1

    method_labels = {
        "sift": "SIFT + oran testi + RANSAC",
        "sift-clahe": "SIFT + CLAHE",
        "sift-magsac": "SIFT + MAGSAC",
        "orb": "ORB",
    }
    method_rows = []
    for method, label in method_labels.items():
        tested = []
        for pair in benchmark.get("pairs", []):
            value = pair.get("methods", {}).get(method, {})
            if "inliers" in value:
                tested.append(value)
        valid = sum(1 for value in tested if value.get("valid"))
        inliers = sorted(value.get("inliers", 0) for value in tested)
        median = inliers[len(inliers) // 2] if inliers else 0
        method_rows.append({"label": label, "set": "6 çift", "tested": len(tested), "valid": valid, "median": median})

    for key, label in (("loftr", "LoFTR (derin, GPU)"), ("disk", "DISK + LightGlue (derin)")):
        summary = deep["summary"][key]
        method_rows.append(
            {
                "label": label,
                "set": "3 GT çift",
                "tested": summary["tested"],
                "valid": summary["valid"],
                "median": summary["medianInliers"],
            }
        )

    method_html = "".join(
        f"<tr><td>{html.escape(row['label'])}</td><td>{row['set']}</td>"
        f"<td class=\"num\">{row['tested']}</td><td class=\"num\">{row['valid']}</td>"
        f"<td class=\"num\">{row['median']}</td></tr>"
        for row in method_rows
    )

    manual_rows = []
    for photo_id in ("f028", "f020", "f090"):
        angle = angles.get(photo_id)
        entry = next((item for item in catalog if item["id"] == photo_id), None)
        if not angle or not entry:
            continue
        location = locs[angle["location"]]
        manual_rows.append(
            {
                "id": photo_id,
                "title": entry["title"],
                "location": f"{angle['location']} · {location['name']}",
                "yaw": f"{angle['yaw']:.1f}°",
                "pitch": f"{angle['pitch']:.1f}°",
                "span": f"{angle['span']:.1f}°",
                "image": thumb_data(photo_id),
            }
        )

    manual_html = "".join(
        f"""
        <tr>
          <td><img class="thumb" src="{row['image']}" alt="{html.escape(row['title'])}"></td>
          <td><strong>{html.escape(row['title'])}</strong><br><span class="muted">{row['id']}</span></td>
          <td>{html.escape(row['location'])}</td>
          <td class="num">{row['yaw']}</td>
          <td class="num">{row['pitch']}</td>
          <td class="num">{row['span']}</td>
        </tr>
        """
        for row in manual_rows
    )

    angular_total = sum(float(angle.get("span", 0)) for angle in angles.values()) / 360
    mean_angular = angular_total / 44 * 100
    covered_mean = angular_total / len(angles) * 100 if angles else 0

    bars = "".join(
        f'<div class="bar-row"><span>{html.escape(entry["kind"])}</span>'
        f'<div class="bar"><i style="width:{entry["count"] / max(1, len(catalog)) * 100:.1f}%"></i></div>'
        f'<b>{entry["count"]}</b></div>'
        for entry in [
            {"kind": "Fotoğraf", "count": kinds.get("photo", 0)},
            {"kind": "Panel", "count": kinds.get("panel", 0)},
            {"kind": "Logo", "count": kinds.get("logo", 0)},
            {"kind": "Tarama", "count": kinds.get("scan", 0)},
        ]
    )

    location_items = sorted(location_counts.items())
    half = (len(location_items) + 1) // 2
    left = location_items[:half]
    right = location_items[half:] + [None]
    compact_rows = "".join(
        f"<tr><td>{html.escape(locs[a[0]]['name'])}</td><td class=\"num\">{a[1]}</td>"
        f"<td>{html.escape(locs[b[0]]['name']) if b else ''}</td>"
        f"<td class=\"num\">{b[1] if b else ''}</td></tr>"
        for a, b in zip(left, right)
    )

    surface_figures = "".join(
        f"""
        <figure>
          <img src="{image_data(ROOT / row['overlay'])}" alt="{html.escape(row['photoId'])}">
          <figcaption><strong>{row['photoId']}</strong> · {html.escape(row['locationName'])}<br>
          {html.escape(row['note'])}</figcaption>
        </figure>
        """
        for row in surface["samples"]
        if row["photoId"] in ("f028", "f020", "f011")
    )

    surface_rows = "".join(
        f"<tr><td>{row['photoId']}</td><td class=\"num\">{row['seed'][0]}, {row['seed'][1]}</td>"
        f"<td class=\"num\">{row['axes']['horizontal']:.0f}° / {row['axes']['vertical']:.0f}°</td>"
        f"<td class=\"num\">{row['widthRatio']:.2f}</td><td class=\"num\">{row['score']:.3f}</td>"
        f"<td>{html.escape(row['note'])}</td></tr>"
        for row in surface["samples"]
    )

    status_rows = "".join(
        f"<tr><td>{row['index']}</td><td>{html.escape(row['name'])}</td>"
        f"<td class=\"num\">{row['photos']}</td><td>{row['status']}</td><td>{row['change']}</td>"
        f"<td class=\"num\">{'%' + format(row['changePct'], '.1f') if row['changePct'] is not None else '—'}</td></tr>"
        for row in status["locations"]
    )
    status_counts = {}
    change_counts = {}
    for row in status["locations"]:
        status_counts[row["status"]] = status_counts.get(row["status"], 0) + 1
        change_counts[row["change"]] = change_counts.get(row["change"], 0) + 1

    comparison = image_data(ROOT / "docs" / "figures" / "f090-karsilastirma.jpg")
    mask_figure = image_data(ROOT / "docs" / "figures" / "f090-mask.jpg")
    tour_figure = image_data(ROOT / "docs" / "figures" / "tour-konferans.jpg")
    generated = datetime.datetime.now().strftime("%d.%m.%Y")

    document = f"""<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>BAL Arşiv 360 — Bulgular Raporu</title>
<style>
  @page {{ size: A4; margin: 15mm 14mm 17mm 14mm; }}
  * {{ box-sizing: border-box; }}
  body {{ font-family: "Segoe UI", Arial, sans-serif; color: #1b1b1b; font-size: 9.6pt; line-height: 1.42; margin: 0; }}
  h1, h2, h3 {{ font-family: Georgia, "Times New Roman", serif; color: #4a1520; margin: 0 0 5px; }}
  h1 {{ font-size: 23pt; line-height: 1.12; }}
  h2 {{ font-size: 14pt; margin-top: 13px; padding-bottom: 3px; border-bottom: 1px solid #d8ccc9; }}
  h3 {{ font-size: 10.8pt; margin-top: 10px; }}
  p {{ margin: 5px 0; }}
  .muted {{ color: #726b66; }}
  .mono {{ font-family: Consolas, "Courier New", monospace; font-size: .92em; }}
  .cover {{ border-top: 7px solid #4a1520; padding-top: 13px; margin-bottom: 14px; }}
  .eyebrow {{ font-size: 8.2pt; letter-spacing: .16em; text-transform: uppercase; color: #8a5a2b; font-weight: 700; }}
  .subtitle {{ color: #5a514b; font-size: 10.6pt; margin-top: 3px; }}
  .rule {{ height: 3px; background: #8a5a2b; width: 72px; margin: 10px 0 12px; }}
  .summary {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px 0 5px; }}
  .stat {{ border: 1px solid #ddd3cc; border-radius: 6px; padding: 7px 8px; background: #faf8f5; }}
  .stat b {{ display: block; font-size: 15pt; color: #4a1520; line-height: 1.12; }}
  .stat span {{ font-size: 7.9pt; color: #6f6660; }}
  .callout {{ border-left: 4px solid #8a5a2b; background: #faf6ef; padding: 7px 10px; margin: 8px 0; }}
  .callout strong {{ color: #4a1520; }}
  table {{ width: 100%; border-collapse: collapse; margin: 6px 0 8px; font-size: 8.9pt; page-break-inside: avoid; }}
  th {{ background: #4a1520; color: #fff; text-align: left; padding: 4px 5px; font-weight: 600; }}
  td {{ border-bottom: 1px solid #e4dcd7; padding: 4px 5px; vertical-align: middle; }}
  .num {{ text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }}
  .thumb {{ width: 40px; height: 40px; object-fit: cover; border-radius: 3px; display: block; }}
  .bar-row {{ display: grid; grid-template-columns: 66px 1fr 30px; gap: 6px; align-items: center; margin: 2px 0; font-size: 8.8pt; }}
  .bar {{ height: 8px; background: #eee8e2; border-radius: 99px; overflow: hidden; }}
  .bar i {{ display: block; height: 100%; background: #8a5a2b; border-radius: 99px; }}
  .bar-row b {{ text-align: right; color: #4a1520; }}
  ul {{ margin: 4px 0 6px 17px; padding: 0; }}
  li {{ margin: 2px 0; }}
  .two {{ display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }}
  .three {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin: 7px 0 9px; }}
  figure {{ margin: 0; border: 1px solid #e4dcd7; border-radius: 5px; overflow: hidden; background: #faf8f5; }}
  figure img {{ display: block; width: 100%; height: 132px; object-fit: cover; }}
  figcaption {{ padding: 3px 5px; font-size: 7.6pt; color: #5a514b; line-height: 1.3; }}
  .wide {{ margin: 6px 0 9px; }}
  .wide img {{ height: 62mm; width: 100%; object-fit: cover; background: #f2ede8; }}
  .small {{ font-size: 8.3pt; }}
  .tight td {{ padding: 3px 5px; }}
  .footer-note {{ margin-top: 14px; padding-top: 7px; border-top: 1px solid #d8ccc9; color: #726b66; font-size: 8pt; }}
</style>
</head>
<body>
  <div class="cover">
    <div class="eyebrow">TÜBİTAK 2204 · Teknik Ön Rapor</div>
    <h1>BAL Arşiv 360</h1>
    <div class="subtitle">Tarihî fotoğrafların 360° kampüs turuna yerleştirilmesi:<br>yöntem karşılaştırması, kapsama ve görünür değişim</div>
    <div class="rule"></div>
    <p class="muted">{generated} · 90 görsellik arşiv · 44 tur konumu · Türkçe teknik rapor</p>
  </div>

  <div class="summary">
    <div class="stat"><b>90</b><span>katalog görseli</span></div>
    <div class="stat"><b>33</b><span>konuma atanmış fotoğraf</span></div>
    <div class="stat"><b>17/44</b><span>fotoğrafı olan konum</span></div>
    <div class="stat"><b>0/33</b><span>otomatik doğrulanan hizalama</span></div>
  </div>

  <div class="callout">
    <strong>Kısa sonuç.</strong> Otomatik özellik eşleştirme bu arşivde güvenilir açı üretmedi:
    SIFT, ORB, CLAHE, MAGSAC, LoFTR ve DISK+LightGlue ile 33 fotoğrafın tamamı düşük güven verdi.
    Bunun nedeni yalnızca görüntü farkı değil; arşiv fotoğraflarının çoğu sahnenin görünümü değil,
    duvara asılmış bir baskı. Doğru model <strong>yüzey düzlemi homografisidir</strong>; dört köşe
    baseline'ı üç örnekte, tek tıkla yüzey önerisi yedi görselde tur içinde çalıştı.
  </div>

  <h2>1. İki tür yerleştirme problemi</h2>
  <p>Arşivde iki tür görsel var. <strong>Sahne görünümü</strong> fotoğrafları eski binayı, bahçeyi veya
  tören alanını gösterir; bunlar kamera pozuyla eşleştirilebilir. <strong>Duvarda baskı</strong>
  fotoğrafları ise sınıf panosu, portre, logo veya sergi baskısıdır; fotoğrafın içeriği duvarın içeriği
  olmadığı için görünüm eşleştirmesi tanım gereği yanlış problemi çözer.</p>

  <table>
    <tr><th>Tür</th><th>Örnek</th><th>Doğru model</th><th>Bu raporda</th></tr>
    <tr><td>Sahne görünümü</td><td>f090 · Tören Alanı</td><td>Kamera pozu + homografi</td><td>Otomatik 0/33; görünüm artık aynı değil</td></tr>
    <tr><td>Duvarda baskı</td><td>f028 · Örnek Sınıf</td><td>Düzlem homografisi (4 köşe / tek tık)</td><td>7 yerleştirme turda</td></tr>
    <tr><td>Panel / logo / tarama</td><td>23 panel, 8 logo, 2 tarama</td><td>Galeri; 3B yerleştirme yok</td><td>Kapsam dışı</td></tr>
  </table>

  <p><strong>Açı kaydı neden yetmiyor?</strong> <span class="mono">photo-angles.json</span> içindeki
  yaw/pitch/span, baskının yerleştirileceği yüzeyin yönünü verir; fotoğrafın çekildiği kamera pozu
  değildir. f020 için kaydedilen 172° Konferans Salonu'nda seyirci tarafını gösteriyor; sahne 352°'de.
  Bu 180° fark, açının tek başına yerleştirme olmadığını gösteriyor. Dört köşe, bu belirsizliği
  ortadan kaldırır.</p>

  <h2>2. Denenen yöntemler</h2>
  <table>
    <tr><th>Yöntem</th><th>Test seti</th><th class="num">Denenen</th><th class="num">Geçen</th><th class="num">Medyan inlier</th></tr>
    {method_html}
  </table>
  <p class="small muted">“Geçen”, 20+ inlier, %30+ inlier oranı, makul homografi alanı/yayılımı ve
  fotometrik kontrolü birlikte sağlayan aday sayısıdır. LoFTR ve DISK+LightGlue, manuel açının
  gösterdiği görünümde (ground truth) denendi; yine de eşik altında kaldı.</p>

  <ul>
    <li><strong>SIFT / ORB / CLAHE / MAGSAC:</strong> 33 fotoğrafın tamamı düşük güven; ham inlier
      sayıları yüksek olsa da geometri kontrolleri tekrarlı doku adaylarını eledi.</li>
    <li><strong>LoFTR:</strong> Üç ground-truth çiftte en iyi 8 inlier; homografi için yetersiz.</li>
    <li><strong>DISK + LightGlue:</strong> Üç çiftte en iyi 5 inlier; aynı sonuç.</li>
    <li><strong>RoMa:</strong> Windows'ta yerel korelasyon yolu 8 GB VRAM'de taştı; doğrulanmış bir
      sonuç üretmedi. Aynı sınırlama geçerli: duvar baskısında içerik eşleşmez.</li>
    <li><strong>Çizgi / kaçış noktası / düzlem:</strong> Duvarda baskı için doğru yön; henüz
      uygulanmadı. Bir sonraki adım, dört köşeyi otomatik önermek için duvar düzlemi ve çizgi
      kesişimlerini kullanmak.</li>
  </ul>

  <h2>3. Neden otomatik eşleştirme başarısız?</h2>
  <ul>
    <li><strong>Dönem ve baskı farkı:</strong> siyah-beyaz tarama, renk kayması, lens ve kırpma;
      SIFT tanımlayıcıları aynı noktayı farklı vektörlerle temsil ediyor.</li>
    <li><strong>Paralaks:</strong> eski kamera panoramanın merkezinde değil; sahnedeki derinlik
      homografiyi bozuyor.</li>
    <li><strong>Duvar baskısı:</strong> fotoğrafın pikseli duvarın pikseli değil; eşleştirme
      yanlış problemi çözüyor.</li>
    <li><strong>Tekrarlı doku:</strong> ağaç, koltuk, tuğla ve masa yüksek inlier üretiyor; bu
      sayı doğru eşleşme anlamına gelmiyor.</li>
    <li><strong>Açı kaydı kamera pozu değil:</strong> f020'de 180° fark; yaw/pitch/span yüzey
      yönünü tarif ediyor.</li>
  </ul>

  <div class="callout">
    <strong>Ölçüt.</strong> Bu arşivde otomatik bir adayın üretim için kabul edilmesi en az
    <strong>20 inlier</strong>, <strong>%30 inlier oranı</strong> ve görsel/fotometrik doğrulama
    gerektiriyor. Doğru görünümde bile 4–8 inlier kaldı; bu, homografiyi güvenilir kılmıyor.
  </div>

  <figure class="wide">
    <img src="{comparison}" alt="f090 eski bina ve bugünkü görünüm">
    <figcaption><strong>Şekil 1.</strong> f090 · Tören Alanı: eski bina (sol) ve aynı konumdan bugünkü
    görünüm (sağ, yaw 240°). Bina ölçeği, cephe ve çevre dokusu değişmiş; görünür alan değişimi büyük.</figcaption>
  </figure>

  <h2>4. Yüzeye oturtma: dört köşeden tek tıkla öneriye</h2>
  <p><strong>4.1 Dört köşe (baseline).</strong> Fotoğrafın yerleştirileceği yüzeyde dört köşe
  işaretlenir; bu dört nokta fotoğrafın dört köşesine eşlenir. Tek düzlem varsayımıyla perspektif
  dönüşümü hesaplanır. Yöntem güvenilir ama tamamen manueldir: fotoğraf başına dört tıklama ve
  yaklaşık 1–2 dakika gerekir.</p>

  <p><strong>4.2 Tek tıkla yüzey önerisi (prototip).</strong> Yeni yöntem, dört kör tıklamayı bir
  tohum noktasına indiriyor. Kullanıcı baskının geleceği yüzeye bir kez tıklar. Prototip, çevredeki
  çizgi parçalarından (LSD) yerel yatay/düşey eksenleri çıkarır, fotoğrafın en-boy oranında bir
  dörtgen kurar, 0,24–0,58 arası ölçekleri dener ve kenar desteği/alan/oran ile en iyi adayı seçer.
  Kenarları yakındaki paralel çizgilere oturtma adımı hazırdır; bu yedi örnekte güvenli eşleşme
  bulamadığı için devreye girmedi. Sonuç homografi ile yüzeye bindirilir; kullanıcı onaylar veya bir
  köşeyi sürükler. Yedi yerleştirme turun içine alındı: f028, f020, f011, f019, f012, f017, f090.</p>

  <div class="three">{surface_figures}</div>
  <p class="small muted">Şekil 2–4: tek tohum noktasıyla yerleşim. f028 sınıf duvarı, f020 sahne
  arkası, f011 koridor panosu. f019, f012 ve f017 aynı yöntemle eklendi; f090 görünüm olduğu için
  düzlem modeli afiş etkisi veriyor.</p>

  <table class="tight small">
    <tr><th>Foto</th><th class="num">Tohum (x,y)</th><th class="num">Eksen (yat/dik)</th>
    <th class="num">Ölçek</th><th class="num">Skor</th><th>Sonuç</th></tr>
    {surface_rows}
  </table>

  <figure class="wide">
    <img src="{tour_figure}" alt="Tur içinde arşiv fotoğrafları">
    <figcaption><strong>Şekil 5.</strong> Konferans Salonu'nda tur içi görünüm: f020 sahne arkasında,
    f012 ve f017 yan yüzeylerde. Fotoğraflar artık galeriye ek olarak 3B sahnede duruyor.</figcaption>
  </figure>

  <ul>
    <li><strong>Kazanç:</strong> dört köşe yerine bir tıklama; eksenler ve ölçek görüntüden geliyor.</li>
    <li><strong>Sınır:</strong> düz yüzey yoksa veya fotoğraf bir görünümse model yanlış; o durumda
      kamera pozu ya da then/now karşılaştırması gerekir.</li>
    <li><strong>Sonraki adım:</strong> kenar oturtmayı agresifleştirmek ve köşe sürükleme arayüzünü
      eklemek; 15–25 baskıda ölçmek.</li>
  </ul>

  <h2>5. Kapsama, değişim ve durum</h2>
  <div class="two">
    <div>
      <table class="tight small">
        <tr><th>Ölçüm</th><th class="num">Değer</th></tr>
        <tr><td>Katalog</td><td class="num">90</td></tr>
        <tr><td>Konuma atanmış</td><td class="num">{len(numeric_assignments)}</td></tr>
        <tr><td>Atlanmış</td><td class="num">{skipped}</td></tr>
        <tr><td>Henüz değil</td><td class="num">{unassigned}</td></tr>
        <tr><td>Fotoğraflı konum</td><td class="num">{len(assigned_locations)}/44</td></tr>
        <tr><td>Açı kaydedilen</td><td class="num">{len(angles)}</td></tr>
      </table>
    </div>
    <div>
      <h3>Tanımlar</h3>
      <p class="small"><strong>Konum kapsaması:</strong> en az bir fotoğrafı olan konum / 44.</p>
      <p class="small"><strong>Açısal kapsama:</strong> her konumda yaw ± span/2 aralıklarının
      birleşimi / 360; aynı yöne bakan fotoğraflar tekrar sayılmaz.</p>
      <p class="small"><strong>Görünür alan değişimi:</strong> 1 − ortak bina/peyzaj maskesi / eski
      maske. f090 için manuel maske ile ölçüldü; diğerleri sınıflandırma.</p>
      <p class="small"><strong>Durum:</strong> faal / kullanım dışı / yıkılmış; 17 konumun tamamı
      faal, değişim ayrı sınıflandırıldı.</p>
    </div>
  </div>

  <p>Toplam konum kapsaması <strong>{len(assigned_locations)}/44 = {pct(len(assigned_locations) / 44 * 100)}</strong>.
  Üç açıyla ortalama açısal kapsama 44 konum üzerinden <strong>{pct(mean_angular)}</strong>, yalnızca
  açılı konumlar üzerinden <strong>{pct(covered_mean)}</strong>. Bu değerler henüz üç fotoğrafı
  temsil ediyor; 15–25 sahne çifti işaretlendikçe yükselecek.</p>

  <h3>Durum ve değişim</h3>
  <p class="small">17 konumun tamamı <strong>faal</strong>; değişim {change_counts.get('az', 0)} konumda
  az, {change_counts.get('orta', 0)} konumda orta, {change_counts.get('yüksek', 0)} konumda yüksek.
  f090 için manuel maske ile ölçülen görünür bina alanı değişimi <strong>%73,1</strong>.</p>
  <table class="tight small">
    <tr><th class="num">#</th><th>Konum</th><th class="num">Foto</th><th>Durum</th><th>Değişim</th><th class="num">Ölçüm</th></tr>
    {status_rows}
  </table>

  <figure class="wide">
    <img src="{mask_figure}" alt="f090 bina maskesi karşılaştırması">
    <figcaption><strong>Şekil 6.</strong> f090: eski fotoğraf (sol) ve bugünkü görünüm (sağ) üzerinde
    manuel bina maskeleri. Normalize karede bina alanı %26,4 → %8,2; IoU değişimi %73,1.</figcaption>
  </figure>

  <h2>6. Sonuç ve öneri</h2>
  <table>
    <tr><th>Fotoğraf türü</th><th>Yöntem</th><th>Durum</th></tr>
    <tr><td>Sahne görünümü</td><td>SIFT/LoFTR aday + manuel doğrulama</td><td>0/33 otomatik</td></tr>
    <tr><td>Duvarda baskı</td><td>Tek tıkla yüzey önerisi; dört köşe fallback</td><td>7 yerleştirme turda</td></tr>
    <tr><td>Panel / logo / tarama</td><td>Galeri; 3B yerleştirme yok</td><td>Kapsam dışı</td></tr>
  </table>
  <ul>
    <li><strong>Otomatik eşleştirme tek başına ürün için kullanılmamalı.</strong> Aday üretmek için
      kullanılabilir; karar için manuel doğrulama gerekir.</li>
    <li><strong>Ana yöntem yüzeye oturtma olmalı.</strong> Tek tıkla öneri iki baskıda çalıştı; dört
      köşe, yüzey belirsizken fallback olarak kalmalı.</li>
    <li><strong>Değişim ve durum ayrı etiketlenmeli.</strong> Görünür alan değişimi için bina/bitki/
      gökyüzü maskeleri; durum için faal/kullanım dışı/yıkılmış alanı gerekir.</li>
    <li><strong>Zaman çizelgesi:</strong> iş 25–28 Aralık'ta tamamlanmalı; TÜBİTAK başvurusu
      4 Ocak 17:30. Bu rapor ön bulgudur, nihai teslim değildir.</li>
  </ul>

  <h3>Kaynaklar</h3>
  <ol class="small">
    <li>Lowe, D. G. (2004). Distinctive Image Features from Scale-Invariant Keypoints. <em>IJCV</em>.
      <span class="mono">cs.ubc.ca/~lowe/papers/ijcv04.pdf</span></li>
    <li>Rublee, E. vd. (2011). ORB: An Efficient Alternative to SIFT or SURF. <em>ICCV</em>.
      <span class="mono">sites.cc.gatech.edu/classes/AY2024/cs4475_summer/images/ORB_an_efficient_alternative_to_SIFT_or_SURF.pdf</span></li>
    <li>Sun, J. vd. (2021). LoFTR: Detector-Free Local Feature Matching with Transformers. <em>CVPR</em>.
      <span class="mono">arxiv.org/abs/2104.00680</span></li>
    <li>Lindenberger, P. vd. (2023). LightGlue: Local Feature Matching at Light Speed. <em>ICCV</em>.
      <span class="mono">arxiv.org/abs/2306.13643</span></li>
    <li>Liebowitz, D. &amp; Zisserman, A. (1998). Metric Rectification for Perspective Images of Planes.
      <em>CVPR</em>. <span class="mono">robots.ox.ac.uk/~vgg/publications/1998/Liebowitz98/liebowitz98.pdf</span></li>
    <li>FADGI (2023). Technical Guidelines for Digitizing Cultural Heritage Materials.
      <span class="mono">digitizationguidelines.gov/guidelines/digitize-technical.html</span></li>
  </ol>

  <h3>Yeniden üretim</h3>
  <p class="small"><span class="mono">pnpm align:photos</span> otomatik deneyi,
  <span class="mono">pnpm coverage:report</span> kapsama raporunu,
  <span class="mono">pnpm surface:anchor</span> yüzeye oturtma prototipini üretir. Durum:
  <span class="mono">python scripts/status_report.py</span>. Ayrıntılı notlar:
  <span class="mono">docs/aci-ve-kapsama.md</span>,
  <span class="mono">docs/hizalama-sonuclari.md</span>,
  <span class="mono">docs/kapsama.md</span>,
  <span class="mono">docs/yuzeye-oturtma.md</span>,
  <span class="mono">docs/degisim.md</span>,
  <span class="mono">docs/referanslar.md</span>.</p>

  <div class="footer-note">
    Bu bir ön bulgu raporudur; otomatik eşleştirme sonuçları üretim için değil, yöntem karşılaştırması
    için üretilmiştir. Arşiv fotoğraflarının hakları ve yayın izni ayrıca değerlendirilmelidir.
  </div>
</body>
</html>"""

    OUT.write_text(document, encoding="utf-8")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
