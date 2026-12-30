// Menyalin font OFL/Apache dari paket @fontsource ke public/fonts dan membuat fonts.css + daftar font.
import fs from 'node:fs'; import path from 'node:path';
const D = [
  // [paket, nama keluarga, bobot[], kelompok]
  ['plus-jakarta-sans','Plus Jakarta Sans',[400,500,600,700,800],'Modern'],['poppins','Poppins',[400,600,800],'Modern'],['montserrat','Montserrat',[400,600,800],'Modern'],
  ['space-grotesk','Space Grotesk',[400,700],'Modern'],['quicksand','Quicksand',[400,700],'Modern'],['josefin-sans','Josefin Sans',[300,400,700],'Modern'],['fredoka','Fredoka',[400,700],'Modern'],['syne','Syne',[400,800],'Modern'],['unbounded','Unbounded',[400,800],'Modern'],
  ['anton','Anton',[400],'Tebal'],['bebas-neue','Bebas Neue',[400],'Tebal'],['oswald','Oswald',[400,700],'Tebal'],['archivo-black','Archivo Black',[400],'Tebal'],['barlow-condensed','Barlow Condensed',[400,600,800],'Tebal'],['teko','Teko',[400,700],'Tebal'],['staatliches','Staatliches',[400],'Tebal'],['russo-one','Russo One',[400],'Tebal'],['black-ops-one','Black Ops One',[400],'Tebal'],['rubik-mono-one','Rubik Mono One',[400],'Tebal'],['bangers','Bangers',[400],'Tebal'],
  ['playfair-display','Playfair Display',[400,700,900],'Serif'],['cormorant-garamond','Cormorant Garamond',[400,600,700],'Serif'],['dm-serif-display','DM Serif Display',[400],'Serif'],['abril-fatface','Abril Fatface',[400],'Serif'],['cinzel','Cinzel',[400,700],'Serif'],['italiana','Italiana',[400],'Serif'],
  ['dancing-script','Dancing Script',[400,700],'Tulisan tangan'],['great-vibes','Great Vibes',[400],'Tulisan tangan'],['sacramento','Sacramento',[400],'Tulisan tangan'],['parisienne','Parisienne',[400],'Tulisan tangan'],['caveat','Caveat',[400,700],'Tulisan tangan'],['kalam','Kalam',[400,700],'Tulisan tangan'],['pacifico','Pacifico',[400],'Tulisan tangan'],['lobster','Lobster',[400],'Tulisan tangan'],['permanent-marker','Permanent Marker',[400],'Tulisan tangan'],['rock-salt','Rock Salt',[400],'Tulisan tangan'],
  ['orbitron','Orbitron',[400,800],'Gaya khusus'],['audiowide','Audiowide',[400],'Gaya khusus'],['righteous','Righteous',[400],'Gaya khusus'],['monoton','Monoton',[400],'Gaya khusus'],['tilt-neon','Tilt Neon',[400],'Gaya khusus'],['rubik-glitch','Rubik Glitch',[400],'Gaya khusus'],['special-elite','Special Elite',[400],'Gaya khusus'],['courier-prime','Courier Prime',[400,700],'Gaya khusus'],['space-mono','Space Mono',[400,700],'Gaya khusus'],['unifrakturcook','UnifrakturCook',[700],'Gaya khusus'],
];
fs.mkdirSync('public/fonts', { recursive: true });
let css = '/* Dibuat otomatis oleh scripts/siapkan-font.mjs */\n', lis = '';
const R = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' };
const list = [];
for (const [p, fam, ws, grup] of D) {
  const dir = `node_modules/@fontsource/${p}`; const pj = JSON.parse(fs.readFileSync(`${dir}/package.json`));
  for (const w of ws) for (const s of ['latin', 'latin-ext']) {
    const f = `${p}-${s}-${w}-normal.woff2`; if (!fs.existsSync(`${dir}/files/${f}`)) continue;
    fs.copyFileSync(`${dir}/files/${f}`, `public/fonts/${f}`);
    css += `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(/fonts/${f}) format("woff2");unicode-range:${R[s]}}\n`;
  }
  list.push({ f: fam, w: ws, g: grup });
  const lf = ['LICENSE', 'LICENSE.txt', 'LICENSE.md'].find((x) => fs.existsSync(`${dir}/${x}`));
  lis += `\n===== ${fam} — ${pj.license} =====\n` + (lf ? fs.readFileSync(`${dir}/${lf}`, 'utf8') : '');
}
fs.writeFileSync('src/fonts.css', css);
fs.writeFileSync('src/engine/fontlist.ts', '// Dibuat otomatis oleh scripts/siapkan-font.mjs\nexport const FONTS: { f: string; w: number[]; g: string }[] = ' + JSON.stringify(list) + ';\n');
fs.mkdirSync('docs/lisensi', { recursive: true }); fs.writeFileSync('docs/lisensi/FONT.txt', lis);
console.log(list.length, 'keluarga font');
