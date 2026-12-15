// Ajo: node tests/avauspaiva.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
const FILE = APP;
const H = (day, ts) => ({ id:'h'+ts, day, date:'2026-12-0'+ts, ts, savedAt: ts, dayName:'x', ex:[] });
const active = (p) => p.evaluate(() => { const b = document.querySelector('.day[aria-selected="true"]'); return b ? b.querySelector('.n').textContent : 'none'; });
(async () => {
  const b = await chromium.launch();
  const errs = [];
  // Local mode
  const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(FILE);
  console.log('L0 no history (keeps saved/default):', await active(p));
  for (const [hist, label] of [[[H(0,1)], 'last = päivä 1'], [[H(0,1),H(1,2)], 'last = päivä 2'], [[H(0,1),H(1,2),H(2,3)], 'last = päivä 3'], [[H(2,3),H(0,1)], 'päivä 3 newest by date, stored first']]) {
    await p.evaluate(h => { localStorage.setItem('sali-syksy26-hist', JSON.stringify(h)); const s = JSON.parse(localStorage.getItem('sali-syksy26-v1')); s.view = 'prog'; s.day = 0; localStorage.setItem('sali-syksy26-v1', JSON.stringify(s)); }, hist);
    await p.reload();
    console.log(`L ${label.padEnd(36)} → opens`, await active(p));
  }
  // Browse to Kehitys and delete a workout: must not jump
  await p.click('.day[data-day="prog"]'); await p.click('.sess .del'); await p.click('.sess .del'); await p.waitForTimeout(200);
  console.log('L delete in Kehitys → stays on', await active(p));

  // Cloud mode: history arrives 800 ms after start; later snapshots must not move the view
  const cloud = async (tapEarly) => {
    const q = await (await b.newContext()).newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await q.addInitScript((docs) => {
      const mk = (ds) => ({ metadata:{fromCache:false}, docs: ds.map(d => ({ id:d.id, data: () => d })) });
      const ref = { orderBy: () => ({ onSnapshot: (cb) => { window.__push = (ds) => cb(mk(ds)); setTimeout(() => cb(mk(docs)), 800); } }), add: async () => ({}) };
      window.claude = { use: async (k) => k === 'db' ? { doc: () => ({ collection: () => ref }) } : k === 'user' ? { id: async () => 'u1' } : null };
    }, [H(0,1), H(1,2)]);
    await q.goto(FILE);
    const before = await active(q);
    if (tapEarly) await q.click('.day[data-day="0"]');
    await q.waitForTimeout(1200);
    const after = await active(q);
    await q.evaluate((ds) => window.__push(ds), [H(0,1), H(1,2), H(2,3)]); await q.waitForTimeout(200);
    console.log(`C tapEarly=${tapEarly}: before load ${before} → after load ${after} → after a later save ${await active(q)}`);
  };
  await cloud(false); await cloud(true);
  console.log('errors', errs);
  await b.close();
})();
