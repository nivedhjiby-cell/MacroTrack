import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
fs.mkdirSync(publicDir, { recursive: true });

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSquared));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function makeIcon(size, { maskable = false } = {}) {
  const png = new PNG({ width: size, height: size });
  const scale = maskable ? 0.76 : 1;
  const cx = size / 2;
  const cy = size / 2;
  const ringRadius = size * 0.33 * scale;
  const ringHalfWidth = size * 0.028 * scale;
  const strokeHalf = size * 0.018 * scale;
  const w = size * 0.14 * scale;
  const h = size * 0.13 * scale;
  const notchY = size * 0.02 * scale;

  const segments = [
    [-w, -h, -w, h],
    [-w, -h, 0, notchY],
    [0, notchY, w, -h],
    [w, -h, w, h],
  ];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (size * y + x) * 4;
      let r = 9;
      let g = 9;
      let b = 11;

      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      if (Math.abs(dist - ringRadius) <= ringHalfWidth && angle > -2.44 && angle < 1.75) {
        r = 52;
        g = 211;
        b = 153;
      }

      if (segments.some(([x1, y1, x2, y2]) => distanceToSegment(dx, dy, x1, y1, x2, y2) <= strokeHalf)) {
        r = 244;
        g = 244;
        b = 245;
      }

      png.data[idx] = r;
      png.data[idx + 1] = g;
      png.data[idx + 2] = b;
      png.data[idx + 3] = 255;
    }
  }
  return png;
}

function writePng(name, size, options) {
  const file = path.join(publicDir, name);
  fs.writeFileSync(file, PNG.sync.write(makeIcon(size, options)));
  console.log(`wrote ${name} (${size}x${size})`);
}

writePng('icon-192.png', 192);
writePng('icon-512.png', 512);
writePng('icon-512-maskable.png', 512, { maskable: true });
writePng('apple-touch-icon.png', 180);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#09090b"/>
  <path d="M 126 147 A 170 170 0 1 1 227 423" fill="none" stroke="#34d399" stroke-width="28" stroke-linecap="round"/>
  <path d="M 184 189 L 184 323 M 184 189 L 256 263 L 328 189 M 328 189 L 328 323" fill="none" stroke="#f4f4f5" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svg);
console.log('wrote favicon.svg');
