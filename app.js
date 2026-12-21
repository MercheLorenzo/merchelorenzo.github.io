'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const storage = {
  read(key) { try { return localStorage.getItem('ml-' + key); } catch { return null; } },
  write(key, value) { try { localStorage.setItem('ml-' + key, value); } catch { /* Local storage is optional. */ } }
};
const root = document.documentElement;
const theme = $('#theme');
const langOptions = all('[data-lang]');
const translated = all('[data-en]');
const labelled = all('[data-en-label]');

for (const el of translated) el.dataset.es = el.textContent;
for (const el of labelled) el.dataset.esLabel = el.getAttribute('aria-label');

function updateTheme() {
  const light = root.classList.contains('light');
  const label = root.lang === 'es'
    ? (light ? 'Usar tema oscuro' : 'Usar tema claro')
    : (light ? 'Use dark mode' : 'Use light mode');
  theme.setAttribute('aria-label', label);
  theme.title = label;
  theme.querySelector('use').setAttribute('href', light ? '#moon' : '#sun');
  $('meta[name="theme-color"]').content = light ? '#f9faff' : '#0a0d19';
}
function setLanguage(lang) {
  root.lang = lang;
  document.title = 'Mercedes Lorenzo Aragón | ' + (lang === 'es' ? 'Desarrolladora full stack' : 'Full-stack developer');
  for (const el of translated) el.textContent = el.dataset[lang];
  for (const el of labelled) el.setAttribute('aria-label', el.dataset[lang + 'Label']);
  for (const option of langOptions) option.setAttribute('aria-pressed', String(option.dataset.lang === lang));
  for (const link of all('.cv')) link.href = 'cv/Mercedes-Lorenzo-Aragon-' + lang.toUpperCase() + '.pdf';
  $('#feedback').textContent = '';
  updateTheme();
}
theme.addEventListener('click', () => {
  const light = root.classList.toggle('light');
  storage.write('theme', light ? 'light' : 'dark');
  updateTheme();
});
root.classList.toggle('light', storage.read('theme') === 'light');
const requested = new URLSearchParams(location.search).get('lang');
const initial = ['es', 'en'].includes(requested) ? requested : storage.read('language');
setLanguage(initial === 'en' ? 'en' : 'es');
for (const option of langOptions) {
  option.addEventListener('click', () => {
    const lang = option.dataset.lang;
    setLanguage(lang);
    storage.write('language', lang);
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
  });
}

const nav = $('#nav');
const toggle = $('#navToggle');
const anchors = all('nav a');
const sections = anchors.map(a => $(a.hash));
function showMenu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
}
toggle.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  showMenu(open);
  if (open) anchors[0].focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!event.target.closest('#navToggle')) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    toggle.focus();
  }
});
$('header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) showMenu(false);
});
matchMedia('(max-width:960px)').addEventListener('change', () => showMenu(false));

let pending = false;
function trackSection() {
  pending = false;
  const bottom = scrollY + innerHeight >= root.scrollHeight - 3;
  const line = $('header').offsetHeight + Math.min(innerHeight * .27, 180);
  let index = 0;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) index = i; });
  if (bottom) index = anchors.length - 1;
  anchors.forEach((a,i) => {
    if (i === index) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
function requestTrack() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(trackSection);
}
for (const event of ['scroll','resize','load']) window.addEventListener(event, requestTrack, { passive:true });
requestTrack();

for (const button of all('.details')) {
  const dialog = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('click', e => {
    const box = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) dialog.close();
  });
}

let clearMessage;
$('#copyEmail').addEventListener('click', async () => {
  const target = $('.email a');
  const address = target.textContent.trim();
  const es = root.lang === 'es';
  let ok = false;
  try {
    await navigator.clipboard.writeText(address);
    ok = true;
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
    try { ok = document.execCommand('copy'); } catch { /* Text stays selected for manual copy. */ }
    if (ok) selection.removeAllRanges();
  }
  $('#copyEmail use').setAttribute('href', ok ? '#tick' : '#copy');
  $('#feedback').textContent = ok ? (es ? 'Correo copiado' : 'Email copied') : (es ? 'Copia el texto seleccionado' : 'Copy the selected text');
  clearTimeout(clearMessage);
  clearMessage = setTimeout(() => {
    $('#feedback').textContent = '';
    $('#copyEmail use').setAttribute('href', '#copy');
  }, 2500);
});
