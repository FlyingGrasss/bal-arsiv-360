# BAL Heritage Project — Plan

Status: **v1 comparison prototype implemented** (25 October 2026). v2 remains planned.

Sources inspected:

- `C:\Desktop\web-framework\GUIDE.md`, `docs/design-system.md`, project conventions
- `C:\Desktop\old_projects\balsanalgezi` (Next 15.3.6, React 19, Three.js/R3F, 44 modern 360° panoramas)
- `C:\Desktop\zeynep\resimler` (91 files: 90 images + 1 PDF, 271.5 MB)
- Contact sheets and an image-by-image review in `C:\Users\Tuxman\AppData\Local\Temp\opencode\contact\sheet1..5.jpg`

## Update — 25 October 2026

The user chose:

- **v1:** build all three presentations and compare them — flat exhibit, Portal 360, and a generated AI 360. The AI mode is the priority.
- **v2:** the 3-anchor “time window” MVP.
- **No “Bugün” layer** using the old project's modern panoramas.
- **TR + EN**, with the honest era label **1950s–1980s**.

Feedback after the first build:

- Portal 360 was accepted.
- The depth-based “AI 2.5D” was rejected: it adds parallax but does not generate the missing 360° content.
- The requested AI mode is a **generated equirectangular panorama** that feels like a real 360° image.

Implemented in this iteration:

- **AI 360 replaces AI 2.5D** in the mode tabs. The depth viewer, depth maps, and depth controls were removed.
- Each archive photo is projected at its true 60° horizontal angle into a **2:1 equirectangular canvas**. The remaining area is masked.
- The masked area is filled with a **free AI inpainting model**: the public SDXL Space, with a free no-key Pollinations Flux/Turbo fallback where needed. No payment is required.
- The original projected pixels are composited back over the result, tone-matched, given a consistent archival sepia grade, and the wrap seam is blended.
- The viewer renders the generated 2:1 panorama on a sphere. The initial view is the original photograph; turning reveals the generated surroundings.
- The UI labels the result **“AI ile genişletildi”** and states that the surroundings are an interpretation, not a historical record.
- The generation script is `scripts/ai360.py`; all 10 projection previews and all 10 AI 360 panoramas are present.
- **All 10 AI 360 assets are generated for free.** The public SDXL Space has a small daily quota; a free Hugging Face token raises it. Pollinations is a free no-key fallback. An optional paid FLUX path exists but was not used.
- `pnpm typecheck`, `pnpm lint`, and `pnpm build` pass; the page is static; all 10 AI 360 assets return HTTP 200.

This is a deliberate change from “never generate” to “generate, but label it”. The archive photo remains the only historical evidence; everything outside its projected angle is explicitly synthetic.

---

## 1. The constraint that changes version 1

**There are no 360° photographs in the archive.** Every usable image is a flat scan or a normal camera photo.

| Check | Result |
| --- | --- |
| Equirectangular 2:1 panoramas | **0** |
| Image shapes | Mostly 3:2, 4:3, 3:4, 1:1, and portrait crops |
| Historical scenes | ~35 unique images, spanning **1950s–1980s** (not only 1970s–80s) |
| Logos / emblems | ~15 |
| 2018 photos of display panels | ~23, often sideways or upside-down, photo-of-photo quality |
| Duplicates / derivatives | e.g. 22/64 (aerial), 07/15 (BAL logo), 31/32 (Balmed logo) |
| GPS metadata | Only one 2018 group photo. Historical scans have none. |
| Modern 360° panoramas | 44 in the old project (6080×3040); `13.webp` is missing |

A sphere viewer needs a complete 2:1 image, because the user can turn through the full horizon. A 3:2 scan only covers roughly the angle the photographer saw. Stretching it around a sphere distorts faces and buildings; putting it on a small sphere sector leaves most of the view empty.

**Conclusion:** an *archival* 360° tour cannot be made from these scans. A **generated** 360° panorama can be: project each photo at its true angle into a 2:1 canvas, generate the unseen area, keep the archive pixels as the only historical evidence, and label the rest as synthetic. That is the AI 360 mode implemented here.

---

## 2. Version 1 — three-mode comparison

### Implemented direction

Per the user's decision, v1 is a comparison laboratory rather than a single chosen metaphor. It keeps the archive exhibition as the baseline but lets the same photograph be judged as:

1. **Sergi / Exhibit** — flat photograph, pan/zoom, caption. The most readable and most honest.
2. **Portal 360** — the photograph as a curved window inside a designed 360° atmosphere. The surroundings are explicitly thematic, never presented as archive.
3. **AI 360** — the photograph projected into a 2:1 equirectangular canvas; the unseen area generated with a free AI inpainting model. The original pixels are composited back, tone-matched, graded and the seam blended. The generated surroundings are labelled as an interpretation, not a historical record.

The comparison shell, scene rail, captions, language switch, and method dialog are shared. The user can judge which presentation carries the school's memory best before v2 investment.

### Baseline concept (still the anchor for the final site)

A curated digital exhibition of the school’s memory, 1950s–1980s. The visitor moves through chapters, not through a reconstructed 3D campus. Each photograph is treated as an exhibit: large, readable, zoomable, captioned, credited, and placed on a schematic campus map.

This remains the truthful baseline because it is fast on phones, accessible, and makes the strongest use of the material that actually exists.

### Experience

1. **Intro** — title, one-sentence explanation, era note (“1950’lerden 1980’lere”), “Sergiye Başla”, language switch, credits. Short; not a 24 KB accordion.
2. **Chapter stage** — full-screen photograph on a near-black stage. The photo can fill the screen (`cover`) or be seen whole (`contain`). Drag to pan when zoomed; pinch/wheel to zoom; double-tap to zoom.
3. **Caption sheet** — year (or “tarih bilinmiyor”), title, 1–3 sentence description, place, source/credit, “Haritada göster”, optional “Bugün” button.
4. **Annotations** — a few small hotspots anchored at normalized coordinates on the photo. Clicking opens a short note. This preserves the old project’s hotspot idea without pretending the photo is 3D.
5. **Chapter rail / filmstrip** — thumbnails and previous/next. Keyboard arrows work. On mobile it becomes a bottom sheet.
6. **Schematic map** — the historical aerial photo as the base, with numbered pins. Explicitly labelled “Şematik konum”; not a survey-grade map.
7. **Archive index** — a filterable grid of all published photos (decade, chapter, tag), useful for browsing, sharing, and search engines.
8. **“Bugün” panel** — optional: open a modern 360° panorama for a paired location in a modal. Label it “Bugünkü kampüs” and credit the BAL360 team. It is a separate view, not an overlay on the historical photo.

### Proposed chapters

| Chapter | Content examples |
| --- | --- |
| **Kampüs** | Aerial views, gate, tree-lined road, palm trees, water tower, grove |
| **Okul Günleri** | Classroom desks, dormitory, cafeteria queue, dining hall, daily life |
| **Spor** | Volleyball 1983–84, athletics, swimming 1954, sports fields, trophy case |
| **Sanat** | 1970s music group, theatre club 1960s, folk dance, Milliyet awards |
| **İnsanlar** | Teachers in the 1970s, graduating classes, BBC 1960 graduates, portraits |
| **Arma ve Kimlik** | Logos and the name timeline: İzmir Koleji (1955) → İzmir Anadolu Lisesi (1975) → Bornova Anadolu Lisesi (1976–77) |
| **Bugün** (optional) | 5 selected modern 360° panoramas, clearly separated from the archive |

The collection is not strictly 1970s–80s. The honest label is **“1950’lerden 1980’lere”**. If the brief requires only 1970–80, the earlier images can be excluded, but that would remove some of the strongest material (1954 swimming, 1960s theatre, 1960 graduates).

### Why not the alternatives

| Alternative | Verdict |
| --- | --- |
| Flat photo wrapped onto a sphere sector with black/blurred surroundings | Rejected as the primary experience. Users immediately try to turn around and find missing content. It makes the limitation feel like a bug. |
| AI-generated 360 without disclosure | Rejected. It fabricates buildings, people, and periods. |
| AI 360 with source composited back and a visible “AI-extended” label | **Accepted for comparison.** The archive pixels stay intact; the generated surroundings are explicitly an interpretation, never archive evidence. |
| Copying the old 360 viewer and swapping textures | Rejected. The viewer is technically tied to equirectangular images; the archive is not. |

### What v1 will not do

- No unlabelled AI 360, no colourisation, no face “enhancement”. The AI 360 mode keeps the projected archive pixels, composites them back, and labels the generated surroundings as an interpretation.
- No invented dates, names, or locations. Filenames are claims, not facts.
- No publication of identifiable students without consent.
- No 271 MB of originals shipped to the browser.

---

## 3. Version 2 — “BAL Zaman Penceresi”

### What “geospatial photo mapping” actually means

The term usually means attaching photographs to locations on a map. What you are describing is closer to **orientation-aware, georeferenced historical photo overlay**: the phone knows where it is and which way it faces, and a historical photograph is drawn in the correct direction so it appears to sit on the real building.

For that to work, each historical photo needs a **camera pose**:

1. **Position** — where the photographer stood (latitude, longitude, height).
2. **Bearing** — which way the camera pointed.
3. **Pitch / roll** — tilt and horizon.
4. **Field of view** — how wide the lens was.

The archive gives us content, not poses. Historical scans have no GPS. Every anchor pose has to be surveyed manually on site. That is a content task, not a coding task.

### How the effect works

```
rear camera feed (today)          ← full-screen video
+ transparent 3D canvas
  + historical photo on a plane  ← fixed at the surveyed bearing
  + date badge, frame, credit
= a “window into 1976” that stays on the building as you turn
```

Step by step:

1. **Survey once.** Stand at the historical viewpoint. Record the coordinates, the compass bearing to the centre of the photo, an approximate horizontal field of view, and the subject distance. Put a QR code at that spot.
2. **Identify the spot.** The visitor scans the QR. The app loads the anchor data; GPS is optional and only a convenience.
3. **Read the phone.** The rear camera provides the live background. The gyroscope and compass provide orientation. On iOS, motion permission must be requested from a tap; camera permission is a second step.
4. **Render the photo in world space.** The photo is a textured plane at the surveyed bearing, with its width derived from the estimated field of view. As the phone turns, the camera turns, so the plane stays glued to the building.
5. **Calibrate.** Compass drift and unknown camera FOV mean the first alignment will be slightly off. “Hizala” lets the visitor drag the photo horizontally/vertically and pinch to scale; the offset is stored locally. This takes under a minute.
6. **Fallback.** If camera, motion, compass, or WebGL fails, the visitor gets the historical photo as a normal full-screen image with the caption. Never a dead end.

### What it can and cannot show

| It can | It cannot |
| --- | --- |
| A correctly aligned historical photo where the photographer stood | The 1970s behind you, or outside the original frame |
| Live “today” around the edges of the photo | Occlusion behind real objects, or parallax as you walk |
| 3–5 carefully surveyed outdoor viewpoints | A campus-wide walkable AR world |
| A convincing “time window” on a modern phone | A full 360° 1970s environment |

A 4:3 photo at 60° horizontal field of view fills about **60° × 47°** — roughly one-sixth of the horizon. That is enough for a window, not for a world. Outside the window, the visitor sees the present. This is the honest magic: the past appears exactly where it was photographed.

### What a full 360° AR would require

- A **historical equirectangular 360° capture** at each anchor. None exist.
- 6DoF tracking (position and orientation), camera intrinsics, depth, and occlusion.
- A platform AR runtime: ARKit/ARCore, native apps, or a paid WebAR SDK.
- As of 2026, iOS Safari still does not support WebXR AR. A web-only full 360 AR is not a realistic school project.

If the school later commissions 360° captures of today’s campus, the same engine can show the present in full 360 and keep the historical photos as aligned windows. That is a strong future upgrade, but it does not invent the 1970s.

### MVP scope

**3 outdoor anchors**, one historical photo each:

| Candidate | Possible photo | Why |
| --- | --- | --- |
| Giriş / gate | Gate and tree-lined entrance scans | Clear facade, safe standing point |
| Ana Bina önü / tören alanı | Building exterior / ceremony area scans | Strong architectural match |
| Koru / gazebo or water tower | Grove, gazebo, water-tower view | Distinctive landmark |

These are candidates only. The exact standpoints, bearings, and safety need a site survey. Do not print QR posters before the survey and domain are frozen.

**MVP features:**

- QR-first anchor pages, static and shareable.
- Rear camera + compass/gyro + one aligned photo plane.
- Manual calibration, saved locally.
- “Karşılaştır” (50% opacity), “Sabit fotoğraf” fallback.
- Edge arrow when the photo is off-screen.
- TR/EN interface.
- No recording, no upload, no geolocation requirement.
- Static fallback for every failure state.

**Not in MVP:** full 360 AR, SLAM, occlusion, indoor anchors, continuous navigation, multi-photo blending, native apps, face recognition, analytics with coordinates.

### Browser reality

| Issue | Design response |
| --- | --- |
| iOS 13+ motion permission | Ask from a tap; never on page load; explain denial recovery |
| `webkitCompassHeading` vs Android `alpha` | Normalise both; detect absolute vs relative; test on real devices |
| HTTPS required | Camera, motion, and geolocation only work in a secure context |
| Magnetometer drift near buildings/metal | Figure-8 hint, accuracy warning, manual yaw offset |
| Camera FOV is not exposed | Default ~65°; calibration slider; choose distant facades |
| In-app browsers (Instagram/WhatsApp) | Detect and offer “Safari/Chrome’da aç” + static photo |
| Desktop | Static photo + QR code to continue on a phone |
| WebGL loss / camera busy | Static fallback and a resume button |
| Landscape/portrait | Recompute FOV and controls; do not lock orientation |

### Privacy

Camera frames are processed on the device and never recorded or uploaded. Geolocation is optional and never stored. Calibration offsets stay in `localStorage`. No analytics event may contain coordinates, device IDs, or free text. The page includes a short KVKK notice: camera on-device, geolocation optional, school as data controller.

---

## 4. Architecture

One repository, one Next.js app, two experiences. No database, no authentication, no runtime API.

```
app/[locale]/
  page.tsx                     home / exhibition entry
  arsiv/page.tsx               archive index
  arsiv/[chapter]/page.tsx     chapter
  arsiv/[chapter]/[photo]/page.tsx
  bugun/page.tsx               v2 anchor index
  bugun/[anchor]/page.tsx      v2 experience + static fallback
  hakkinda/page.tsx            method, credits, rights, privacy

components/
  site/                        header, footer, locale switch, dialogs
  archive/                     stage, viewer, caption, filmstrip, map, today panel
  ar/                          camera stage, photo plane, calibration, HUD, fallbacks
  today/                       small modern-360 viewer

lib/
  content/                     zod schemas, loaders, navigation
  archive/                     projection/annotation helpers
  ar/                          orientation, projection, permissions, capabilities, storage
  today/                       panorama setup

content/
  archive.json                 human-authored curation and captions
  archive.generated.json       dimensions, hashes, derivatives
  anchors.json                 surveyed v2 anchors
  today.json                   selected modern panoramas
  site.json                    titles, credits, feature flags

scripts/
  inventory-archive.ts         hash, dimensions, EXIF, dHash, contact sheets
  build-images.ts              rotate, crop, resize, WebP, blur placeholders
  validate-content.ts          cross-field checks
  build-panoramas.ts           resize/compress selected modern 360s
  make-qr.ts                   printable QR assets

public/
  archive/{id}/...             hashed derivatives only
  today/...                    selected 360s + posters
  qr/...                       printable codes
```

**Stack:** Next 16.3.x (foundation current), React 19.2.x, TypeScript strict, Tailwind 4.3.x, pnpm 10.12.x, Three.js 0.177.x (lazy, v2 and optional today), sharp 0.34.x (build-time), zod, Vitest, tsx, lucide-react.

Do not copy the old project’s `ignoreBuildErrors`, `ignoreDuringBuilds`, `any`, global `locations` array, duplicated translation blobs, or `VirtualTour.tsx` monolith. Reuse its *panoramas and interaction ideas*, not its technical debt.

### Rendering and caching

- v1 pages are Server Components; only the viewer, map, and modals are Client Components.
- v2 page shell is static; the AR experience is a client-only dynamic import.
- `generateStaticParams` for every locale/chapter/photo/anchor; `dynamicParams = false`; unknown slugs 404.
- Hashed derivatives are immutable; HTML is rebuilt on content change.
- No ISR, no Redis, no database, no service worker in the MVP.
- `Permissions-Policy` explicitly allows camera only on the v2 route; no microphone.

### Content model

A `Photo` record carries: stable slug, source filename, SHA-256, manual rotation/crop, TR/EN title and caption, date label + start/end year + certainty + source, chapter/order, tags, place + schematic map coordinates, rights/credit, quality note, annotations, derivatives, `include`, `status`.

An `Anchor` record carries: stable slug, photo ID, surveyed `{ lat, lng, accuracyM, source }`, `bearingDeg` + `bearingReference` (`true`/`magnetic`) + `bearingSource`, `hfovDeg` + `hfovSource`, `pitchDeg`, `rollDeg`, `subjectDistanceM`, optional modern panorama ID, safety note, `status` (`experimental`/`published`).

Build-time validation rejects: missing photos, duplicate IDs, out-of-range bearings/FOV/pitch, published anchors without rights, missing TR/EN fields if EN is promised, and QR URLs that do not use the production HTTPS origin.

### Image pipeline

1. Inventory originals: SHA-256, dimensions, EXIF orientation/date/GPS, perceptual hash. Emit a report and contact sheets.
2. Human curation: choose ~30–35 scenes, set rotation/crop, write captions, date certainty, rights, tags.
3. Build derivatives with sharp: auto-orient, manual rotate, optional crop, sRGB, strip metadata, WebP at 480/960/2000 px (3200 px for select); 20 px blur placeholder.
4. Store originals outside `public/`; ship only derivatives. Do not upscale or AI-sharpen.
5. Validate every build; a bad caption or anchor fails deployment.

### Reusing the modern panoramas

The old project has 44 usable 360° panoramas (1–12, 14–45; `13.webp` is missing). Select **5** by inspecting the `locations` array, not by guessing from numbers. Resize to 4096×2048 and 2048×1024 WebP, add a poster, strip metadata, credit the BAL360 team, and lazy-load a small raw-Three.js sphere viewer. Do not ship all 44 (~69.5 MB).

---

## 5. Phases

| Phase | Output | Gate |
| --- | --- | --- |
| **0. Decisions, rights, curation** | Approved scope; 30–35 photo shortlist; 3 anchor candidates; rights status | You approve v1/v2 direction |
| **1. Scaffold + shell** | Next app, tokens, locale routing, header/footer, metadata | `tsc`, lint, build home |
| **2. Ingest + content** | Inventory, derivatives, schemas, validation, contact sheets | `content:validate`, `images:check` |
| **3. v1 MVP** | Chapters, stage, zoom, captions, map, prev/next, TR/EN | Build + mobile/desktop manual check |
| **4. v1 polish + “Bugün”** | 5 paired modern 360s, performance, OG, accessibility | Lighthouse + manual |
| **5. v2 spike** | One anchor: camera + orientation + plane + calibration | Real iPhone/Android go/no-go |
| **6. v2 MVP** | 3 anchors, QR, fallbacks, privacy, static mode | Device matrix; no crashes |
| **7. QA + launch** | Rights review, QA, deploy, rollback | Launch checklist |

Part-time school team: roughly **8–12 weeks**. Full-time developer: roughly **3–5 weeks**. Curation and rights are the bottleneck, not code.

A one-day v2 spike should happen early, in parallel with Phase 1, to confirm the effect on a real phone before investing in 3 anchors.

---

## 6. Validation

```bash
pnpm install
pnpm exec tsc --noEmit
pnpm lint
pnpm content:validate
pnpm images:check
pnpm test                 # pure bearing/FOV/projection math
pnpm build                # confirm static routes
pnpm start
```

Manual device matrix: iPhone Safari, Android Chrome, camera denied, motion denied, no compass, in-app browser, landscape, reduced motion, screen reader, slow 4G.

Do not use `pnpm dev` as evidence of static generation. Do not run a production build for every small edit; use it at milestones.

---

## 7. Risks and rollback

| Risk | Response |
| --- | --- |
| Historical inaccuracy | Date certainty + source per photo; teacher/archivist review; “tarih bilinmiyor” where needed |
| AI fabrication | AI 360 is visibly labelled; the source photo is composited back; no generated area is presented as archive. No colourisation or face upscaling. |
| Rights / identifiable people | Written permission; per-photo credit; no student names without consent; takedown contact |
| Image quality | Curate; rotate/crop; native-size display for low-res; exclude photo-of-photo panels from the main tour |
| Mobile browser support | QR-first, calibration, static fallback, in-app browser detection |
| Compass / camera FOV | Manual alignment; default 65°; test on real devices |
| Performance | Derivatives only; 5 panos max; lazy Three.js; cap DPR; pause when hidden |
| Accessibility | Tilt is optional; drag, keyboard, buttons, static photo, captions, reduced motion |
| Privacy | Camera local-only; no recording/upload; optional geolocation; no PII analytics |
| Scope creep | No SLAM, CMS, native app, or campus-wide AR in v1/v2 MVP |

All content is static, so rollback is the previous git deployment. v2 is feature-flagged, and every QR page has a static fallback. If rights are challenged, set `include: false`, rebuild, and replace the derivative. No database migration or destructive operation is involved.

---

## 8. Decisions

| Decision | Status |
| --- | --- |
| **v1 direction** | Answered: build all three modes and compare. Implemented. |
| **v2 scope** | Answered: 3-anchor QR + compass + camera window MVP. Next phase. |
| **“Bugün” layer** | Answered: no modern 360° layer; archive only. |
| **Language** | Answered: TR + EN. |
| **Era label** | Answered: 1950s–1980s. |
| **AI policy** | **Answered:** AI 360 via free SDXL inpainting (public Space), with a free Pollinations fallback; optional paid FLUX is not used. Source projected at 60° and composited back. All 10 scenes generated. Visible “AI-extended” label. Depth mode retired. |
| **Rights** | **Open.** A teacher/archivist must sign off dates, names, credits, identifiable people, and publication permission. |
| **v2 site survey** | **Open.** Three outdoor anchors, surveyed coordinates/bearings/HFOV, safe standing points, and QR poster permission are required before publishing. |
| **Final v1 choice** | **Open.** The user will judge the three modes on real devices and choose the final presentation (or a hybrid). |
