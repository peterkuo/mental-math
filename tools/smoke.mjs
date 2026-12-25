import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';

const allowed = /^(index\.html|versions\.js|history\/(?:index\.json|v\d{3,}\.html)|offline\.html|LICENSE|download\.js|style\.css|app\.js|game\.js|results\.js|version\.js|locales\.js|site\.js|sitemap\.xml|sw\.js|home-names\.js|manifest(?:-[a-z]{2}(?:-[A-Z]{2})?)?\.webmanifest|icons\/app-\d+\.png)$/;
const types = {
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(new URL('../version.js', import.meta.url), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target),
    fetch(target + 'version.js'),
    fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (allowed.test(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });
      const check = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const smallIcons = [...document.querySelectorAll('header .icon')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width < 43.5 || r.height < 43.5;
        }).length;
        const keys = document.querySelectorAll('#answers button').length;
        return { overflow, smallIcons, keys };
      });
      if (check.overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      if (check.smallIcons) failures.push(`[${vp.name}] ${check.smallIcons} header icons smaller than 44x44`);
      if (check.keys !== 4) failures.push(`[${vp.name}] expected 4 answer buttons, got ${check.keys}`);

      if (vp.name === 'desktop') {
        await page.keyboard.press('?');
        const opened = await page.evaluate(() => document.getElementById('guideDialog').open);
        if (!opened) failures.push('[desktop] ? shortcut did not open help dialog');
        await page.keyboard.press('Escape');
        const closed = await page.evaluate(() => !document.getElementById('guideDialog').open);
        if (!closed) failures.push('[desktop] Esc did not close help dialog');
        await page.click('#settings');
        await page.fill('#seconds', '10');
        await page.click('#limits button.primary');
        await page.reload({ waitUntil: 'networkidle' });
        const saved = await page.evaluate(() => ({
          time: document.getElementById('time').textContent,
          raw: JSON.parse(localStorage.getItem('webMentalMath.limits') || '{}')
        }));
        if (saved.time !== '0:10' || saved.raw.schemaVersion !== 1) {
          failures.push(`[desktop] settings persistence failed: ${JSON.stringify(saved)}`);
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844), 44px icons, ?/Esc, storage schemaVersion, 0 errors/overflow');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
