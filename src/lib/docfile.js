// Gets a photo or PDF ready to send, and draws the sample documents. Images stay in memory only.
const MAX = 4e6;
const bad = code => Object.assign(new Error(code), { code });
export async function prepare(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '')) { if (file.size > MAX) throw bad('size'); return new Blob([file], { type: 'application/pdf' }); }
  if (file.type && !file.type.startsWith('image/')) throw bad('type');
  let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw bad('type'); }
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.width * k)), height: Math.max(1, Math.round(img.height * k)) }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close();
  const b = await new Promise(d => c.toBlob(d, 'image/jpeg', 0.85)); if (!b) throw bad('type'); if (b.size > MAX) throw bad('size');
  return b;
}

const EMPTY = { name: '', yob: null, district: '', active: null, boat: null, until: null, account: null, last4: null, check: [] };
// Invented people and numbers. "read" is a stored result, used when the live reader cannot be reached, and labelled as such.
export const SAMPLE_DOCS = [
  { title: 'Fisher ID Card', rows: [['Name', 'Ramesh Sample'], ['Year of birth', '1984'], ['District', 'Visakhapatnam'], ['Registration status', 'Active'], ['Card number', 'XXXX XXXX 0000']], read: { ...EMPTY, type: 'fisher', name: 'Ramesh Sample', yob: 1984, district: 'Visakhapatnam', active: 'yes', last4: '0000' } },
  { title: 'Aadhaar Card', rows: [['Name', 'Ramesh Sample'], ['Year of birth', '1984'], ['District', 'Visakhapatnam'], ['Number', 'XXXX XXXX 0000']], read: { ...EMPTY, type: 'aadhaar', name: 'Ramesh Sample', yob: 1984, district: 'Visakhapatnam', last4: '0000' } },
  { title: 'Bank Passbook', rows: [['Account holder', 'Ramesh Sample'], ['Bank', 'Sample Bank'], ['Branch', 'Visakhapatnam'], ['Account number', 'XXXX XXXX 0000']], read: { ...EMPTY, type: 'passbook', name: 'Ramesh Sample', district: 'Visakhapatnam', account: true, last4: '0000' } }
];
export function drawSample({ title, rows }) {
  const c = Object.assign(document.createElement('canvas'), { width: 1000, height: 630 }), g = c.getContext('2d');
  g.fillStyle = '#f4f7f8'; g.fillRect(0, 0, 1000, 630); g.fillStyle = '#1f6f78'; g.fillRect(0, 0, 1000, 110);
  g.fillStyle = '#fff'; g.font = '700 50px Arial, sans-serif'; g.fillText(title, 44, 73);
  g.save(); g.translate(500, 390); g.rotate(-0.38); g.textAlign = 'center'; g.fillStyle = 'rgb(196 35 27 / .15)'; g.font = '800 210px Arial, sans-serif'; g.fillText('SAMPLE', 0, 70); g.restore();
  rows.forEach(([k, v], i) => { const y = 195 + i * 78; g.fillStyle = '#48606d'; g.font = '400 32px Arial, sans-serif'; g.fillText(k, 44, y); g.fillStyle = '#041524'; g.font = '700 36px Arial, sans-serif'; g.fillText(v, 400, y); });
  g.fillStyle = '#c4231b'; g.font = '700 24px Arial, sans-serif'; g.fillText('SAMPLE ONLY. NOT A REAL DOCUMENT.', 44, 605);
  return new Promise(d => c.toBlob(d, 'image/jpeg', 0.9));
}
