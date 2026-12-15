// Ajo: node tests/viimeinen-ruksi.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(APP);
  const st = () => p.evaluate(() => `timer ${document.getElementById('rest').hidden ? 'off' : 'on'}, save prompt ${document.getElementById('savePanel').hidden ? 'closed' : 'open'}`);
  const btns = p.locator('.set [data-act="done"]'); const n = await btns.count();
  await btns.nth(0).click(); console.log('first set:', await st());
  // tick the last row early, then the rest; the tick completing the day is a middle row
  await btns.nth(n - 1).click();
  for (let i = 1; i < n - 2; i++) await btns.nth(i).click();
  console.log('second-to-last tick:', await st());
  await btns.nth(n - 2).click(); await p.waitForTimeout(300);
  console.log('tick that completes the day:', await st());
  await p.click('#saveNo'); await btns.nth(0).click(); await btns.nth(0).click(); await p.waitForTimeout(200);
  console.log('untick + re-tick (completes again):', await st());
  console.log('errors', errs);
  await b.close();
})();
