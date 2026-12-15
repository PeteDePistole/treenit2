// Ajo: node tests/kehonpaino-ja-perustiedot.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:400,height:850}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.claude = { use: async (k) => {
      if (k === 'sample') return async (prompt) => { window.__prompt = prompt; return {text:'ok'}; };
      throw new Error('no');
    }};
  });
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(APP);
  const tickAll = async () => { const n = await p.locator('.set [data-act="done"]').count(); for (let i = 0; i < n; i++) await p.locator('.set [data-act="done"]').nth(i).click(); await p.waitForTimeout(300); };
  const st = () => p.evaluate(() => ({field: !document.getElementById('saveBwField').hidden, info: document.getElementById('saveBwInfo').hidden ? null : document.getElementById('saveBwInfo').textContent}));
  // Day 2 before any weight exists
  await p.click('.day[data-day="1"]'); await tickAll();
  console.log('day2 (no weight yet)', JSON.stringify(await st()));
  await p.click('#saveNo'); await p.click('#resetBtn'); await p.click('#resetYes');
  // Day 1 with weight
  await p.click('.day[data-day="0"]'); await tickAll();
  console.log('day1', JSON.stringify(await st()));
  await p.fill('#saveBw', '84,5'); await p.click('#saveYes'); await p.waitForTimeout(300);
  // Day 2 and 3
  for (const d of ['1','2']) {
    await p.click(`.day[data-day="${d}"]`); await tickAll();
    console.log('day' + (+d+1), JSON.stringify(await st()));
    await p.click('#saveYes'); await p.waitForTimeout(300);
  }
  const h = await p.evaluate(() => JSON.parse(localStorage.getItem('sali-syksy26-hist')).map(x => ({day:x.day, bw:x.bw, bwCopied:x.bwCopied})));
  console.log('history', JSON.stringify(h));
  await p.click('.day[data-day="prog"]'); await p.waitForTimeout(300);
  console.log('coach subtitle:', await p.locator('.coach-h small').textContent());
  await p.click('[data-coach="level"]'); await p.waitForTimeout(300);
  const pr = await p.evaluate(() => window.__prompt);
  console.log(pr.split('\n').filter(l => /Treenaaja|Kehonpaino|standardeihin|suhde/.test(l)).join('\n'));
  console.log('errors', errs);
  await b.close();
})();
