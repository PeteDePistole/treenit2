// Ajo: node tests/vienti.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const { chromium } = require('playwright');
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const H = (day, ts, date, extra={}) => ({ id:'h'+ts, day, date, ts, savedAt: ts, dayName: ['Takaketju + työntö','Etureidet','Takakyykky'][day], phase:'cut', bw: day===0 ? 84.5 : 84.5, bwCopied: day!==0,
  ex:[{ id:'d'+day+'e0', n: day===1 ? 'Kelkan työntö' : 'Maastaveto', ru: day===1 ? 'm' : null, st:'more', c:'Hyvä; "kevyt" veto\nseuraavaksi 140', sets:[{r:6,w:137.5,d:true},{r:6,w:137.5,d:false}] },
      { id:'d'+day+'e1', n:'=Dippi', st:'', c:'', sets:[{r:8,w:0,d:true}] }], ...extra });
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, mock] of [[400, true], [900, true], [900, false]]) {
    const p = await b.newPage({viewport:{width:w, height:300}}); p.on('pageerror', e => errs.push(e.message));
    await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await p.addInitScript((h) => { window.__H = h; }, [H(0, 1000, '2026-12-08'), H(1, 2000, '2026-12-10')]);
    await p.addInitScript((mock) => {
      localStorage.setItem('sali-syksy26-hist', JSON.stringify(window.__H));
      if (!mock) return;
      window.claude = { use: async (k) => k === 'downloads' ? { save: async ({filename, data}) => { window.__saved = {filename, data}; return {status:'saved'}; } } : (() => { throw new Error('x'); })() };
    }, mock);
    await p.goto(APP); await p.waitForTimeout(300);
    const vis = () => p.evaluate(() => !document.getElementById('exportBtn').hidden);
    const dayVis = await vis();
    await p.click('.day[data-day="prog"]'); await p.waitForTimeout(200);
    const progVis = await vis();
    let pos = '';
    if (progVis) {
      const e = await p.locator('#exportBtn').boundingBox(), c = await p.locator('#phase').boundingBox();
      pos = `export right edge ${Math.round(e.x + e.width)} → gap ${Math.round(c.x - (e.x + e.width))} px → CUT starts ${Math.round(c.x)}`;
      await p.click('#exportBtn'); await p.waitForTimeout(200);
    }
    console.log(`w=${w} downloads=${mock}: day view button ${dayVis ? 'shown' : 'hidden'}, Kehitys ${progVis ? 'shown' : 'hidden'} ${pos}`);
    const s = await p.evaluate(() => window.__saved);
    if (s) { console.log('file:', s.filename, '| BOM:', s.data.charCodeAt(0) === 0xFEFF); console.log(s.data.slice(1)); }
    await p.close();
  }
  console.log('errors', errs);
  await b.close();
})();
