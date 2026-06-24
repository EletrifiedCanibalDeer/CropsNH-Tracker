const fs = require('fs');
const path = require('path');

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css  = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
const data = fs.readFileSync(path.join(dir, 'crops-data.js'), 'utf8');
const app  = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');

const font = `<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">`;

let out = html
  .replace(font, font) // keep font link for online use
  .replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n</style>`)
  .replace('<script src="crops-data.js"></script>', `<script>\n${data}\n</script>`)
  .replace('<script src="app.js"></script>', `<script>\n${app}\n</script>`);

const version = '1.0';
const outFile = path.join(dir, '..', `cropsnh-tracker-v${version}.html`);
fs.writeFileSync(outFile, out);
console.log(`Built: cropsnh-tracker-v${version}.html`);
