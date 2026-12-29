// Where each scheme request stands. It comes from the profile and the cases in this app; the person updates the later stages.
import { SCHEMES } from './data.js';
import { evaluate, ISSUE } from './rules.js';
const T = (te, en, tl) => ({ te, en, tl });
export const CORE = Object.keys(SCHEMES);
export const STAGES = [T('అర్హత ఉంది', 'Eligible', 'Eligible'), T('పత్రాలు కావాలి', 'Documents pending', 'Documents pending'), T('దరఖాస్తు చేశారు', 'Applied', 'Apply chesaru'), T('పరిశీలనలో ఉంది', 'Under review', 'Review lo undi'), T('డబ్బు జమైంది', 'Payment credited', 'Dabbu jama ayindi')];
export const LAST = { insurance: T('బీమా అమలులో ఉంది', 'Cover active', 'Cover active undi') };
export const stageName = (id, i) => (i === 4 && LAST[id]) || STAGES[i];

export function track(p, id, cases, manual) {
  const c = cases.find(x => x.profile === p.id && x.scheme === id), r = SCHEMES[id] ? evaluate(p, id, {}, id === 'ban' && p.banAid === 'held' ? 'missing' : 'check') : null;
  const docs = c ? c.docs : r?.docs || [], missing = docs.filter(d => !d.have).map(d => d.id);
  const blocks = (c ? c.issues : r?.issues || []).filter(i => !['apply', 'renew', 'paid', 'trace'].includes(i));
  let stage;
  if (c?.status === 'resolved') stage = 4;
  else if (c?.status === 'submitted') stage = manual === 3 ? 3 : 2;
  else if (!c && manual != null) stage = manual;
  else if (!c && ((id === 'ban' && p.banAid === 'paid') || (id === 'insurance' && p.cover === 'active'))) stage = 4;
  else stage = missing.length || (!c && blocks.length) ? 1 : 0;
  const open = stage < 2;
  return { id, stage, c, missing: open ? missing : [], blocks: open && !(c && !missing.length) ? blocks.map(i => ISSUE[i]) : [], unsure: open && r?.verdict === 'unsure' };
}
