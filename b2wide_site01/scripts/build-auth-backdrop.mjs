// Gera o fundo das telas de acesso com o tratamento do hero aplicado no próprio
// arquivo (P&B, contraste 1.15, brilho .82, escala 1.22 ancorada no topo),
// para que o navegador não rode nenhum filtro CSS. Rodar: node scripts/build-auth-backdrop.mjs
import sharp from 'sharp';

const SOURCE = 'images/vv2tech.jpg';
const SCALE = 1.22;
const { width, height } = await sharp(SOURCE).metadata();
const crop = { width: Math.round(width / SCALE), height: Math.round(height / SCALE) };
crop.left = Math.round((width - crop.width) / 2);
crop.top = 0;

function graded() {
  return sharp(SOURCE)
    .extract(crop)
    .grayscale()
    .linear(1.15, -0.15 * 128)
    .modulate({ brightness: 0.82 })
    .toColourspace('srgb');
}

for (const size of [1600, 2560]) {
  await graded().resize({ width: size }).webp({ quality: 72 }).toFile(`public/media/auth-landscape-${size}.webp`);
}
// Celular: recorte vertical a 56% na horizontal, como o object-position do hero.
const graded1600 = await graded().resize({ height: 1600 }).toBuffer();
const wide = (await sharp(graded1600).metadata()).width;
await sharp(graded1600)
  .extract({ left: Math.round((wide - 900) * 0.56), top: 0, width: 900, height: 1600 })
  .webp({ quality: 72 })
  .toFile('public/media/auth-landscape-mobile.webp');
