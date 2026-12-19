'use strict';

const defaults = { a: 100, b: 100, seconds: 120, operations: '+−×÷' };
const validSeconds = n => Number.isInteger(n) && n >= 10 && n <= 600;
const validLimit = n => Number.isInteger(n) && n >= 2 && n <= 9999;
const integer = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

function shuffle(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = integer(0, i);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function factors(limit) {
  // Mostly stay near a familiar square table, with some wider factor pairs.
  const side = Math.floor(Math.sqrt(limit));
  const x = integer(2, side);
  const high = side < 4 || integer(1, 5) === 1 ? Math.floor(limit / x) : side;
  return [x, integer(2, high)];
}

// A product or dividend with two non-unit factors is at least 4.
function availableOperations({b, operations = defaults.operations}) {
  return b < 4 ? operations.replace(/[×÷]/g, '') : operations;
}

// Two pairs keep the correct ones digit from being the only repeated one.
function answerOptions(answer, cap, op, right) {
  const lower = answer > 10 && (answer + 10 > cap || integer(0, 1) === 0);
  const twin = answer + (lower ? -10 : 10);
  // Small limits can require distractors above the cap. Leave space for two pairs.
  const high = Math.max(cap, twin, 12);
  const steps = [1, 2, 3, 5];
  if (op === '×' && right % 10 !== 0) steps.push(right);
  const shift = shuffle(steps.flatMap(n => [n, -n])).find(delta =>
    Math.min(answer, twin) + delta >= 1 && Math.max(answer, twin) + delta <= high
  );
  return shuffle([answer, twin, answer + shift, twin + shift]);
}

function question(settings, previous) {
  const {a,b} = settings;
  const allowed = availableOperations(settings);
  if (!allowed.length) throw RangeError('No playable operations');
  let op = allowed[integer(0, allowed.length - 1)];
  let left, right, answer, cap;
  for (let attempt = 0; ; attempt++) {
    // If retries fail, switch only to another selected operation.
    const fallback = attempt === 6;
    if (fallback && allowed.length > 1) op = allowed[(allowed.indexOf(op) + 1) % allowed.length];
    const additive = op === '+' || op === '−';
    cap = additive ? a : b;
    let x, y;
    if (fallback && allowed.length === 1) {
      // Try a different pair. At a=2 or b=4–5 only one equation exists.
      x = additive ? 1 : 2;
      const smallest = additive ? 2 : 4;
      const canVary = cap >= smallest + x;
      y = canVary && Math.max(left, answer) === smallest ? x + 1 : x;
    } else if (additive) {
      const sum = integer(2, a);
      x = integer(1, sum - 1);
      y = sum - x;
    } else {
      [x, y] = shuffle(factors(b));
    }
    const result = additive ? x + y : x * y;
    [left, right, answer] = op === '+' || op === '×' ? [x, y, result] : [result, x, y];
    if (fallback || op !== previous?.op || left !== previous.left || right !== previous.right) break;
  }
  return { left, op, right, answer, options: answerOptions(answer, cap, op, right) };
}

class Round {
  constructor(limits, previous) {
    this.limits = {...limits};
    this.duration = (validSeconds(limits.seconds) ? limits.seconds : defaults.seconds) * 1000;
    const allowed = availableOperations(limits);
    this.digits = String(Math.max(/[+−]/.test(allowed) ? limits.a : 0, /[×÷]/.test(allowed) ? limits.b : 0)).length;
    this.current = question(this.limits, previous);
    this.correct = 0;
    this.errors = 0;
    this.missed = new Set();
    this.end = null;
  }
  remaining(now) {
    return this.end === null ? this.duration : Math.max(0, Math.min(this.duration, this.end - now));
  }
  get score() { return this.correct - this.errors; }
  choose(value, now) {
    if (!this.remaining(now) || this.missed.has(value) || !this.current.options.includes(value)) return;
    this.end ??= now + this.duration;
    if (value !== this.current.answer) {
      this.missed.add(value);
      this.errors++;
      return 'wrong';
    }
    this.correct++;
    this.current = question(this.limits, this.current);
    this.missed.clear();
    return 'correct';
  }
}

if (typeof module !== 'undefined') module.exports = { Round, question, answerOptions, defaults, validLimit, validSeconds, availableOperations };
