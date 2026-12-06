import { mkdir, writeFile, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const sourceDir = path.join(root, "resimler");
const outputDir = path.join(root, "public", "archive-all");
const catalogPath = path.join(root, "content", "archive-catalog.json");
const scenesPath = path.join(root, "content", "scenes.json");

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"]);

const scenes = JSON.parse(await readFile(scenesPath, "utf8"));
const curatedTitles = new Map(
  scenes.map((scene) => [scene.sourceFile, scene.title?.tr ?? null]),
);

const files = (await readdir(sourceDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, "tr"));

function cleanTitle(filename) {
  let title = filename;
  while (/\.(jpe?g|png|tiff?|webp)$/i.test(title)) {
    title = title.replace(/\.(jpe?g|png|tiff?|webp)$/i, "");
  }
  return title.trim();
}

function kindOf(filename) {
  if (/logo/i.test(filename)) return "logo";
  if (/^IMG_2018/i.test(filename)) return "panel";
  if (/\.tiff?$/i.test(filename)) return "scan";
  return "photo";
}

const catalog = [];
let index = 0;

for (const filename of files) {
  index += 1;
  const id = `f${String(index).padStart(3, "0")}`;
  const source = path.join(sourceDir, filename);
  const targetDir = path.join(outputDir, id);

  try {
    await mkdir(targetDir, { recursive: true });

    const pipeline = sharp(source, {
      limitInputPixels: false,
      failOn: "none",
    }).rotate().toColourspace("srgb");
    const metadata = await pipeline.metadata();
    if (!metadata.width || !metadata.height) {
      throw new Error("missing dimensions");
    }

    const display = await pipeline
      .clone()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toBuffer({ resolveWithObject: true });

    await pipeline
      .clone()
      .resize({ width: 960, height: 960, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(path.join(targetDir, "preview.webp"));

    await pipeline
      .clone()
      .resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72, effort: 5 })
      .toFile(path.join(targetDir, "thumb.webp"));

    await writeFile(path.join(targetDir, "display.webp"), display.data);

    catalog.push({
      id,
      sourceFile: filename,
      title: curatedTitles.get(filename) ?? cleanTitle(filename),
      image: `/archive-all/${id}/display.webp`,
      preview: `/archive-all/${id}/preview.webp`,
      thumb: `/archive-all/${id}/thumb.webp`,
      width: display.info.width,
      height: display.info.height,
      aspect: Number((display.info.width / display.info.height).toFixed(4)),
      kind: kindOf(filename),
    });

    console.log(
      `${id} ${String(display.info.width).padStart(4)}x${String(display.info.height).padEnd(4)} ` +
        `${(display.data.length / 1024).toFixed(0)} KB  ${filename}`,
    );
  } catch (error) {
    console.warn(`SKIP ${filename}: ${error instanceof Error ? error.message : error}`);
  }
}

await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
console.log(`\nWrote ${catalog.length} entries to ${catalogPath}`);
