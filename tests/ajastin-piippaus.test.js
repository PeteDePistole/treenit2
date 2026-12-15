// Ajo: node tests/ajastin-piippaus.test.js [polku/treenit.html]  (vaatii Playwrightin ja Chromiumin)
const APP = require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'treenit.html'))).href;
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.__off = 0; const dn = Date.now.bind(Date); Date.now = () => dn() + window.__off;
    const AC = window.AudioContext;
    window.AudioContext = class extends AC { constructor(...a){ super(...a); window.__ctx = this; } };
    window.__osc = [];
    const st = AudioScheduledSourceNode.prototype.start, sp = AudioScheduledSourceNode.prototype.stop;
    AudioScheduledSourceNode.prototype.start = function(when){ if(this instanceof OscillatorNode){ this.__when = when; window.__osc.push(this); } return st.apply(this, arguments); };
    AudioScheduledSourceNode.prototype.stop = function(when){ if(this instanceof OscillatorNode && when === undefined) this.__cancelAt = this.context.currentTime; return sp.apply(this, arguments); };
    window.__wake = 0; window.__wakeRel = 0;
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { window.__wake++; const t = new EventTarget(); t.release = async () => { window.__wakeRel++; t.dispatchEvent(new Event('release')); }; return t; } } });
  });
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(APP);
  const report = (label) => p.evaluate((label) => {
    const now = window.__ctx ? window.__ctx.currentTime : 0;
    const live = window.__osc.filter(o => o.__cancelAt === undefined || o.__cancelAt >= o.__when);
    const pending = live.filter(o => o.__when > now).map(o => +(o.__when - now).toFixed(1));
    const played = live.filter(o => o.__when <= now).length;
    const el = ((Date.now() - 0) / 1000);
    return `${label.padEnd(44)} timer ${document.getElementById('restTime').textContent}  pending(s from now) [${pending.join(', ')}]  played ${played}  ctx ${window.__ctx && window.__ctx.state}  wake ${window.__wake}/${window.__wakeRel}  ping ${document.getElementById('rest').classList.contains('ping')}`;
  }, label);
  const vis = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const jump = (s) => p.evaluate(s => { window.__off += s*1000; }, s);

  await p.click('.set [data-act="done"]'); await p.waitForTimeout(300);
  console.log(await report('A start'));
  await jump(89); await vis(); await p.waitForTimeout(100);
  console.log(await report('B wall +89 s, back on page → re-synced'));
  await p.waitForTimeout(2000);
  console.log(await report('B2 after 1:30 passed (2 s real)'));
  await vis(); await p.waitForTimeout(100);
  console.log(await report('B3 re-sync again → 1:30 not repeated'));
  await p.evaluate(() => window.__ctx.suspend()); await p.waitForTimeout(200);
  await jump(40); await p.evaluate(() => window.__ctx.resume()); await p.waitForTimeout(400);
  console.log(await report('C sound off across 2:00 (>5 s late) → skipped'));
  await p.evaluate(() => window.__ctx.suspend()); await p.waitForTimeout(200);
  await jump(18.5); await p.evaluate(() => window.__ctx.resume()); await p.waitForTimeout(150);
  console.log(await report('D sound back 1-2 s after 2:30 → plays now'));
  await p.waitForTimeout(1200);
  console.log(await report('D2 after it played'));
  await jump(5); await p.waitForTimeout(700);
  console.log(await report('E past 2:35 → screen lock released'));
  await p.click('#restStop');
  // Restart, then stop right away: nothing should remain scheduled
  await p.click('.set [data-act="done"]'); await p.click('.set [data-act="done"]'); await p.waitForTimeout(200);
  console.log(await report('F restarted'));
  await p.click('#restStop'); await p.waitForTimeout(200);
  console.log(await report('G Lopeta → all cancelled'));
  console.log('errors', errs);
  await b.close();
})();
