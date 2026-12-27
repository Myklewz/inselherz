// Baut das Wiki aus den echten Spieldaten: node werkzeug/wiki.js (braucht Node und Playwright, vorher bauen.sh)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const wurzel = path.join(__dirname, '..'), ziel = path.join(wurzel, 'web', 'wiki');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inselwiki-')), s = spawn(path.join(wurzel, 'inselherz-linux'), [], { env: { ...process.env, INSELHERZ_PORT: '7991', INSELHERZ_DIR: dir, INSELHERZ_KEIN_BROWSER: '1', INSELHERZ_KEIN_UPDATE: '1' }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('Fehler', e.message));
  try {
    await p.goto('http://localhost:7991/'); await p.waitForFunction(() => !document.getElementById('titel').hidden, null, { timeout: 60000 }); await p.fill('#name', 'Wiki'); await p.click('#los'); await p.waitForFunction(() => G.state === 'spiel'); await p.evaluate(() => { R.render = () => { }; G.fest = 1; if (G.kino) { G.kino.danach = null; kinoEnde(); } });
    const roh = await p.evaluate(fs.readFileSync(path.join(__dirname, 'wiki-lesen.js'), 'utf8'));
    fs.mkdirSync(ziel, { recursive: true }); fs.writeFileSync(path.join(ziel, 'bilder.webp'), Buffer.from(roh.bild.split(',')[1], 'base64')); delete roh.bild; fs.writeFileSync(path.join(ziel, 'daten.js'), 'window.WIKI=' + JSON.stringify(roh) + ';\n'); console.log('Wiki:', Object.keys(roh.S).length, 'Seiten,', roh.icons, 'Bilder,', (fs.statSync(path.join(ziel, 'daten.js')).size / 1024 | 0) + ' KB Daten,', (fs.statSync(path.join(ziel, 'bilder.webp')).size / 1024 | 0) + ' KB Bilder'); if (roh.fehlt.length) console.log('Links ins Leere:', roh.fehlt.join(', '));
  } finally { await b.close(); s.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
})();
