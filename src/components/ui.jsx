import logo from '../assets/logo.webp';
import { ShieldCheck, TriangleAlert, OctagonX, CircleHelp, Ban } from 'lucide-react';

// Every label is given in Telugu, English and Tinglish. Tinglish falls back to English only if it is left out.
export const tr = (l, te, en, tl) => (l === 'te' ? te : l === 'tl' ? tl ?? en : en);
export const fmt = (d, l, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString(l === 'te' ? 'te-IN' : 'en-IN', o);
export const clock = d => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

// The net-and-fish logo. Its size is in rem, so it grows with the rest of the app.
export const Logo = ({ size = 40 }) => <img src={logo} alt="" className="shrink-0 rounded-[24%] border border-teal/40" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} />;

export const STATUS = {
  draft: ['నిర్ధారించని పత్రం', 'Draft, not confirmed', 'Draft, confirm cheyaledu', 'bg-foam text-hi border-line'],
  ready: ['పత్రం సిద్ధం', 'Ready to hand in', 'Ivvadaniki ready', 'bg-ok-l text-ok border-ok/40'],
  action: ['మీ పని మిగిలి ఉంది', 'Action needed', 'Mee pani migili undi', 'bg-sun-l text-sun border-sun/40'],
  submitted: ['సమర్పించారు', 'Submitted', 'Submit chesaru', 'bg-aqua text-teal-d border-teal/40'],
  resolved: ['పరిష్కారమైంది', 'Resolved', 'Solve ayindi', 'bg-ok-l text-ok border-ok/40']
};
export const Badge = ({ s, l }) => <span className={`inline-block shrink-0 rounded border px-2.5 py-0.5 text-[0.9375rem] font-bold ${STATUS[s][3]}`}>{tr(l, ...STATUS[s])}</span>;

export const SEA = {
  safe: { bg: 'bg-[#0d6b41]', I: ShieldCheck, t: ['వేటకు సురక్షితం', 'Safe to Sail', 'Safe to Sail'], d: ['వేటకు వెళ్లవచ్చు. ముందు IMD చూడండి.', 'Suitable for fishing. Check IMD first.', 'Veta ki vellachu. Mundu IMD choodandi.'] },
  care: { bg: 'bg-[#8c5200]', I: TriangleAlert, t: ['అలజడి సముద్రం', 'Rough Sea', 'Rough Sea'], d: ['చిన్న పడవలు ఒడ్డునే ఉండాలి.', 'Small boats should stay ashore.', 'Chinna boats oddune undali.'] },
  unsafe: { bg: 'bg-red', I: OctagonX, t: ['తీవ్ర హెచ్చరిక', 'High Alert', 'High Alert'], d: ['వేటకు వెళ్లకండి.', 'Do not go fishing.', 'Veta ki vellakandi.'] },
  ban: { bg: 'bg-red', I: Ban, t: ['వేట నిషేధం', 'Fishing Ban', 'Fishing Ban'], d: ['మోటారు పడవలు వెళ్లకూడదు.', 'Motor boats must not go out.', 'Motor boats vellakudadu.'] },
  unknown: { bg: 'bg-[#3f5464]', I: CircleHelp, t: ['సమాచారం లేదు', 'No live data', 'Live data ledu'], d: ['వెళ్లే ముందు IMD చూడండి.', 'Check IMD before you leave.', 'Vellemundu IMD choodandi.'] }
};
export const DISCLAIMER = 'Prototype using sample records. Official scheme submission and SMS alerts are simulated.';
