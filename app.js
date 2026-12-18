'use strict';

const el = id => document.getElementById(id);
const storageKey = 'webMentalMath.language';
const language = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','settings','close']) el(id).setAttribute('aria-label',t[id]);
  el('cancel').setAttribute('aria-label', t.close);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
translate();

const limitKey = 'webMentalMath.limits';
let limits = defaults;
try {
  const saved = JSON.parse(localStorage.getItem(limitKey));
  if (validLimit(saved?.a) && validLimit(saved?.b)) limits = saved;
} catch {}

const keys = [...el('answers').children];
const preferences = el('preferences');
let round, ticker, lastAdvance;
function showQuestion() {
  const q = round.current;
  el('left').textContent = q.left;
  el('operator').textContent = q.op;
  el('right').textContent = q.right;
  keys.forEach((button, i) => {
    button.textContent = q.options[i];
    button.disabled = false;
  });
}

function stats() {
  el('correct').textContent = round.correct;
  el('errors').textContent = round.errors;
}

function displayTime(ms) {
  const s = Math.ceil(ms / 1000);
  const label = Math.floor(s / 60) + ':' + String(s % 60).padStart(2,'0');
  if (el('time').textContent !== label) el('time').textContent = label;
  el('bar').style.transform = 'scaleX(' + ms / duration + ')';
}

function tick() {
  const ms = round.remaining(Date.now());
  displayTime(ms);
  if (ms > 0 || !el('result').hidden) return;
  clearInterval(ticker);
  document.body.className = 'done';
  el('answers').hidden = el('prompt').hidden = true;
  el('again').hidden = el('result').hidden = false;
  el('score').textContent = round.score;
  el('calculation').textContent = round.correct + ' − ' + round.errors + ' = ' + round.score;
  if (!dialog.open && !preferences.open) el('again').focus({preventScroll:true});
}

function ready() {
  clearInterval(ticker);
  round = new Round(limits, round?.current);
  el('prompt').style.setProperty('--digits', round.digits);
  lastAdvance = -Infinity;
  document.body.className = 'ready';
  el('hint').dataset.text = 'start';
  el('hint').textContent = messages[document.documentElement.lang].start;
  el('answers').hidden = el('prompt').hidden = false;
  el('again').hidden = el('result').hidden = true;
  displayTime(duration);
  stats();
  showQuestion();
}

function answer(button) {
  // Ignore the second tap of a double tap just after the choices change.
  if (performance.now() - lastAdvance < 180 || preferences.open || dialog.open) return;
  const first = round.end === null;
  const outcome = round.choose(Number(button.textContent), Date.now());
  if (!outcome) return tick();
  if (first) {
    document.body.className = 'playing';
    el('hint').dataset.text = 'running';
    el('hint').textContent = messages[document.documentElement.lang].running;
    ticker = setInterval(tick, 100);
  }
  stats();
  if (outcome === 'wrong') {
    const keyboard = button.matches(':focus-visible');
    button.disabled = true;
    if (keyboard) keys.find(k => !k.disabled).focus();
  } else {
    lastAdvance = performance.now();
    showQuestion();
    if (el('correct').animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el('correct').animate([{color:'#219752'}, {color:'inherit'}], 350);
  }
  tick();
}
keys.forEach(button => button.onclick = () => answer(button));
el('restart').onclick = el('again').onclick = () => {
  ready();
  keys[0].focus({preventScroll:true});
};
document.addEventListener('visibilitychange', tick);
window.addEventListener('pageshow',tick);
document.addEventListener('keydown', event => {
  if (dialog.open || preferences.open || event.ctrlKey || event.metaKey || event.altKey ||
      event.target === language || el('answers').hidden) return;
  if (event.repeat && ['Enter',' '].includes(event.key)) event.preventDefault();
  if (!event.repeat && /^[1-4]$/.test(event.key)) keys[Number(event.key)-1].click();
});

const fields = [el('a'), el('b')];
function fill(values) {
  for (const field of fields) {
    field.value = values[field.id];
    field.removeAttribute('aria-invalid');
    field.setAttribute('aria-describedby','range');
  }
}
el('settings').onclick = () => {
  fill(limits);
  el('next').hidden = round.end === null || !round.remaining(Date.now());
  preferences.showModal();
};
el('reset').onclick = () => fill(defaults);
el('limits').onsubmit = event => {
  event.preventDefault();
  for (const field of fields) {
    const value = field.value.trim().normalize('NFKC')
      .replace(/[٠-٩۰-۹०-९০-৯๐-๙]/g, c => {
        const zero = [...'٠۰०০๐'].find(z => c >= z && c.charCodeAt(0) - z.charCodeAt(0) <= 9);
        return String(c.charCodeAt(0) - zero.charCodeAt(0));
      });
    if (!/^[0-9]{1,4}$/.test(value) || !validLimit(Number(value))) {
      field.setAttribute('aria-invalid','true');
      field.select();
      field.focus();
      return;
    }
    field.removeAttribute('aria-invalid');
    field.value = value;
  }
  const a = Number(el('a').value), b = Number(el('b').value);
  preferences.close();
  if (limits.a === a && limits.b === b) return;
  limits = {a, b};
  try { localStorage.setItem(limitKey, JSON.stringify(limits)); } catch {}
  if (round.end === null) ready();
};
ready();
