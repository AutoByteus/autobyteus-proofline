// ClinicalTrials.gov API v2: trials with status, phase, conditions and interventions.
import { clip, getJson } from './http.js';

const FIELDS = 'NCTId,BriefTitle,OverallStatus,Phase,Condition,InterventionName,BriefSummary';

export async function trialsSearch({ term, condition }, signal) {
  const params = new URLSearchParams({ pageSize: '8', fields: FIELDS, 'query.term': String(term ?? '').slice(0, 200) });
  if (condition) params.set('query.cond', String(condition).slice(0, 200));
  const data = await getJson(`https://clinicaltrials.gov/api/v2/studies?${params}`, { signal });
  return (data.studies ?? []).map((s) => {
    const p = s.protocolSection ?? {};
    const nct = p.identificationModule?.nctId;
    const phases = (p.designModule?.phases ?? []).join('/') || 'phase not stated';
    const interventions = (p.armsInterventionsModule?.interventions ?? []).map((i) => i.name).join(', ');
    const text = `${p.identificationModule?.briefTitle}. Status: ${p.statusModule?.overallStatus}. Phase: ${phases}. Conditions: ${(p.conditionsModule?.conditions ?? []).join(', ')}. Interventions: ${interventions}. ${p.descriptionModule?.briefSummary ?? ''}`;
    return { url: `https://clinicaltrials.gov/study/${nct}`, title: `ClinicalTrials.gov ${nct} (${p.statusModule?.overallStatus}, ${phases})`, text: clip(text, 1200) };
  }).filter((x) => x.title.includes('NCT'));
}
