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

function setRichText(node, text) {
  if (!text.includes('**')) { node.textContent = text; return; }
  const frag = document.createDocumentFragment();
  text.split(/\*\*([^*]+)\*\*/g).forEach((part, i) => {
    if (!part) return;
    if (i % 2) {
      const strong = document.createElement('strong');
      strong.textContent = part;
      frag.append(strong);
    } else frag.append(document.createTextNode(part));
  });
  node.replaceChildren(frag);
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code];
  document.documentElement.lang = code;
  updateInstallName(code);
  el('brandName').textContent = homeNames[code];
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','settings','close']) el(id).setAttribute('aria-label',t[id]);
  el('cancel').setAttribute('aria-label', t.close);
  el('dismiss').setAttribute('aria-label', t.close);
  el('manualLink').setAttribute('aria-label', t.copy);
  el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  for (const node of document.querySelectorAll('[data-text]')) setRichText(node, t[node.dataset.text]);
  if (el('restart').dataset.confirm === 'true') el('restart').querySelector('span').textContent = t.restartConfirm;
  if (completed) showResult();
  else if (challenge && round) {
    if (round.end === null) showTarget();
    else showPlayingTarget();
  }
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
el('help').onclick = () => {
  clearRestartConfirm();
  dialog.showModal();
};

const limitKey = 'webMentalMath.limits';
const limitSchemaVersion = 1;
let limits = defaults;
function parseSavedLimits(raw) {
  if (!raw) return defaults;
  const saved = JSON.parse(raw);
  if (!saved || typeof saved !== 'object') return defaults;
  if (saved.schemaVersion !== undefined && (!Number.isInteger(saved.schemaVersion) || saved.schemaVersion > limitSchemaVersion)) return defaults;
  if (!validLimit(saved.a) || !validLimit(saved.b)) return defaults;
  // Older saves have no schemaVersion or operation list. Keep their limits and timer.
  const chosen = typeof saved.operations === 'string'
    ? [...defaults.operations].filter(op => saved.operations.includes(op)).join('') : '';
  return {
    a:saved.a, b:saved.b, seconds:validSeconds(saved.seconds) ? saved.seconds : defaults.seconds,
    operations:availableOperations({b:saved.b, operations:chosen}) ? chosen : defaults.operations
  };
}
try { limits = parseSavedLimits(localStorage.getItem(limitKey)); } catch {}

let toastTimer, toastHideTimer;
function showToast(text) {
  const toast = el('toast');
  if (!toast || !text) return;
  clearTimeout(toastTimer);
  clearTimeout(toastHideTimer);
  toast.textContent = text;
  if (typeof toast.showPopover === 'function') {
    try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
  }
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
    if (typeof toast.hidePopover === 'function') {
      toastHideTimer = setTimeout(() => {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }, 220);
    }
  }, 1800);
}

function showCrashBanner() {
  const banner = el('crashBanner');
  if (!banner) return;
  banner.hidden = false;
}
window.addEventListener('error', event => {
  if (event?.error || (event?.message && event.message !== 'Script error.')) showCrashBanner();
});
window.addEventListener('unhandledrejection', () => {
  showCrashBanner();
});
el('crashReset').onclick = () => {
  try { localStorage.removeItem(storageKey); } catch {}
  try { localStorage.removeItem(limitKey); } catch {}
  choice = null;
  challenge = null;
  limits = defaults;
  el('crashBanner').hidden = true;
  if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.search);
  translate();
  ready();
};
el('crashReload').onclick = () => history.go(0);

const keys = [...el('answers').children];
const preferences = el('preferences');

// A software keyboard can shrink the visible area without resizing the page.
if (window.visualViewport) {
  const view = window.visualViewport;
  const panel = preferences;
  let frame;
  function fitPanel() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const raised = panel.open && view.scale === 1 && view.height < innerHeight - 1;
      panel.classList.toggle('above-keyboard', raised);
      if (raised) {
        panel.style.setProperty('--visible-top', view.offsetTop + 'px');
        panel.style.setProperty('--visible-height', view.height + 'px');
      } else {
        panel.style.removeProperty('--visible-top');
        panel.style.removeProperty('--visible-height');
      }
      // A resized layout viewport still needs the focused row in view.
      if (!panel.open || view.scale !== 1) return;
      // Scroll only the dialog. Leave it free to scroll by hand afterwards.
      const field = document.activeElement;
      if (!panel.contains(field) || !field.matches('input')) return;
      const bounds = panel.getBoundingClientRect();
      const row = field.closest('label').getBoundingClientRect();
      const area = row.height + 12 <= bounds.height ? row : field.getBoundingClientRect();
      if (area.top < bounds.top + 6 || area.bottom > bounds.bottom - 6) {
        // Leave room below the value for range hints and the Save button.
        panel.scrollTop += area.top - bounds.top - Math.max(0, (bounds.height - area.height) / 2);
      }
    });
  }
  panel.addEventListener('focusin', fitPanel);
  panel.addEventListener('submit', fitPanel);
  panel.addEventListener('close', fitPanel);
  window.addEventListener('resize', fitPanel);
  view.addEventListener('resize', fitPanel);
  view.addEventListener('scroll', () => {
    if (panel.classList.contains('above-keyboard')) panel.style.setProperty('--visible-top', view.offsetTop + 'px');
  });
}

let round, ticker, lastAdvance, completed, card, restartConfirmTimer;
let challenge = readChallenge(location.hash);
if (challenge) limits = challenge.limits;
const options = el('shareOptions');
const labels = () => messages[document.documentElement.lang];

function formatChallengeScore(n) {
  return '\u2066' + String(n).replace('-', '−') + '\u2069';
}

function showTarget() {
  el('hint').textContent = labels().target.replace('{n}', formatChallengeScore(challenge.score));
}

function showPlayingTarget() {
  el('hint').textContent = labels().targetShort.replace('{n}', formatChallengeScore(challenge.score));
}

function clearRestartConfirm() {
  clearTimeout(restartConfirmTimer);
  restartConfirmTimer = null;
  const btn = el('restart');
  if (!btn || btn.dataset.confirm !== 'true') return;
  delete btn.dataset.confirm;
  btn.querySelector('span').textContent = labels().restart;
}

function clearCard() {
  if (card?.image) URL.revokeObjectURL(card.image);
  card = null;
  el('cardPreview').removeAttribute('src');
  el('saveCard').removeAttribute('href');
  el('manualLink').hidden = el('copy').hidden = true;
  el('manualLink').value = '';
}

function showResult() {
  clearCard();
  const result = resultText(round, document.documentElement.lang, challenge);
  for (const id of ['score','solved','mistakes','mode']) el(id).textContent = result[id];
  el('score').style.setProperty('--places',result.score.length);
  const outcomeEl = el('challengeOutcome');
  if (result.outcome) {
    outcomeEl.textContent = result.outcome.text;
    outcomeEl.dataset.status = result.outcome.status;
    outcomeEl.hidden = false;
  } else {
    outcomeEl.hidden = true;
    outcomeEl.textContent = '';
    delete outcomeEl.dataset.status;
  }
  el('ranges').replaceChildren(...result.ranges.map(text => {
    const span = document.createElement('span');
    span.textContent = text;
    return span;
  }));
  el('result').hidden = false;
  el('copy').textContent = el('copyLink').textContent = labels().copy;
  const current = card = {url:challengeLink(round)};
  el('share').disabled = true;
  // Encode before the tap so the native share sheet opens within user activation.
  function prepared(blob) {
    if (card !== current) return;
    if (blob) {
      current.image = URL.createObjectURL(blob);
      current.name = 'mental-math-' + completed + '.png';
      current.blob = blob;
    }
    el('share').disabled = false;
  }
  try {
    scoreCanvas(result,completed).toBlob(prepared,'image/png');
  } catch { prepared(null); }
}

function shareOptions() {
  el('cardPreview').hidden = el('saveCard').hidden = !card.image;
  if (card.image) {
    el('cardPreview').setAttribute('src',card.image);
    el('saveCard').setAttribute('href',card.image);
    el('saveCard').download = card.name;
  }
  if (!options.open) options.showModal();
}

el('share').onclick = async () => {
  const current = card;
  if (!current?.blob || !navigator.share || !navigator.canShare) return shareOptions();
  try {
    const file = new File([current.blob],current.name,{type:'image/png'});
    const payload = {files:[file],text:labels().invite,url:current.url};
    if (!navigator.canShare(payload)) return shareOptions();
    await navigator.share(payload);
    // Some destinations silently drop the text or link from a file share.
    if (card === current) el('copy').hidden = false;
  } catch (error) {
    if (card === current && error.name !== 'AbortError') shareOptions();
  }
};

el('copyLink').onclick = el('copy').onclick = async event => {
  const current = card;
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(current.url);
    if (current === card) {
      button.dataset.copied = 'true';
      setTimeout(() => { delete button.dataset.copied; }, 1800);
      showToast(labels().copied);
    }
  } catch {
    if (current !== card) return;
    shareOptions();
    const field = el('manualLink');
    field.value = current.url;
    field.hidden = false;
    field.focus();
    field.select();
  }
};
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
  el('bar').style.transform = 'scaleX(' + ms / round.duration + ')';
}

function tick() {
  const ms = round.remaining(Date.now());
  displayTime(ms);
  if (ms > 0 || !el('result').hidden) return;
  clearInterval(ticker);
  clearRestartConfirm();
  document.body.className = challenge ? 'done has-challenge' : 'done';
  el('answers').hidden = true;
  // Let the last answer tap finish before enabling another round or a share.
  el('result').inert = true;
  setTimeout(() => {
    el('result').inert = false;
    if (!dialog.open && !preferences.open && !el('result').hidden && document.activeElement === document.body)
      el('again').focus({preventScroll:true});
  },350);
  const end = new Date(round.end);
  completed = [end.getFullYear(),end.getMonth()+1,end.getDate()].map(n => String(n).padStart(2,'0')).join('.');
  showResult();
}

function ready() {
  clearInterval(ticker);
  clearRestartConfirm();
  completed = null;
  clearCard();
  round = new Round(limits, round?.current);
  el('prompt').style.setProperty('--digits', round.digits);
  lastAdvance = -Infinity;
  document.body.className = challenge ? 'ready has-challenge' : 'ready';
  el('hint').dataset.text = 'start';
  if (challenge) showTarget();
  else el('hint').textContent = labels().start;
  el('answers').hidden = false;
  el('result').hidden = true;
  el('time').classList.toggle('ten-minutes', round.duration >= 600000);
  displayTime(round.duration);
  stats();
  showQuestion();
}

function answer(button) {
  // Ignore the second tap of a double tap just after the choices change.
  if (performance.now() - lastAdvance < 180 || preferences.open || dialog.open) return;
  clearRestartConfirm();
  const first = round.end === null;
  const outcome = round.choose(Number(button.textContent), Date.now());
  if (!outcome) return tick();
  if (first) {
    document.body.className = challenge ? 'playing has-challenge' : 'playing';
    el('hint').dataset.text = 'running';
    if (challenge) showPlayingTarget();
    else el('hint').textContent = messages[document.documentElement.lang].running;
    ticker = setInterval(tick, 100);
  }
  stats();
  if (outcome === 'wrong') {
    const keyboard = button.matches(':focus-visible');
    button.disabled = true;
    if (keyboard) keys.find(k => !k.disabled).focus();
  } else {
    lastAdvance = performance.now();
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (button.animate && !reduceMotion) {
      button.animate([
        {backgroundColor:'#d5ecd9', borderColor:'#4d906d'},
        {backgroundColor:'', borderColor:''}
      ], 160);
    }
    showQuestion();
    if (el('correct').animate && !reduceMotion)
      el('correct').animate([{color:'#219752'}, {color:'inherit'}], 350);
  }
  tick();
}
keys.forEach(button => button.onclick = () => answer(button));
el('again').onclick = () => {
  ready();
  keys[0].focus({preventScroll:true});
};
el('restart').onclick = () => {
  if (round.end !== null && round.remaining(Date.now()) > 0 && el('restart').dataset.confirm !== 'true') {
    el('restart').dataset.confirm = 'true';
    el('restart').querySelector('span').textContent = labels().restartConfirm;
    clearTimeout(restartConfirmTimer);
    restartConfirmTimer = setTimeout(clearRestartConfirm, 2500);
    return;
  }
  ready();
  keys[0].focus({preventScroll:true});
};
document.addEventListener('visibilitychange', tick);
window.addEventListener('pageshow',tick);
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === '?' && !event.repeat && !event.target?.matches?.('input, textarea, select')) {
    if (dialog.open) { event.preventDefault(); dialog.close(); return; }
    if (!preferences.open && !options.open) { event.preventDefault(); dialog.showModal(); return; }
  }
  if (dialog.open || preferences.open || options.open ||
      event.target === language || el('answers').hidden) return;
  if (event.repeat && ['Enter',' '].includes(event.key)) event.preventDefault();
  if (!event.repeat && /^[1-4]$/.test(event.key)) keys[Number(event.key)-1].click();
});

const fields = [el('seconds'), el('a'), el('b')];
const boxes = [...el('operations').querySelectorAll('input')];
const selected = () => boxes.filter(box => box.checked).map(box => box.value).join('');

function numberValue(field) {
  const value = field.value.trim().normalize('NFKC')
    .replace(/[٠-٩۰-۹०-९০-৯๐-๙]/g, c => {
      const zero = [...'٠۰०০๐'].find(z => c >= z && c.charCodeAt(0) - z.charCodeAt(0) <= 9);
      return String(c.charCodeAt(0) - zero.charCodeAt(0));
    });
  return /^[0-9]{1,4}$/.test(value) ? Number(value) : NaN;
}

let opsWarnTimer;
function warnMinimumOperation() {
  const hint = el('operations').querySelector('.range');
  if (hint) {
    hint.classList.remove('is-warn');
    void hint.offsetWidth;
    hint.classList.add('is-warn');
    clearTimeout(opsWarnTimer);
    opsWarnTimer = setTimeout(() => hint.classList.remove('is-warn'), 1800);
  }
  showToast(labels().minimum);
}

function syncChoices(event) {
  let operations = selected();
  if (!operations && event?.target?.type === 'checkbox') {
    event.target.checked = true;
    operations = selected();
    warnMinimumOperation();
  }
  const b = numberValue(el('b'));
  el('factorMinimum').hidden = !(b < 4 && /[×÷]/.test(operations));
  el('b').removeAttribute('aria-invalid');
}
for (const box of boxes) box.onchange = syncChoices;
el('b').oninput = () => syncChoices();

function fill(values) {
  for (const field of fields) {
    field.value = values[field.id];
    field.removeAttribute('aria-invalid');
  }
  for (const box of boxes) box.checked = values.operations.includes(box.value);
  syncChoices();
}
el('settings').onclick = () => {
  clearRestartConfirm();
  fill(limits);
  el('next').hidden = round.end === null || !round.remaining(Date.now());
  preferences.showModal();
  preferences.scrollTop = 0;
};
el('reset').onclick = () => fill(defaults);
el('limits').onsubmit = event => {
  event.preventDefault();
  const updated = {operations:selected()};
  if (!updated.operations) return boxes[0].focus();
  for (const field of fields) {
    const value = numberValue(field);
    const valid = field.id === 'seconds' ? validSeconds : validLimit;
    updated[field.id] = value;
    if (!valid(value) || (field.id === 'b' && !availableOperations(updated))) {
      field.setAttribute('aria-invalid','true');
      field.select();
      field.focus();
      return;
    }
    field.removeAttribute('aria-invalid');
  }
  preferences.close();
  if (Object.keys(updated).every(key => updated[key] === limits[key])) return;
  if (challenge) {
    challenge = null;
    if (location.protocol !== 'file:') history.replaceState(null,'',location.pathname + location.search);
  }
  limits = updated;
  try { localStorage.setItem(limitKey, JSON.stringify({schemaVersion:limitSchemaVersion, ...limits})); } catch {}
  if (round.end === null) ready();
};
window.addEventListener('hashchange', () => {
  if (!round || round.end !== null || completed) return;
  const incoming = readChallenge(location.hash);
  if (!incoming) return;
  challenge = incoming;
  limits = incoming.limits;
  ready();
});
translate();
ready();
