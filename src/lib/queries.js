// The questions a person asked, newest first. Answers to the agent's own questions update the query they belong to.
const SMALL = ['hello', 'thanks', 'again', 'sos'];
const id = () => Math.random().toString(36).slice(2);

export function logQuery(list = [], { text, lang, r, before }) {
  const now = { reply: r.reply.text, sources: r.reply.sources || null, ai: r.reply.ai || null, waiting: !!r.reply.asking, unsure: !!r.unknown && !r.reply.ai };
  const ref = r.effect?.id || r.effect?.draft?.id;
  if (r.follow) return list.map(q => (q.waiting ? { ...q, ...now, ref: ref || q.ref } : q));
  if (SMALL.includes(r.intent)) return list;
  // Something else asked in the middle of a check: the check keeps waiting for its own answer.
  const aside = !!before?.asking && before.asking === r.state.asking && before.scheme === r.state.scheme;
  return [{ id: id(), text, lang, at: Date.now(), ...now, waiting: now.waiting && !aside, ref }, ...list.map(q => (q.waiting && !aside ? { ...q, waiting: false } : q))].slice(0, 60);
}
export function fromChat(chat) {
  const out = []; let asked = null;
  chat.forEach((m, i) => {
    if (m.from !== 'user') return;
    const a = chat[i + 1]?.from === 'agent' ? chat[i + 1].reply : null; if (!a) return;
    const ref = a.cards?.find(c => c.type === 'letter' || c.type === 'case')?.id, now = { reply: a.text, sources: a.sources || null, ai: a.ai || null, waiting: !!a.asking, unsure: false };
    if (asked && out.length) Object.assign(out[0], now, { ref: ref || out[0].ref }); else out.unshift({ id: m.id, text: m.text, lang: m.lang, at: null, ...now, ref });
    asked = a.asking;
  });
  return out.map((q, i) => (i ? { ...q, waiting: false } : q));
}
