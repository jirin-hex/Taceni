import { api } from './api.js';
import { $, $$, esc, fmtBytes, fmtDate, icons, reduced, el } from './util.js';
import { initTheme } from './theme.js';
import { reveal, revealMedia } from './anim.js';
import { exportCard } from './export.js';

const gs = !reduced && window.gsap;
const S = { list: [], filter: 'all', open: null, delId: null };
const grid = $('#grid');

initTheme(); icons();
if (gs) reveal('header, #top', { y: 30, stagger: .12 });

const toLogin = (e) => (e.status === 401 || e.status === 403) && (location.replace('login.html'), true);
const banner = (t) => { const b = $('#banner'); b.textContent = t || ''; b.classList.toggle('hidden', !t); };
const hasRead = () => S.list.some((m) => typeof m.read === 'boolean');

/* ---------- list ---------- */
async function load() {
  banner(''); $('#loading').classList.remove('hidden');
  try {
    S.list = (await api.list()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    render(true);
  } catch (e) { if (!toLogin(e)) banner(e.message); }
  finally { $('#loading').classList.add('hidden'); }
}

function counts() {
  const t = S.list.length, hr = hasRead();
  const unread = S.list.filter((m) => m.read === false).length;
  $('#n-total').textContent = t;
  $('#stats').textContent = hr ? `${unread} unread, ${t - unread} read` : '';
  $$('#tabs [data-f]').forEach((b) => { b.hidden = b.dataset.f !== 'all' && !hr; b.setAttribute('aria-pressed', b.dataset.f === S.filter); });
}

function cardHTML(m, i) {
  const vis = m.attachments.filter((a) => (a.kind === 'image' || a.kind === 'video') && a.url);
  const rest = m.attachments.filter((a) => !vis.includes(a));
  const n = m.content.length;
  const size = n < 90 ? 'text-[2rem] leading-[1.12]' : n < 240 ? 'text-2xl leading-snug' : 'text-xl leading-snug';
  const body = m.content ? `<p class="serif ${size} line-clamp-6 whitespace-pre-wrap break-words">${esc(m.content)}</p>` : '<p class="serif text-xl italic text-tx3">Media only</p>';
  const mediaHTML = vis.length ? `<div class="mt-4">${mediaTag(vis[0], 'h-44 object-cover')}</div>` : '';
  const chips = rest.map((a) => `<span class="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs text-tx2"><i data-lucide="${a.kind === 'audio' ? 'music' : 'file-text'}" class="h-3 w-3"></i>${esc(a.name.slice(0, 22))}</span>`).join('');
  return `<article class="note ${['r-a', 'r-b', 'r-c'][i % 3]}" data-id="${esc(m.id)}">
    <div class="mb-4 flex items-center justify-between text-xs text-tx3">
      <span class="flex items-center gap-2">${m.read === false ? '<span class="dot-unread" title="Unread"></span><span class="font-semibold text-crimson">Unread</span>' : m.read ? 'Read' : ''}</span>
      <time>${esc(fmtDate(m.createdAt))}</time>
    </div>
    ${body}${mediaHTML}
    ${chips ? `<div class="mt-4 flex flex-wrap gap-2">${chips}</div>` : ''}
    <div class="mt-5 flex items-center justify-between text-xs text-tx3">
      <span class="flex items-center gap-1.5"><i data-lucide="${m.attachments.length ? 'paperclip' : 'align-left'}" class="h-3.5 w-3.5"></i>${m.attachments.length ? m.attachments.length + (m.attachments.length > 1 ? ' attachments' : ' attachment') : 'Text only'}</span>
      <button class="open font-semibold text-accent">Read</button>
    </div></article>`;
}
function mediaTag(a, cls = '') {
  const tag = a.kind === 'video'
    ? `<video class="blurmedia ${cls}" src="${esc(a.url)}" preload="metadata" muted playsinline></video>`
    : `<img class="blurmedia ${cls}" src="${esc(a.url)}" alt="" loading="lazy">`;
  return `<div class="mediaw" data-media>${tag}<button type="button" class="veil" data-reveal><span><i data-lucide="eye" class="mr-1 inline h-3.5 w-3.5"></i>Tap to reveal media</span></button></div>`;
}

function render(animate) {
  counts();
  const rows = S.list.filter((m) => S.filter === 'all' || (S.filter === 'unread' ? m.read === false : m.read === true));
  $('#empty').classList.toggle('hidden', rows.length > 0);
  grid.innerHTML = rows.map(cardHTML).join('');
  icons();
  if (animate && gs) {
    gs.from('.note', { y: 50, opacity: 0, duration: .9, ease: 'expo.out', stagger: .07 });
    if (!rows.length) gs.fromTo('#orb', { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.2, ease: 'elastic.out(1,.5)' });
  }
}

grid.addEventListener('click', (e) => {
  const rv = e.target.closest('[data-reveal]');
  if (rv) return revealMedia(rv.closest('[data-media]'));
  if (e.target.closest('.open')) openReader(e.target.closest('.note').dataset.id);
});
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { S.filter = b.dataset.f; render(true); } });
$('#refresh').addEventListener('click', load);
$('#logout').addEventListener('click', async () => {
  try { await api.logout(); } catch (_) { /* cookie may already be cleared */ }
  location.replace('login.html');
});

/* ---------- reader ---------- */
async function openReader(id) {
  const m = S.list.find((x) => x.id === id); if (!m) return;
  S.open = id;
  const r = $('#reader'), first = r.classList.contains('hidden');
  paint(m);
  if (first) {
    r.classList.remove('hidden');
    if (gs) { gs.from('#r-back', { opacity: 0, duration: .4 }); gs.from('#r-panel', { xPercent: 100, duration: .7, ease: 'expo.out' }); gs.from('#r-body > *', { y: 24, opacity: 0, stagger: .08, delay: .25, duration: .7, ease: 'power3.out' }); }
    $('#r-close').focus();
  }
  try {
    const full = await api.get(id);
    if (full.content !== undefined) m.content = full.content || m.content;
    if (full.createdAt) m.createdAt = full.createdAt;
    if (typeof full.read === 'boolean') m.read = full.read;
    if (full.attachments.length) m.attachments = full.attachments;
    if (S.open === id) paint(m);
  } catch (e) { if (toLogin(e)) return; banner('The full note could not be loaded: ' + e.message); }
  counts(); if (typeof m.read === 'boolean') refreshCard(m);
}

function refreshCard(m) {
  const card = grid.querySelector(`[data-id="${CSS.escape(m.id)}"]`); if (!card) return;
  const i = [...grid.children].indexOf(card);
  card.outerHTML = cardHTML(m, i); icons();
}
function paint(m) {
  const body = $('#r-body');
  const atts = m.attachments.map((a, i) => {
    const meta = `<div class="mt-2 flex items-center justify-between gap-3 text-xs text-tx3"><span class="truncate">${esc(a.name)}${a.size ? ' · ' + fmtBytes(a.size) : ''}</span>${a.url ? `<a class="btn-ghost !px-3 !py-1.5" href="${esc(a.url)}" target="_blank" rel="noopener" download="${esc(a.name)}"><i data-lucide="download" class="h-3.5 w-3.5"></i>Download</a>` : ''}</div>`;
    if (!a.url) return `<li class="chip"><span class="th"><i data-lucide="file-x" class="h-4 w-4"></i></span><span class="text-sm">${esc(a.name)}<br><span class="text-xs text-tx3">No file address in the response</span></span></li>`;
    if (a.kind === 'image' || a.kind === 'video') return `<li>${mediaTag(a, 'max-h-[60vh] w-full object-contain')}${meta}</li>`;
    if (a.kind === 'audio') return `<li><div data-audio="${i}"></div>${meta}</li>`;
    return `<li><a class="chip" href="${esc(a.url)}" target="_blank" rel="noopener"><span class="th"><i data-lucide="file-text" class="h-4 w-4"></i></span><span class="text-sm">${esc(a.name)}</span></a>${meta}</li>`;
  }).join('');
  body.innerHTML = `
    <div class="flex items-center gap-3 text-xs text-tx3">${m.read === false ? '<span class="dot-unread"></span><b class="text-crimson">Unread</b>' : m.read ? '<span>Read</span>' : ''}<time>${esc(fmtDate(m.createdAt))}</time></div>
    ${m.content ? `<p class="serif mt-6 whitespace-pre-wrap break-words text-[clamp(2rem,5vw,3.4rem)] leading-[1.1]">${esc(m.content)}</p>` : '<p class="serif mt-6 text-3xl italic text-tx3">This note has no text.</p>'}
    ${atts ? `<ul class="mt-10 grid gap-6">${atts}</ul>` : ''}
    <div class="mt-12 flex flex-wrap gap-2 border-t border-line pt-6">
      <button class="btn-ghost" data-x="4:5"><i data-lucide="image-down" class="h-4 w-4"></i>Export 4:5</button>
      <button class="btn-ghost" data-x="9:16"><i data-lucide="smartphone" class="h-4 w-4"></i>Export story 9:16</button>
    </div>`;
  $$('[data-audio]', body).forEach((d) => d.replaceWith(player(m.attachments[+d.dataset.audio])));
  icons();
}
$('#r-body').addEventListener('click', async (e) => {
  const rv = e.target.closest('[data-reveal]'); if (rv) return revealMedia(rv.closest('[data-media]'));
  const x = e.target.closest('[data-x]'); if (!x) return;
  const m = S.list.find((q) => q.id === S.open); x.disabled = true;
  try { await exportCard(m, x.dataset.x); } catch (_) { banner('The image could not be created.'); }
  x.disabled = false;
});
function closeReader() {
  const r = $('#reader'); S.open = null; $$('audio', r).forEach((a) => a.pause());
  const done = () => r.classList.add('hidden');
  gs ? gs.to('#r-panel', { xPercent: 100, duration: .45, ease: 'power3.in', onComplete: () => { done(); gs.set('#r-panel', { clearProps: 'all' }); } }) : done();
}
$('#r-close').addEventListener('click', closeReader);
$('#r-back').addEventListener('click', closeReader);

/* ---------- audio player ---------- */
function player(a) {
  const bars = 36; let seed = [...a.name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const hs = Array.from({ length: bars }, () => { seed = (seed * 1664525 + 1013904223) >>> 0; return 18 + (seed % 82); });
  const p = el(`<div class="player"><audio preload="metadata" src="${esc(a.url)}"></audio>
    <button type="button" class="play" aria-label="Play"><i data-lucide="play" class="h-4 w-4"></i></button>
    <div class="wave" role="slider" aria-label="Seek" tabindex="0">${hs.map((h) => `<i style="height:${h}%"></i>`).join('')}</div>
    <span class="w-[5.5rem] text-right text-xs tabular-nums text-tx2"><b class="cur">0:00</b> / <span class="dur">–:––</span></span>
    <input class="vol" type="range" min="0" max="1" step=".05" value="1" aria-label="Volume"></div>`);
  const au = p.querySelector('audio'), btn = p.querySelector('.play'), wave = p.querySelector('.wave'), bs = [...wave.children];
  const t = (s) => (isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '–:––');
  const icon = (n) => { btn.innerHTML = `<i data-lucide="${n}" class="h-4 w-4"></i>`; icons(); btn.setAttribute('aria-label', n === 'pause' ? 'Pause' : 'Play'); };
  btn.onclick = () => (au.paused ? au.play() : au.pause());
  au.onplay = () => icon('pause'); au.onpause = () => icon('play'); au.onended = () => icon('play');
  au.onloadedmetadata = () => (p.querySelector('.dur').textContent = t(au.duration));
  au.ontimeupdate = () => { p.querySelector('.cur').textContent = t(au.currentTime); const k = Math.round((au.currentTime / au.duration) * bars) || 0; bs.forEach((b, i) => b.classList.toggle('on', i < k)); };
  wave.onclick = (e) => { const r = wave.getBoundingClientRect(); if (au.duration) au.currentTime = ((e.clientX - r.left) / r.width) * au.duration; };
  wave.onkeydown = (e) => { if (e.key === 'ArrowRight') au.currentTime += 5; if (e.key === 'ArrowLeft') au.currentTime -= 5; };
  p.querySelector('.vol').oninput = (e) => (au.volume = +e.target.value);
  return p;
}

/* ---------- delete ---------- */
const cf = $('#confirm');
function askDelete(id) { S.delId = id; $('#c-err').classList.add('hidden'); cf.classList.remove('hidden'); cf.classList.add('flex'); gs && gs.from('#c-box', { y: 30, scale: .94, opacity: 0, duration: .45, ease: 'back.out(1.6)' }); $('#c-no').focus(); }
const closeAsk = () => { cf.classList.add('hidden'); cf.classList.remove('flex'); S.delId = null; };
$('#r-del').addEventListener('click', () => S.open && askDelete(S.open));
$('#c-no').addEventListener('click', closeAsk); $('#c-back').addEventListener('click', closeAsk);
$('#c-yes').addEventListener('click', async () => {
  const id = S.delId, btn = $('#c-yes'); if (!id || btn.disabled) return;
  btn.disabled = true; $('#c-l').textContent = 'Deleting…';
  try {
    await api.remove(id);
    closeAsk(); closeReader();
    const card = grid.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const finish = () => { S.list = S.list.filter((m) => m.id !== id); card?.remove(); counts(); $('#empty').classList.toggle('hidden', S.list.length > 0); };
    card && gs ? gs.to(card, { opacity: 0, scale: .92, filter: 'blur(10px)', duration: .45, onComplete: () => gs.to(card, { height: 0, margin: 0, padding: 0, duration: .3, onComplete: finish }) }) : finish();
  } catch (e) {
    if (toLogin(e)) return;
    const er = $('#c-err'); er.textContent = 'Could not delete this note: ' + e.message + ' It is still in your collection.'; er.classList.remove('hidden');
  } finally { btn.disabled = false; $('#c-l').textContent = 'Delete note'; }
});
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (S.delId) closeAsk(); else if (S.open) closeReader(); });

load();
