#!/usr/bin/env node
// generate-icons.mjs — Run with: node generate-icons.mjs
// Requires: npm install sharp (run once)

import { createCanvas } from 'canvas';
import fs from 'fs';
import path from 'path';

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const outDir = './public/icons';
fs.mkdirSync(outDir, { recursive: true });

// Create an SVG icon inline
const createSvgIcon = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6C63FF"/>
      <stop offset="100%" style="stop-color:#A78BFA"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.22}" fill="url(#bg)"/>
  <text
    x="${size / 2}" y="${size * 0.68}"
    font-family="system-ui, sans-serif"
    font-weight="900"
    font-size="${size * 0.56}"
    fill="white"
    text-anchor="middle"
  >S</text>
</svg>`;

// Write SVG files (browsers can use SVGs as icons too)
sizes.forEach(size => {
  const svgContent = createSvgIcon(size);
  fs.writeFileSync(path.join(outDir, `icon-${size}.svg`), svgContent);
  console.log(`✓ Created icon-${size}.svg`);
});

// Also write a favicon.svg
fs.writeFileSync('./public/favicon.svg', createSvgIcon(32));
console.log('\n✓ All icons generated as SVG');
console.log('For PNG icons, convert with: npx svgexport public/icons/icon-192.svg public/icons/icon-192.png 192:192');
console.log('\nOr use an online converter at: https://cloudconvert.com/svg-to-png');
