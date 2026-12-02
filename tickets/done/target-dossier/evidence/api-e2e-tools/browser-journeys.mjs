// API-13 browser journeys against a base URL, fresh profile per viewport. usage: node browser-journeys.mjs <baseUrl> <evidenceDir> [--live <target> <disease>] [--tag public]
import { openBrowser } from './cdp.mjs';

const args = process.argv.slice(2);
const base = args[0].replace(/\/$/, ''); const evd = args[1];
const liveIdx = args.indexOf('--live'); const live = liveIdx > 0 ? { target: args[liveIdx + 1], disease: args[liveIdx + 2] } : null;
const tag = args.includes('--tag') ? args[args.indexOf('--tag') + 1] : 'run';
const viewports = [{ name: '1280x720', width: 1280, height: 720 }, { name: '1920x1080', width: 1920, height: 1080 }, { name: 'mobile390x844', width: 390, height: 844, mobile: true }];
const results = [];
const rec = (o) => { results.push(o); console.log(JSON.stringify(o)); };

for (const vp of (args.includes('--only-live') ? [] : viewports)) {
  const b = await openBrowser(vp);
  try {
    await b.goto(`${base}/`);
    const landing = await b.eval(`(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
      return { title: document.title, innerW: innerWidth, innerH: innerHeight, scrollW: document.documentElement.scrollWidth, noticeText: document.querySelector('.notice')?.textContent.trim(), notice: r('.notice'), form: r('#form'), target: r('#target'), go: r('#go'), chips: document.querySelectorAll('#examples .chip').length, h1: document.querySelector('h1')?.textContent }; })()`);
    await b.shot(`${evd}/API-13-${tag}-${vp.name}-landing.png`);
    rec({ step: 'landing', viewport: vp.name, ...landing, noticeAboveFold: landing.notice && landing.notice.bottom <= landing.innerH, formAboveFold: landing.go && landing.go.bottom <= landing.innerH, horizontalOverflow: landing.scrollW > landing.innerW, requestsAtLoad: b.requests.map((r) => new URL(r.url).pathname).filter((p, i, a) => a.indexOf(p) === i) });
    // examples: every chip renders a dossier with header counts matching claim marks, and no model call
    const chipCount = landing.chips;
    for (let i = 0; i < chipCount; i += 1) {
      const before = b.requests.length;
      const idx = await (await fetch(`${base}/examples/index.json`)).json();
      const stem = idx[i].file.replace(/\.json$/, '');
      const name = await b.eval(`(() => { const c = document.querySelectorAll('#examples .chip')[${i}]; c.click(); return c.textContent; })()`);
      await b.waitFor(`location.hash === '#${stem}'`, 8000);
      const ex = await b.eval(`(() => ({ score: document.getElementById('r-score').textContent, claims: document.querySelectorAll('.claim').length, unverified: document.querySelectorAll('.claim.unverified').length, sections: document.querySelectorAll('#sections section').length, metrics: document.getElementById('metrics').textContent, hash: location.hash, sourcesTitle: document.getElementById('sources-title').textContent, notice2: !!document.querySelector('.r-notice') }))()`);
      const reqs = b.requests.slice(before).map((r) => `${r.method} ${new URL(r.url).pathname}`);
      const m = ex.score.match(/(\d+) of (\d+)/);
      rec({ step: 'example', viewport: vp.name, chip: name, ...ex, headerVerified: Number(m?.[1]), headerTotal: Number(m?.[2]), headerMatchesMarks: Number(m?.[2]) === ex.claims && Number(m?.[1]) === ex.claims - ex.unverified, requests: reqs, modelCall: reqs.some((r) => r.includes('/api/run')) });
      if (i === 1) await b.shot(`${evd}/API-13-${tag}-${vp.name}-example-${name.replace(/[^A-Za-z0-9]+/g, '-')}.png`, vp.name !== '1920x1080');
    }
    // deep link: first navigation of a brand-new browser
    const b2 = await openBrowser(vp);
    try {
      await b2.goto(`${base}/#kras-pancreatic-cancer`);
      await b2.waitFor(`/of \d+ claims verified/.test(document.getElementById('r-score').textContent)`, 10000);
      rec({ step: 'deeplink', viewport: vp.name, ...(await b2.eval(`({ title: document.getElementById('r-title').textContent, score: document.getElementById('r-score').textContent, claims: document.querySelectorAll('.claim').length, unverified: document.querySelectorAll('.claim.unverified').length })`)), requests: b2.requests.map((r) => `${r.method} ${new URL(r.url).pathname}`) });
      if (vp.name === '1280x720') await b2.shot(`${evd}/API-13-${tag}-${vp.name}-deeplink-kras.png`);
    } finally { await b2.close(); }
    // eval page
    await b.goto(`${base}/eval`);
    await b.waitFor(`document.querySelectorAll('#table tbody tr').length > 0`, 8000);
    const ev = await b.eval(`({ rows: document.querySelectorAll('#table tbody tr').length, dossierRows: document.querySelectorAll('#dossier-table tbody tr').length, intro: document.getElementById('intro').textContent.slice(0, 160), scrollW: document.documentElement.scrollWidth, innerW: innerWidth, firstRow: document.querySelector('#table tbody tr')?.innerText.replace(/\\s+/g, ' ').slice(0, 160) })`);
    await b.shot(`${evd}/API-13-${tag}-${vp.name}-eval.png`, true);
    rec({ step: 'eval', viewport: vp.name, ...ev, horizontalOverflowPage: ev.scrollW > ev.innerW });
    rec({ step: 'console', viewport: vp.name, consoleMsgs: b.consoleMsgs, exceptions: b.exceptions });
  } finally { await b.close(); }
}

if (live) {
  const b = await openBrowser({ width: 1280, height: 720 });
  try {
    await b.goto(`${base}/`);
    await b.eval(`(() => { document.getElementById('target').value = ${JSON.stringify(live.target)}; document.getElementById('disease').value = ${JSON.stringify(live.disease ?? '')}; document.getElementById('form').requestSubmit(); })()`);
    const t0 = Date.now(); const series = []; let midShot = false;
    for (;;) {
      const s = await b.eval(`({ steps: document.querySelectorAll('#steps li:not(.note)').length, done: document.querySelectorAll('#steps li .ico.done').length, score: document.getElementById('r-score').textContent, btn: document.getElementById('go').textContent, err: document.getElementById('error').hidden ? '' : document.getElementById('error').textContent })`);
      series.push(`${Date.now() - t0}ms steps=${s.steps} done=${s.done} score="${s.score}" btn="${s.btn}"${s.err ? ` err="${s.err}"` : ''}`);
      if (!midShot && s.steps >= 3) { midShot = true; await b.shot(`${evd}/API-13-${tag}-1280x720-live-midrun.png`); }
      if (/of \d+ claims verified|No data found/.test(s.score) || s.err || Date.now() - t0 > 100000) break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    await b.waitFor(`document.getElementById('go').textContent === 'Build dossier'`, 15000);
    const fin = await b.eval(`({ score: document.getElementById('r-score').textContent, claims: document.querySelectorAll('.claim').length, unverified: document.querySelectorAll('.claim.unverified').length, sections: document.querySelectorAll('#sections section').length, metrics: document.getElementById('metrics').textContent, stepsTitle: document.getElementById('steps-title').textContent, sources: document.getElementById('sources-title').textContent, btn: document.getElementById('go').textContent, disabled: document.getElementById('go').disabled, stepsOpen: document.getElementById('steps-box').open })`);
    await b.shot(`${evd}/API-13-${tag}-1280x720-live-final.png`);
    rec({ step: 'live', target: live.target, disease: live.disease, elapsedMs: Date.now() - t0, final: fin, series: series.filter((_, i) => i % 3 === 0 || i === series.length - 1), consoleMsgs: b.consoleMsgs, exceptions: b.exceptions, runRequests: b.requests.filter((r) => r.url.includes('/api/run')).length });
  } finally { await b.close(); }
}
