// Source links. Inside a node the page is sandboxed without popups (D-07), so a link to a source opens nothing there: every source is
// also shown as its URL, as text that can be selected, with a button that copies it. Standalone, the link itself works too.
import { el, safeHref } from './dom.js';

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back to the old route below */ }
  const area = el('textarea', { value: text, readOnly: true });
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(area);
  area.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { area.remove(); }
}

export function copyButton(text) {
  const button = el('button', { type: 'button', className: 'copy', textContent: 'Copy', title: 'Copy this link', ariaLabel: `Copy the link ${text}` });
  button.addEventListener('click', async () => {
    button.textContent = (await copyText(text)) ? 'Copied' : 'Select the link and copy it';
    setTimeout(() => { button.textContent = 'Copy'; }, 2200);
  });
  return button;
}

// The URL as selectable text, with its copy button.
export const urlLine = (url) => el('span', { className: 'src-url' }, el('code', { textContent: url }), copyButton(url));

export const sourceLink = (url, label, title) => el('a', { href: safeHref(url), target: '_blank', rel: 'noopener noreferrer', textContent: label, title });
