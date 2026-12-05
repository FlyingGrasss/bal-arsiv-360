# BAL Arşiv 360

Bornova Anadolu Lisesi arşivi için iki yüzeyli bir uygulama:

- **`/` — 360° kampüs turu.** `balsanalgezi.com` turunun bu depoya taşınmış hâli: 44 konum, kademeli panorama yükleme, ok gezinmesi, TR/EN arayüz. Arşiv fotoğrafları panoramaların içine, ilgili konumda 3B paneller olarak yerleştirilir. Veri: `content/archive-photos.ts`; kullanım: `docs/arsiv-fotograflari.md`.
- **`/lab` — üç modlu arşiv laboratuvarı.** Sergi, Portal 360 ve AI 360 karşılaştırması.
- **`/noktalama` — iç hizalama aracı.** Arşiv fotoğrafının dört köşesini panoramada işaretleyip `stitched` verisini üretir.

Lab modları:

- **Sergi / Exhibit** — the flat photograph, with pan, pinch/wheel zoom, caption, date and credit.
- **Portal 360** — the photograph as a curved window inside a designed 360° atmosphere. The surroundings are thematic, not archival.
- **AI 360** — the photograph projected at its true 60° angle into a 2:1 equirectangular canvas; the unseen area generated with a **free** public SDXL inpainting Space (FLUX.1 Fill is an optional paid upgrade). Turning reveals a full 360° scene. The generated surroundings are visibly labelled as an interpretation.

The interface is Turkish and English. The archive spans the **1950s–1980s**, not only the 1970s–80s.

The “noktalama” / point-matching research note is in `docs/noktalama-yontemi.md`.

## Why AI 360 exists

There are **no equirectangular photographs** in `resimler/`; the archive is flat scans and normal photographs. A flat photo cannot fill a sphere by itself. AI 360 keeps the archive pixels at their correct angle and generates only the area that was never photographed. The source photo is composited back after generation, so the centre is not a generated replacement.

This is not a historical record of the unseen area. The UI says so, and the “AI ile genişletildi” badge is always visible.

## AI 360 is free

AI 360 uses the public **diffusers/stable-diffusion-xl-inpainting** Space on
Hugging Face. There is no paid key and no bill.

Anonymous ZeroGPU calls are capped after a few runs. Create a **free** Hugging
Face account and a read-only token to raise the quota:

1. Open <https://huggingface.co/settings/tokens>.
2. Create a read-only token.
3. Put it in `.env.local`:

```env
HF_TOKEN=hf_...
```

The token is free. It is only used to authenticate the free Space; the Space and
the model remain free. The source photographs are uploaded to Hugging Face for
processing, so the school/archive must permit third-party processing.

A free no-key fallback exists (`python scripts/ai360.py --provider pollinations`);
it uses Pollinations’ Flux/Turbo endpoint and is useful when the SDXL daily quota
runs out. An optional paid `FAL_KEY`/FLUX path exists
(`python scripts/ai360.py --provider fal`) for higher quality, but it is **not
required** and the default path never uses it.

## Run

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` for the tour, `/lab` for the lab and `/noktalama` for
the alignment tool.

## Generate the AI 360 panoramas

Free projection preview (no API key, no cost):

```bash
pnpm ai360:preview
```

This writes the 2:1 projected canvases, masks, and QA previews to `.cache/ai360/`
and `docs/ai360-previews/`. It does not call the API.

Generate the panoramas (free; `HF_TOKEN` in `.env.local` is recommended for quota):

```bash
pnpm ai360:build
# one scene:
python scripts/ai360.py --only ana-bina-girisi --force
# free no-key fallback (tries flux, then turbo):
python scripts/ai360.py --provider pollinations
# optional higher-quality paid path:
python scripts/ai360.py --provider fal
```

Each result is written to:

```text
public/archive/<scene>/ai360.webp         2048×1024 panorama
public/archive/<scene>/ai360-preview.webp  1024×512 preview
```

The generated manifest (`content/scenes.generated.json`) records the prompt,
provider, source HFOV, date, and dimensions. Existing results are skipped unless
`--force` is passed. Raw model output is cached in `.cache/ai360/raw/`, so a
post-processing change does not require another Space call.

## How AI 360 is made

1. Project the rectilinear photo into the centre of a 2:1 equirectangular canvas at 60° horizontal FOV.
2. Build a mask: preserve the projected photo, generate the rest.
3. Send the canvas and mask to the free SDXL inpainting Space (or optional FLUX Fill) with a scene-specific 1970s school prompt.
4. Resize to 2048×1024, composite the original projected pixels back with a feathered mask.
5. Tone-match the generated area to the photograph; blend the left/right wrap seam.
6. Render the result on a Three.js sphere. The initial camera faces the original photo.

The sphere is rotated so the centre of the equirectangular image is the initial
`-Z` view. Drag, pinch/wheel, keyboard and the phone-motion preview all work.

## Content and assets

- `resimler/` — original archive files, 90 images + 1 PDF. Gitignored; not shipped.
- `content/scenes.json` — curated scene list, TR/EN titles, captions, dates, credits.
- `content/scenes.generated.json` — dimensions, WebP derivatives, AI 360 paths.
- `public/archive/<scene>/` — display/preview/thumbnail WebP and `ai360.webp`.
- `scripts/build-images.mjs` — display derivatives with sharp; preserves AI 360 fields.
- `scripts/ai360.py` — projection, masking, FLUX Fill call, compositing, seam blend.
- `docs/ai360-previews/` — projection and final QA sheets; not used by the app.

After changing `content/scenes.json`:

```bash
pnpm assets:build
pnpm ai360:build
```

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
# or:
pnpm check
```

Both routes are statically generated. The tour lazy-loads its React Three Fiber
bundle; the lab lazy-loads Three.js only when Portal 360 or AI 360 is selected.
Archive images intentionally use native `<img>` rather than the Next.js image
optimizer, so the derivatives stay portable.

## Structure

```text
app/(tour)/              tour route, metadata, panorama preload
app/lab/                 lab route
app/noktalama/           four-corner alignment tool
components/tour/         tour shell, stitched archive overlays
components/noktalama/    alignment editor and viewer
components/panorama/     progressive panorama sphere and zoom
components/lab/          header, mode tabs, scene rail, caption, viewers
content/                 scene metadata, generated manifest, archive-photo data
docs/                    archive-photo guide + point-matching research
hooks/                   device orientation and reduced-motion hooks
lib/                     tour/lab data, i18n, Three.js helpers
scripts/                 image pipeline + AI 360 generation
public/archive/          shipped derivatives + AI 360 panoramas
public/panoramas/v2/     four WebP tiers for the 44 tour locations
```

## Important limitations

- AI 360 is a generated interpretation, not archive evidence. Judge the original
  photo in Sergi or Portal 360.
- Dates and places come from file names and archive records. Unverified records
  are marked “tarih bilinmiyor”. A teacher/archivist should review every caption.
- Publication needs institutional permission, image rights, and personal-privacy
  review. Do not publish identifiable students without consent.
- The 2018 photographs of display panels were not used as main scenes.
- The phone-motion preview needs HTTPS (localhost is fine for desktop testing;
  deploy or use an HTTPS tunnel for a real phone).

## Next: v2

The planned **BAL Zaman Penceresi** is a 3-anchor, QR-first phone experience: live
rear camera, compass/gyro orientation, and one historical photo aligned to a
surveyed bearing. It is not a full 360° AR world. See `PLAN.md` for the survey,
fallbacks, privacy and cost rules.

## Credits

- Archive photographs: BAL Arşivi.
- AI 360 generation: public `diffusers/stable-diffusion-xl-inpainting` Space; optional FLUX.1 Fill via fal.ai.
- Prototype scaffold and code: this repository.
