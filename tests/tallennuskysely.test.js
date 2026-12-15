// Ajo: node tests/tallennuskysely.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:400,height:850}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(APP);
  const panel = () => p.evaluate(() => [!document.getElementById('savePanel').hidden, document.getElementById('saveTitle').textContent]);
  const n = await p.locator('.set [data-act="done"]').count();
  for (let i = 0; i < n - 1; i++) await p.locator('.set [data-act="done"]').nth(i).click();
  console.log('before last', JSON.stringify(await panel()));
  await p.locator('.set [data-act="done"]').nth(n - 1).click();
  await p.waitForTimeout(1800); console.log("scrollY", await p.evaluate(() => scrollY));
  console.log('after last', JSON.stringify(await panel()), 'focused:', await p.evaluate(() => document.activeElement.id || document.activeElement.tagName));
  await p.click('#saveNo');
  await p.click('#saveBtn');
  console.log('manual', JSON.stringify(await panel()));
  console.log('errors', errs);
  await b.close();
})();
