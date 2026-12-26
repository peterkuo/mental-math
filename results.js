'use strict';

// The fragment never contains an incoming URL, a language preference or unused limits.
const challengeRoot = 'https://peterkuo.github.io/mental-math/';
const operationCodes = 'asmd';

function challengeLink({limits,score}) {
  const ops = availableOperations(limits);
  const codes = [...ops].map(op => operationCodes[defaults.operations.indexOf(op)]).join('');
  const params = new URLSearchParams({seconds:limits.seconds, ops:codes});
  if (/[as]/.test(codes)) params.set('a',limits.a);
  if (/[md]/.test(codes)) params.set('b',limits.b);
  params.set('score',score);
  return challengeRoot + '#' + params;
}

function readChallenge(hash) {
  if (!hash.startsWith('#') || hash.length > 100) return null;
  const params = new URLSearchParams(hash.slice(1));
  const codes = params.get('ops');
  if (!codes || !/^a?s?m?d?$/.test(codes)) return null;
  const operations = [...codes].map(c => defaults.operations[operationCodes.indexOf(c)]).join('');
  const seconds = Number(params.get('seconds'));
  const score = Number(params.get('score'));
  const a = params.has('a') ? Number(params.get('a')) : defaults.a;
  const b = params.has('b') ? Number(params.get('b')) : defaults.b;
  if (!validSeconds(seconds) || !validLimit(a) || !validLimit(b) ||
      !Number.isInteger(score) || Math.abs(score) > 9999) return null;
  const challenge = {limits:{seconds,operations,a,b},score};
  // Accept only a complete, canonical link. Reject duplicates and impossible operations.
  return challengeLink(challenge) === challengeRoot + hash ? challenge : null;
}

function resultText(round, code, challenge = null) {
  const t = messages[code];
  const {seconds,a,b} = round.limits;
  const ops = availableOperations(round.limits);
  const chinese = code.startsWith('zh');
  const time = (n,unit) => new Intl.NumberFormat(code,{style:'unit',unit,unitDisplay:chinese?'long':'short'}).format(n);
  const duration = [seconds >= 60 && time(Math.floor(seconds/60),'minute'),
    seconds%60 && time(seconds%60,'second')].filter(Boolean).join(' ');
  const symbols = ops => '\u2066' + [...ops].join(' ') + '\u2069';
  const single = ['addition','subtraction','multiplication','division'];
  const name = ops.length === 4 ? t.mixed : ops.length === 1 ?
    t[single[defaults.operations.indexOf(ops)]] : symbols(ops);
  const ranges = [];
  for (const [group,max] of [['+−',a],['×÷',b]]) {
    const active = [...group].filter(op => ops.includes(op));
    if (!active.length) continue;
    const label = chinese ? active.map(op => t[single[defaults.operations.indexOf(op)]][0]).join('') : symbols(active) + ' ';
    ranges.push(label + t.cap + ' ' + max);
  }
  let outcome = null;
  if (challenge && Number.isInteger(challenge.score)) {
    const diff = round.score - challenge.score;
    const target = '\u2066' + String(challenge.score).replace('-', '−') + '\u2069';
    const delta = '\u2066' + String(Math.abs(diff)) + '\u2069';
    if (diff > 0) outcome = {status:'win', text:t.challengeWin.replace('{n}', target).replace('{d}', delta)};
    else if (diff === 0) outcome = {status:'tie', text:t.challengeTie.replace('{n}', target)};
    else outcome = {status:'loss', text:t.challengeLoss.replace('{n}', target).replace('{d}', delta)};
  }
  return {
    code, score:String(round.score).replace('-','−'), mode:duration + ' · ' + name, ranges, outcome,
    solved:t.correct + ' ' + round.correct + (chinese ? (code === 'zh-TW'?' 題':' 题') : ''),
    mistakes:(chinese ? (code === 'zh-TW'?'選錯':'选错') : t.errors) + ' ' + round.errors + (chinese?' 次':'')
  };
}

// Draw locally, at a fixed size independent of the viewport and pixel ratio.
function scoreCanvas(result, date) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const ink = '#243f35', green = '#34765c', quiet = '#526e61';
  ctx.fillStyle = '#f8f8f2';
  ctx.fillRect(0,0,1080,1350);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = result.code === 'ar' ? 'rtl' : 'ltr';
  function label(text,x,y,size,weight,color,width=900) {
    ctx.fillStyle = color;
    const font = px => weight + ' ' + px + 'px system-ui, sans-serif';
    ctx.font = font(size);
    const measured = ctx.measureText(text).width;
    if (measured > width) ctx.font = font(Math.floor(size * width / measured));
    ctx.fillText(text,x,y);
  }
  function line(x,y,endX,endY,color,width) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.moveTo(x,y);
    ctx.lineTo(endX,endY);
    ctx.stroke();
  }
  // Same four-operation mark as the game header.
  ctx.fillStyle = green;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(488,84,104,104,28);
  else ctx.rect(488,84,104,104);
  ctx.fill();
  for (const [x,y,u,v] of [[507,115,533,115],[520,102,520,128],[547,115,573,115],
    [511,147,529,165],[529,147,511,165],[547,156,573,156],[560,144,560.1,144],[560,168,560.1,168]]) {
    line(x,y,u,v,'#fffdf5',7);
  }
  label(homeNames[result.code],540,256,56,650,ink);
  label(messages[result.code].score,540,382,42,500,quiet);
  ctx.direction = 'ltr';
  label(result.score,540,result.outcome ? 536 : 560,290,700,ink);
  ctx.direction = result.code === 'ar' ? 'rtl' : 'ltr';
  if (result.outcome) {
    const palette = result.outcome.status === 'win'
      ? {bg:'#e3f0e6', fg:'#235943'}
      : result.outcome.status === 'loss'
        ? {bg:'#f6e8de', fg:'#8b4934'}
        : {bg:'#eaece6', fg:'#3d564c'};
    const pillW = 680, pillH = 66, pillX = 540 - pillW / 2, pillY = 664;
    ctx.fillStyle = palette.bg;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(pillX,pillY,pillW,pillH,33);
    else ctx.rect(pillX,pillY,pillW,pillH);
    ctx.fill();
    label(result.outcome.text,540,pillY + pillH / 2,34,650,palette.fg,pillW - 56);
  }
  for (const [x,text,right] of [[242,result.solved,true],[642,result.mistakes,false]]) {
    ctx.fillStyle = right ? '#438463' : '#bf7056';
    ctx.beginPath();
    ctx.arc(x,775,26,0,Math.PI*2);
    ctx.fill();
    if (right) {
      line(x-12,775,x-3,784,'white',5);
      line(x-3,784,x+13,766,'white',5);
    } else {
      line(x-9,766,x+9,784,'white',5);
      line(x-9,784,x+9,766,'white',5);
    }
    label(text,x+135,775,42,600,ink,205);
  }
  line(146,878,934,878,'#d7e2d8',3);
  label(result.mode,540,968,54,650,ink);
  label(result.ranges.join('     '),540,1062,44,500,quiet);
  label(date,540,1240,36,500,quiet);
  return canvas;
}
