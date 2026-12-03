// Small DOM helpers. Every model-written or database-written string goes through textContent.
export const $ = (id) => document.getElementById(id);

export const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return node;
};

export const safeHref = (u) => (/^https:\/\//.test(u) ? u : '#');
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
