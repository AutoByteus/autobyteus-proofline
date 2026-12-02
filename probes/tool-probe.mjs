// Probe: does nemotron-3-super support OpenAI-style tool calls on Token Factory?
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const t = Date.now();
const r = await fetch('https://api.tokenfactory.nebius.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.NEBIUS_API_KEY}` }, body: JSON.stringify({
  model: process.argv[3], max_tokens: 2000, temperature: 0,
  messages: [{ role: 'user', content: 'Build an evidence dossier on the drug target EGFR in lung cancer. Call the tools you need first.' }],
  tools: ['search_pubmed', 'search_trials', 'get_uniprot'].map((name) => ({ type: 'function', function: { name, description: `${name} public database`, parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } })),
}) });
const d = await r.json(); const m = d.choices?.[0]?.message || {};
console.log(r.status, Date.now() - t, 'ms', JSON.stringify(m.tool_calls || m.content || d).slice(0, 700), JSON.stringify(d.usage?.completion_tokens));
