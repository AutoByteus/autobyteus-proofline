// JATS XML (PubMed Central and Europe PMC full text) -> title, licence and passages of about 800 characters.
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
const text = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot|apos);/g, (m) => ENTITIES[m]).replace(/&#(x?)([0-9a-fA-F]+);/g, (_, hex, n) => String.fromCodePoint(Number.parseInt(n, hex ? 16 : 10))).replace(/\s+/g, ' ').replace(/\s+([.,;:)])/g, '$1').trim();

// Cuts running text into passages of about `target` characters, at sentence ends where possible.
export function splitPassages(raw, target = 800) {
  const out = [];
  let rest = text(raw);
  while (rest.length > target * 1.25) {
    const window = rest.slice(0, target * 1.25);
    const cut = Math.max(window.lastIndexOf('. ', target * 1.25), window.lastIndexOf('; ', target * 1.25));
    const at = cut > target * 0.5 ? cut + 1 : target;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest.length >= 60) out.push(rest);
  return out;
}

function licenceOf(xml) {
  const block = xml.match(/<license\b[\s\S]*?<\/license>/)?.[0] ?? '';
  const tag = xml.match(/<license\b([^>]*)>/)?.[1] ?? '';
  // the licence link sits in an attribute (xlink:href) or in a <ali:license_ref> element, depending on the publisher
  const cc = `${tag} ${block}`.match(/creativecommons\.org\/(?:licenses|publicdomain)\/([a-z-]+)\/?([0-9.]*)/i);
  if (cc) return `CC ${cc[1].toUpperCase()}${cc[2] ? ` ${cc[2]}` : ''}`;
  const note = text(block).slice(0, 140);
  if (note) return note;
  return tag.match(/license-type="([^"]+)"/)?.[1] ?? 'licence not stated in the file';
}

export function parseJats(xml) {
  const title = text(xml.match(/<article-title[^>]*>([\s\S]*?)<\/article-title>/)?.[1] ?? '');
  const licence = licenceOf(xml);
  const bodyXml = (xml.match(/<body\b[\s\S]*?<\/body>/)?.[0] ?? '')
    .replace(/<(fig|table-wrap|ref-list|fn-group|supplementary-material|disp-formula|inline-formula)\b[\s\S]*?<\/\1>/g, ' ');
  const stack = [];
  const paragraphs = [];
  for (const m of bodyXml.matchAll(/<sec\b[^>]*>|<\/sec>|<title\b[^>]*>([\s\S]*?)<\/title>|<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    if (m[0].startsWith('<sec')) stack.push('');
    else if (m[0] === '</sec>') stack.pop();
    else if (m[1] !== undefined) { if (stack.length && !stack.at(-1)) stack[stack.length - 1] = text(m[1]); }
    else if (m[2] !== undefined) paragraphs.push({ section: [...stack].reverse().find(Boolean) ?? 'Text', body: m[2] });
  }
  const passages = [];
  let buffer = '';
  let bufferSection = '';
  const flush = () => { for (const t of splitPassages(buffer)) passages.push({ section: bufferSection, text: t }); buffer = ''; };
  for (const p of paragraphs) {
    if (buffer && p.section !== bufferSection) flush();
    bufferSection = p.section;
    buffer += `${buffer ? ' ' : ''}${text(p.body)}`;
    if (buffer.length >= 800) flush();
  }
  flush();
  return { title, licence, passages };
}
