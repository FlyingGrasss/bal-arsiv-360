import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const sourceDir = path.join(root, "resimler");
const outputDir = path.join(root, "public", "archive");
const scenesPath = path.join(root, "content", "scenes.json");
const generatedPath = path.join(root, "content", "scenes.generated.json");

const scenes = JSON.parse(await readFile(scenesPath, "utf8"));
let previousGenerated = {};
try {
  previousGenerated = JSON.parse(await readFile(generatedPath, "utf8"));
} catch {
  // First run: no manifest yet.
}
const generated = {};

for (const scene of scenes) {
  const source = path.join(sourceDir, scene.sourceFile);
  const targetDir = path.join(outputDir, scene.id);
  await mkdir(targetDir, { recursive: true });

  const pipeline = sharp(source).rotate().toColourspace("srgb");
  const metadata = await pipeline.metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error(`Could not read dimensions for ${scene.sourceFile}`);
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

  const blur = await pipeline
    .clone()
    .resize({ width: 20, height: 20, fit: "inside" })
    .webp({ quality: 35 })
    .toBuffer();

  await writeFile(path.join(targetDir, "display.webp"), display.data);

  const keep = { ...(previousGenerated[scene.id] ?? {}) };
  delete keep.depth;
  delete keep.depthWidth;
  delete keep.depthHeight;

  generated[scene.id] = {
    ...keep,
    width: display.info.width,
    height: display.info.height,
    aspect: Number((display.info.width / display.info.height).toFixed(4)),
    image: `/archive/${scene.id}/display.webp`,
    preview: `/archive/${scene.id}/preview.webp`,
    thumb: `/archive/${scene.id}/thumb.webp`,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };

  console.log(
    `${scene.id.padEnd(22)} ${String(display.info.width).padStart(4)}x${String(display.info.height).padEnd(4)} ` +
      `${(display.data.length / 1024).toFixed(0)} KB`,
  );
}

await writeFile(generatedPath, `${JSON.stringify(generated, null, 2)}\n`, "utf8");
console.log(`\nWrote ${generatedPath}`);
