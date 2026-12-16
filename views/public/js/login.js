import { api } from './api.js';
import { $, icons, reduced } from './util.js';
import { initTheme } from './theme.js';
import { reveal, shake } from './anim.js';

initTheme(); icons();
reveal('[data-in]', { y: 40, stagger: .14 });

const eye = $('#eye'), pw = $('#p');
eye.addEventListener('click', () => {
  const show = pw.type === 'password';
  pw.type = show ? 'text' : 'password';
  eye.setAttribute('aria-pressed', show); eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  eye.innerHTML = `<i data-lucide="${show ? 'eye-off' : 'eye'}" class="h-4 w-4"></i>`; icons();
});

let busy = false;
$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const u = $('#u').value.trim(), p = pw.value, err = $('#err');
  err.textContent = '';
  if (!u || !p) { err.textContent = 'Enter your username and password.'; return shake(err); }
  busy = true; $('#go').disabled = true; $('#go-l').textContent = 'Checking…';
  try {
    await api.login(u, p);
    if (window.gsap && !reduced) await window.gsap.to('main', { opacity: 0, y: -20, duration: .4 });
    location.replace('index.html');
  } catch (ex) {
    err.textContent = ex.status === 401 || ex.status === 400 ? 'That username or password is incorrect.' : ex.message;
    shake($('#login')); busy = false; $('#go').disabled = false; $('#go-l').textContent = 'Enter';
  }
});
