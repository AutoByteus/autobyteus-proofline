// "Ask about this dossier": a chat thread under the dossier. Every answer claim carries a quote that the backend checked against its source.
import { $, el, reducedMotion } from './dom.js';
import { renderClaim } from './dossier-view.js';
import { ensureFulltext, MAX_ASK_SOURCES, reloadFulltext, setFine } from './fulltext.js';
import { isKeyRefusal, refreshSetupStatus } from './setup-status.js';
import { state } from './state.js';

const MAX_QUESTIONS = 10; // per dossier per page view
const HISTORY_PAIRS = 4;

// Suggested questions that fit what this dossier actually holds.
function suggestions() {
  const sources = state.view?.sources ?? [];
  const has = (re) => sources.some((x) => re.test(`${x.url} ${x.title}`));
  const out = [];
  if (has(/drugs and clinical candidates/i)) out.push('Which drugs are approved?');
  if (has(/clinicaltrials\.gov/i)) out.push('Which trials are recruiting?');
  out.push('What are the main risks?');
  return out.slice(0, 3);
}

function showEmpty() {
  $('ask-out').replaceChildren(el('div', { className: 'chat-empty', id: 'ask-empty' },
    el('p', { className: 'chat-empty-title', textContent: 'Try a question' }),
    el('p', { textContent: 'Answers come from this dossier’s sources, with every quote checked.' }),
    el('div', { className: 'chat-chips' }, ...suggestions().map((q) => el('button', { type: 'button', className: 'chat-chip', textContent: q, onclick: () => { if (!$('ask-go').disabled) ask(q); } })))));
}

const chatNote = (kind, text) => el('div', { className: `chat-note ${kind}`, role: kind === 'limit' ? 'status' : 'alert' }, el('span', { className: 'chat-note-ico', ariaHidden: 'true', textContent: kind === 'limit' ? '⏳' : '!' }), el('span', { textContent: text }));

export function setChatOpen(open) {
  const was = document.body.classList.contains('chat-open');
  document.body.classList.toggle('chat-open', open);
  $('ask-backdrop').hidden = !open;
  if (open) $('ask-q').focus({ preventScroll: true });
  else if (was) $('ask-open').focus({ preventScroll: true });
}

export function hideAsk() {
  $('ask').hidden = true;
  $('ask-bar').hidden = true;
  document.body.classList.remove('has-chat', 'chat-open');
  $('ask-backdrop').hidden = true;
  $('ft').hidden = true;
  $('ft').classList.remove('is-reading');
  $('ft-papers').hidden = true;
  $('ask-out').replaceChildren();
  $('ask-q').value = '';
  if (state.view) { state.view.thread = []; state.view.asked = 0; }
  $('ask-q').disabled = false;
  $('ask-go').disabled = false;
}

export function updateAsk() {
  const v = state.view;
  const on = Boolean(v?.ready && v.sources.length > 0 && v.sources.every((s) => typeof s.text === 'string' && s.text));
  $('ask').hidden = !on;
  $('ask-bar').hidden = !on;
  document.body.classList.toggle('has-chat', on);
  if (!on) return;
  setFine();
  if (!$('ask-out').children.length) showEmpty();
  if (!v.example) ensureFulltext(); // live runs: read the open-access papers right after the dossier appears; saved examples: on first use
}

// A citation number leads to its claim's card in the same answer, which holds the title, the quote and the link: the same in a node and standalone.
function jumpTo(card) {
  card.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  card.focus({ preventScroll: true });
}

let answers = 0; // numbers the answers, so each claim card has an id of its own

function answerCard(data) {
  const turn = (answers += 1);
  const cards = data.claims.map((c, i) => Object.assign(renderClaim(c, i + 1), { id: `ask-claim-${turn}-${i + 1}`, tabIndex: -1 }));
  const cites = data.claims.map((c, i) => el('a', {
    className: 'cite', href: `#${cards[i].id}`, textContent: String(i + 1), title: c.sourceTitle, ariaLabel: `Source ${i + 1}: ${c.sourceTitle}`,
    onclick: (ev) => { ev.preventDefault(); jumpTo(cards[i]); },
  }));
  const m = data.metrics;
  return [
    el('div', { className: 'answer-card' },
      el('p', { className: 'ask-answer' }, data.answer, ' ', el('span', { className: 'cites' }, ...cites)),
      ...cards),
    el('p', { className: 'ask-meta', textContent: `${data.claims.filter((c) => c.verified).length} of ${data.claims.length} claims verified · ${(m.ms / 1000).toFixed(1)} s · ${m.costUsd == null ? '' : `$${m.costUsd.toFixed(4)} · `}${m.tokens.toLocaleString()} tokens` }),
  ];
}

async function ask(question) {
  const v = state.view;
  if (v.asked >= MAX_QUESTIONS) return;
  v.asked += 1;
  $('ask-empty')?.remove();
  $('ask-go').disabled = true;
  $('ask-go').textContent = 'Asking…';
  $('ask-q').value = '';
  const thinkText = el('span', { className: 'think-text', textContent: v.ft ? 'Reading the sources…' : 'Reading full papers…' });
  const think = el('div', { className: 'thinking', role: 'status' }, el('span', { className: 'dots', ariaHidden: 'true' }, el('i'), el('i'), el('i')), thinkText);
  const body = el('div', { className: 'turn-a' }, think);
  $('ask-out').append(el('div', { className: 'turn' }, el('p', { className: 'turn-q', textContent: question }), body));
  const thread = $('ask-out');
  const toEnd = () => thread.scrollTo({ top: thread.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
  toEnd();
  const say = (kind, message) => body.replaceChildren(chatNote(kind, message));
  let phase;
  try {
    await ensureFulltext();
    const papers = v.ft?.papers?.length ?? 0;
    thinkText.textContent = papers ? `Finding passages in ${papers} papers…` : 'Reading the sources…';
    phase = setTimeout(() => { thinkText.textContent = 'Writing the answer and checking quotes…'; }, 2200);
    const sources = v.sources.slice(0, MAX_ASK_SOURCES).map(({ id, url, title, text }) => ({ id, url, title, text }));
    const data = await state.backend.command('ask', { question, target: v.input.target, disease: v.input.disease ?? '', sources, history: v.thread.slice(-HISTORY_PAIRS), paperIds: (v.ft?.papers ?? []).map((p) => p.id) });
    if (!data?.ok) {
      say('error', data?.message ?? 'The question failed. Please try again.');
      if (isKeyRefusal(data?.code)) refreshSetupStatus();
      return;
    }
    if (data.notFound) { v.thread.push({ question, answer: 'Not in the retrieved sources.' }); body.replaceChildren(el('div', { className: 'chat-note neutral' }, el('span', { className: 'chat-note-ico', ariaHidden: 'true', textContent: '∅' }), el('span', { textContent: 'Not in the retrieved sources.' }))); return; }
    v.thread.push({ question, answer: data.answer });
    body.replaceChildren(...answerCard(data));
    if (data.fullText.found < data.fullText.requested) { // the backend no longer has some papers: say so, and read them again for the next question
      body.append(el('p', { className: 'ask-meta', textContent: 'Answered from abstracts; full text is being reloaded.' }));
      reloadFulltext();
    }
  } catch { say('error', 'The connection was interrupted. Please try again.'); } finally {
    clearTimeout(phase);
    toEnd();
    const done = v.asked >= MAX_QUESTIONS;
    $('ask-go').disabled = done;
    $('ask-q').disabled = done;
    $('ask-go').textContent = 'Ask';
    if (done) $('ask-out').append(chatNote('limit', `You have asked ${MAX_QUESTIONS} questions about this dossier. Open or build another dossier to ask more.`));
  }
}

export function wireChat() {
  $('ask-open').addEventListener('click', () => { setChatOpen(true); ensureFulltext(); });
  $('ask-q').addEventListener('focus', () => ensureFulltext());
  $('ask-close').addEventListener('click', () => setChatOpen(false));
  $('ask-backdrop').addEventListener('click', () => setChatOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setChatOpen(false); });
  $('ask-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const q = $('ask-q').value.trim();
    if (q.length >= 3) ask(q);
  });
}
