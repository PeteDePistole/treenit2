// Ajo: node tests/tuonti.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
const CSV = '﻿Päivämäärä;Päivä;Päivän nimi;Jakso;Kehonpaino kg;Liike;Sarja;Toistot / metrit;Yksikkö;Paino kg;Tehty;Arvio;Kommentti\r\n'
  + '2026-12-01;1;Takaketju + työntö;CUT;84,5;Maastaveto;1;7;toistoa;135;kyllä;Lisää painoa;"Hyvä; kevyt"\r\n'
  + '2026-12-01;1;Takaketju + työntö;CUT;84,5;Maastaveto;2;7;toistoa;137,5;kyllä;Lisää painoa;"Hyvä; kevyt"\r\n'
  + '2026-12-01;1;Takaketju + työntö;CUT;84,5;Penkkipunnerrus;1;5;toistoa;95;ei;OK;\r\n'
  + '2026-12-03;2;Etureidet;MAINTENANCE;84,5;Kelkan työntö;1;16;m;64;kyllä;Ei arviota;"\'=kaava ""lainaus"""\r\n';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:400,height:850}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(APP);
  const vis = () => p.evaluate(() => ({ import: !document.getElementById('importBtn').hidden }));
  console.log('day view', JSON.stringify(await vis()));
  await p.click('.day[data-day="prog"]'); await p.waitForTimeout(200);
  console.log('prog view', JSON.stringify(await vis()));
  console.log('order', await p.evaluate(() => [...document.querySelector('.brand-r').children].map(c => c.id || c.className).join(' ')));
  const pick = async (name, text) => {
    await p.setInputFiles('#importFile', { name, mimeType: 'text/csv', buffer: Buffer.from(text, 'utf8') });
    await p.waitForTimeout(400);
    console.log(name, '->', await p.locator('#toast').textContent());
  };
  await pick('treenit.csv', CSV);
  await pick('treenit-uudelleen.csv', CSV);
  await pick('vaara.csv', 'foo;bar\n1;2');
  const h = await p.evaluate(() => JSON.parse(localStorage.getItem('sali-syksy26-hist')).map(({id, ts, savedAt, ...x}) => x));
  console.log('history', JSON.stringify(h));
  console.log('tab', (await p.locator('.day[data-day="prog"]').innerText()).replace('\n', ' '));
  console.log('errors', errs);
  await b.close();
})();
