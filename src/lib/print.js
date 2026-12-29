// Printing works directly on a normal website. Inside Claude's viewer the letter is saved as a printable page instead.
let downloads = null;
export const setDownloads = d => { downloads = d; };
const framed = () => { try { return window.self !== window.top; } catch { return true; } };
export const canPrint = () => !!downloads || !framed();
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const page = c => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(c.caseId || 'Draft letter')}</title><style>body{font:12.5pt/1.55 "Noto Sans Telugu",Georgia,serif;max-width:17cm;margin:2cm auto;padding:0 16px;color:#000}pre{white-space:pre-wrap;font:inherit}aside{border-top:1px solid #999;margin-top:1cm;padding-top:.4cm}</style></head><body>${c.caseId ? `<p>Reference: ${esc(c.caseId)}</p>` : ''}<pre>${esc(c.letter.en)}</pre><aside lang="te">${esc(c.letter.te)}</aside><p><small>Prototype using sample records. Not an official document.</small></p></body></html>`;

export async function saveLetter(c, notify, l) {
  if (downloads) {
    try { await downloads.save({ filename: `${c.caseId || 'draft-letter'}.html`, data: page(c) }); notify(l === 'te' ? 'సేవ్ అయింది. తెరిచి ప్రింట్ చేయండి.' : 'Saved. Open the file to print it.'); }
    catch (e) { if (e?.code !== 'declined') notify(l === 'te' ? 'ఇక్కడ సేవ్ కాలేదు. కాపీ వాడండి.' : 'Could not save here. Use Copy instead.'); }
    return;
  }
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.append(f);
  f.contentDocument.write(page(c)); f.contentDocument.close(); f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000);
}
