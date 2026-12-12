#!/usr/bin/env python3
"""Build the Turkish findings report HTML (docs/rapor.html)."""

from __future__ import annotations

import base64
import datetime
import html
import json
import math
import re
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "rapor.html"


def read_json(path: str):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def locations() -> list[dict]:
    text = (ROOT / "lib" / "tour-data.ts").read_text(encoding="utf-8")
    panoramas = [int(value) for value in re.findall(r"panoramaId:\s*(\d+)", text)]
    names = re.findall(r'name:\s*\{\s*tr:\s*"([^"]+)"', text)
    return [
        {"index": index, "name": names[index] if index < len(names) else str(index), "panoramaId": pano}
        for index, pano in enumerate(panoramas)
    ]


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
    locs = locations()

    kinds = {}
    for entry in catalog:
        kinds[entry["kind"]] = kinds.get(entry["kind"], 0) + 1
    numeric_assignments = {key: value for key, value in assignments.items() if isinstance(value, int)}
    skipped = sum(1 for value in assignments.values() if value == "skipped")
    unassigned = len(catalog) - len(assignments)
    assigned_locations = sorted(set(numeric_assignments.values()))

    auto_photos = auto.get("photos", {})
    auto_counts = {"high": 0, "medium": 0, "low": 0}
    for value in auto_photos.values():
        confidence = value.get("confidence", "low")
        auto_counts[confidence] = auto_counts.get(confidence, 0) + 1

    method_labels = {
        "sift": "SIFT",
        "sift-clahe": "SIFT + CLAHE",
        "sift-magsac": "SIFT + MAGSAC",
        "orb": "ORB",
    }
    method_summary = []
    for method, label in method_labels.items():
        tested = []
        for pair in benchmark.get("pairs", []):
            value = pair.get("methods", {}).get(method, {})
            if "inliers" in value:
                tested.append(value)
        valid = sum(1 for value in tested if value.get("valid"))
        inliers = sorted(value.get("inliers", 0) for value in tested)
        median = inliers[len(inliers) // 2] if inliers else 0
        method_summary.append(
            {
                "label": label,
                "tested": len(tested),
                "valid": valid,
                "median": median,
            }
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

    method_rows = "".join(
        f"<tr><td>{html.escape(row['label'])}</td><td class=\"num\">{row['tested']}/6</td>"
        f"<td class=\"num\">{row['valid']}</td><td class=\"num\">{row['median']}</td></tr>"
        for row in method_summary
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

    generated = datetime.datetime.now().strftime("%d.%m.%Y")
    document = f"""<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>BAL Arşiv 360 — Bulgular Raporu</title>
<style>
  @page {{ size: A4; margin: 17mm 15mm 18mm 15mm; }}
  * {{ box-sizing: border-box; }}
  body {{ font-family: "Segoe UI", Arial, sans-serif; color: #1b1b1b; font-size: 10.3pt; line-height: 1.5; margin: 0; }}
  h1, h2, h3 {{ font-family: Georgia, "Times New Roman", serif; color: #4a1520; margin: 0 0 6px; }}
  h1 {{ font-size: 24pt; line-height: 1.15; }}
  h2 {{ font-size: 15pt; margin-top: 20px; padding-bottom: 4px; border-bottom: 1px solid #d8ccc9; }}
  h3 {{ font-size: 11.5pt; margin-top: 13px; }}
  p {{ margin: 6px 0; }}
  .muted {{ color: #726b66; }}
  .mono {{ font-family: Consolas, "Courier New", monospace; font-size: .93em; }}
  .cover {{ border-top: 7px solid #4a1520; padding-top: 15px; margin-bottom: 18px; }}
  .eyebrow {{ font-size: 8.5pt; letter-spacing: .16em; text-transform: uppercase; color: #8a5a2b; font-weight: 700; }}
  .subtitle {{ color: #5a514b; font-size: 11pt; margin-top: 4px; }}
  .rule {{ height: 3px; background: #8a5a2b; width: 72px; margin: 12px 0 16px; }}
  .summary {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin: 12px 0 6px; }}
  .stat {{ border: 1px solid #ddd3cc; border-radius: 6px; padding: 8px 9px; background: #faf8f5; }}
  .stat b {{ display: block; font-size: 16pt; color: #4a1520; line-height: 1.15; }}
  .stat span {{ font-size: 8.2pt; color: #6f6660; }}
  .callout {{ border-left: 4px solid #8a5a2b; background: #faf6ef; padding: 8px 11px; margin: 10px 0; }}
  .callout strong {{ color: #4a1520; }}
  table {{ width: 100%; border-collapse: collapse; margin: 7px 0 10px; font-size: 9.2pt; page-break-inside: avoid; }}
  th {{ background: #4a1520; color: #fff; text-align: left; padding: 5px 6px; font-weight: 600; }}
  td {{ border-bottom: 1px solid #e4dcd7; padding: 5px 6px; vertical-align: middle; }}
  .num {{ text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }}
  .thumb {{ width: 44px; height: 44px; object-fit: cover; border-radius: 3px; display: block; }}
  .bar-row {{ display: grid; grid-template-columns: 70px 1fr 32px; gap: 7px; align-items: center; margin: 3px 0; font-size: 9pt; }}
  .bar {{ height: 9px; background: #eee8e2; border-radius: 99px; overflow: hidden; }}
  .bar i {{ display: block; height: 100%; background: #8a5a2b; border-radius: 99px; }}
  .bar-row b {{ text-align: right; color: #4a1520; }}
  ul {{ margin: 5px 0 8px 18px; padding: 0; }}
  li {{ margin: 3px 0; }}
  .two {{ display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }}
  .small {{ font-size: 8.6pt; }}
  .footer-note {{ margin-top: 18px; padding-top: 8px; border-top: 1px solid #d8ccc9; color: #726b66; font-size: 8.3pt; }}
  .avoid {{ page-break-inside: avoid; }}
</style>
</head>
<body>
  <div class="cover">
    <div class="eyebrow">TÜBİTAK 2204 · Ön Bulgular</div>
    <h1>BAL Arşiv 360</h1>
    <div class="subtitle">Tarihî fotoğrafların 360° kampüs turuna yerleştirilmesi:<br>manuel açı, otomatik eşleştirme ve kapsama ölçümü</div>
    <div class="rule"></div>
    <p class="muted">{generated} · 90 fotoğraflık arşiv · 44 tur konumu · Türkçe teknik rapor</p>
  </div>

  <div class="summary">
    <div class="stat"><b>90</b><span>katalog görseli</span></div>
    <div class="stat"><b>33</b><span>konuma atanmış fotoğraf</span></div>
    <div class="stat"><b>17/44</b><span>fotoğrafı olan konum</span></div>
    <div class="stat"><b>0/33</b><span>otomatik doğrulanan hizalama</span></div>
  </div>

  <div class="callout">
    <strong>Kısa sonuç.</strong> SIFT/ORB tabanlı otomatik açı arama bu arşivde güvenilir sonuç vermedi:
    işlenen 33 fotoğrafın tamamı düşük güven veya eşleşmesiz kaldı. Ham inlier sayıları yüksek görünse de
    geometri kontrolleri bu adayların küçük/tekrarlı dokulara oturduğunu gösterdi. Güvenilir yol,
    <strong>/etiketle</strong> içindeki manuel açı kaydıdır; 3 fotoğraf için bu yöntemle açı üretildi.
  </div>

  <h2>1. Veri seti ve kapsam</h2>
  <div class="two">
    <div>
      <h3>Katalog dağılımı</h3>
      {bars}
      <p class="small muted">90 görsel: 57 fotoğraf, 23 sergi paneli, 8 logo, 2 taranmış belge.</p>
    </div>
    <div>
      <h3>Etiketleme durumu</h3>
      <table class="small">
        <tr><th>Durum</th><th class="num">Sayı</th></tr>
        <tr><td>Konuma atanmış</td><td class="num">{len(numeric_assignments)}</td></tr>
        <tr><td>Atlanmış</td><td class="num">{skipped}</td></tr>
        <tr><td>Henüz değil</td><td class="num">{unassigned}</td></tr>
        <tr><td>Fotoğraflı konum</td><td class="num">{len(assigned_locations)}/44</td></tr>
      </table>
    </div>
  </div>
  <p>Gruplar, portreler, logolar, sergi panoları ve tekrarlar ayıklandığında yaklaşık
  <strong>15–25 kullanılabilir sahne çifti</strong> kalıyor. Bu, bir yöntem karşılaştırması ve
  vaka çalışması için yeterli; kampüsün tamamı için istatistiksel genelleme için değil.</p>

  <h2>2. Uygulanan yöntemler</h2>
  <h3>2.1 Manuel açı kaydı (güvenilir yol)</h3>
  <p><strong>/etiketle</strong> ekranında panoramayı fotoğrafın çekildiği yöne çevirip <strong>A</strong>
  tuşu ile dünya koordinatındaki <em>yaw</em>, <em>pitch</em> ve <em>span</em> kaydedilir.
  <strong>[</strong> ve <strong>]</strong> açıklığı 5° değiştirir. Kayıtlar
  <span class="mono">content/photo-angles.json</span> dosyasına yazılır. Bu yöntem, fotoğrafın
  panoramadaki yönünü insan gözüyle belirler; otomatik eşleştirmenin ground truth'u olarak kullanılabilir.</p>

  <h3>2.2 Otomatik SIFT + yaw taraması</h3>
  <p>Her atanmış fotoğraf için panorama önizlemesinde 20° adımlarla yaw taraması, ardından orta
  çözünürlükte ±15°/5° hassaslaştırma yapıldı. SIFT + oran testi + RANSAC homografi sonrası şu
  geometri kontrolleri uygulandı: inlier sayısı, inlier oranı, eski görüntü üzerindeki yayılım,
  dört bölge, homografi alanı, minimum kenar ve yaw açıklığı. Amaç, tekrarlı doku üzerindeki sahte
  eşleşmeleri elemekti.</p>

  <h3>2.3 Karşılaştırma deneyi</h3>
  <p>Altı fotoğraf–panorama çifti üzerinde dört varyant denendi: SIFT, SIFT + CLAHE (kontrast
  eşitleme), SIFT + MAGSAC ve ORB. Her varyant aynı yaw araması ve geometri kontrollerinden geçti.</p>

  <h2>3. Sonuçlar</h2>
  <h3>3.1 Tam otomatik tarama (33 fotoğraf)</h3>
  <table>
    <tr><th>Güven</th><th class="num">Fotoğraf</th><th>Yorum</th></tr>
    <tr><td>Yüksek</td><td class="num">{auto_counts.get("high", 0)}</td><td>Geometri kontrolünü geçen</td></tr>
    <tr><td>Orta</td><td class="num">{auto_counts.get("medium", 0)}</td><td>İnsan doğrulaması gereken</td></tr>
    <tr><td>Düşük / eşleşmesiz</td><td class="num">{auto_counts.get("low", 0)}</td><td>Kullanılamaz aday</td></tr>
  </table>

  <h3>3.2 Yöntem karşılaştırması (6 çift)</h3>
  <table>
    <tr><th>Yöntem</th><th class="num">Denenen</th><th class="num">Geçen</th><th class="num">Medyan ham inlier</th></tr>
    {method_rows}
  </table>
  <p class="small muted">Ham inlier, geometri kontrolünden önceki en iyi adaydır. “Geçen” sütunu,
  alan/yayılım/açıklık kontrollerini geçen aday sayısıdır. ORB bu çiftlerde kullanılabilir eşleşme
  üretmedi; MAGSAC, RANSAC ile aynı sonucu verdi.</p>

  <div class="callout">
    <strong>Neden başarısız?</strong> Eski taramalar ile modern panoramalar arasında dönem, baskı/renk,
    lens, kırpma ve projeksiyon farkı var. SIFT’in bulduğu yüksek inlier sayıları çoğu zaman ağaç,
    koltuk, tuğla veya masa gibi tekrarlı dokuların küçük bir yamaya oturmasından geliyor.
    Geometri kontrolleri bu adayları eliyor; geriye güvenilir açı kalmıyor.
  </div>

  <h3>3.3 Manuel açı örnekleri ve kapsama</h3>
  <table>
    <tr><th></th><th>Fotoğraf</th><th>Konum</th><th class="num">Yaw</th><th class="num">Pitch</th><th class="num">Span</th></tr>
    {manual_html}
  </table>
  <p>Toplam konum kapsaması <strong>{len(assigned_locations)}/44 = {pct(len(assigned_locations) / 44 * 100)}</strong>.
  Açı kaydedilen 3 fotoğrafla ortalama açısal kapsama 44 konum üzerinden
  <strong>{pct(mean_angular)}</strong>; yalnızca açılı konumlar üzerinden
  <strong>{pct(covered_mean)}</strong>. Bu düşük değer, henüz yalnızca üç açının işaretlendiğini
  gösterir; araç hazır, kalan fotoğraflar işaretlendikçe yükselecek.</p>

  <h2>4. Bulgular ve öneri</h2>
  <ul>
    <li><strong>Otomatik açı bulma bu arşivde tek başına kullanılamaz.</strong> SIFT/ORB/CLAHE/MAGSAC
      varyantlarının hiçbiri doğrulanmış sonuç üretmedi. Yüksek ham inlier, doğru eşleşme anlamına gelmiyor.</li>
    <li><strong>Manuel açı kaydı güvenilir.</strong> Panoramayı doğru yöne çevirip <strong>A</strong> ile
      kaydetmek, öğretmenin “açı tespit edilebilir mi?” sorusuna pratik ve doğrulanabilir bir cevap veriyor.</li>
    <li><strong>Kapsama ölçülebilir.</strong> Konum kapsaması 17/44; açısal kapsama için önce açıların
      işaretlenmesi gerekiyor. Aynı yöne bakan fotoğraflar birleşimde tekrar sayılmaz.</li>
    <li><strong>Veri bir vaka çalışması için yeterli.</strong> 15–25 sahne çifti, manuel ground truth ve
      otomatik karşılaştırma ile anlamlı bir teknik bulgu üretir; tam otomatik ürün iddiası için yeterli değil.</li>
    <li><strong>Değişim yüzdesi ayrı bir iştir.</strong> Ham piksel farkı geçerli değil; bina/bitki/gökyüzü
      maskeleri veya manuel işaretleme gerekir. Bina durumu (yıkılmış / kullanım dışı / faal) manuel etiket
      alanıdır ve bu raporda yoktur.</li>
  </ul>

  <h3>Yeniden üretim</h3>
  <p class="small"><span class="mono">pnpm align:photos</span> otomatik deneyi,
  <span class="mono">pnpm coverage:report</span> kapsama raporunu üretir. Açılar
  <strong>/etiketle</strong> ekranında işaretlenir. Ayrıntılı notlar:
  <span class="mono">docs/aci-ve-kapsama.md</span>,
  <span class="mono">docs/hizalama-sonuclari.md</span>,
  <span class="mono">docs/kapsama.md</span>.</p>

  <div class="footer-note">
    Bu bir ön bulgu raporudur; otomatik eşleştirme sonuçları üretim için değil, yöntem karşılaştırması için
    üretilmiştir. Arşiv fotoğraflarının hakları ve yayın izni ayrıca değerlendirilmelidir.
  </div>
</body>
</html>"""

    OUT.write_text(document, encoding="utf-8")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
