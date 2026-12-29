// A sprite strip (frames side by side) → an animated WebP of those frames. The site used to step
// a 28-frame strip with object-position: one image up to 14000 px wide, ~20 MB decoded, repainted
// on every step. An animated WebP is decoded a frame at a time, so the services deck stopped
// stuttering. On its own: node scripts/strip-to-animated.mjs (converts every strip in
// public/services that isn't animated yet); render-service-icons.mjs calls stripToAnimated().
import sharp from "sharp";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const FRAMES = 28; // render-service-icons.mjs renders 28 per loop
const FRAME_H = 300; // the icon shows at ≤ ~270 px wide; frames are ~1.5–2× that
const LOOP_MS = 3000; // one loop, as the CSS steps used to play it

export async function stripToAnimated(strip, frames = FRAMES) {
  const { width, height } = await sharp(strip).metadata();
  const fw = Math.floor(width / frames);
  const scale = Math.min(1, FRAME_H / height);
  const tw = Math.round(fw * scale),
    th = Math.round(height * scale);
  const parts = await Promise.all(
    Array.from({ length: frames }, (_, i) =>
      sharp(strip).extract({ left: i * fw, top: 0, width: fw, height }).resize(tw, th).png().toBuffer(),
    ),
  );
  return sharp(parts, { join: { animated: true } })
    .webp({ loop: 0, delay: Array(frames).fill(Math.round(LOOP_MS / frames)), quality: 82, alphaQuality: 90, effort: 5 })
    .toBuffer();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const f of (await readdir("public/services")).filter((f) => f.endsWith("-anim.webp"))) {
    const path = `public/services/${f}`;
    const buf = await readFile(path);
    const meta = await sharp(buf).metadata();
    if ((meta.pages ?? 1) > 1) {
      console.log(`${f}: already animated`);
      continue;
    }
    const out = await stripToAnimated(buf);
    await writeFile(path, out);
    console.log(`${f}: ${meta.width}x${meta.height} strip, ${(buf.length / 1024) | 0}KB → animated ${(out.length / 1024) | 0}KB`);
  }
}
