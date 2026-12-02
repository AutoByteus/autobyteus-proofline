// Quote verification: a quote is verified when its normalized text occurs in the normalized source text.
export function normalize(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’“”]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// A quote may contain "..." gaps; every fragment of 3+ words must occur in the source.
export function isQuoteVerified(quote, sourceText) {
  const source = normalize(sourceText);
  const fragments = String(quote ?? '').split(/\.{3}|…/).map(normalize).filter((f) => f.split(' ').length >= 3);
  if (!fragments.length) return false;
  return fragments.every((f) => source.includes(f));
}

export function verifyDossier(dossier, sourcesById) {
  let total = 0;
  let verified = 0;
  for (const section of dossier.sections) {
    for (const claim of section.claims) {
      claim.verified = isQuoteVerified(claim.quote, sourcesById.get(claim.source)?.text);
      total += 1;
      if (claim.verified) verified += 1;
    }
  }
  return { total, verified };
}

// Evidence is about the target when UniProt or Open Targets resolved it (both resolve aliases such as HER2 or p53 and return
// nothing for unknown symbols), or when a retrieved text mentions the target as a whole word. PubMed alone is not enough:
// it turns an unknown symbol plus "cancer therapy" into a million unrelated hits.
const DATABASE_URL = /^https:\/\/(www\.uniprot\.org|platform\.opentargets\.org)\//;

export function targetIsGrounded(sources, target) {
  const wanted = ` ${normalize(target)} `;
  return sources.some((s) => DATABASE_URL.test(s.url) || ` ${normalize(`${s.title} ${s.text}`)} `.includes(wanted));
}
