// Ajo: node tests/pohjat-toistot-painot.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
const FILE = APP;
const entry = (savedAt, ts, w) => ({ id:'x'+savedAt, day:0, date:'2026-11-27', ts, savedAt, dayName:'T',
  ex:[{ id:'d0e0', n:'Maastaveto', sets:[1,2,3,4].map(() => ({r:6, w, d:true})) }] });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const firstCard = async () => { await p.click('.day[data-day="0"]'); return p.evaluate(() => [...document.querySelectorAll('.card')[0].querySelectorAll('.set')].map(s => s.querySelector('[data-f=r]').value + 'x' + s.querySelector('[data-f=w]').value).join(' ')); };
  const setHist = (h) => p.evaluate(h => localStorage.setItem('sali-syksy26-hist', JSON.stringify(h)), h);

  await p.goto(FILE);
  console.log('1 default template:', await firstCard());
  await setHist([entry(1000, 1000, 140)]); await p.reload();
  console.log('2 after history (4x6x140):', await firstCard());
  // manual edit for next time, then reload: must stay
  await p.locator('.card').first().locator('[data-act="w+"]').first().click(); await p.reload();
  console.log('3 manual edit survives reload:', await firstCard());
  // in progress: tick one set, then a newer save appears
  await p.locator('.card').first().locator('[data-act="done"]').first().click();
  await setHist([entry(1000, 1000, 140), entry(2000, 2000, 145)]); await p.reload();
  console.log('4 in progress, newer save not applied:', await firstCard());
  await p.locator('.card').first().locator('[data-act="done"]').first().click(); await p.reload();
  console.log('5 after unticking, newer save applied:', await firstCard());
  console.log('local errors', errs);
  await ctx.close();

  // Cloud path: history arrives via snapshot after load
  const c2 = await b.newContext(); const q = await c2.newPage();
  const errs2 = []; q.on('pageerror', e => errs2.push(e.message));
  await q.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await q.addInitScript((e) => {
    const snap = { metadata:{fromCache:false}, docs:[{ id:e.id, data: () => e }] };
    const ref = { orderBy: () => ({ onSnapshot: (cb) => setTimeout(() => cb(snap), 800) }), add: async () => ({}) };
    window.claude = { use: async (k) => k === 'db' ? { doc: () => ({ collection: () => ref }) } : k === 'user' ? { id: async () => 'u1' } : null };
  }, entry(3000, 3000, 150));
  await q.goto(FILE);
  const fc = async () => { await q.click('.day[data-day="0"]'); return q.evaluate(() => [...document.querySelectorAll('.card')[0].querySelectorAll('.set')].map(s => s.querySelector('[data-f=r]').value + 'x' + s.querySelector('[data-f=w]').value).join(' ')); };
  console.log('6 cloud before snapshot:', await fc());
  await q.waitForTimeout(1500);
  console.log('7 cloud after snapshot (4x6x150):', await fc(), '| last line:', await q.locator('.card .last').first().textContent());
  console.log('cloud errors', errs2);
  await b.close();
})();
