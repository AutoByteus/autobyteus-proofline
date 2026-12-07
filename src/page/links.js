// Source links. A source's title is its link, on every page. Inside a node the page is sandboxed and cannot open it itself: the
// Application SDK hands the click to AutoByteus, which asks before it opens the link in the browser. The page does nothing of its own.
import { el, safeHref } from './dom.js';

// `title` is the tooltip. It is left unset when there is none: assigning `undefined` would show the word "undefined".
export const sourceLink = (url, label, title) => el('a', { href: safeHref(url), target: '_blank', rel: 'noopener noreferrer', textContent: label, ...(title && { title }) });
