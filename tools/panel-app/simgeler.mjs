// Panel uygulamasının simge ve açılış görselleri. Logo değişince: node tools/panel-app/simgeler.mjs
import sharp from "sharp";
import { SPLASH_SIZES } from "../../src/app/admin/_admin/app-screens.js";

const OUT = "public/images/panel/";
const NAVY = "#0b1626";
// Kare logodaki "AKC" harfleri.
const MARK = { left: 40, top: 374, width: 412, height: 222 };

async function draw(width, height, markWidth, file, stitch = true) {
  const mark = await sharp("public/images/akc-logo-square.png").extract(MARK).resize({ width: markWidth }).toBuffer();
  const markHeight = Math.round((markWidth * MARK.height) / MARK.width);
  const top = Math.round(height / 2 - markHeight * (stitch ? 0.62 : 0.5));
  const left = Math.round((width - markWidth) / 2);
  const dash = markWidth / 13;
  const line = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path d="M${left} ${top + markHeight * 1.26}h${markWidth}" stroke="#d9965a" stroke-width="${markWidth / 34}" stroke-linecap="round" stroke-dasharray="${dash} ${dash}"/></svg>`
  );
  await sharp({ create: { width, height, channels: 3, background: NAVY } })
    .composite([{ input: mark, top, left, blend: "lighten" }, ...(stitch ? [{ input: line }] : [])])
    .png({ palette: true, quality: 92 })
    .toFile(OUT + file);
}

await Promise.all([
  draw(192, 192, 146, "simge-192.png"),
  draw(512, 512, 390, "simge-512.png"),
  draw(512, 512, 292, "simge-maske-512.png"),
  draw(180, 180, 134, "simge-apple-180.png"),
  ...SPLASH_SIZES.map(([w, h, ratio]) => draw(w * ratio, h * ratio, Math.round(w * ratio * 0.36), `acilis-${w * ratio}x${h * ratio}.png`)),
]);
// Android durum çubuğu simgesi: yalnız beyaz şekil.
const shape = await sharp("public/images/akc-logo-square.png").extract(MARK).resize({ width: 88 }).greyscale().threshold(70).toBuffer();
const size = await sharp(shape).metadata();
const alpha = await sharp({ create: { width: 96, height: 96, channels: 3, background: "#000" } })
  .composite([{ input: shape, left: 4, top: Math.round((96 - size.height) / 2) }]).greyscale().raw().toBuffer();
await sharp({ create: { width: 96, height: 96, channels: 3, background: "#fff" } })
  .joinChannel(alpha, { raw: { width: 96, height: 96, channels: 1 } }).png().toFile(OUT + "rozet-96.png");
