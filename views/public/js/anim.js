import { reduced } from './util.js';
const g = () => (reduced ? null : window.gsap);

export function reveal(targets, vars = {}) {
  const gs = g(); if (!gs) return;
  gs.from(targets, { y: 28, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.09, ...vars });
}
export function magnetic(nodes) {
  const gs = g(); if (!gs || !matchMedia('(pointer: fine)').matches) return;
  nodes.forEach((n) => {
    const x = gs.quickTo(n, 'x', { duration: 0.4, ease: 'power3' });
    const y = gs.quickTo(n, 'y', { duration: 0.4, ease: 'power3' });
    n.addEventListener('pointermove', (e) => { const r = n.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.18); y((e.clientY - r.top - r.height / 2) * 0.28); });
    n.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}
export function dust(box, n = 22) {
  if (reduced || !box) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.style.left = Math.random() * 100 + '%';
    s.style.animationDuration = 18 + Math.random() * 26 + 's';
    s.style.animationDelay = -Math.random() * 30 + 's';
    box.appendChild(s);
  }
}
export function shake(node) {
  const gs = g(); if (gs) gs.fromTo(node, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1,.3)' });
}
export function revealMedia(wrap) {
  if (wrap.dataset.revealed) return;
  wrap.dataset.revealed = '1';
  const m = wrap.querySelector('.blurmedia');
  const veil = wrap.querySelector('.veil');
  const done = () => { m.style.filter = 'none'; m.style.transform = 'none'; if (m.tagName === 'VIDEO') m.controls = true; veil.remove(); };
  const gs = g();
  if (!gs) return done();
  gs.to(veil, { opacity: 0, duration: 0.3 });
  gs.to(m, { filter: 'blur(0px)', scale: 1, duration: 0.9, ease: 'power3.out', onComplete: done });
}
