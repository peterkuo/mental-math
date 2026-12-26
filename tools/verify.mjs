import './history.test.mjs';
import { homeFiles } from './home.mjs';
import './game.test.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

const {challengeLink,readChallenge,resultText} = runInNewContext(
  read('game.js') + '\n' + read('results.js') + '\n({challengeLink,readChallenge,resultText})',
  {URLSearchParams,messages});

test('challenge links restore all 15 operation sets and omit unused settings', () => {
  for (let mask=1; mask<=15; mask++) {
    const operations = [...'+−×÷'].filter((_,i)=>mask & (1<<i)).join('');
    const limits = {seconds:mask%2 ? 10 : 600,a:9999,b:144,operations};
    const link = new URL(challengeLink({limits,score:-3}));
    assert.equal(link.origin+link.pathname,'https://peterkuo.github.io/mental-math/');
    assert.equal(link.search,'');
    assert.equal(link.hash.includes('&a='),!!(mask & 3));
    assert.equal(link.hash.includes('&b='),!!(mask & 12));
    const restored = readChallenge(link.hash);
    assert.equal(restored.score,-3);
    assert.equal(restored.limits.seconds,limits.seconds);
    assert.equal(restored.limits.operations,operations);
    assert.equal(challengeLink(restored),link.href);
  }
});

test('invalid or ambiguous challenges fall back to local preferences', () => {
  const good = '#seconds=120&ops=asmd&a=100&b=100&score=0';
  assert.equal(readChallenge(good).score,0);
  for (const hash of ['',good+'&score=3',good+'&name=x',good.slice(0,-1),
    ...['9','601','1e2','12.5'].map(n=>good.replace('120',n)),
    ...['','aa','z','<b>'].map(s=>good.replace('asmd',s)),
    good.replace('a=100','a=1'),good.replace('b=100','b=3'),good+'5',good+'x']) {
    assert.equal(readChallenge(hash),null,hash);
  }
});

test('one localized summary reflects the effective round including negative scores', () => {
  const round = {limits:{a:40,b:3,seconds:61,operations:'+−×÷'},correct:1,errors:3,score:-2};
  const summary = resultText(round,'zh-TW');
  assert.equal(summary.score,'−2');
  assert.equal(summary.mistakes,'選錯 3 次');
  assert.equal(summary.solved,'答對 1 題');
  assert.equal(summary.ranges.join(''),'加減上限 40');
  assert.doesNotMatch(summary.mode,/四則|×/);
  assert.match(challengeLink(round),/#seconds=61&ops=as&a=40&score=-2$/);
  for (const code of Object.keys(messages)) {
    for (const operations of ['+', '×', '+÷', '+−×÷']) {
      const data = resultText({...round,limits:{...round.limits,b:144,operations}},code);
      assert.doesNotMatch(JSON.stringify(data),/undefined|NaN/);
      assert.equal(data.ranges.length,operations.length===1 ? 1 : 2);
    }
  }
});

test('resizing both viewports scrolls the focused setting inside the dialog', () => {
  const view = Object.assign(new EventTarget(), {height:200,scale:1,offsetTop:0});
  const window = Object.assign(new EventTarget(), {visualViewport:view});
  const field = {matches:()=>true, closest:()=>field,
    getBoundingClientRect:()=>({top:371,bottom:425,height:54})};
  const preferences = Object.assign(new EventTarget(), {
    open:true, scrollTop:0, contains:node=>node===field,
    getBoundingClientRect:()=>({top:8,bottom:192,height:184}),
    classList:{toggle:(_,raised)=>assert.equal(raised,false)}, style:{removeProperty(){}}
  });
  const source = read('app.js').match(/if \(window\.visualViewport\) \{[\s\S]*?\n\}/)[0];
  const document = {activeElement:field};
  runInNewContext(source,{window,preferences,document,innerHeight:200,
    requestAnimationFrame:fn=>fn(),cancelAnimationFrame(){}});
  window.dispatchEvent(new Event('resize'));
  assert.ok(371-preferences.scrollTop>=8 && 425-preferences.scrollTop<=192);
  document.activeElement=null;
  preferences.scrollTop=0;
  view.dispatchEvent(new Event('resize'));
  assert.equal(preferences.scrollTop,0);
});

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('automatic entry and all language URLs match the Pages sitemap', () => {
  const root = 'https://peterkuo.github.io/mental-math/';
  const expected = ['x-default',...Object.keys(messages)].map(lang =>
    [lang,lang === 'x-default' ? root : root + '?lang=' + lang]);
  const alternates = [...read('index.html').matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
  const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(alternates.map(m => m.slice(1)),expected);
  assert.deepEqual(locations.map(m => m[1]),expected.map(pair => pair[1]));
  // The offline game builds a public challenge link on demand, without loading a URL.
  assert.equal(read('offline.html').split(root).length,2);
  assert.ok(read('offline.html').includes("const challengeRoot = '" + root + "';"));
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const moreAppsTag = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<>]*<\/a>/g;
  assert.equal((html.match(moreAppsTag) || []).length, 1, 'Expected one R042 webApps link');
  assert.doesNotMatch(html.replace(moreAppsTag, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes installed and browser updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['rules','updates','fixedVersion','installApple','installAndroid']) {
      const value = t[key];
      assert.match(value, /\*\*[^*]+\*\*/, lang + ' ' + key + ' missing R034 bold');
      assert.equal(value.replace(/\*\*[^*]+\*\*/g, '').includes('*'), false, lang + ' ' + key + ' unbalanced bold');
    }
  }
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', round:{end:busy ? 120000 : null},
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/mental-math/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/mental-math/');
    assert.equal(u.searchParams.get('t'),'mental-math');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///mental-math/index.html','http://localhost/mental-math/',
    'https://example.org/mental-math/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('R2 baseline: Open Graph, design tokens, reduced motion, schemaVersion, toast and crash escape', () => {
  const page = read('index.html');
  const css = read('style.css');
  const app = read('app.js');
  const offline = read('offline.html');
  for (const tag of ['og:type','og:title','og:description','og:url','og:image']) {
    assert.match(page, new RegExp(`property="${tag}"`), 'missing ' + tag);
  }
  assert.doesNotMatch(offline, /property="og:(?:url|image)"/, 'offline.html must omit remote OG URLs');
  for (const token of ['--bg:','--surface:','--ink:','--accent:','--line:','--radius:','--tap-min:44px']) {
    assert.ok(css.includes(token), 'missing CSS token ' + token);
  }
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.ok(page.includes('id="toast"') && page.includes('id="crashBanner"'));
  assert.ok(app.includes('limitSchemaVersion = 1') && app.includes("event.key === '?'"));
  assert.ok(app.includes("addEventListener('error'") && app.includes("addEventListener('unhandledrejection'"));
  // Ensure no external runtime CDN links or imports leaked into source.
  assert.doesNotMatch(page, /<(?:script|link)\b[^>]+(?:src|href)="https?:\/\/(?!peterkuo\.github\.io\/mental-math\/)/i);
  assert.doesNotMatch(app, /\blocation\.reload\b/);
});

test('challenge outcome comparison, two-step restart, desktop key hints and plain limit labels', () => {
  const baseRound = {limits:{a:100,b:100,seconds:120,operations:'+−×÷'},correct:10,errors:2,score:8};
  assert.equal(resultText(baseRound,'zh-TW').outcome, null);
  for (const code of Object.keys(messages)) {
    for (const [target, status] of [[5,'win'],[8,'tie'],[12,'loss'],[-3,'win']]) {
      const data = resultText(baseRound, code, {score:target});
      assert.equal(data.outcome?.status, status, `${code} target=${target}`);
      assert.ok(data.outcome.text.trim().length > 0);
      assert.doesNotMatch(data.outcome.text, /\{[nd]\}|undefined|NaN/);
    }
  }
  const page = read('index.html');
  assert.ok(page.includes('id="challengeOutcome"'));
  for (let i=1; i<=4; i++) assert.ok(page.includes(`data-key="${i}"`), `missing data-key=${i}`);
  assert.doesNotMatch(page, />a · \+ −<|>b · × ÷</);
});
