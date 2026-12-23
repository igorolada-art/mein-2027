// Erzeugt die App-Icons (PNG) aus einer SVG-Vorlage.
// Aufruf: npm run icons
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync, mkdirSync } from 'node:fs';

// Motiv: Sonne über dem Horizont mit Jahresbögen – eigene Grafik
const svg = (pad = 0) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FBF5EC"/>
      <stop offset="1" stop-color="#F1E1CF"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F2B65A"/>
      <stop offset="1" stop-color="#D9706A"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(256 ${312 - pad * 0.2}) scale(${1 - pad / 512})">
    <path d="M-170 0 A170 170 0 0 1 170 0" fill="none" stroke="#2B241D" stroke-opacity=".16" stroke-width="6"/>
    <path d="M-130 0 A130 130 0 0 1 130 0" fill="none" stroke="#2B241D" stroke-opacity=".24" stroke-width="6"/>
    <path d="M-90 0 A90 90 0 0 1 90 0 Z" fill="url(#sun)"/>
    <line x1="-200" y1="0" x2="200" y2="0" stroke="#2B241D" stroke-width="8" stroke-linecap="round"/>
    <line x1="-120" y1="34" x2="120" y2="34" stroke="#2B241D" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>
    <line x1="-60" y1="62" x2="60" y2="62" stroke="#2B241D" stroke-opacity=".2" stroke-width="6" stroke-linecap="round"/>
  </g>
</svg>`;

mkdirSync('public', { recursive: true });
const render = (s, size, file) => {
  const png = new Resvg(s, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(`public/${file}`, png);
  console.log('✓', file);
};
render(svg(), 180, 'apple-touch-icon.png');
render(svg(), 192, 'icon-192.png');
render(svg(), 512, 'icon-512.png');
render(svg(80), 512, 'icon-512-maskable.png');
writeFileSync('public/favicon.svg', svg().trim());
console.log('✓ favicon.svg');
