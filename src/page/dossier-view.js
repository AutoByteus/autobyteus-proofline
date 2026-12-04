// The dossier on the page: claims with their quote and source, the section list, and the margin navigation.
import { $, el, reducedMotion } from './dom.js';
import { sourceTitle, urlLine } from './links.js';
import { state } from './state.js';

const FAMILIES = { 'www.uniprot.org': 'UniProt', 'platform.opentargets.org': 'Open Targets', 'pubmed.ncbi.nlm.nih.gov': 'PubMed', 'clinicaltrials.gov': 'ClinicalTrials.gov', 'pmc.ncbi.nlm.nih.gov': 'PMC full text' };

function family(source) {
  try { return FAMILIES[new URL(source.url).host] ?? new URL(source.url).host; } catch { return 'Source'; }
}

function shortTitle(title) {
  const t = String(title).replace(/^PubMed \d+ \([^)]*\):\s*/, '').replace(/^UniProt \S+ \([^)]*\):\s*/, '').replace(/^ClinicalTrials\.gov (NCT\d+) \(([^)]*)\)/, '$1 · $2').replace(/^Open Targets \S+( \([^)]*\))?:\s*/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function renderClaim(c, n) {
  const mark = el('span', { className: 'mark', textContent: c.verified ? '✓' : '!', title: c.verified ? 'The quote was found in the source text' : 'The quote was not found in the source text' });
  const body = el('div', {},
    el('p', { className: 'text', textContent: c.text }),
    el('blockquote', { textContent: `“${c.quote}”` }),
    el('div', { className: 'src' }, n ? el('span', { className: 'cite-n', textContent: String(n) }) : null, el('span', { className: 'fam', textContent: family(c) }), sourceTitle(c.url, shortTitle(c.sourceTitle), c.sourceTitle)),
    el('div', { className: 'src-row' }, urlLine(c.url)),
    c.verified ? null : el('div', { className: 'flag', textContent: 'Unverified: this quote was not found in the source text. Treat the claim with care.' }));
  return el('div', { className: `claim${c.verified ? '' : ' unverified'}` }, mark, body);
}

let tocObserver = null;
export function hideToc() {
  $('toc').hidden = true;
  tocObserver?.disconnect();
}

function buildToc(dossier) {
  const items = dossier.sections.map((s, i) => ({ id: `sec-${i}`, title: s.title }));
  $('toc-list').replaceChildren(...items.map((it) => el('li', {}, el('a', { href: `#${it.id}`, textContent: it.title, onclick: (ev) => { ev.preventDefault(); $(it.id)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); } }))));
  $('toc').hidden = false;
  tocObserver?.disconnect();
  tocObserver = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) document.querySelectorAll('#toc-list a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`));
  }, { rootMargin: '-15% 0px -75% 0px' });
  items.forEach((it) => { const node = $(it.id); if (node) tocObserver.observe(node); });
}

export function renderDossier(dossier) {
  const claims = dossier.sections.flatMap((s) => s.claims);
  const verified = claims.filter((c) => c.verified).length;
  if (state.view) { state.view.ready = !dossier.noData; state.view.cited = [...new Set(claims.map((c) => c.source))]; }
  if (dossier.noData) {
    $('r-score').className = 'score low';
    $('r-score').textContent = 'No data found';
    $('sections').replaceChildren(el('div', { className: 'nodata' }, el('b', { textContent: 'No data found' }), el('p', { textContent: dossier.noData }), el('p', { className: 'nodata-hint', textContent: 'Try a gene symbol such as KRAS, or open one of the examples above.' })));
    return;
  }
  const share = claims.length ? verified / claims.length : 0;
  $('r-score').className = `score${share < 0.8 ? ' low' : ''}`;
  $('r-score').textContent = `${share < 0.8 ? '!' : '✓'} ${verified} of ${claims.length} claims verified`;
  $('legend').hidden = false;
  $('sections').replaceChildren(...dossier.sections.map((s, i) => el('section', { className: `sec${i === 0 ? ' lead' : ''}`, id: `sec-${i}` },
    el('h3', {}, s.title, s.claims.length ? el('small', { textContent: `${s.claims.length} claim${s.claims.length === 1 ? '' : 's'}` }) : null),
    ...(s.claims.length ? s.claims.map((c) => renderClaim(c)) : [el('p', { className: 'empty', textContent: 'Nothing found in the retrieved sources.' })]))));
  buildToc(dossier);
}
