// The research agent: Nemotron plans tool calls over public databases, then writes a cited dossier;
// every quote is verified against the fetched source text. Emits events through `emit`.
import { config } from './config.js';
import { chat, chatJson, getPrices } from './nebius.js';
import { createMeter } from './cost.js';
import { TOOLS, createRegistry, runTool, toolResultForModel } from './tools.js';
import { targetIsGrounded, verifyDossier } from './verify.js';

const SECTIONS = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];

const PLANNER_SYSTEM = `You are a biomedical research agent preparing an evidence dossier on a drug target. Gather evidence by calling the tools: UniProt (biology), Open Targets (disease links, known drugs), PubMed (literature) and ClinicalTrials.gov (trials). In your first turn call 5 or 6 tools at once, each from a different angle: UniProt and Open Targets for the target; two or three different PubMed queries (for example clinical therapy, resistance or safety, and recent papers with recent=true); ClinicalTrials.gov for the target and, if you know a specific drug against it, for that drug. Use at most ${config.maxToolCalls} tool calls in total. When you have the results, reply with the single word DONE.`;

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

async function plan(input, registry, meter, emit, signal, started) {
  const messages = [
    { role: 'system', content: PLANNER_SYSTEM },
    { role: 'user', content: `Build a dossier on target ${input.target}${input.disease ? ` in ${input.disease}` : ''}. Start by calling tools.` },
  ];
  let toolCalls = 0;
  for (let round = 1; toolCalls < config.maxToolCalls && Date.now() - started < config.loopBudgetMs && meter.totalTokens() < config.runTokenCap / 2; round += 1) {
    const res = await chat({ model: config.model, messages, tools: TOOLS, maxTokens: 4000, signal });
    meter.add(res.usage);
    const calls = (res.message.tool_calls ?? []).slice(0, config.maxToolCalls - toolCalls);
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

function noDataResult(input, meter, prices, toolCalls, started, emit) {
  const dossier = { sections: SECTIONS.map((title) => ({ title, claims: [] })), noData: `No data found for "${input.target}": UniProt, Open Targets, PubMed and ClinicalTrials.gov returned nothing that matches it. Check the spelling of the gene or protein symbol.` };
  const metrics = { ...meter.snapshot(prices.get(config.model)), latencyMs: Date.now() - started, toolCalls, sources: 0, claims: 0, verified: 0, droppedUnsourced: 0, usedFallbackGather: true };
  emit({ type: 'dossier', dossier });
  emit({ type: 'metrics', metrics });
  return { input, sources: [], dossier, metrics };
}

export async function runAgent(input, emit, signal) {
  const started = Date.now();
  const registry = createRegistry();
  const meter = createMeter(config.model);
  const prices = await getPrices();

  const toolCalls = await plan(input, registry, meter, emit, signal, started);
  // A model that skipped the databases must not cause a false "no data": look the target up deterministically first.
  if (!targetIsGrounded(registry.sources, input.target)) await fallbackGather(input, registry, emit, signal);
  const grounded = targetIsGrounded(registry.sources, input.target);
  emit({ type: 'sources', sources: grounded ? registry.sources : [] });
  if (!grounded) return noDataResult(input, meter, prices, toolCalls, started, emit);

  emit({ type: 'status', message: `Nemotron is writing the dossier from ${registry.sources.length} sources, then each quote is checked against its source…` });
  const byId = registry.byId();
  const written = await chatJson({ model: config.model, maxTokens: 8000, effort: 'low', signal, timeoutMs: Math.max(20_000, config.runBudgetMs - (Date.now() - started)), messages: [{ role: 'system', content: WRITER_SYSTEM }, { role: 'user', content: writerPrompt(input, registry.sources) }] });
  written.usages.forEach((u) => meter.add(u));
  if (!written.json) throw new Error('The model did not return a usable dossier. Please try again.');

  const { dossier, dropped } = cleanDossier(written.json, byId);
  const counts = verifyDossier(dossier, byId);
  const metrics = { ...meter.snapshot(prices.get(config.model)), latencyMs: Date.now() - started, toolCalls: Math.max(toolCalls, 0), sources: registry.sources.length, claims: counts.total, verified: counts.verified, droppedUnsourced: dropped, usedFallbackGather: toolCalls === 0 };
  emit({ type: 'dossier', dossier });
  emit({ type: 'metrics', metrics });
  return { input, sources: registry.sources, dossier, metrics };
}
