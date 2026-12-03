// The research agent: Nemotron plans tool calls over public databases, then writes a cited dossier;
// every quote is verified against the fetched source text. Emits events through `emit`.
import { createMeter } from './cost.js';
import { ProoflineError } from './errors.js';
import { modelName } from '../shared/model-name.js';
import { TOOLS, createRegistry, runTool, toolResultForModel } from './tools.js';
import { targetIsGrounded, verifyDossier } from './verify.js';

// The per-run budgets (D-05: the per-visitor limits are gone, these stay).
const MAX_TOOL_CALLS = 8;
const LOOP_BUDGET_MS = 45_000;
const RUN_BUDGET_MS = 90_000;
const RUN_TOKEN_CAP = 60_000;
// The hard stop of a run (REQ-009): the writer's budget plus the time a final step may still take. The route owns the timer.
export const HARD_STOP_MS = RUN_BUDGET_MS + 20_000;

const SECTIONS = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];

const PLANNER_SYSTEM = `You are a biomedical research agent preparing an evidence dossier on a drug target. Gather evidence by calling the tools: UniProt (biology), Open Targets (disease links, known drugs), PubMed (literature) and ClinicalTrials.gov (trials). In your first turn call 5 or 6 tools at once, each from a different angle: UniProt and Open Targets for the target; two or three different PubMed queries (for example clinical therapy, resistance or safety, and recent papers with recent=true); ClinicalTrials.gov for the target and, if you know a specific drug against it, for that drug. Use at most ${MAX_TOOL_CALLS} tool calls in total. When you have the results, reply with the single word DONE.`;

const WRITER_SYSTEM = `You write evidence dossiers for biotech analysts. Use ONLY the numbered sources given. Every claim must cite one source id and include a verbatim quote of 5 to 40 words copied exactly from that source's text. Never state anything you cannot quote. If something was not found, say so in the "Risks and open questions" section as a claim about what the sources lack, quoting the nearest relevant source text, or omit it. Reply with JSON only.`;

function writerPrompt({ target, disease }, sources) {
  const block = sources.map((s) => `[${s.id}] ${s.title}\nURL: ${s.url}\n${s.text}`).join('\n\n');
  return `Target: ${target}${disease ? `\nDisease: ${disease}` : ''}

SOURCES
${block || '(no sources were retrieved)'}

Write the dossier as JSON: {"sections":[{"title":"...","claims":[{"text":"one factual sentence","source":"S3","quote":"verbatim 5-40 words from S3"}]}]}
Use exactly these six section titles in this order: ${SECTIONS.map((s) => `"${s}"`).join(', ')}.
Aim for 3 to 5 claims per section, drawing on different sources and kinds of evidence (database entries, papers, trials); the Summary section holds the 3 most important claims. Do not repeat the same claim. Clinical-stage drugs must be described as investigational unless a source says approved.`;
}

function cleanDossier(json, byId) {
  const sections = SECTIONS.map((title) => {
    const found = (json?.sections ?? []).find((s) => String(s.title).toLowerCase().startsWith(title.toLowerCase().slice(0, 6)));
    return { title, claims: [] , raw: found?.claims ?? [] };
  });
  let dropped = 0;
  for (const s of sections) {
    for (const c of s.raw) {
      const source = byId.get(c?.source);
      if (!source || !c.text || !c.quote) { dropped += 1; continue; }
      s.claims.push({ text: String(c.text), source: source.id, url: source.url, sourceTitle: source.title, quote: String(c.quote) });
    }
    delete s.raw;
  }
  return { dossier: { sections }, dropped };
}

async function plan(input, { client, registry, meter, emit, signal, started }) {
  const messages = [
    { role: 'system', content: PLANNER_SYSTEM },
    { role: 'user', content: `Build a dossier on target ${input.target}${input.disease ? ` in ${input.disease}` : ''}. Start by calling tools.` },
  ];
  let toolCalls = 0;
  for (let round = 1; toolCalls < MAX_TOOL_CALLS && Date.now() - started < LOOP_BUDGET_MS && meter.totalTokens() < RUN_TOKEN_CAP / 2; round += 1) {
    const res = await client.chat({ messages, tools: TOOLS, maxTokens: 4000, signal });
    meter.add(res.usage);
    const calls = (res.message.tool_calls ?? []).slice(0, MAX_TOOL_CALLS - toolCalls);
    if (!calls.length) break;
    messages.push({ role: 'assistant', content: res.message.content ?? '', tool_calls: calls });
    const results = await Promise.all(calls.map(async (call) => {
      let args = {};
      try { args = JSON.parse(call.function.arguments || '{}'); } catch { /* invalid arguments run as empty */ }
      emit({ type: 'step', tool: call.function.name, args, status: 'start' });
      const result = await runTool(call.function.name, args, registry, signal);
      emit({ type: 'step', tool: call.function.name, args, status: result.ok ? 'done' : 'failed', count: result.count ?? 0, error: result.error });
      return { call, result };
    }));
    toolCalls += calls.length;
    for (const { call, result } of results) messages.push({ role: 'tool', tool_call_id: call.id, content: toolResultForModel(result) });
    if (round === 1 && !registry.sources.length) break;
  }
  return toolCalls;
}

// If the model makes no usable tool calls, gather deterministically so a run never ends empty.
async function fallbackGather(input, registry, emit, signal) {
  const q = input.disease ? `${input.target} ${input.disease}` : input.target;
  const plan = [
    ['uniprot_lookup', { gene: input.target }],
    ['opentargets_target', { symbol: input.target, disease: input.disease }],
    ['pubmed_search', { query: q }],
    ['trials_search', { term: input.target, condition: input.disease }],
  ];
  await Promise.all(plan.map(async ([tool, args]) => {
    emit({ type: 'step', tool, args, status: 'start', fallback: true });
    const result = await runTool(tool, args, registry, signal);
    emit({ type: 'step', tool, args, status: result.ok ? 'done' : 'failed', count: result.count ?? 0, error: result.error, fallback: true });
  }));
}

function noDataResult(input, { client, meter, prices, toolCalls, started, emit }) {
  const dossier = { sections: SECTIONS.map((title) => ({ title, claims: [] })), noData: `No data found for "${input.target}": UniProt and Open Targets know no gene or protein by that name. Enter a gene symbol such as KRAS and check the spelling.` };
  const metrics = { ...meter.snapshot(prices.get(client.model)), latencyMs: Date.now() - started, toolCalls, sources: 0, claims: 0, verified: 0, droppedUnsourced: 0, usedFallbackGather: true };
  emit({ type: 'dossier', dossier });
  emit({ type: 'metrics', metrics });
  return { input, sources: [], dossier, metrics };
}

// client: the model client of this run; emit: the event channel (it may be called without await); signal: page closed or hard stop.
export async function runAgent(input, { client, emit, signal }) {
  const started = Date.now();
  const registry = createRegistry();
  const meter = createMeter(client.model);
  const prices = await client.prices();

  const toolCalls = await plan(input, { client, registry, meter, emit, signal, started });
  // A model that skipped the databases must not cause a false "no data": look the target up deterministically first.
  if (!targetIsGrounded(registry.names, input.target)) await fallbackGather(input, registry, emit, signal);
  signal?.throwIfAborted(); // a stopped run is not an outage: the signal's owner names it
  const grounded = targetIsGrounded(registry.names, input.target);
  // Neither gene database answered (they were not reached): that is not "no such gene" (FU-001).
  if (!grounded && !registry.geneDatabaseAnswered()) throw new ProoflineError('SOURCES_UNREACHABLE');
  // The event order of the route (C2): status, then sources, then the dossier.
  if (grounded) emit({ type: 'status', message: `${modelName(client.model)} is writing the dossier from ${registry.sources.length} sources, then each quote is checked against its source…` });
  emit({ type: 'sources', sources: grounded ? registry.sources : [] });
  if (!grounded) return noDataResult(input, { client, meter, prices, toolCalls, started, emit });

  const byId = registry.byId();
  const written = await client.chatJson({ maxTokens: 8000, effort: 'low', signal, timeoutMs: Math.max(20_000, RUN_BUDGET_MS - (Date.now() - started)), messages: [{ role: 'system', content: WRITER_SYSTEM }, { role: 'user', content: writerPrompt(input, registry.sources) }] });
  written.usages.forEach((u) => meter.add(u));
  if (!written.json) throw new Error('The model did not return a usable dossier. Please try again.');

  const { dossier, dropped } = cleanDossier(written.json, byId);
  const counts = verifyDossier(dossier, byId);
  const metrics = { ...meter.snapshot(prices.get(client.model)), latencyMs: Date.now() - started, toolCalls: Math.max(toolCalls, 0), sources: registry.sources.length, claims: counts.total, verified: counts.verified, droppedUnsourced: dropped, usedFallbackGather: toolCalls === 0 };
  emit({ type: 'dossier', dossier });
  emit({ type: 'metrics', metrics });
  return { input, sources: registry.sources, dossier, metrics };
}
