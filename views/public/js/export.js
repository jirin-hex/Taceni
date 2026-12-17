import { esc, fmtDate } from './util.js';

const PAL = {
  dark:  { bg: '#090B12', tx: '#F4F5FA', tx2: '#A1A7B5', line: 'rgba(255,255,255,.12)', a: '#7775FF', c: '#38BDF8', r: '#F04452', glow: .5 },
  light: { bg: '#F5F6FA', tx: '#151923', tx2: '#626B7C', line: 'rgba(21,25,35,.14)', a: '#5B5CE2', c: '#0284C7', r: '#DC3545', glow: .3 }
};
const LABEL = { image: 'IMAGE', video: 'VIDEO', audio: 'AUDIO', pdf: 'PDF', file: 'FILE' };

// Fetches an image and returns a data URL, or '' when it cannot be read
// (for example a remote host without CORS headers). Never throws.
async function embeddable(url) {
  if (!url) return '';
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  } catch (_) { return ''; }
}

function build({ content, createdAt, attachments = [] }, ratio, imgData) {
  const p = PAL[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
  const W = 1080, H = ratio === '9:16' ? 1920 : 1350, tall = ratio === '9:16';
  let text = (content || '').trim();
  const hasText = !!text, hasImg = !!imgData;
  const cap = hasImg ? (tall ? 700 : 360) : 1100;
  if (text.length > cap) text = text.slice(0, cap).trimEnd() + '…';
  const n = text.length;
  const fs = hasImg ? (n < 120 ? 60 : n < 240 ? 46 : 36) : (n < 90 ? 92 : n < 200 ? 72 : n < 400 ? 56 : n < 700 ? 44 : 34);
  const shown = attachments.filter((a, i) => !(hasImg && a === attachments.find((x) => x.kind === 'image' && x.url)));
  const chips = shown.slice(0, 3).map((a) => `<span style="display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:10px 20px;border:1px solid ${p.line};border-radius:999px;font-size:24px;color:${p.tx2}"><b style="color:${p.c};letter-spacing:.1em;font-size:20px">${LABEL[a.kind] || 'FILE'}</b>&nbsp; ${esc(a.name || 'attachment')}</span>`).join('')
    + (shown.length > 3 ? `<span style="padding:10px 6px;font-size:24px;color:${p.tx2}">+${shown.length - 3} more</span>` : '');
  const count = attachments.length;
  const imgH = tall ? 700 : 360;
  const media = hasImg ? `<img src="${imgData}" style="display:block;width:100%;height:${imgH}px;object-fit:cover;border-radius:10px 40px 10px 40px;margin-bottom:34px" alt="">` : '';
  const mid = hasText
    ? `${hasImg ? '' : `<div style="font-family:'Instrument Serif',serif;font-size:220px;line-height:.5;height:110px;color:${p.a}">“</div>`}
       <div style="font-family:'Instrument Serif',serif;font-size:${fs}px;line-height:1.18;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word">${esc(text)}</div>`
    : `<div style="font-family:'Instrument Serif',serif;font-size:96px;line-height:1.05">${count} ${count === 1 ? 'attachment' : 'attachments'}</div>
       <div style="margin-top:18px;font-size:28px;color:${p.tx2}">Sent without a message</div>`;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;left:-20000px;top:0;pointer-events:none';
  wrap.innerHTML = `
  <div style="position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${p.bg};color:${p.tx};font-family:'Plus Jakarta Sans',sans-serif">
    <div style="position:absolute;width:900px;height:900px;left:-300px;top:-320px;border-radius:50%;background:radial-gradient(circle,${p.a},transparent 65%);opacity:${p.glow}"></div>
    <div style="position:absolute;width:800px;height:800px;right:-300px;bottom:-260px;border-radius:50%;background:radial-gradient(circle,${p.c},transparent 65%);opacity:${p.glow}"></div>
    <div style="position:absolute;width:420px;height:420px;right:80px;top:${tall ? 300 : 160}px;border-radius:50%;background:radial-gradient(circle,${p.r},transparent 65%);opacity:${p.glow * .35}"></div>
    <div style="position:absolute;inset:64px;border:1px solid ${p.line};border-radius:12px 64px 12px 64px"></div>
    <div style="position:absolute;inset:130px 120px;display:flex;flex-direction:column">
      <div style="font-family:'Instrument Serif',serif;font-size:68px;line-height:1;margin-bottom:${hasImg ? 40 : 0}px">taceni<span style="color:${p.r}">.</span></div>
      <div style="flex:1;display:flex;flex-direction:column;justify-content:${hasImg ? 'flex-start' : 'center'};min-height:0;overflow:hidden">${media}${mid}</div>
      ${chips ? `<div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:26px">${chips}</div>` : ''}
      <div style="border-top:1px solid ${p.line};padding-top:30px;display:flex;justify-content:space-between;font-size:26px;color:${p.tx2}">
        <span style="letter-spacing:.14em;font-weight:600">ANONYMOUS NOTE</span><span>${esc(fmtDate(createdAt))}</span>
      </div>
    </div>
  </div>`;
  document.body.appendChild(wrap);
  return wrap;
}

/** msg: { content, createdAt, attachments: [{ kind, url, name }] }. Only the first image is embedded, and only if it can be read. */
export async function exportCard(msg, ratio = '4:5') {
  if (!window.htmlToImage) throw new Error('Export library failed to load.');
  const firstImg = (msg.attachments || []).find((a) => a.kind === 'image' && a.url);
  const imgData = firstImg ? await embeddable(firstImg.url) : '';
  const wrap = build(msg, ratio, imgData);
  try {
    if (document.fonts?.ready) await document.fonts.ready;
    const node = wrap.firstElementChild;
    const img = node.querySelector('img'); if (img) await img.decode().catch(() => {});
    let url;
    try {
    url = await window.htmlToImage.toPng(node, {
        pixelRatio: 1,
        cacheBust: true
    });
} catch (firstError) {
    console.error('First export attempt failed:', firstError);

    try {
        url = await window.htmlToImage.toPng(node, {
            pixelRatio: 1,
            skipFonts: true
        });
    } catch (secondError) {
        console.error('Second export attempt failed:', secondError);
        throw secondError;
    }
}
    const a = document.createElement('a');
    a.href = url; a.download = `taceni-${ratio.replace(':', 'x')}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  } finally { wrap.remove(); }
}
