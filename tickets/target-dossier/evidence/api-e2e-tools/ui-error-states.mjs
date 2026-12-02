import { openBrowser } from './cdp.mjs';
const [base, evd] = process.argv.slice(2);
const b = await openBrowser({ width: 1280, height: 720 });
const out = [];
const submit = (t, d = '') => b.eval(`(() => { document.getElementById('target').value = ${JSON.stringify(t)}; document.getElementById('disease').value = ${JSON.stringify(d)}; document.getElementById('form').requestSubmit(); })()`);
const state = () => b.eval(`({ error: document.getElementById('error').hidden ? '' : document.getElementById('error').textContent, resultHidden: document.getElementById('result').hidden, score: document.getElementById('r-score').textContent, sections: document.getElementById('sections').innerText.slice(0, 220), btn: document.getElementById('go').textContent, chips: document.querySelectorAll('#examples .chip').length })`);
try {
  await b.goto(`${base}/`);
  await submit('two words'); await b.waitFor(`!document.getElementById('error').hidden`, 8000); out.push({ step: 'invalid target in the form', ...(await state()) });
  await b.shot(`${evd}/API-19-ui-invalid-input-message.png`);
  await submit('hello'); await b.waitFor(`document.getElementById('r-score').textContent.includes('No data')`, 60000); out.push({ step: 'junk word -> no-data view', ...(await state()) });
  await b.shot(`${evd}/API-19-ui-no-data-hello.png`);
  await submit('KRAS', 'pancreatic cancer'); await b.waitFor(`!document.getElementById('error').hidden && document.getElementById('go').textContent === 'Build dossier'`, 15000); out.push({ step: '2nd live run from the same visitor (limit 1/hour on this instance)', ...(await state()) });
  await b.shot(`${evd}/API-19-ui-limit-message.png`);
  await b.eval(`document.querySelector('#examples .chip').click()`); await b.waitFor(`/of \\d+ claims verified/.test(document.getElementById('r-score').textContent)`, 8000); out.push({ step: 'example still opens after the limit message', ...(await state()) });
  out.push({ consoleMsgs: b.consoleMsgs, exceptions: b.exceptions });
} finally { await b.close(); }
for (const o of out) console.log(JSON.stringify(o));
