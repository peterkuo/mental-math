import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { Round, defaults, validLimit, validSeconds, question, answerOptions } = createRequire(import.meta.url)('../game.js');

test('limits and initial settings', () => {
  assert.deepEqual(defaults, {a:100,b:100,seconds:120,operations:'+−×÷'});
  for (const n of [1, 0, -5, null, '12', NaN, 2.5, 10000]) assert.equal(validLimit(n), false);
  for (const n of [2, 100, 9999]) assert.equal(validLimit(n), true);
});

test('round duration accepts only whole seconds from 10 through 600', () => {
  for (const value of [undefined, null, '120', NaN, -1, 0, 9, 10.5, 601]) {
    assert.equal(validSeconds(value), false);
    assert.equal(new Round({...defaults, seconds:value}).duration, 120000);
  }
  for (let seconds=10; seconds<=600; seconds++) assert.ok(validSeconds(seconds));
});

test('time starts on the first choice and changes only on a new round', () => {
  for (const seconds of [10, 11, 59, 60, 61, 599, 600]) {
    const settings = {...defaults, seconds};
    const round = new Round(settings);
    const ms = seconds * 1000;
    assert.equal(round.remaining(9000),ms);
    round.choose(round.current.answer,9000);
    settings.seconds = seconds === 10 ? 600 : 10;
    assert.equal(round.remaining(9000 + ms / 2),ms / 2);
    assert.equal(round.remaining(9000 + ms - 1),1);
    assert.equal(round.choose(round.current.answer,9000 + ms),undefined);
    assert.equal(round.score,1);
    assert.equal(round.remaining(9000 + ms),0);
    assert.equal(new Round(settings).duration,settings.seconds * 1000);
  }
});

test('restart discards progress and reserves digits for both limits throughout the round', () => {
  for (const [a,b,digits] of [[100,100,3],[9,2,1],[2,10,2],[999,99,3],[1000,8,4],[2,9999,4]]) {
    const old = new Round(defaults);
    const {answer, options} = old.current;
    old.choose(options.find(n => n !== answer), 0);
    old.choose(answer, 1000);
    const round = new Round({a,b}, old.current);
    assert.equal(round.remaining(60000),120000);
    assert.equal(round.end,null);
    assert.equal(round.correct,0);
    assert.equal(round.errors,0);
    assert.equal(round.missed.size,0);
    assert.deepEqual(round.limits,{a,b});
    for (let i=0;i<25;i++) {
      assert.equal(round.digits,digits);
      assert.ok(String(round.current.left).length <= digits && String(round.current.right).length <= digits);
      round.choose(round.current.answer,1000+i);
    }
  }
});

test('two matching last digits per pair, even at the smallest caps and at 9999', () => {
  for (let answer=1; answer<=9999; answer++) {
    for (const cap of [Math.max(2, answer), 9999]) {
      const options = answerOptions(answer, cap, '×', answer % 2 ? 10 : 3);
      assert.equal(options.length,4);
      assert.equal(new Set(options).size,4);
      assert.ok(options.includes(answer));
      assert.ok(options.every(n => Number.isInteger(n) && n >= 1 && n <= 9999));
      if (cap >= 20) assert.ok(options.every(n => n <= cap));
      for (const choice of options) {
        assert.equal(options.filter(n => n % 10 === choice % 10).length,2);
      }
    }
  }
});

test('four distinct choices, one exact answer, independent limits including tiny and large values', () => {
  for (const [a,b] of [[2,2],[3,3],[2,4],[3,5],[4,9],[20,81],[100,100],[9999,2],[2,9999],[9999,9999]]) {
    const ops = new Set();
    let previous;
    for (let i=0;i<3000;i++) {
      const q = question({a,b},previous);
      if (previous) assert.notDeepEqual([q.op,q.left,q.right],[previous.op,previous.left,previous.right]);
      previous = q;
      const {left:x, right:y, op, answer, options} = q;
      ops.add(op);
      if (op === '×') assert.ok(x >= 2 && y >= 2);
      if (op === '÷') {
        assert.ok(y >= 2 && answer >= 2);
        assert.equal(x, y * answer);
      }
      assert.equal(options.length,4);
      assert.equal(new Set(options).size,4);
      assert.ok(options.includes(answer));
      assert.ok(options.some(n => n !== answer && n % 10 === answer % 10));
      assert.ok([x,y,answer,...options].every(n => Number.isInteger(n) && n >= 1 && n <= 9999));
      assert.equal(answer, {'+':x+y, '−':x-y, '×':x*y, '÷':x/y}[op]);
      assert.ok(Math.max(x,y,answer) <= ('+−'.includes(op) ? a : b));
    }
    assert.deepEqual(ops, new Set(b < 4 ? '+−' : '+−×÷'));
  }
});

test('first wrong choice starts timer, repeat is ignored, each remaining mistake costs one', () => {
  const round = new Round(defaults);
  const q = round.current;
  assert.equal(round.remaining(999999),120000);
  assert.equal(round.choose(-1,1),undefined);
  assert.equal(round.end,null);
  for (const wrong of q.options.filter(x=>x!==q.answer)) {
    assert.equal(round.choose(wrong,1000),'wrong');
    assert.equal(round.choose(wrong,1001),undefined);
    assert.equal(round.current,q);
  }
  assert.equal(round.score,-3);
  assert.equal(round.remaining(120999),1);
  assert.equal(round.choose(q.answer,120999),'correct');
  assert.equal(round.correct,1);
  assert.equal(round.errors,3);
  assert.equal(round.score,-2);
  assert.notEqual(round.current,q);
  assert.equal(round.missed.size,0);
  assert.equal(round.choose(round.current.answer,121000),undefined);
  assert.equal(round.remaining(150000),0);
  assert.equal(round.score,-2);
});

test('first correct choice counts, deadlines and active settings survive more answers', () => {
  const limits = {a:50, b:25};
  const round = new Round(limits);
  limits.a = 20;
  for(let i=0;i<120;i++) {
    assert.equal(round.choose(round.current.answer,1000*i),'correct');
    assert.equal(round.limits.a,50);
    assert.equal(round.end,120000);
  }
  assert.equal(round.score,120);
  assert.equal(round.choose(round.current.answer,190000),undefined);
  assert.equal(round.score,120);
});

test('every nonempty selection stays within the chosen operations, including retries', () => {
  for (let mask=1; mask<16; mask++) {
    const operations = [...defaults.operations].filter((_,i) => mask & (1<<i)).join('');
    for (const [a,b] of [[2,2],[2,3],[2,4],[3,5],[3,6],[100,100],[9999,9999]]) {
      const expected = b < 4 ? operations.replace(/[×÷]/g,'') : operations;
      const limits = {a,b,operations};
      if (!expected) {
        assert.throws(()=>question(limits),RangeError);
        continue;
      }
      const seen = new Set();
      let previous;
      for (let k=0;k<300;k++) {
        const q = question(limits,previous);
        seen.add(q.op);
        assert.ok(expected.includes(q.op));
        assert.ok(q.options.includes(q.answer));
        assert.ok(q.options.some(n => n !== q.answer && n % 10 === q.answer % 10));
        assert.equal(new Set(q.options).size,4);
        const {op,left:x,right:y,answer} = q;
        assert.equal(answer, {'+':x+y, '−':x-y, '×':x*y, '÷':x/y}[op]);
        if ('×÷'.includes(op)) assert.ok(Math.max(x,answer)<=b && Math.min(x,y,answer)>=2);
        else assert.ok(Math.max(x,y,answer)<=a);
        if (previous && (expected.length>1 || ('+−'.includes(op) ? a>2 : b>=6))) {
          assert.ok(op!==previous.op || x!==previous.left || y!==previous.right);
        }
        previous = q;
      }
      assert.deepEqual(seen,new Set(expected));
    }
  }
});

test('operation preferences stay fixed until restart and only active limits size the prompt', () => {
  const settings = {a:9999,b:64,operations:'÷'};
  const r = new Round(settings);
  settings.operations = '+';
  assert.equal(r.digits,2);
  for (let i=0;i<60;i++) {
    assert.equal(r.current.op,'÷');
    r.choose(r.current.answer,i*500);
  }
  const next = new Round(settings,r.current);
  assert.equal(next.current.op,'+');
  assert.equal(next.digits,4);
  assert.throws(()=>question({...settings,operations:''}),RangeError);
});
