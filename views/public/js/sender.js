import { api } from './api.js';
import { $, fmtBytes, fmtDate, icons, reduced, el, esc } from './util.js';
import { initTheme } from './theme.js';
import { reveal, magnetic, dust, shake } from './anim.js';
import { exportCard } from './export.js';
import { MAX_FILES, checkFile, kindFromMime } from './files.js';

const gs = window.gsap;

const form = $('#form'), msg = $('#msg'), err = $('#err'), chips = $('#chips'), input = $('#file'), dock = $('#dock'), send = $('#send');
let items = [], busy = false;

initTheme(); icons(); dust($('#dust')); magnetic([send]);
if (gs && !reduced) {
  gs.from('[data-line]', { yPercent: 110, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 0.1 });
  gs.from('#sheet', { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', delay: 0.35 });
}

const fail = (t) => { err.textContent = t; if (t) shake(err); };
msg.addEventListener('input', () => { $('#count').textContent = msg.value.length; fail(''); });

function add(list) {
  for (const f of list) {
    if (items.length >= MAX_FILES) return fail(`You can attach up to ${MAX_FILES} files.`);
    const bad = checkFile(f);
    if (bad) { fail(bad); continue; }
    if (items.some((i) => i.file.name === f.name && i.file.size === f.size && i.file.lastModified === f.lastModified)) continue;
    const url = f.type.startsWith('image/') ? URL.createObjectURL(f) : '';
    const li = el(`<li class="chip"><span class="th">${url ? `<img src="${url}" alt="">` : '<i data-lucide="file" class="h-4 w-4"></i>'}</span>
      <span class="min-w-0 flex-1 text-sm"><b class="block truncate font-semibold">${esc(f.name)}</b><span class="text-xs text-tx3">${fmtBytes(f.size)}</span></span>
      <button type="button" class="icon-btn !h-9 !w-9" aria-label="Remove ${esc(f.name)}"><i data-lucide="x" class="h-4 w-4"></i></button></li>`);
    const item = { file: f, url, li };
    li.querySelector('button').addEventListener('click', () => remove(item));
    items.push(item); chips.appendChild(li); icons();
    if (gs && !reduced) gs.from(li, { x: -24, opacity: 0, scale: .96, duration: .5, ease: 'back.out(1.6)' });
    fail('');
  }
}
function remove(item) {
  items = items.filter((i) => i !== item);
  const done = () => { item.li.remove(); if (item.url) URL.revokeObjectURL(item.url); };
  gs && !reduced ? gs.to(item.li, { opacity: 0, x: 20, duration: .25, onComplete: done }) : done();
}
$('#pick').addEventListener('click', () => input.click());
input.addEventListener('change', () => { add([...input.files]); input.value = ''; });
['dragenter', 'dragover'].forEach((t) => dock.addEventListener(t, (e) => { e.preventDefault(); dock.classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => dock.addEventListener(t, (e) => { e.preventDefault(); dock.classList.remove('over'); }));
dock.addEventListener('drop', (e) => add([...e.dataTransfer.files]));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const text = msg.value.trim();
  if (!text && !items.length) { fail('Write something or attach a file before sending.'); shake(msg); return msg.focus(); }
  busy = true; send.disabled = true; fail('');
  $('#send-label').textContent = 'Sealing…';
  send.querySelector('svg, i')?.replaceWith(el('<span class="spin"></span>'));
  try {
    const res = await api.submit(text, items.map((i) => i.file));
    seal(res, text, items);
  } catch (ex) {
    busy = false; send.disabled = false;
    $('#send-label').textContent = 'Seal and send';
    send.querySelector('.spin')?.replaceWith(el('<i data-lucide="send" class="h-4 w-4"></i>')); icons();
    fail(ex.message);
  }
});

function fillReceipt(res, text, list) {
  const t = $('#r-text');
  t.textContent = text || 'Media note';
  if (!text) t.classList.add('italic', 'text-tx2');
  $('#r-time').textContent = fmtDate(res.createdAt);
  $('#r-time').dateTime = res.createdAt || '';
  const ul = $('#r-files'); ul.innerHTML = '';
  list.forEach(({ file, url }) => {
    const href = url || URL.createObjectURL(file);
    ul.appendChild(el(`<li class="chip">${url ? `<span class="th"><img src="${url}" alt=""></span>` : '<span class="th"><i data-lucide="file" class="h-4 w-4"></i></span>'}
      <span class="min-w-0 flex-1 text-xs"><b class="block truncate">${esc(file.name)}</b>${fmtBytes(file.size)}</span>
      <a class="icon-btn !h-8 !w-8" href="${href}" download="${esc(file.name)}" aria-label="Download ${esc(file.name)}"><i data-lucide="download" class="h-3.5 w-3.5"></i></a></li>`));
  });
  icons();
  const card = { content: text, createdAt: res.createdAt, attachments: list.map(({ file, url }) => ({ name: file.name, size: file.size, kind: kindFromMime(file.type), url })) };
  $('#x45').onclick = (e) => run(e.currentTarget, card, '4:5');
  $('#x916').onclick = (e) => run(e.currentTarget, card, '9:16');
  $('#again').onclick = () => { stopCountdown(); location.replace(location.pathname + location.search); };
}
async function run(btn, card, ratio) {
  btn.disabled = true;
  try { await exportCard(card, ratio); } catch (_) { $('#r-note').textContent = 'The image could not be created. Try again.'; }
  btn.disabled = false;
}

let clock = null, redirect = null;
function stopCountdown() { clearInterval(clock); clearTimeout(redirect); clock = redirect = null; if (window.gsap) window.gsap.killTweensOf('#r-bar'); }
addEventListener('pagehide', stopCountdown);

// Called only once the receipt is fully visible. The 10 seconds start here.
function startCountdown() {
  stopCountdown();
  let left = 10;
  $('#r-sec').textContent = left;
  if (gs && !reduced) gs.fromTo('#r-bar', { scaleX: 1 }, { scaleX: 0, duration: 10, ease: 'none' });
  else $('#r-bar').style.transform = 'scaleX(0)';
  clock = setInterval(() => { left -= 1; $('#r-sec').textContent = Math.max(left, 0); }, 1000);
  redirect = setTimeout(() => { stopCountdown(); location.replace(location.pathname + location.search); }, 10000);
}

function seal(res, text, list) {
  fillReceipt(res, text, list);
  const r = $('#receipt');
  r.classList.remove('hidden'); r.classList.add('flex');
  const showLetter = () => {
    $('#env').style.display = 'none'; $('#letter').style.opacity = 1;
    if (gs && !reduced) {
      const t = gs.timeline({ onComplete: startCountdown });
      t.from('#letter', { y: 50, rotateX: -14, duration: .9, ease: 'expo.out', transformPerspective: 900 })
       .from('#letter > *:not(:last-child)', { y: 16, opacity: 0, stagger: .07, duration: .6, ease: 'power3.out' }, '-=.75');
    } else startCountdown();
  };
  if (!gs || reduced) return showLetter();
  const tl = gs.timeline({ onComplete: showLetter });
  tl.to(send, { scale: .92, duration: .12 })
    .to('#sheet', { y: -30, opacity: 0, scale: .96, duration: .45, ease: 'power2.in' }, '<')
    .to('#hero', { opacity: .15, duration: .45 }, '<')
    .fromTo(r, { opacity: 0 }, { opacity: 1, duration: .35 }, '<.1')
    .fromTo('#env', { y: 50, opacity: 0, scale: .88 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'power3.out' })
    .fromTo('#flap', { scaleY: -1 }, { scaleY: 1, svgOrigin: '160 20', duration: .45, ease: 'power2.inOut' })
    .fromTo('#seal', { scale: .2, opacity: 0 }, { scale: 1, opacity: 1, svgOrigin: '160 124', duration: .4, ease: 'back.out(3)' })
    .to('#sweep', { x: '120%', duration: .75, ease: 'power2.inOut' }, '-=.15')
    .to('#env', { y: -50, opacity: 0, scale: .92, duration: .35, ease: 'power2.in' }, '-=.2');
}
