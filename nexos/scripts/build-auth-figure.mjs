// Gera a imagem da tela de login (figura sentada no cubo preto), em cor.
// Desktop: foto inteira (4:3) no cartão da vitrine. Celular e tablet em pé: recorte
// vertical 9:16 com a cabeça perto do topo, para aparecer na faixa acima da folha.
// Rodar: node scripts/build-auth-figure.mjs
import sharp from 'sharp';

const SOURCE = 'master-design-optm/Figure_sitting_on_black_cube_0b41b33c.jpg';
const { width, height } = await sharp(SOURCE).metadata();

for (const size of [1600, 2400]) {
  await sharp(SOURCE).resize({ width: size }).webp({ quality: 74 }).toFile(`public/media/auth-figure-${size}.webp`);
}

// Recortes verticais, em frações do original: a figura vai de x 39% a 66% e a cabeça
// começa em y 33,5%. `headAt` é onde a cabeça fica no recorte (fração da altura).
// Celular (9:16): a folha começa em 22vh. Tablet em pé (3:4): a folha começa em 14vh,
// então a cabeça sobe mais para os óculos ficarem acima dela.
const figureCenterX = 0.525 * width;
const headTop = 0.335 * height;
async function portrait(ratio, headAt, outWidth, outHeight, name) {
  const cropHeight = Math.round((height - headTop) / (1 - headAt));
  const cropWidth = Math.min(width, Math.round(cropHeight * ratio));
  const left = Math.round(Math.min(width - cropWidth, Math.max(0, figureCenterX - cropWidth / 2)));
  await sharp(SOURCE)
    .extract({ left, top: height - cropHeight, width: cropWidth, height: cropHeight })
    .resize({ width: outWidth, height: outHeight })
    .webp({ quality: 74 })
    .toFile(`public/media/auth-figure-${name}.webp`);
}
await portrait(9 / 16, 0.06, 900, 1600, 'mobile');
await portrait(3 / 4, 0.02, 1200, 1600, 'tablet');
