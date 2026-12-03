// Tool schemas offered to the model, and dispatch to the source modules. Each source item gets a stable id (S1..Sn).
import { uniprotLookup } from './sources/uniprot.js';
import { pubmedSearch } from './sources/pubmed.js';
import { trialsSearch } from './sources/trials.js';
import { opentargetsTarget } from './sources/opentargets.js';

const fn = (name, description, properties, required) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } });

export const TOOLS = [
  fn('uniprot_lookup', 'UniProt: protein function and disease annotations for a human gene symbol.', { gene: { type: 'string', description: 'Human gene symbol, e.g. KRAS' } }, ['gene']),
  fn('opentargets_target', 'Open Targets: disease associations and known drugs / clinical candidates for a target; optionally the association with one disease.', { symbol: { type: 'string' }, disease: { type: 'string', description: 'Optional disease name' } }, ['symbol']),
  fn('pubmed_search', 'PubMed: search literature and get abstracts. Use focused queries (target + disease + topic). Set recent=true for the newest papers.', { query: { type: 'string' }, recent: { type: 'boolean' } }, ['query']),
  fn('trials_search', 'ClinicalTrials.gov: trials with status and phase. term = target or drug name, condition = disease.', { term: { type: 'string' }, condition: { type: 'string' } }, ['term']),
];

const GENE_DATABASES = ['uniprot_lookup', 'opentargets_target']; // the two databases that decide whether a name is a known gene

const RUNNERS = { uniprot_lookup: uniprotLookup, opentargets_target: opentargetsTarget, pubmed_search: pubmedSearch, trials_search: trialsSearch };

export function createRegistry() {
  const sources = [];
  const seen = new Set();
  const names = new Set(); // compact names of the UniProt / Open Targets records retrieved: what the target must match
  const answered = new Set(); // the tools that answered at least once without error
  return {
    sources,
    names,
    markAnswered: (tool) => answered.add(tool),
    geneDatabaseAnswered: () => GENE_DATABASES.some((tool) => answered.has(tool)),
    byId: () => new Map(sources.map((s) => [s.id, s])),
    add(items) {
      const added = [];
      for (const item of items) {
        const key = `${item.url}|${item.title}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const { aliases = [], ...rest } = item;
        aliases.forEach((a) => names.add(a));
        const source = { id: `S${sources.length + 1}`, ...rest };
        sources.push(source);
        added.push(source);
      }
      return added;
    },
  };
}

export async function runTool(name, args, registry, signal) {
  const runner = RUNNERS[name];
  if (!runner) return { ok: false, error: `unknown tool ${name}`, added: [] };
  try {
    const items = await runner(args ?? {}, signal);
    const added = registry.add(items);
    registry.markAnswered(name);
    return { ok: true, count: items.length, added };
  } catch (err) {
    return { ok: false, error: String(err.message ?? err).slice(0, 160), added: [] };
  }
}

// What the planner sees after a tool call: short, enough to choose the next query. Full texts go to synthesis.
export function toolResultForModel(result) {
  if (!result.ok) return `Tool failed: ${result.error}. Continue with other tools.`;
  if (!result.added.length) return 'No results found.';
  return result.added.map((s) => `[${s.id}] ${s.title}\n${s.text.slice(0, 350)}`).join('\n\n');
}
