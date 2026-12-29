import test from 'node:test';
import assert from 'node:assert/strict';
import { assess, cleanRead, namesDiffer, noNumbers, summary } from '../src/lib/documents.js';
import { parseIntent } from '../src/lib/intents.js';
import { step, FRESH } from '../src/lib/agent.js';

const profile = { id: 'me', name: { te: 'R', en: 'R' }, place: { te: 'V', en: 'V' }, age: 42, boat: 'motor', boatNo: 'X', docs: {}, banAid: 'held' }, now = new Date(2026, 11, 29);
const D = (...xs) => xs.map(x => ({ type: x, name: 'Ramesh Sample', ...(x === 'aadhaar' && { yob: 1984 }), ...(x === 'boatreg' && { boat: 'motor' }) }));
const all = ['aadhaar', 'ration', 'fisher', 'passbook', 'boatreg', 'ekyc'], run = (docs, answers = {}, scheme = 'ban') => assess({ scheme, docs, answers, profile, now });
const st = (a, k) => a.checks.find(c => c.key === k)?.status;

test('all documents present', () => { const a = run(D(...all), { bank: 'yes' }); assert.equal(a.verdict, 'potential'); assert.deepEqual(a.missing, []); assert.deepEqual(a.questions, []); });
test('one document missing', () => { const a = run(D(...all.filter(x => x !== 'ration')), { bank: 'yes' }); assert.equal(a.verdict, 'missing'); assert.deepEqual(a.missing, ['ration']); assert.match(summary(a).en, /Missing: Family \(ration\) card/); });
test('details that were not read or answered are to confirm, not met', () => {
  const a = run([{ type: 'aadhaar', name: '' }, { type: 'passbook' }]);
  for (const k of ['age', 'fisher', 'boat', 'ekyc', 'bank']) assert.equal(st(a, k), 'ask', k);
  assert.deepEqual(a.questions, ['boat', 'ekyc', 'bank']);
});
test('Aadhaar and a passbook do not prove e-KYC or the bank link', () => { const a = run(D('aadhaar', 'passbook')); assert.equal(st(a, 'ekyc'), 'ask'); assert.equal(st(a, 'bank'), 'ask'); });
test('"not sure" stays open and is not asked again', () => { const a = run(D(...all), { bank: 'unsure' }); assert.equal(st(a, 'bank'), 'ask'); assert.equal(a.verdict, 'office'); assert.deepEqual(a.questions, []); });
test('a no to e-KYC is a fixable gap', () => { const a = run(D(...all.filter(x => x !== 'ekyc')), { ekyc: 'no', bank: 'yes' }); assert.equal(a.verdict, 'missing'); assert.match(summary(a).en, /complete your e-KYC/); });
test('age outside the limits goes to the office', () => { const a = run([...D('fisher', 'passbook'), { type: 'aadhaar', yob: 1950 }], { boat: 'motor' }); assert.equal(st(a, 'age'), 'no'); assert.equal(a.verdict, 'office'); });
test('income certificate is never called missing when the scheme does not list it', () => ['ban', 'diesel', 'insurance', 'gear', 'kcc'].forEach(s => assert.ok(!run([], {}, s).missing.includes('income'), s)));
test('every scheme and answer gives a report in three languages', () => ['ban', 'diesel', 'insurance', 'gear', 'kcc'].forEach(s => ['motor', 'mech', 'none', 'unsure'].forEach(boat => { const a = run(D('fisher'), { boat }, s), m = summary(a); for (const l of ['te', 'en', 'tl']) assert.ok(m[l].length > 20 && !/undefined/.test(m[l]), s); })));
test('long digit runs are removed', () => { for (const x of ['1234 5678 9012', '1234-5678-9012', '123456789012', '౧౨౩౪ ౫౬౭౮ ౯౦౧౨', 'Ramesh 1234.5678.9012']) assert.doesNotMatch(noNumbers(x), /[\d\u0C66-\u0C6F]{2}/, x); assert.equal(noNumbers('Ward 12'), 'Ward 12'); });
test('the reader answer is cleaned', () => {
  const r = cleanRead({ document_type: 'aadhaar', holder_name: 'Ramesh 1234 5678 9012 <b>', year_of_birth: 'DOB 04/05/1984', valid_until: '2027-03-31', id_last4: '1234 5678 9012', boat_type: null, secret: 'x' }, { holder_name: { confidence: 0.4 }, document_type: { confidence: 0.98 } });
  assert.deepEqual([r.type, r.name, r.yob, r.until, r.last4, r.check], ['aadhaar', 'Ramesh b', 1984, '2027-03-31', '9012', ['name']]); assert.ok(!('secret' in r));
  for (const x of [null, 'text', [], {}]) assert.equal(cleanRead(x).type, 'other');
  assert.equal(cleanRead({ document_type: 'boat_registration', boat_type: 'non-motorised' }).boat, 'none');
});
test('names', () => { assert.ok(!namesDiffer('S. Ramesh', 'RAMESH SURYA')); assert.ok(!namesDiffer('Ramesh', 'రమేష్')); assert.ok(namesDiffer('Ramesh Kumar', 'Lakshmi Devi')); assert.equal(run([{ type: 'aadhaar', name: 'Ramesh' }, { type: 'passbook', name: 'Lakshmi' }]).notes.length, 1); });
test('asking to check documents opens the page, asking which are needed does not', () => {
  for (const t of ['check my documents', 'నా పత్రాలు చూడు', 'naa patralu choodandi', 'నా పత్రాలు చూడండి']) assert.equal(parseIntent(t).name, 'mydocs', t);
  for (const t of ['What documents do I need for insurance', 'ye documents kavali']) assert.equal(parseIntent(t).name, 'docs', t);
  assert.equal(step({ text: 'నా పత్రాలు చూడు', state: FRESH, profile: 'ramesh' }).effect.type, 'documents');
});

// The backend helper, against a stand-in for Sarvam.
async function withSarvam(statuses, results, f, job = 201) {
  const { createServer } = await import('node:http'); let n = 0; const seen = [];
  const s = createServer((q, r) => { seen.push(q.method + q.url); q.resume(); const j = (o, c = 200) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }; q.on('end', () => (q.method === 'POST' ? j({ job_id: 'j1', status: 'pending' }, job) : q.url.endsWith('/status') ? j({ status: statuses[Math.min(n++, statuses.length - 1)] }) : j(results))); });
  await new Promise(d => s.listen(0, d)); process.env.SARVAM_BASE_URL = `http://localhost:${s.address().port}`; process.env.SARVAM_API_KEY = 'k';
  try { return await f(await import('../server/sarvam.js?' + Math.random()), seen); } finally { s.closeAllConnections(); s.close(); }
}
const pic = [new Uint8Array([255, 216, 255]), 'image/jpeg', 'jpg'];
test('reading: waits for the job, then collects', () => withSarvam(['pending', 'completed'], { result: { document_type: 'aadhaar' }, annotations: {} }, async (m, seen) => { assert.equal((await m.readDocument(...pic)).values.document_type, 'aadhaar'); assert.equal(seen.length, 4); }));
test('reading: a failed job is an error', () => withSarvam(['failed'], {}, m => assert.rejects(m.readDocument(...pic), /failed/)));
test('reading: a refused request is an error', () => withSarvam([], {}, m => assert.rejects(m.readDocument(...pic), /answered 429/), 429));
test('reading: a slow job stops in time', () => withSarvam(['pending'], {}, m => assert.rejects(m.readDocument(...pic, 2500), /too long/)));
