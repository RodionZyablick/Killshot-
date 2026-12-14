const fs = require('fs'),
  esbuild = require('esbuild'),
  read = (s, b = 'utf8') => fs.readFileSync(s, b);
const uri = (p, m) => 'data:' + m + ';base64,' + read(p, 'base64');
const fonts = [
  ['swash', 'pinyon-script', '400-normal'],
  ['display', 'instrument-serif', '400-italic'],
  ['serif', 'bodoni-moda', '500-italic'],
  ['goth', 'unifrakturmaguntia', '400-normal'],
  ['sans', 'manrope', '600-normal'],
  ['sans', 'manrope', '600-normal', 'cyrillic'],
];
const fdefs = fonts
  .map(
    ([family, name, style, lang = 'latin']) =>
      '@font-face{font-family:' +
      family +
      ';src:url(' +
      uri(
        'node_modules/@fontsource/' + name + '/files/' + name + '-' + lang + '-' + style + '.woff2',
        'font/woff2',
      ) +
      ') format("woff2");' +
      (family == 'sans'
        ? 'unicode-range:' + (lang === 'latin' ? 'U+0-3ff,U+2000-2aff' : 'U+0400-052f') + ';'
        : '') +
      '}',
  )
  .join('\n');
const license =
  [...new Set(fonts.map((i) => i[1]))]
    .map((n) => read('node_modules/@fontsource/' + n + '/LICENSE'))
    .join('\n') +
  '\n' +
  read('node_modules/three/LICENSE');
const js = esbuild.buildSync({
  entryPoints: ['app.js'],
  format: 'iife',
  bundle: true,
  minify: true,
  write: false,
  define: {
    MIST: JSON.stringify(uri('mist.webp', 'image/webp')),
    AUDIO: JSON.stringify(uri('edit.mp3', 'audio/mpeg')),
    FALLBACK: JSON.stringify(fs.existsSync('still.webp') ? uri('still.webp', 'image/webp') : ''),
    STANDALONE: 'false',
  },
}).outputFiles[0].text;
const out = read('layout.html')
  .replace('/*FONT*/', () => fdefs)
  .replace('/*BUNDLE*/', () => js.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--Credits-->', () => '<!--\n' + license.replace(/-->/g, '- ->') + '-->');
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/index.html', out);
console.log((out.length / 1048576).toFixed(2), 'Mb');
