#!/usr/bin/env python3
"""Render the location status/change audit."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "content" / "location-status.json").read_text(encoding="utf-8-sig"))
OUT = ROOT / "docs" / "degisim.md"


def main() -> None:
    rows = DATA["locations"]
    status_counts = Counter(row["status"] for row in rows)
    change_counts = Counter(row["change"] for row in rows)

    lines = [
        "# Durum ve Görünür Değişim",
        "",
        f"Üretim: {DATA['generatedAt']}",
        "",
        "## Özet",
        "",
        f"- Fotoğrafı olan konum: **{len(rows)}**",
        f"- Durum: **{status_counts.get('faal', 0)} faal**, "
        f"{status_counts.get('kullanım dışı', 0)} kullanım dışı, "
        f"{status_counts.get('yıkılmış', 0)} yıkılmış",
        f"- Değişim sınıfı: **{change_counts.get('az', 0)} az**, "
        f"{change_counts.get('orta', 0)} orta, {change_counts.get('yüksek', 0)} yüksek",
        "- Ölçülen tek yüzde: **f090 / Tören Alanı** — manuel bina maskesi, "
        "görünür alan değişimi **%73,1**.",
        "",
        "## Konumlar",
        "",
        "| # | Konum | Foto | Durum | Değişim | Ölçüm |",
        "|---:|---|---:|---|---|---:|",
    ]
    for row in rows:
        pct = f"%{row['changePct']:.1f}" if row["changePct"] is not None else "—"
        lines.append(
            f"| {row['index']} | {row['name']} | {row['photos']} | {row['status']} | "
            f"{row['change']} | {pct} |"
        )

    lines += [
        "",
        "## Yöntem",
        "",
        "- **Durum** panorama ve arşiv fotoğrafının görsel incelemesiyle etiketlendi.",
        "- **Değişim sınıfı** az/orta/yüksek olarak nitelendirildi; yüzde yalnızca f090 için ölçüldü.",
        "- f090 maskesi: eski fotoğrafta bina bölgesi ile bugünkü görünümde bina bölgesi ayrı ayrı",
        "  işaretlendi; normalize edilmiş karede alan oranları ve IoU hesaplandı.",
        "",
        "```text",
        "Eski bina alanı:   %26,4",
        "Bugünkü bina:      %8,2",
        "Kesişim:           %7,3",
        "Birleşim:          %27,2",
        "Değişim (1-IoU):   %73,1",
        "```",
        "",
        "![f090 maske karşılaştırması](figures/f090-mask.jpg)",
        "",
        "Not: f090 tek vaka; diğer konumlar için yüzde ölçülmedi. Bu tablo, ölçülen ve",
        "ölçülmeyeni ayırır; uydurma yüzde içermez.",
        "",
    ]
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
