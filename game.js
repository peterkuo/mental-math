'use strict';

const defaults = { a: 100, b: 100, seconds: 120 };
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

function question({a, b}, previous) {
  // The smallest product or dividend with both factors above 1 is 4.
  let op = ['+', '−', '×', '÷'][integer(0, b < 4 ? 1 : 3)];
  const additive = op === '+' || op === '−';
  const cap = additive ? a : b;
  let left, right, answer;
  for (let attempt = 0; attempt < 6; attempt++) {
    let x, y;
    if (additive) {
      const sum = integer(2, a);
      x = integer(1, sum - 1);
      y = sum - x;
    } else {
      [x, y] = shuffle(factors(b));
    }
    const result = additive ? x + y : x * y;
    [left, right, answer] = op === '+' || op === '×' ? [x, y, result] : [result, x, y];
    if (op !== previous?.op || left !== previous.left || right !== previous.right) break;
    // With tiny limits, even a whole operation can have only one equation.
    if (attempt === 5) {
      op = {'+':'−', '−':'+', '×':'÷', '÷':'×'}[op];
      [left, answer] = [answer, left];
    }
  }
  // Include nearby values, place-value mistakes and adjacent multiples.
  const high = Math.max(4, cap);
  const answers = new Set([answer]);
  const steps = [1, 2, 3, 5, 10, op === '×' ? right : 1];
  const offsets = shuffle(steps.flatMap(n => [n, -n]));
  for (const delta of offsets) {
    const value = answer + delta;
    if (value >= 1 && value <= high) answers.add(value);
    if (answers.size === 4) break;
  }
  return { left, op, right, answer, options: shuffle([...answers]) };
}

class Round {
  constructor(limits, previous) {
    this.limits = {...limits};
    this.duration = (validSeconds(limits.seconds) ? limits.seconds : defaults.seconds) * 1000;
    this.digits = String(Math.max(limits.a, limits.b)).length;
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

if (typeof module !== 'undefined') module.exports = { Round, question, defaults, validLimit, validSeconds };
