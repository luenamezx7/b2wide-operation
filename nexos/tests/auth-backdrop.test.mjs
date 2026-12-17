import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const [file, width, height] of [['1600', 1600], ['2560', 2560], ['mobile', 900, 1600]]) {
  test(`auth landscape ${file} is a pre-graded grayscale webp`, async () => {
    const path = `public/media/auth-landscape-${file}.webp`;
    const meta = await sharp(path).metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, width);
    if (height) assert.equal(meta.height, height);
    const { channels } = await sharp(path).stats();
    // Grayscale is baked into the file: no CSS filter has to run in the browser.
    assert.ok(Math.abs(channels[0].mean - channels[1].mean) < 1 && Math.abs(channels[1].mean - channels[2].mean) < 1);
    assert.ok(readFileSync(path).length < 400_000);
  });
}

for (const [file, width, height] of [['1600', 1600, 1200], ['2400', 2400, 1800], ['mobile', 900, 1600], ['tablet', 1200, 1600]]) {
  test(`auth figure ${file} is a light color webp`, async () => {
    const path = `public/media/auth-figure-${file}.webp`;
    const meta = await sharp(path).metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, width);
    assert.equal(meta.height, height);
    assert.ok(readFileSync(path).length < 400_000);
  });
}
