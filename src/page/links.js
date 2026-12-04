// Source links. Inside a node the page is sandboxed with an opaque origin and without popups (D-07), so a link to a source opens nothing
// there: the title is plain text, and every source is also shown as its URL, as text that can be selected, with a button that copies it.
// Standalone, the title is the link and the URL line is there too.
import { el, safeHref } from './dom.js';

// The origin of a sandboxed page is "null" (the node's CSP sandbox header); a standalone page has its own. Read once.
export const linksOpen = self.origin !== 'null';

const COPY = 'Copy link';

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back to the old route below */ }
  const area = el('textarea', { value: text, readOnly: true });
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(area);
  area.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { area.remove(); }
}

export function copyButton(text) {
  const button = el('button', { type: 'button', className: 'copy', textContent: COPY, title: 'Copy this link', ariaLabel: `Copy the link ${text}` });
  button.addEventListener('click', async () => {
    button.textContent = (await copyText(text)) ? 'Copied' : 'Select the link and copy it';
    setTimeout(() => { button.textContent = COPY; }, 2200);
  });
  return button;
}

// The URL as selectable text, with its copy button.
export const urlLine = (url) => el('span', { className: 'src-url' }, el('code', { textContent: url }), copyButton(url));

// A source's title: the link to it where links open, else the title alone (a link there would be a dead click).
export const sourceTitle = (url, label, title) => (linksOpen
  ? el('a', { href: safeHref(url), target: '_blank', rel: 'noopener noreferrer', textContent: label, title })
  : el('span', { className: 'src-title', textContent: label, title }));
