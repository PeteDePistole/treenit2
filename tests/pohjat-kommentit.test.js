// Ajo: node tests/pohjat-kommentit.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
const FILE = APP;
const E = (savedAt, c0, c1) => ({ id:'x'+savedAt, day:0, date:'2026-12-0'+savedAt, ts:savedAt, savedAt, dayName:'T',
  ex:[{ id:'d0e0', n:'Maastaveto', st:'ok', ...(c0 === undefined ? {} : {c:c0}), sets:[1,2,3].map(() => ({r:6, w:140, d:true})) },
      { id:'d0e1', n:'Penkkipunnerrus', st:'ok', ...(c1 === undefined ? {} : {c:c1}), sets:[1,2,3].map(() => ({r:5, w:95, d:true})) }] });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const show = async () => { await p.click('.day[data-day="0"]'); return p.evaluate(() => [...document.querySelectorAll('.card textarea')].slice(0,2).map(t => JSON.stringify(t.value)).join(' / ') + '  | weight ' + document.querySelector('.card [data-f=w]').value); };
  const setHist = (h) => p.evaluate(h => localStorage.setItem('sali-syksy26-hist', JSON.stringify(h)), h);
  await p.goto(FILE);
  // State as the previous version left it: day 1 synced for sets+ratings, comment and weight edited by hand afterwards
  await p.evaluate((h) => {
    localStorage.setItem('sali-syksy26-hist', JSON.stringify([h]));
    const s = JSON.parse(localStorage.getItem('sali-syksy26-v1'));
    s.days[0].src = s.days[0].srcSt = String(h.savedAt);
    s.days[0].ex[0].c = 'vanha paikallinen'; s.days[0].ex[0].sets.forEach(x => x.w = 142.5);
    localStorage.setItem('sali-syksy26-v1', JSON.stringify(s));
  }, E(1, 'Uusin kommentti', 'Penkki kevyt'));
  await p.reload();
  console.log('1 newest saved comments carried, hand-edited weight kept:', await show());
  await p.locator('.card textarea').first().fill('kirjoitettu seuraavaa kertaa varten'); await p.waitForTimeout(400); await p.reload();
  console.log('2 hand-written comment survives reload:          ', await show());
  await setHist([E(1, 'Uusin kommentti', 'Penkki kevyt'), E(2, '', 'Penkki ok')]); await p.reload();
  console.log('3 newer save (first comment cleared there):       ', await show());
  await setHist([E(1, 'a', 'b'), E(2, '', 'Penkki ok'), E(3, undefined, undefined)]); await p.reload();
  console.log('4 newest save from an old version (no comments):  ', await show());
  // Save in the app with a new comment, then reload
  await p.locator('.card textarea').first().fill('Tänään hyvä veto');
  const n = await p.locator('.set [data-act="done"]').count();
  for (let i = 0; i < n; i++) await p.locator('.set [data-act="done"]').nth(i).click();
  await p.click('#saveYes'); await p.waitForTimeout(300); await p.reload();
  console.log('5 saved in app, reopened:                         ', await show());
  console.log('errors', errs);
  await b.close();
})();
