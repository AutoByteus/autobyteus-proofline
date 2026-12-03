// Quote verification: a quote is verified when its normalized text occurs in the normalized source text.
import { compact } from './sources/match.js';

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

// Evidence is about the target when the UniProt or Open Targets record that was retrieved is known by that name
// (gene symbol, synonym, protein name: so HER2 finds ERBB2 and p53 finds TP53). Words such as "cancer" or "test" fail:
// both databases still return their closest hit, and PubMed returns abstracts for any word, so neither counts on its own.
export const targetIsGrounded = (names, target) => names.has(compact(target));
