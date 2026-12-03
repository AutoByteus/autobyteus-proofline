// The full-text status line and fine print. Every number comes from ONE list: the papers that the "Papers read, with their licences"
// list shows. Nothing here reads a separate total from the server, so the paper count and the passage count cannot disagree.
// The one other number is `found`, how many open-access papers there were to read: it is shown only when it is larger than that list.
export function summarize(papers) {
  const list = Array.isArray(papers) ? papers : [];
  return { papers: list.length, passages: list.reduce((total, p) => total + (Number(p?.passages) || 0), 0) };
}

const plural = (n, one, many) => (n === 1 ? one : many);

export function statusLine(papers, found) {
  const s = summarize(papers);
  if (!s.papers) return 'No open-access full text found for these papers; answers use the abstracts and records.';
  const of = Number(found) > s.papers ? ` of ${Number(found)}` : '';
  return `Read ${s.papers}${of} full ${plural(of ? Number(found) : s.papers, 'paper', 'papers')} (${s.passages} passages) · licence shown per paper`;
}

export function fullTextFine(papers) {
  const n = summarize(papers).papers;
  return n ? `Answers come from the retrieved abstracts, records and ${n} open-access full ${plural(n, 'paper', 'papers')}. Research aid, not medical advice.` : null;
}
