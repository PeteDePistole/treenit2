// Ajo: node tests/pohjat-arviot.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
const FILE = APP;
const entry = (savedAt, w, st0, st1) => ({ id:'x'+savedAt, day:0, date:'2026-11-27', ts:savedAt, savedAt, dayName:'T',
  ex:[{ id:'d0e0', n:'Maastaveto', st:st0, sets:[1,2,3].map(() => ({r:6, w, d:true})) },
      { id:'d0e1', n:'Penkkipunnerrus', st:st1, sets:[1,2,3].map(() => ({r:5, w:95, d:true})) }] });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const show = async () => { await p.click('.day[data-day="0"]'); return p.evaluate(() => [...document.querySelectorAll('.card')].slice(0,2).map(c => c.querySelector('.status').textContent + ' | ' + c.querySelector('[data-f=w]').value).join('  ;  ')); };
  await p.goto(FILE);
  // Simulate the previous version: day 1 already synced (src set, no srcSt), weight edited by hand afterwards
  await p.evaluate((h) => {
    localStorage.setItem('sali-syksy26-hist', JSON.stringify([h]));
    const s = JSON.parse(localStorage.getItem('sali-syksy26-v1'));
    s.days[0].src = String(h.savedAt); s.days[0].ex[0].sets.forEach(x => x.w = 142.5); s.days[0].ex[0].st = 'ok';
    localStorage.setItem('sali-syksy26-v1', JSON.stringify(s));
  }, entry(1000, 140, 'more', 'hold'));
  await p.reload();
  console.log('1 existing sync → ratings carried, hand-edited weight kept:', await show());
  await p.reload();
  console.log('2 reload, no change:', await show());
  // Change rating by hand for next time, then a new save arrives with other ratings
  await p.locator('.card').first().locator('.status').click();
  console.log('3 hand-changed rating:', await show());
  await p.reload();
  console.log('4 hand change survives reload:', await show());
  await p.evaluate((hs) => localStorage.setItem('sali-syksy26-hist', JSON.stringify(hs)), [entry(1000,140,'more','hold'), entry(2000,145,'hold','')]);
  await p.reload();
  console.log('5 newer save → its ratings + weights:', await show());
  console.log('errors', errs);
  await b.close();
})();
