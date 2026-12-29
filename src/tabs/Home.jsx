import { useEffect, useRef, useState } from 'react';
import { Banknote, CloudSun, HandCoins, Ship, Mic, Square, Send, Volume2, VolumeX, Check, X } from 'lucide-react';
import { level } from '../lib/voice.js';
import MicRings from '../components/MicRings.jsx';
import { EligCard, DocsCard, CauseCard, LetterCard, CaseCard, LinkCard, SosCard, SchemeCard } from '../components/Cards.jsx';
import { SAMPLES } from '../lib/data.js';
import { STEPS } from '../lib/agent.js';
import { pick } from '../lib/language.js';
import { DISCLAIMER, Logo, tr } from '../components/ui.jsx';

const LABEL = { idle: ['నొక్కి మాట్లాడండి', 'Tap to speak', 'Nokki matladandi'], listening: ['వింటున్నాను', 'Listening', 'Vintunnanu'], thinking: ['ఆలోచిస్తున్నాను', 'Thinking', 'Aalochistunnanu'], speaking: ['మాట్లాడుతున్నాను', 'Speaking', 'Matladutunnanu'] };
const STYLE = { te: 'తెలుగు', en: 'English', tl: 'Tinglish' };
const Steps = ({ step, l }) => (
  <ol className="flex flex-1 items-center gap-1">{STEPS.map((x, i) => {
    const done = i < step || step === 4, on = i === step && !done, named = on || (step === 4 && i === 4);
    return <li key={i} aria-current={on ? 'step' : undefined} className={`flex items-center gap-1.5 ${named ? 'flex-1' : ''}`}><span className={`grid size-7 shrink-0 place-items-center rounded-full text-[0.875rem] font-bold ${done ? 'bg-act text-white' : on ? 'bg-silver text-navy' : 'border border-silver/50 text-soft'}`}>{done ? <Check size={15} strokeWidth={3} aria-hidden="true" /> : i + 1}</span><span className={`${named ? '' : 'sr-only'} text-[1rem] leading-tight font-bold text-hi`}>{pick(x, l)}</span></li>;
  })}</ol>
);

export default function Home({ s, set, p, l, go, notify, sos, chat, flow, mode, heard, mic, send, stop, replay, editLetter, clear, mute }) {
  const box = useRef(null), held = useRef(0);
  const last = chat[chat.length - 1], chips = mode === 'idle' || mode === 'speaking' ? (last?.from === 'agent' ? last.reply.chips : null) : null;
  useEffect(() => { // show the newest reply from its first line, with its cards below
    const b = box.current; if (!b) return;
    const agent = last?.from === 'agent' && b.querySelector('[data-last]');
    b.scrollTo({ top: agent ? agent.offsetTop - 12 : last ? b.scrollHeight : 0 });
  }, [chat.length, p.id]);

  const micRef = useRef(null);
  useEffect(() => { if (mode !== 'listening') return; let f; const go = () => { micRef.current?.style.setProperty('--v', level().toFixed(2)); f = requestAnimationFrame(go); }; go(); return () => cancelAnimationFrame(f); }, [mode]);
  const down = e => { if (e.button) return; const was = mode; mic.down(); held.current = was === 'listening' ? 0 : Date.now(); };
  const up = () => { if (held.current && Date.now() - held.current > 600) mic.release(); held.current = 0; };
  const samples = <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 xl:grid-cols-4">{SAMPLES[l].map((t, i) => { const I = [Banknote, CloudSun, HandCoins, Ship][i]; return <button key={t} data-sample-q onClick={() => send(t, l)} className="panel flex min-h-12 items-center gap-2 px-2.5 py-1.5 text-left text-[0.9375rem] leading-tight font-semibold text-hi hover:border-teal"><I size={20} className="shrink-0 text-teal" aria-hidden="true" /><span className="flex-1">{t}</span></button>; })}</div>;
  const card = (c, i, m) => {
    const cs = c.id && s.cases.find(x => x.id === c.id);
    if (c.type === 'elig') return <EligCard key={i} r={c.r} l={l} />;
    if (c.type === 'docs') return <DocsCard key={i} r={c.r} l={l} />;
    if (c.type === 'cause') return <CauseCard key={i} r={c.r} l={l} />;
    if (c.type === 'scheme') return <SchemeCard key={i} id={c.id} l={l} />;
    if (c.type === 'letter') return cs && <LetterCard key={i + cs.letter.en.length} c={cs} l={l} onEdit={editLetter} notify={notify} confirm={flow.asking === 'confirm' && flow.draftId === c.id ? () => send({ te: 'అవును, సరిగ్గా ఉంది', en: 'Yes, it is correct', tl: 'Avunu, correct ga undi' }[l], l) : null} />;
    if (c.type === 'case') return cs?.caseId && <CaseCard key={i} c={cs} l={l} go={go} />;
    if (c.type === 'sos') return <SosCard key={i} l={l} sos={sos} />;
    return <LinkCard key={i} to={c.to} l={l} go={go} />;
  };

  const live = mode !== 'idle';
  // The scene stays open a little longer after the reply, so the catch is seen coming aboard.
  const [scene, setScene] = useState(false);
  useEffect(() => { if (live) { setScene(true); return; } const t = setTimeout(() => setScene(false), 4300); return () => clearTimeout(t); }, [live]);
  const talk = chat.length > 0, side = 'grid min-h-14 w-22 shrink-0 content-center justify-items-center gap-1 rounded-xl px-1 text-center text-[0.8125rem] leading-tight font-semibold hover:bg-foam md:w-26 md:text-[0.9375rem] [text-shadow:0_1px_6px_#041524]';
  return (
    <div className="flex h-full flex-col overflow-hidden lg:flex-row-reverse">
      {/* the conversation: a glass card above the sea on phones, beside it on computers */}
      {talk && <section data-chat className="panel mx-2 mt-2 flex min-h-0 flex-1 flex-col overflow-hidden md:mx-4 md:mt-4 lg:mb-4 lg:ml-0 lg:w-[25rem] lg:flex-none xl:w-[29rem]">
        <header className="flex min-h-12 shrink-0 items-center gap-2 border-b border-line py-1 pr-1 pl-3">{flow.step >= 0 ? <Steps step={flow.step} l={l} /> : <b className="flex-1 text-hi">{tr(l, 'సంభాషణ', 'Conversation', 'Conversation')}</b>}<button data-clear onClick={clear} aria-label={tr(l, 'సంభాషణ మూసి కొత్తది మొదలుపెట్టండి', 'Close and start a new conversation', 'Close chesi kotha conversation')} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver hover:bg-foam"><X size={22} aria-hidden="true" /></button></header>
        <div ref={box} className="relative min-h-0 flex-1 overflow-y-auto" aria-live="polite"><div className="flex flex-col gap-3 p-3">
            {chat.map((m, i) => m.from === 'user'
              ? <div key={m.id} className="max-w-[85%] self-end rounded-2xl rounded-br-sm border border-teal/40 bg-[#0b4f58] px-4 py-2.5 text-white"><p className="text-[1.0625rem]">{m.text}</p><small className="text-[0.875rem] text-silver">{STYLE[m.lang]}</small></div>
              : <div key={m.id} data-last={i === chat.length - 1 || undefined} className="flex flex-col gap-3">
                <div className="flex max-w-[96%] rounded-2xl rounded-bl-sm border border-line bg-foam items-start gap-1 self-start py-2 pr-1 pl-4"><div className="flex-1 py-1 text-[1.0625rem]"><p>{m.reply.text[l] || m.text}</p>{m.reply.ai && <p className="mt-1 text-[0.9375rem] text-soft">{tr(l, `${m.reply.ai} సమాధానం. అధికారితో నిర్ధారించుకోండి.`, `Answered by ${m.reply.ai}. Please confirm with an official.`, `${m.reply.ai} answer. Officer tho confirm chesukondi.`)}</p>}
                  {m.reply.sources?.map(q => <a key={q.url} className="mt-1 block text-[0.9375rem] font-semibold break-words text-teal underline" href={q.url} target="_blank" rel="noreferrer">{q.title || q.url}</a>)}</div><button onClick={() => replay(m)} aria-label={tr(l, 'మళ్లీ వినండి', 'Hear it again', 'Malli vinandi')} className="grid size-11 shrink-0 place-items-center rounded-xl text-teal hover:bg-foam"><Volume2 size={22} /></button></div>
                {m.reply.cards?.map((c, k) => card(c, k, m))}
                {i === chat.length - 1 && m.reply.suggest && <div className="grid grid-cols-2 gap-2">{SAMPLES[l].map(t => <button key={t} onClick={() => send(t, l)} className="btn btn-line min-h-12 px-2 py-1 text-left text-[0.9375rem] leading-tight">{t}</button>)}</div>}
              </div>)}
        </div></div>
        {chips?.length > 0 && <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-line p-2.5">{chips.map((c, i) => { const t = pick(c, l); return <button key={t} onClick={() => send(t, l)} className={`btn min-h-12 border border-teal bg-aqua px-2 py-1 text-[1rem] leading-tight text-hi hover:bg-act ${chips.length % 2 && i === chips.length - 1 ? 'col-span-2' : ''}`}>{t}</button>; })}</div>}
      </section>}

      <section className={`flex min-h-0 flex-col items-center px-2 pb-2 text-white md:px-5 md:pb-3 lg:flex-1 ${talk ? 'shrink-0' : 'flex-1'}`}>
        {!talk && <h2 className="mt-3 flex max-w-3xl items-center justify-center gap-2.5 text-center text-balance text-xl leading-snug font-bold text-hi [text-shadow:0_2px_12px_#041524] md:mt-6 md:text-3xl lg:text-4xl"><span className="shrink-0 md:hidden"><Logo size={44} /></span>{tr(l, `నమస్కారం ${pick(p.name, l)}. మీ సమస్య చెప్పండి.`, `Namaskaram ${pick(p.name, l)}. Tell me what you need.`, `Namaskaram ${pick(p.name, l)}. Mee samasya cheppandi.`)}</h2>}
        {/* the boat rides at the bottom edge of this space, just above the microphone */}
        <div data-stage aria-hidden="true" className={`w-full max-w-4xl transition-[height] duration-300 lg:h-auto lg:min-h-0 lg:flex-1 ${talk ? (live || scene ? 'h-28 md:h-44' : 'h-0') : 'min-h-0 flex-1'}`} />
        <div className={`flex w-full items-center justify-center gap-2 md:gap-6 ${talk ? 'pt-5' : 'pt-8'} pb-5 md:pt-10 md:pb-6`}>
          <button data-mute onClick={mute} aria-pressed={s.muted} className={side}>{s.muted ? <VolumeX size={24} className="text-coral" aria-hidden="true" /> : <Volume2 size={24} aria-hidden="true" />}{s.muted ? tr(l, 'గొంతు ఆఫ్', 'Muted', 'Voice off') : tr(l, 'గొంతు ఆన్', 'Voice on', 'Voice on')}</button>
          <span className="relative grid shrink-0 place-items-center"><MicRings mode={mode} />{!live && <i aria-hidden="true" className="halo absolute inset-0 rounded-full border-2 border-teal/60" />}
            <button data-mic ref={micRef} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); mic.down(); } }} aria-label={tr(l, ...LABEL[mode])}
              className={`mic relative grid touch-none place-items-center rounded-full border-4 border-white select-none ${talk ? 'size-20 md:size-28' : 'size-24 md:size-32'} ${live ? 'live' : ''} ${mode === 'listening' ? 'on bg-[radial-gradient(circle_at_35%_28%,#ef5b50,#b81b13)] text-white' : 'bg-[radial-gradient(circle_at_35%_28%,#ffffff,#a9bcc7)] text-navy'}`}><Mic className="size-[46%]" strokeWidth={1.8} aria-hidden="true" /></button></span>
          {mode === 'speaking' || mode === 'thinking'
            ? <button data-stop onClick={stop} className={side}><span className="grid size-9 place-items-center rounded-full bg-red"><Square size={15} fill="currentColor" aria-hidden="true" /></span>{tr(l, 'ఆపండి', 'Stop', 'Aapandi')}</button>
            : <button data-hands onClick={() => set({ handsFree: !s.handsFree })} aria-pressed={s.handsFree} className={side}><span className={`flex h-6 w-11 rounded-full border p-0.5 ${s.handsFree ? 'justify-end border-teal bg-act' : 'border-silver/70 bg-well'}`}><i className="h-full w-[1.15rem] rounded-full bg-white" /></span>{tr(l, 'ఆటో మైక్', 'Hands-free', 'Hands-free')}</button>}
        </div>
        <p role="status" className="text-center text-lg leading-tight font-bold [text-shadow:0_1px_8px_#041524] md:text-2xl">{tr(l, ...LABEL[mode])}</p>
        {mode === 'listening' && <p data-heard className="panel enter mt-2 line-clamp-2 max-w-xl px-4 py-2 text-center text-[1.0625rem] leading-snug font-semibold text-hi md:text-xl">{heard || tr(l, 'చెప్పండి', 'Go ahead', 'Cheppandi')}</p>}
        <div className="mt-3 grid w-full gap-2 md:mt-4 md:gap-3">
          {!talk && !live && samples}
          <form onSubmit={e => { e.preventDefault(); send(s.input); }} className="mx-auto flex w-full max-w-3xl gap-2">
            <input id="say" value={s.input} onChange={e => set({ input: e.target.value })} autoComplete="off" aria-label={tr(l, 'సందేశం టైప్ చేయండి', 'Type a message', 'Message type cheyandi')} placeholder={tr(l, 'లేదా టైప్ చేయండి', 'Or type here', 'Leda type cheyandi')} className="field flex-1" />
            <button aria-label={tr(l, 'పంపండి', 'Send', 'Pampandi')} className="btn-main grid size-13 shrink-0 place-items-center rounded-xl"><Send size={22} /></button>
          </form>
          <p lang="en" className="text-center text-[0.6875rem] leading-tight text-silver md:text-[0.875rem]">{DISCLAIMER}</p>
        </div>
      </section>
    </div>
  );
}
