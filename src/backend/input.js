// Validation of the visitor's target and disease (REQ-1); shared by the live run and the dossier questions.
const TARGET_RE = /^[A-Za-z0-9-]{1,40}$/;
const DISEASE_RE = /^[\p{L}\p{N}\s,'()\-/.]{1,60}$/u;

export function validateInput(body) {
  const target = String(body?.target ?? '').trim();
  const disease = String(body?.disease ?? '').trim();
  if (!TARGET_RE.test(target)) return { error: 'Enter a gene or protein name: up to 40 letters, digits or dashes (for example KRAS).' };
  if (disease && !DISEASE_RE.test(disease)) return { error: 'The disease name may use up to 60 letters, digits and basic punctuation.' };
  return { input: { target, disease: disease || undefined } };
}
