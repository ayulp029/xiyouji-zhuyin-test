// 西遊記注音大冒險：多關卡（L = 目前這一關的資料，見 data.js）
let L = LEVEL1;
const pickLevel=lv=>{ L=lv; };
const app = document.getElementById('app');
const APP_VERSION = document.documentElement.dataset.version || '';
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
const D = ms=>RM.matches ? Math.round(ms * .35) : ms; // 減少動態時縮短等待
const pic = (src, alt, cls='pic')=>src?`<img class="${cls}" src="${src}" alt="${alt||''}" draggable="false">`:'';
const exPic = w=>{ const x=L.examples.find(e=>e.w===w); return IMG.ex[w]?pic(IMG.ex[w],w):`<span class="emo">${x?x.e:''}</span>`; };
const blPic = c=>{ const b=L.blends.find(x=>x.ch===c); return IMG.blend[c]?pic(IMG.blend[c],c):`<span class="emo">${b.e}</span>`; };
const bgNow=()=>L.bg||IMG.bg;
function setBg(src){ document.body.style.backgroundImage = src?`url(${src})`:''; document.body.classList.remove('climb-bg','river-bg','garden-bg','bridge-bg','catch-bg','dress-bg','spark-bg','map-bg'); }
if(IMG.bg) document.body.style.backgroundImage=`url(${IMG.bg})`;

// ---- 畫面切換：換畫面時清掉上一個畫面排的計時器，避免舊動作跑到新畫面 ----
let sceneId=0, timers=[];
const alive = id=>id===sceneId;
function later(fn, ms){ const id=sceneId; const t=setTimeout(()=>{ if(id===sceneId) fn(); }, ms); timers.push(t); return t; }
function setPhase(p){ document.body.dataset.phase=p;
  // 過關畫面：加一顆 🔊（點一下重念「○○過關！」）——手指點下去一定能出聲，萬一自動播放被 iOS 擋掉也聽得到
  if(p==='victory'){ const e=app.querySelector('#end'), t=app.querySelector('#vt'); if(e&&t&&!e.querySelector('#hear')){
    const b=document.createElement('button'); b.className='btn sm gold'; b.id='hear'; b.setAttribute('aria-label','再聽一次'); b.textContent='🔊'; b.onclick=()=>say(t.textContent.trim()); e.appendChild(b); } } } // 給自動測試看目前進行到哪
const el = (html)=>{ sceneId++; timers.forEach(clearTimeout); timers=[]; app.onclick=null; app.innerHTML = html; window.scrollTo(0,0); setPhase(''); };
const $ = s=>app.querySelector(s);
const $$ = s=>[...app.querySelectorAll(s)];
const shuffle = a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.random()*(i+1)|0; [a[i],a[j]]=[a[j],a[i]]; } return a; };
const center = n=>{ const r=n.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height}; };
function burst(node,ch='⭐',n=8){ if(!node) return; const c=center(node); for(let i=0;i<n;i++){ const s=document.createElement('div'); s.className='fly'; if(ch==='⭐'&&IMG.fx.star) s.innerHTML=`<img src="${IMG.fx.star}" style="width:44px">`; else s.textContent=ch;
  s.style.left=(c.x-22)+'px'; s.style.top=(c.y-22)+'px'; const a=Math.PI*2*i/n;
  s.style.setProperty('--dx',Math.cos(a)*120+'px'); s.style.setProperty('--dy',Math.sin(a)*120+'px'); document.body.appendChild(s); setTimeout(()=>s.remove(),1000); } }
function poofAt(x, y, size=110){ if(!IMG.fx.poof) return; const f=document.createElement('img'); f.src=IMG.fx.poof; f.className='poofx'; f.alt='';
  f.style.cssText=`left:${x-size/2}px;top:${y-size/2}px;width:${size}px;height:${size}px`; document.body.appendChild(f); setTimeout(()=>f.remove(),800); }
// 預先載入所有圖，換表情/姿勢時才不會閃一下
(function preloadImages(){ const all=[]; (function walk(o){ Object.values(o).forEach(v=>typeof v==='string'?all.push(v):v&&walk(v)); })(IMG); all.forEach(s=>{ const i=new Image(); i.src=s; }); })();

// ===== 悟空（多層結構：sway 輕晃 / act 動作 / body 呼吸 + 眼皮眨眼）=====
function lidsHTML(pose){ const e=WK_EYES[pose]; if(!e) return ''; const cyc=(4+Math.random()*2.5).toFixed(2), dl=(-Math.random()*4).toFixed(2);
  return e.map(([l,t,w,h])=>`<i class="lid" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%;--blink:${cyc}s;--bd:${dl}s"></i>`).join(''); }
function wkHTML(pose='stand', cls='', id=''){
  return `<div class="wk ${cls}"${id?` id="${id}"`:''} data-pose="${pose}"><div class="wk-sway"><div class="wk-act"><div class="wk-body">
    <img class="wk-img" src="${IMG.wukong[pose]||IMG.wukong.stand}" alt="悟空" draggable="false">${lidsHTML(pose)}</div></div></div></div>`;
}
function wkPose(node, pose){ if(!node) return; const img=node.querySelector('.wk-img'); if(node.dataset.pose===pose) return;
  node.dataset.pose=pose; img.src=IMG.wukong[pose]||IMG.wukong.stand; node.querySelectorAll('.lid').forEach(x=>x.remove()); img.insertAdjacentHTML('afterend', lidsHTML(pose)); }
const WK_ACTS=['jump','confused','pluck','blow'];
function wkAnim(node, act, ms){ if(!node) return Promise.resolve(); const a=node.querySelector('.wk-act');
  a.classList.remove(...WK_ACTS); void a.offsetWidth; a.classList.add(act); node.classList.add('busy');
  return wait(D(ms)).then(()=>{ a.classList.remove(act); node.classList.remove('busy'); }); }
function wkFx(node, html, ms){ if(!node) return; node.insertAdjacentHTML('beforeend', html); const f=node.lastElementChild; setTimeout(()=>f.remove(), ms); return f; }
// 答對：跳起來揮金箍棒（spin 圖 + 弧形棒影 + 星星），中途打到妖怪
const wkTake=node=>(node._act=(node._act||0)+1); // 新動作開始：舊動作結束時不要再改姿勢
const wkBase=node=>node.dataset.base||(node.dataset.base=node.dataset.pose);
async function wkCorrect(node, mon){
  if(!node) return; const back=wkBase(node), tk=wkTake(node); wkPose(node,'spin'); sfx.whoosh();
  wkFx(node, '<i class="swoosh"></i><i class="swoosh s2"></i>', 800);
  const p=wkAnim(node,'jump',800);
  await wait(D(300)); burst(node,'⭐',6); if(mon) monHit(mon);
  await p; if(node._act!==tk) return; wkPose(node,'happy'); await wait(D(350)); if(node._act===tk) wkPose(node, back);
}
// 山腳被壓住的悟空：爬山途中答對只跳一下加油（維持被壓住的樣子，不揮棒）
async function wkCheer(node){ if(!node) return; const tk=wkTake(node); burst(node,'⭐',4); await wkAnim(node,'jump',700); if(node._act===tk) wkPose(node, wkBase(node)); }
// 答錯：歪頭抓頭、冒出小問號（不處罰）
async function wkConfused(node){
  if(!node) return; const back=wkBase(node), tk=wkTake(node); wkPose(node,'stand');
  wkFx(node, '<b class="wk-q">?</b><b class="wk-q q2">?</b>', 1500);
  await wkAnim(node,'confused',1300); if(node._act===tk) wkPose(node, back);
}
// 拔毫毛 → 吹一口氣 → 毫毛飛到每個目標 → 煙霧 → onArrive(i) 讓分身彈出
async function wkPluck(node, targets, onArrive, gap=160){
  if(!node) return; const back=wkBase(node), tk=wkTake(node); wkPose(node,'stand');
  wkFx(node, '<i class="wk-hair"></i>', 700);
  await wkAnim(node,'pluck',550);
  wkPose(node,'cast'); wkFx(node, '<i class="wind"></i><i class="wind w2"></i>', 900); sfx.whoosh();
  const blow=wkAnim(node,'blow',650);
  const img=node.querySelector('.wk-img').getBoundingClientRect(), m=WK_MOUTH.cast||[55,35];
  const from={x:img.left+img.width*m[0]/100, y:img.top+img.height*m[1]/100};
  const flights=targets.map((t,i)=>wait(D(i*gap)).then(()=>flyHair(from, center(t))).then(()=>{ const c=center(t); poofAt(c.x,c.y,Math.max(80,c.h*1.3)); sfx.poof(); onArrive&&onArrive(i); }));
  await Promise.all([blow, ...flights]); await wait(D(250)); if(node._act===tk) wkPose(node, back);
}
function flyHair(from, to){
  if(RM.matches || !document.body.animate) return wait(80);
  const h=document.createElement('i'); h.className='hairfly'; h.style.left=from.x+'px'; h.style.top=from.y+'px'; document.body.appendChild(h);
  const dx=to.x-from.x, dy=to.y-from.y, lift=-Math.min(120, 40+Math.abs(dx)*.25);
  const an=h.animate([{transform:'translate(0,0) rotate(0) scale(.6)',opacity:1},
    {transform:`translate(${dx*.5}px,${dy*.5+lift}px) rotate(360deg) scale(1.2)`,opacity:1,offset:.5},
    {transform:`translate(${dx}px,${dy}px) rotate(720deg) scale(.8)`,opacity:.9}],{duration:620,easing:'ease-in-out',fill:'forwards'});
  return new Promise(r=>{ let done=false; const fin=()=>{ if(done) return; done=true; h.remove(); r(); }; an.onfinish=fin; setTimeout(fin,900); });
}

// ===== 妖怪（float 待機浮動 / act 動作 / 表情圖切換）=====
function monHTML(face='normal', cls='', id='mon'){
  return `<div class="mon ${cls}" id="${id}"><div class="mon-float"><div class="mon-act"><img class="mon-img" src="${L.monster.faces[face]||L.monster.img}" alt="${L.monster.name}" draggable="false"></div></div></div>`;
}
function monFace(node, face){ if(node&&L.monster.faces[face]) node.querySelector('.mon-img').src=L.monster.faces[face]; }
const MON_ACTS=['roar','hit','mock','defeat','tamein'];
function monAnim(node, act, ms){ if(!node) return Promise.resolve(); const a=node.querySelector('.mon-act');
  a.classList.remove(...MON_ACTS); void a.offsetWidth; a.classList.add(act); node.dataset.busy=act;
  return wait(D(ms)).then(()=>{ if(node.dataset.busy===act){ node.dataset.busy=''; if(act!=='defeat') a.classList.remove(act); } }); }
function monHit(node){ sfx.hit(); burst(node,'💥',5); return monAnim(node,'hit',700); }
function monMock(node, face){ monFace(node, face); const p=monAnim(node,'mock',900); later(()=>{ if(!node.dataset.busy) monFace(node,'normal'); }, 1700); return p; }
// 待機時偶爾張牙舞爪（換成 cheeky 表情）
function monIdle(node){ const sid=sceneId; const tick=()=>{ if(!alive(sid)||!document.body.contains(node)) return;
    if(!node.dataset.busy){ monFace(node,'cheeky'); monAnim(node,'roar',900).then(()=>{ if(!node.dataset.busy) monFace(node,'normal'); }); }
    later(tick, 4500+Math.random()*3500); };
  later(tick, 2500+Math.random()*2000); }

// ===== 開始畫面（iOS 一定要點這顆按鈕才會有聲音）=====
function startScreen(){
  el(`<h1>西遊記注音大冒險</h1>${wkHTML('stand','lg','wks')}
  <button class="btn red big" id="go">開始 ▶</button>
  <button class="btn gold" id="cave0">🌊 水簾洞</button>
  <div class="step">🔔 iPhone 請把側邊靜音開關關掉，才聽得到聲音</div>
  <details class="credit"><summary>ⓘ 聲音來源</summary>注音發音：2017 © 教育部，國語注音符號手冊-開放部件 CC BY 4.0；詞語發音：Wikimedia Commons（Wei Gao &amp; Vion Nicolas CC BY 2.0 FR、Yue Tan CC BY-SA 3.0）</details>
  ${APP_VERSION?`<div class="ver">v${APP_VERSION}</div>`:''}`);
  setPhase('start');
  $('#go').onclick=()=>{ unlockAudio(); sfx.ding(); mapScreen(); };
  $('#cave0').onclick=()=>{ unlockAudio(); sfx.ding(); say('水簾洞'); caveScreen(); }; // 水簾洞不是取經路上的一站，隨時可進
}

// ===== 取經地圖 =====
// 第 i 站：第 1 站一直開；其他站要「有資料」且前一關過關才開
// 測試版（app-version 以 -test 結尾）：有資料的關卡全部開放，方便直接試玩；正式版不變
const TEST_UNLOCK_ALL = /-test$/.test((document.querySelector('meta[name="app-version"]')||{}).content||'');
const isOpen=i=>!!LEVELS[i] && (TEST_UNLOCK_ALL || i===0 || levelState(LEVELS[i-1].id).cleared);
let mapCur=null; // 這次最後進入的關卡（記憶體變數，不存檔）；沒有時用進度推算
function mapCurrent(target){
  if(mapCur!==null && isOpen(mapCur)) return mapCur;
  if(target>=0) return target;
  let k=0; STATIONS.forEach((n,i)=>{ if(isOpen(i)) k=i; }); return k;
}
// 沿 MAP_ROAD 把悟空從第 a 站走到第 b 站（a、b 是站的 index）；回傳 Promise
function walkRoad(tok, a, b){
  const ka=MAP_STATIONS_AT[a], kb=MAP_STATIONS_AT[b], dir=kb>=ka?1:-1;
  const pts=[]; for(let k=ka; k!==kb+dir; k+=dir) pts.push(MAP_ROAD[k]);
  const sc=MAP_CFG.h/MAP_CFG.w, seg=[0]; // 以「地圖像素」計長度（y 要乘高寬比）
  for(let i=1;i<pts.length;i++) seg.push(seg[i-1]+Math.hypot((pts[i][0]-pts[i-1][0]), (pts[i][1]-pts[i-1][1])*sc));
  const total=seg[seg.length-1]||1, dur=Math.max(800,Math.min(1500,total*28));
  const put=(x,y)=>{ tok.style.left=x+'%'; tok.style.top=y+'%'; };
  if(RM.matches||pts.length<2){ put(...pts[pts.length-1]); return Promise.resolve(); }
  tok.classList.add('walking'); const t0=performance.now(), myScene=sceneId;
  return new Promise(res=>{ const step=now=>{
    if(sceneId!==myScene){ res(); return; }
    const t=Math.min(1,(now-t0)/dur), e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, d=e*total;
    let i=1; while(i<seg.length-1 && seg[i]<d) i++;
    const f=(d-seg[i-1])/((seg[i]-seg[i-1])||1), p=pts[i-1], q=pts[i];
    put(p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f);
    if(t<1) requestAnimationFrame(step); else { tok.classList.remove('walking'); res(); } };
    requestAnimationFrame(step); });
}
function mapScreen(){
  stopAll(); setBg(null); document.body.classList.add('map-bg');
  const target=LEVELS.findIndex((lv,i)=>isOpen(i) && !levelState(lv.id).cleared); // 下一個該去的站
  const cur=mapCurrent(target);
  const btns=STATIONS.map((n,i)=>{ const open=isOpen(i), st=open?levelState(LEVELS[i].id):{}, side=MAP_SIDE[i]>0?'r':'l';
    return `<button class="station stn ${open?'open':'locked'} ${i===target?'target':''} ${side}" data-i="${i}" aria-label="${n}${open?'':'（未解鎖）'}" style="left:${MAP_POS[i][0]}%;top:${MAP_POS[i][1]}%">
    <span class="dot">${open?(IMG.mapStation&&IMG.mapStation[i]?`<img class="st-ico" src="${IMG.mapStation[i]}" alt="" draggable="false">`:`<b>${i+1}</b>`):'🔒'}</span>
    <span class="tag"><span class="nm">${n}</span>${open?`<small>${st.learned?'📖':''}${st.cleared?'🏅':''}</small><span class="peaches" data-n="${st.peaches||0}">${peachesHTML(st.peaches||0)}</span>`:''}</span></button>`; }).join('');
  const [cx,cy]=MAP_POS[cur];
  el(`<div class="maptop"><h1>取經地圖</h1>${TEST_UNLOCK_ALL?`<div class="testbanner">測試模式：全部關卡已解鎖</div>`:''}</div>`+
    `<div class="scrollmap" id="smap" style="background-image:url(${MAP_CFG.bg||IMG.map});aspect-ratio:${MAP_CFG.w}/${MAP_CFG.h}">${btns}<div class="wktok" id="wktok" style="left:${cx}%;top:${cy}%">${mapExtras()}</div></div>`+caveButton());
  setPhase('map'); wireImgFb(); wireCaveButton();
  const tok=$('#wktok'); document.body.dataset.cur=cur; let busy=false;
  const sm=$('#smap'), r=sm.getBoundingClientRect(); // 開啟時把目前站捲到畫面中偏下
  window.scrollTo(0, Math.max(0, r.top+window.scrollY+r.height*cy/100-window.innerHeight*0.6));
  $$('.station.open').forEach(b=>b.onclick=()=>{ if(busy) return; const i=+b.dataset.i, lv=LEVELS[i]; busy=true;
    const go=()=>{ mapCur=i; document.body.dataset.cur=i; pickLevel(lv); say(lv.name); levelMenu(); };
    const from=+document.body.dataset.cur;
    if(i===from){ go(); return; }
    sfx.ding(); walkRoad(tok, from, i).then(()=>{ if(document.body.dataset.phase==='map') go(); }); });
  if(target>=0){ later(()=>say('點一點發亮的'+LEVELS[target].name), 500);
    later(()=>{ const o=$('.station.target'); if(o) o.classList.add('nudge'); }, target>0?600:5000); }
}
function levelMenu(){
  const st=levelState(L.id);
  el(`<h1>第 ${L.id} 關｜${L.name}</h1>${monHTML('normal','solo')}${L.intro?`<div class="say" id="intro">${L.intro}</div>`:''}
  <div class="row"><button class="btn blue big" id="learn">📖 教學場</button>
  ${(st.learned||TEST_UNLOCK_ALL)?'<button class="btn red big" id="fight">🐒 對戰場</button>':''}</div>
  <button class="btn gray" id="back">◀ 地圖</button>`);
  setPhase('menu'); monIdle($('#mon'));
  if(!st.learned) $('#learn').classList.add('nudge');
  later(()=>say([...(L.intro?[L.intro]:[]), st.learned?'想再學一次，還是去打妖怪？':'點一點，我們一起來學注音']), 400); // 開場旁白排在選單台詞前，同一個 say 不互相打斷
  $('#learn').onclick=()=>tutorial(0);
  if(st.learned||TEST_UNLOCK_ALL) $('#fight').onclick=battleStart;
  $('#back').onclick=mapScreen;
}

// ===== 教學場 8 步驟 =====
const STEPS=[stepPicture,stepSentence,stepWords,stepChars,stepSymbols,stepContrast,stepBlend,stepSong];
let stepIdx=0;
function frame(title, body, voice){
  setBg(bgNow()); el(`<div class="row" style="flex-wrap:nowrap">${IMG.tangseng?pic(IMG.tangseng.talk,'唐僧','wukong sm" id="ts'):''}${wkHTML('point','sm','wkt')}<div class="step tag">教學 ${stepIdx+1} / 8　${title}</div></div>${body}
   <div class="say" id="say">${voice||''}</div>
   <div class="row"><button class="btn gray" id="home">🗺️</button><button class="btn green" id="next" style="visibility:hidden">下一步 ▶</button></div>`);
  setPhase('teach-'+(stepIdx+1));
  $('#home').onclick=mapScreen; $('#next').onclick=()=>tutorial(stepIdx+1);
}
const showNext=()=>{ const t=$('#ts'); if(t&&IMG.tangseng) t.src=IMG.tangseng.praise; const n=$('#next'); if(n&&n.style.visibility!=='visible'){ n.style.visibility='visible'; n.classList.add('pop'); } };
function tutorial(i){ stepIdx=i; if(i>=STEPS.length) return restPoint(); STEPS[i](); }

function stepPicture(){
  frame('看圖說話', `<div class="panel">${L.pictureHero==='monster'?monHTML('normal','solo'):L.pictureHero==='trapped'?`<img class="hero-trap" src="${IMG.wukong.trapped}" alt="被壓住的悟空" draggable="false">`:`<div class="emo" style="font-size:6.5rem">${L.pictureHero}</div>`}
    <div class="row">${L.sceneItems.map(x=>`<button class="card" data-w="${x.w}"><span class="emo">${x.e}</span><small>${x.w}</small></button>`).join('')}</div></div>`,
    '唐僧：'+L.pictureAsk);
  const sid=sceneId; say([L.pictureAsk, L.sentenceText]).then(()=>{ if(alive(sid)) showNext(); });
  $$('.card').forEach(b=>b.onclick=()=>{ b.classList.add('done'); say(b.dataset.w); });
  later(showNext,6000);
}
function stepSentence(){
  frame('認句子', `<div class="panel sent" id="sent">${L.sentence.map(([c,z])=>`<ruby>${c}<rt>${z}</rt></ruby>`).join('')}</div>`, '悟空：我們一起念一次！（點句子再聽一次）');
  const read=async()=>{ const rs=$$('#sent ruby'); say(L.sentenceText);
    for(const r of rs){ if(!document.body.contains(r)) return; r.classList.add('lit'); await wait(380); r.classList.remove('lit'); } showNext(); };
  $('#sent').onclick=read; later(read,600);
}
function stepWords(){
  frame('找詞', `<div class="panel sent">${L.sentence.map(([c])=>c).join('')}</div>
   <div class="row">${L.words.map(w=>`<button class="card" data-w="${w.w}"><span class="emo">${w.e}</span>${w.w}</button>`).join('')}</div>`, `找一找：「${L.words[0].w}」在哪裡？「${L.words[1].w}」在哪裡？`);
  say([`找一找，${L.words[0].w}在哪裡？`,`${L.words[1].w}在哪裡？`]); let n=0;
  $$('.card').forEach(b=>b.onclick=()=>{ if(!b.classList.contains('done')){ b.classList.add('done','pop'); sfx.ding(); n++; } say(b.dataset.w); if(n>=2) showNext(); });
}
function stepChars(){
  frame('找字', `<div class="row">${L.words.map(w=>`<button class="card" data-w="${w.w}" data-c="${w.ch}"><span style="font-size:5rem">${w.ch}</span><small>${w.w}</small></button>`).join('')}</div>`, L.words.map(w=>`${w.w}的「${w.ch}」`).join('，')+'。');
  say(L.words.map(w=>w.w+'的'+w.ch)); let n=0;
  $$('.card').forEach(b=>b.onclick=()=>{ if(!b.classList.contains('done')){ b.classList.add('done'); n++; } say(b.dataset.w+'的'+b.dataset.c); if(n>=2) showNext(); });
}
function stepSymbols(){
  const order=L.symOrder;
  frame('認符號', `<div class="step tag">${L.symTag}</div><div class="row">${order.map(s=>`<button class="card" data-s="${s}">${IMG.memo[s]?`<span class="memo"><img src="${IMG.memo[s]}" alt=""><b>${s}</b></span>`:`<span class="sym">${s}</span><span class="emo" style="opacity:.6">${L.memo[s].e}</span>`}<small>${L.memo[s].w}</small></button>`).join('')}</div>`,
   '點一點每個符號，聽它的聲音');
  const seen=new Set(); say('點一點每個符號，聽它的聲音');
  $$('.card').forEach(b=>b.onclick=()=>{ const s=b.dataset.s; b.classList.add('done','pop'); seen.add(s);
    $('#say').textContent=`這是 ${s}，${s}～${L.memo[s].w}的 ${s}`; say([s, L.memo[s].say]); if(seen.size>=order.length) showNext(); });
}
function stepContrast(){
  const C=L.contrast;
  frame('比一比', `<div class="row">${shuffle(C.opts).map(s=>`<button class="choice" data-s="${s}">${s}</button>`).join('')}</div>`, C.hint);
  say(C.voice);
  $$('.choice').forEach(b=>b.onclick=()=>{ if(b.dataset.s===C.ans){ sfx.ding(); b.classList.add('glow'); burst(b); wkCorrect($('#wkt')); say(C.win); showNext(); }
    else { sfx.boop(); b.classList.add('shake'); later(()=>b.classList.remove('shake'),500); wkConfused($('#wkt')); say(C.retry); } });
}
function stepBlend(){
  const todo=[L.blends[0],L.blends[1],L.blends[2]]; let k=0;
  frame('拼一拼', `<div id="bz"></div>`, '拖一拖，或先點左邊、再點右邊！');
  const one=()=>{ const b=todo[k];
    $('#bz').innerHTML=`<div class="step">第 ${k+1} / ${todo.length} 個</div><div class="row" style="gap:60px">
      <div class="card drag" id="da"><span class="sym">${b.a}</span></div><div class="card" id="db"><span class="sym">${b.b}</span></div></div>
      <div class="emo" id="res" style="min-height:90px"></div>`;
    $('#da').classList.add('nudge');
    dragOnto($('#da'),$('#db'),()=>{ sfx.poof(); $('#res').innerHTML=`${blPic(b.ch)} <b style="font-size:3.5rem">${b.ch}</b>`; $('#res').classList.add('pop');
      $('#say').textContent=`${b.a} 和 ${b.b} 碰一起，就是「${b.ch}」！`; say([b.a,b.b,b.ch]);
      k++; later(()=>{ if(k<todo.length) one(); else { $('#say').textContent='你會拼了！'; showNext(); } },1800); });
  };
  say('把兩張卡拖在一起，或是先點左邊，再點右邊'); one();
}
// 拖曳：把 a 拖到 b 上；也可以先點 a 再點 b（小手拖不好時的備案）
function dragOnto(a,b,done){
  let sx=0,sy=0,on=false,fin=false;
  const finish=()=>{ if(fin) return; fin=true; a.style.transform=''; a.classList.remove('dragging'); done(); };
  a.addEventListener('pointerdown',e=>{ on=true; sx=e.clientX; sy=e.clientY; a.classList.add('dragging'); a.setPointerCapture&&a.setPointerCapture(e.pointerId); });
  a.addEventListener('pointermove',e=>{ if(on) a.style.transform=`translate(${e.clientX-sx}px,${e.clientY-sy}px)`; });
  a.addEventListener('pointerup',e=>{ if(!on) return; on=false; a.classList.remove('dragging');
    const r=b.getBoundingClientRect(), moved=Math.hypot(e.clientX-sx,e.clientY-sy);
    if(e.clientX>r.left-40&&e.clientX<r.right+40&&e.clientY>r.top-40&&e.clientY<r.bottom+40) finish();
    else { a.style.transform=''; if(moved<10){ a.classList.add('done'); a.dataset.picked='1'; a.classList.remove('nudge'); b.classList.add('nudge'); say('再點右邊這一張'); } } });
  a.addEventListener('pointercancel',()=>{ on=false; a.style.transform=''; a.classList.remove('dragging'); });
  b.addEventListener('click',()=>{ if(a.dataset.picked){ b.classList.remove('nudge'); finish(); } });
}
function stepSong(){
  frame('兒歌', `<div class="panel" id="song">${L.song.map(([s,t])=>`<div class="sent" style="font-size:1.9rem;margin:6px 0">${t}</div>`).join('')}</div>
   <div class="step">跟著拍手！（點畫面👏）</div>`, '一起唱！');
  app.onclick=e=>{ if(e.target.tagName!=='BUTTON'){ sfx.clap(); burst(e.target.closest('#song')||$('#say'),'👏'); } };
  const sid=sceneId;
  (async()=>{ const lines=$$('#song .sent'); for(let i=0;i<lines.length;i++){ if(!alive(sid)) return;
     lines[i].style.background='#ffe066'; lines[i].classList.add('pop'); await sayUpTo(say(L.song[i][1]), 6000); lines[i].style.background=''; } if(alive(sid)) showNext(); })();
}
function restPoint(){
  setLevel(L.id,{learned:true}); addSticker(L.stickerName);
  el(`<div class="row">${IMG.tangseng?pic(IMG.tangseng.rest,'唐僧','wukong'):''}${wkHTML('happy')}</div><h1>教學完成！</h1>${L.sticker?pic(L.sticker,'貼紙','stamp'):'<div class="stamp">🏵️</div>'}<div class="say">得到一張「學會了」貼紙！要繼續去打妖怪，還是下次再來？</div>
   <div class="row"><button class="btn red big" id="fight">🐒 去打妖怪</button><button class="btn gray big" id="later">🏠 下次再來</button></div>`);
  setPhase('rest');
  say(['教學完成了，你好棒！','要繼續去打妖怪，還是下次再來？']);
  $('#fight').onclick=battleStart; $('#later').onclick=mapScreen;
}

// ===== 對戰場（方案 B：答對＝多一個悟空分身，答錯不扣）=====
let qi=0, clones=0, wrongs=0, cur=null, locked=false;
let streak=0, firstOk=0, monkOk=false, battleStaff=false, monkOn=false, lastPeach=null; // 連擊／蟠桃計算（只在這場對戰內有效）
function battleStart(){
  qi=0; clones=0; streak=0; firstOk=0; monkOk=false; setBg(PATHSC()?null:(L.bgBattle||bgNow())); document.body.classList.toggle('climb-bg',!!PATHSC()); document.body.classList.toggle('river-bg',!!L.river); document.body.classList.toggle('garden-bg',!!L.chase); document.body.classList.toggle('bridge-bg',!!(L.river&&L.river.kind==='bridge')); document.body.classList.toggle('catch-bg',!!(L.river&&L.river.kind==='catch')); document.body.classList.toggle('dress-bg',!!(L.river&&L.river.kind==='dress')); document.body.classList.toggle('spark-bg',!!(L.river&&L.river.kind==='spark'));
  battleStaff=hasStaff(); monkOn=L.id>=2; // 有棒才有連擊特效；第 2 關起對戰一律含唐僧念經（唐僧就在山上）
  el(`<div class="say">${L.monster.intro}${L.monster.intro2?`<br>悟空：${L.monster.intro2}`:''}</div>${monHTML('cheeky','solo pop')}<button class="btn red big" id="go">開始！</button>`);
  setPhase('battle-intro'); monIdle($('#mon'));
  say(L.monster.intro2?[L.monster.intro,L.monster.intro2]:L.monster.intro); $('#go').onclick=()=>{ sfx.ding(); nextQ(); };
}
function stageHTML(pose, circle){
  return `<div class="stage">${wkHTML(pose,'battle','wkq')}<div class="arena${circle?' circle':''}" id="arena">${monHTML('normal','in-arena')}<div class="ring" id="ring"></div></div></div>`;
}
// 分身位置：以妖怪為中心的橢圓，依「弧長」平均分配（不會擠在兩側）。
// 數量少時排成上方的弧形，數量越多弧越長，集滿時剛好一整圈包圍。
function cloneLayout(n, circle){
  const ar=$('#arena'); if(!ar||!n) return {pts:[],cw:0,ch:0};
  const W=ar.clientWidth, H=ar.clientHeight, slots=Math.max(n, L.battle.length);
  const ratio=429/512; // wukong-clone.png 寬高比
  let ch=Math.min(H*(circle?.24:.3), 92), cw=ch*ratio, a, b, per, samples;
  for(let k=0;k<4;k++){ // 太擠就縮小分身
    a=W/2-cw/2-2; b=H/2-ch/2-2;
    samples=[]; per=0; let px=0, py=-b; // 從正上方開始，順時針取樣
    for(let i=0;i<=360;i++){ const t=-Math.PI/2+Math.PI*2*i/360, x=a*Math.cos(t), y=b*Math.sin(t); if(i) per+=Math.hypot(x-px,y-py); samples.push([x,y,per]); px=x; py=y; }
    const gapNeed=cw*1.05; if(per/slots>=gapNeed) break; ch=ch*(per/slots)/gapNeed; cw=ch*ratio;
  }
  const step=per/slots, at=s=>{ s=((s%per)+per)%per; let i=samples.findIndex(p=>p[2]>=s); if(i<1) i=1; const [x0,y0,s0]=samples[i-1], [x1,y1,s1]=samples[i], f=(s-s0)/((s1-s0)||1); return [x0+(x1-x0)*f, y0+(y1-y0)*f]; };
  const pts=[]; for(let i=0;i<n;i++){ const [x,y]=at((i-(n-1)/2)*step); pts.push([W/2+x, H/2+y]); }
  return {pts, cw, ch};
}
// hideFrom：第幾隻之後先藏起來（等毫毛飛到才彈出）
function placeClones(n, {hideFrom=n, circle=false}={}){
  const ring=$('#ring'); if(!ring) return [];
  const {pts,cw,ch}=cloneLayout(n, circle), nodes=[...ring.children];
  pts.forEach(([x,y],i)=>{ let c=nodes[i];
    if(!c){ ring.insertAdjacentHTML('beforeend',`<div class="clone"><div class="clone-spin"><div class="clone-pop"><img src="${IMG.clone}" alt="" draggable="false" style="--d:${(-i*.17).toFixed(2)}s"></div></div></div>`); c=ring.lastElementChild; }
    c.style.cssText=`left:${x-cw/2}px;top:${y-ch/2}px;width:${cw}px;height:${ch}px`;
    c.classList.toggle('hide', i>=hideFrom); });
  nodes.slice(n).forEach(x=>x.remove());
  return [...ring.children];
}
function revealClone(c){ if(!c) return; c.classList.remove('hide'); c.classList.remove('new'); void c.offsetWidth; c.classList.add('new'); }
let relayout=null;
window.addEventListener('resize',()=>{ clearTimeout(relayout); relayout=setTimeout(()=>{ const ar=$('#arena'); if(ar) placeClones($$('.clone').length,{hideFrom:$$('.clone:not(.hide)').length,circle:ar.classList.contains('circle')}); },120); });

function promptFor(q){
  if(q.t==='T1'||q.t==='T2') return {text:'哪一個是？', voice:['哪一個是', q.ans], show:'再聽一次'};
  if(q.t==='T3'){ const ex=L.examples.find(e=>e.w===q.ex); return {text:`「${ex.w}」是什麼開頭的音？`, voice:[ex.w,'是什麼開頭的音？'], show:exPic(ex.w)+' '+ex.w}; }
  if(q.t==='T5') return L.t5;
  if(q.t==='T6'){ const b=L.blends.find(x=>x.ch===q.blend); return {text:`${b.a} ${b.b} 拼起來是什麼？`, voice:[b.a,b.b,'拼起來是什麼？'], show:`<span class="sym" style="font-size:3rem">${b.a}${b.b}</span>`}; }
  if(q.t==='T7'){ const b=L.blends.find(x=>x.ch===q.blend); return {text:`「${b.ch}」要怎麼拼？`, voice:[b.ch,'要怎麼拼？'], show:blPic(b.ch)+' '+b.ch}; }
}
function optionsFor(q){
  if(q.t==='T3'){ const ex=L.examples.find(e=>e.w===q.ex); return {ans:ex.s, opts:shuffle([ex.s,...shuffle(L.syms.filter(s=>s!==ex.s)).slice(0,2)]), cls:''}; }
  if(q.t==='T6'){ const b=L.blends.find(x=>x.ch===q.blend); const others=shuffle(L.blends.filter(x=>x.ch!==b.ch)).slice(0,2);
    return {ans:b.ch, opts:shuffle([b,...others]).map(x=>x.ch), labels:Object.fromEntries(L.blends.map(x=>[x.ch,blPic(x.ch)+'<br>'+x.ch])), cls:'small'}; }
  if(q.t==='T7'){ const b=L.blends.find(x=>x.ch===q.blend); return {ans:b.a+b.b, opts:shuffle(q.opts), cls:'small'}; }
  return {ans:q.ans, opts:shuffle(q.opts), cls:''};
}
// ===== 第 2 關：爬山場景（.climb 自己用 bg-wuzhishan-battle.jpg 的上半部 0–55% 當背景；座標是 .climb 可見區域的 %）=====
const CLIMB_PATH=[[47.0,90.0],[46.0,80.9],[38.0,72.4],[52.0,64.5],[43.5,53.6],[54.0,41.5],[49.5,31.3],[51.0,25.5],[50.5,22.2]]; // 0=山腳，1..8=八格，8=山頂平台（符咒下方）
const CLIMB_FACE=['normal','normal','laugh','normal','cheeky','cheeky','laugh','normal','normal']; // 岩岩隨格數的表情（不倒退）
// 裝飾：at＝走到第幾格才出現；x/y/w 是 % 。小溪圖已含黃花 → 花放左下、溪放右下，兩者水平間距 >30%，不會花疊花
const CLIMB_DECO=[{k:'flower',at:3,x:33,y:91,w:13},{k:'cloud',at:4,x:20,y:38,w:24},{k:'pine',at:4,x:9,y:68,w:15},{k:'stream',at:5,x:80,y:90,w:30}];
// 第 2 關爬山（L.climb）、第 3 關過河（L.river）共用「前 n 題走路徑、之後在終點打妖怪」的流程
const PATHSC=()=>L.climb||L.river||L.chase;
// 過河：0＝岸邊、1..8＝荷葉、9＝小島（8 題答完後悟空跳上小島）
const RIVER_PATH=[[50,91],[36,80],[63,72],[39,63],[63,55],[38,47],[62,39],[41,31],[58,24],[50,14]];
const RIVER_FACE=['normal','normal','laugh','normal','cheeky','cheeky','laugh','normal','cheeky','laugh']; // 水水隨格數的表情
const climbPos=()=>{ const n=PATHSC().n; return L.chase?Math.min(clones,n):L.river?(clones>=n?n+1:clones):Math.min(clones, n); };
const sceneFace=pos=>(L.chase?CHASE_FACE:L.river?RIVER_FACE:CLIMB_FACE)[pos];
function climbHTML(pos){
  const [x,y]=CLIMB_PATH[pos], k=pos/L.climb.n, lean=pos>0&&x<CLIMB_PATH[pos-1][0]?-12:12;
  return `<div class="climb" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    ${CLIMB_DECO.map(d=>`<img class="cl-deco d-${d.k}${pos>=d.at?' on':''}" data-at="${d.at}" src="${IMG.climb[d.k]}" alt="" draggable="false" style="left:${d.x}%;top:${d.y}%;width:${d.w}%">`).join('')}
    ${CLIMB_PATH.map(([sx,sy],i)=>`<i class="cl-step${i<=pos?' on':''}${i===0?' base':''}" data-i="${i}" style="left:${sx}%;top:${sy}%"></i>`).join('')}
    <img class="cl-fu" id="fu2" src="${IMG.talisman}" alt="符咒" draggable="false">
    <img class="cl-peb" id="peb" src="${IMG.climb.pebble}" alt="" draggable="false">
    <div class="cl-rock">${monHTML('normal','cl-mon')}</div>
    <div class="cl-wk">${wkHTML('trapped','cl','wkq')}</div>
    <div class="cl-ts" id="cts" data-pos="${pos}" style="left:${x}%;top:${y}%;--lean:${lean}deg"><div class="cl-ts-in">${pic(IMG.tangseng.climb,'唐僧','')}</div></div></div>`;
}
// 答對：唐僧往下一格——向前微傾（rotate）＋彈跳往上（hop），位置用 transition 走過去
async function climbTo(pos){
  const c=$('#climb'), ts=$('#cts'), img=ts&&ts.querySelector('img'); if(!c||!ts) return; const sid=sceneId;
  const from=+c.dataset.pos, [x,y]=CLIMB_PATH[pos]; c.dataset.pos=pos; ts.dataset.pos=pos; document.body.dataset.climb=pos;
  c.style.setProperty('--k', pos/L.climb.n); ts.style.setProperty('--lean', (x>=CLIMB_PATH[from][0]?12:-12)+'deg');
  ts.style.left=x+'%'; ts.style.top=y+'%'; ts.classList.remove('hop'); void ts.offsetWidth; ts.classList.add('hop');
  $$('.cl-step').forEach(s=>s.classList.toggle('on', +s.dataset.i<=pos));
  $$('.cl-deco').forEach(d=>d.classList.toggle('on', pos>=+d.dataset.at));
  if(pos===4){ const pb=$('#peb'); if(pb){ pb.classList.remove('roll'); void pb.offsetWidth; pb.classList.add('roll'); } } // 岩岩調皮：小石子滾過（在右側，不打到唐僧）
  sfx.whoosh(); monFace($('#mon'), CLIMB_FACE[pos]);
  await wait(D(800));
}
// ===== 第 3 關：過河場景（.climb.river 沿用爬山的版型；背景 bg-yingchou-battle.jpg 上半部；座標 % 相對 .climb）=====
// 荷葉一開始沉在水裡（只有淡淡的水圈），答對一題浮上來一片、悟空跳過去；答錯荷葉晃一下，悟空站穩，水水噴一點水，絕不掉進水裡
function riverHTML(pos){
  if(L.river.kind==='bridge') return bridgeHTML(pos);
  if(L.river.kind==='catch') return catchHTML(pos);
  if(L.river.kind==='dress') return dressHTML(pos);
  if(L.river.kind==='spark') return sparkHTML(pos);
  const [x,y]=RIVER_PATH[pos], k=Math.min(pos,L.river.n)/L.river.n;
  return `<div class="climb river" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    <img class="rv-island rv-p" data-i="9" src="${IMG.island}" alt="小島" draggable="false">
    <i class="rv-p rv-bank" data-i="0" style="left:${RIVER_PATH[0][0]}%;top:${RIVER_PATH[0][1]}%"></i>
    ${RIVER_PATH.slice(1,9).map(([lx,ly],j)=>{ const i=j+1; return `<i class="rv-ring" data-i="${i}" style="left:${lx}%;top:${ly}%"></i><img class="rv-leaf rv-p${i<=pos?' on':''}" data-i="${i}" src="${IMG.lotus}" alt="荷葉" draggable="false" style="left:${lx}%;top:${ly}%">`; }).join('')}
    <div class="rv-mon">${monHTML('normal','cl-mon')}<i class="rv-spray" id="spray">💦</i></div>
    <div class="rv-wk" id="rwk" data-pos="${pos}" style="left:${x}%;top:${y}%">${wkHTML('stand','cl','wkq')}</div></div>`;
}
// 答對：荷葉浮上來（leaf.on），悟空跳到那一格
async function riverHop(pos){
  if(L.river.kind==='catch') return catchDrop(pos);
  if(L.river.kind==='dress') return dressDrop(pos);
  if(L.river.kind==='spark') return sparkDrop(pos);
  const c=$('#climb'), w=$('#rwk'); if(!c||!w) return; const [x,y]=RIVER_PATH[pos];
  c.dataset.pos=pos; w.dataset.pos=pos; document.body.dataset.climb=pos; c.style.setProperty('--k', Math.min(pos,L.river.n)/L.river.n);
  const leaf=$(`.rv-leaf[data-i="${pos}"], .br-plank[data-i="${pos}"]`); if(leaf) leaf.classList.add('on');
  sfx.whoosh(); w.style.left=x+'%'; w.style.top=y+'%'; wkAnim($('#wkq'),'jump',750);
  monFace($('#mon'), sceneFace(pos));
  await wait(D(800)); if(leaf) burst(leaf,L.river.kind==='bridge'?'🪵':'💧',4);
}
// ===== 第 5 關：搭橋（.climb.river.bridge 沿用過河版型；座標 % 相對 .climb；木板與沙堆全用 CSS 畫）=====
// 河面 8 塊空位（虛線框），答對一塊木板接上、騎白龍馬的唐僧和悟空走一格；答錯木板晃一下不掉、沙沙小聲說「慢慢來。」。
// 到對岸（pos 9）後 2 題＋念經：沙堆（#sandmound，data-cover 3→1）每答對縮小一點，露出沙沙的臉
const BRIDGE_PATH=[[50,91],[50,83],[50,77],[50,71],[50,65],[50,59],[50,53],[50,47],[50,41],[30,31]]; // 0 岸、1..8 木板、9 對岸
function bridgeHTML(pos){
  const n=L.river.n, cov=3-Math.max(0,qi-n), k=Math.min(pos,n)/n, [x,y]=BRIDGE_PATH[pos];
  return `<div class="climb river bridge" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    <div class="br-castle"><i></i><i></i><i></i></div>
    <i class="rv-p br-far" data-i="9" style="left:50%;top:32%"></i>
    <i class="rv-p rv-bank" data-i="0" style="left:${BRIDGE_PATH[0][0]}%;top:${BRIDGE_PATH[0][1]}%"></i>
    ${BRIDGE_PATH.slice(1,9).map(([bx,by],j)=>{ const i=j+1; return `<i class="rv-p br-plank${i<=pos?' on':''}" data-i="${i}" style="left:${bx}%;top:${by}%"><b></b><b></b></i>`; }).join('')}
    <div class="rv-mon">${monHTML('normal','cl-mon')}<i class="br-mound" id="sandmound" data-cover="${cov}" style="--cov:${cov/3}"></i><i class="rv-spray br-whisper" id="spray">慢慢來。</i></div>
    <div class="rv-wk br-party" id="rwk" data-pos="${pos}" style="left:${x}%;top:${y}%">${pic(MAPIMG.tangBaima,'唐僧騎白龍馬','br-horse')}${wkHTML('stand','cl','wkq')}</div></div>`;
}
// 對岸答對：沙堆縮小一點
function sandShrink(){ const m=$('#sandmound'); if(!m) return; const c=Math.max(0,+m.dataset.cover-1); m.dataset.cover=c; m.style.setProperty('--cov',c/3); }
// ===== 第 6 關：接果（.climb.river.catch 沿用過河版型；樹、果子、籃子、地毯全用 CSS 畫；座標 % 相對 .climb）=====
// 樹上掛 8 顆人參果（.cf-fruit）；答對一題，一顆果子落下、穩穩掉進籃子（八戒和沙悟淨抬著，.cf-fruit.on）；答錯那顆掉在地毯上彈一下（.wob），悟空說「撿起來，再接一次。」，果子回樹上，不算掉。
// 8 顆接完後 2 題＋念經：參參從樹上扔小果子（#cthrow），悟空用金箍棒擋。#rwk[data-pos]＝已接到幾顆（9＝接完）
const CATCH_HANG=[[34,22],[46,17],[58,22],[40,29],[52,29],[64,28],[30,31],[70,20]]; // 8 顆果子掛在樹冠的位置（% 相對 .climb）
function catchHTML(pos){
  const n=L.river.n, k=Math.min(pos,n)/n;
  return `<div class="climb river catch" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    <div class="ct-tree"><i class="ct-trunk"></i><i class="ct-leaves"></i></div>
    <div class="rv-mon ct-mon">${monHTML('normal','cl-mon')}<i class="rv-spray br-whisper ct-say" id="taunt">${L.monster.catchme}</i></div>
    ${CATCH_HANG.map(([hx,hy],j)=>{ const i=j+1; return `<i class="cf-fruit rv-p${i<=pos?' on':''}" data-i="${i}" style="--hx:${hx}%;--hy:${hy}%;--bx:${(((j%4)-1.5)*3.6).toFixed(1)}%;--by:${78-((j/4)|0)*3.5}%"><b></b></i>`; }).join('')}
    <i class="cf-throw" id="cthrow"><b></b></i>
    <div class="ct-carpet"><div class="ct-team"><span class="ct-who">${pic(MAPIMG.bajie,'八戒','')}</span><i class="ct-basket" id="basket"></i><span class="ct-who">${pic(MAPIMG.wujing,'沙悟淨','')}</span></div></div>
    <div class="rv-wk ct-wk" id="rwk" data-pos="${pos}">${wkHTML('stand','cl','wkq')}<i class="rv-spray br-whisper ct-say" id="spray">${L.river.oops}</i></div></div>`;
}
// 答對：第 pos 顆果子落進籃子；pos=9（接完）只是樹抖一下、參參現身
async function catchDrop(pos){
  const c=$('#climb'), w=$('#rwk'); if(!c||!w) return; const n=L.river.n;
  c.dataset.pos=pos; w.dataset.pos=pos; document.body.dataset.climb=pos; c.style.setProperty('--k', Math.min(pos,n)/n);
  const f=$(`.cf-fruit[data-i="${pos}"]`); if(f) f.classList.add('on'); else { const t=$('.ct-tree'); if(t){ t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); } }
  sfx.whoosh(); wkAnim($('#wkq'),'jump',750); monFace($('#mon'), sceneFace(pos));
  await wait(D(850)); const b=$('#basket'); if(f&&b) burst(b,'⭐',4);
}
// 後 3 題答對：參參扔小果子、悟空用金箍棒擋飛
async function catchBlock(){
  const t=$('#cthrow'); if(!t) return; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  const sp=$('#taunt'); if(sp){ sp.classList.remove('on'); void sp.offsetWidth; sp.classList.add('on'); }
  await wait(D(600)); sfx.hit(); const w=$('#rwk'); if(w) burst(w,'💥',3);
}
// ===== 第 7 關：拆裝扮（.climb.river.dress 沿用過河版型；裝扮用 emoji／CSS 占位；座標 % 相對 .climb）=====
// 變變站中央，身上穿 8 件裝扮（.ds-item）；答對一題，一件掉下來（.off，不會再穿回去）；答錯變變笑「嘻，你認不出來！」、當前這件抖一下（.wob），再給一次機會。
// 8 件掉完（pos 9）後 2 題＋念經：悟空用金箍棒戳戳棉球（#cthrow）。#rwk[data-pos]＝已掉幾件
const DRESS_POS=[{p:'hat',x:48,y:6,w:64},{p:'flower',x:72,y:9,w:26},{p:'glasses',x:46,y:30.3,w:42},{p:'moustache',x:45,y:40.5,w:36},{p:'scarf',x:49,y:56,w:58},{p:'bow',x:24,y:14,w:32},{p:'bag',x:90,y:66,w:38},{p:'gloves',x:16,y:62,w:42}]; // 掉落順序（道具放在 .mon-float 內，隨變變搖擺一起動）；p＝img/prop-<p>.png（透底 512²）；x／y／w ＝ 相對「變變圖」的 %（w＝圖寬占變變寬的 %）。新圖（bian-normal 量測：臉中線 x≈46%、兩眼線 y≈30.3%，身體中線 50%）：頭約占身高 60%、眼 0.30、嘴 0.37–0.40、下巴 0.47、手 0.6
function dressHTML(pos){
  const n=L.river.n, k=Math.min(pos,n)/n;
  return `<div class="climb river dress" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    <div class="rv-mon ds-mon">${monHTML('normal','cl-mon').replace(/(<\/div>)(<\/div><\/div>)$/,'$1'+DRESS_POS.map((d,j)=>{ const i=j+1; return `<img class="ds-item rv-p${i<=pos?' off':''}" data-i="${i}" src="img/prop-${d.p}.png" alt="" draggable="false" style="left:${d.x}%;top:${d.y}%;width:${d.w}%">`; }).join('')+'$2')}<i class="rv-spray br-whisper ct-say" id="taunt">${L.monster.catchme}</i></div>
    <i class="cf-throw ds-poke" id="cthrow"><b></b></i>
    <div class="rv-wk ct-wk" id="rwk" data-pos="${pos}">${wkHTML('stand','cl','wkq')}<i class="rv-spray br-whisper ct-say" id="spray">${L.river.oops}</i></div></div>`;
}
// 答對：第 pos 件裝扮掉下來；pos=9（掉完）只是變變抖一下
async function dressDrop(pos){
  const c=$('#climb'), w=$('#rwk'); if(!c||!w) return; const n=L.river.n;
  c.dataset.pos=pos; w.dataset.pos=pos; document.body.dataset.climb=pos; c.style.setProperty('--k', Math.min(pos,n)/n);
  const f=$(`.ds-item[data-i="${pos}"]`); if(f){ f.classList.add('off'); burst(f,'✨',3); }
  sfx.whoosh(); wkAnim($('#wkq'),'jump',750); monFace($('#mon'), sceneFace(pos));
  await wait(D(850));
}
// 後 2 題答對：悟空用金箍棒戳戳棉球
async function dressPoke(){
  const t=$('#cthrow'); if(!t) return; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  await wait(D(600)); sfx.hit(); const m=$('#mon'); if(m) burst(m,'💥',3);
}
// ===== 第 8 關：熄火花（.climb.river.dress.spark 沿用拆裝扮版型；火花是閃亮亮的假火，不燙、只會劈啪響；座標 % 相對 .climb）=====
// 山路 8 顆小火花（.sp-spark），火火站上方、手拿仙女棒（#sparkler）。答對：沙僧潑一桶水（#cthrow），當前這顆熄掉（.out，不會再點亮），山路變亮（--k）。
// 答錯：當前這顆「劈啪」變大一點又縮回（.wob）、悟空說「再潑一次。」；已熄的不重新點燃。8 顆熄完（pos 9）後 2 題＋念經：潑水讓仙女棒越變越小（#sparkler[data-left] 2→1→0）
const SPARK_POS=[[32,70],[70,66],[38,58],[64,53],[30,47],[72,42],[40,36],[62,31]];
function sparkHTML(pos){
  const n=L.river.n, k=Math.min(pos,n)/n, left=Math.max(0,2-Math.max(0,qi-n));
  return `<div class="climb river dress spark" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    <div class="rv-mon ds-mon">${monHTML('normal','cl-mon')}<i class="rv-spray br-whisper ct-say" id="taunt">${L.monster.catchme}</i></div>
    <img class="sp-wand" id="sparkler" data-left="${left}" src="${IMG.sparkler}" alt="仙女棒" draggable="false">
    ${SPARK_POS.map(([x,y],j)=>{ const i=j+1; return `<img class="sp-spark rv-p${i<=pos?' out':''}" data-i="${i}" src="${IMG.spark}" alt="" draggable="false" style="left:${x}%;top:${y}%">`; }).join('')}
    <div class="sp-sha"><img src="${IMG.wujing}" alt="沙僧" draggable="false"><img class="sp-bucket" src="${IMG.bucket}" alt="水桶" draggable="false"></div>
    <i class="sp-water" id="cthrow">💦</i>
    <div class="rv-wk ct-wk" id="rwk" data-pos="${pos}">${wkHTML('stand','cl','wkq')}<i class="rv-spray br-whisper ct-say" id="spray">${L.river.oops}</i></div></div>`;
}
function sparkSplash(x,y){ const t=$('#cthrow'); if(!t) return; t.style.left=x+'%'; t.style.top=y+'%'; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); }
async function sparkDrop(pos){
  const c=$('#climb'), w=$('#rwk'); if(!c||!w) return; const n=L.river.n;
  c.dataset.pos=pos; w.dataset.pos=pos; document.body.dataset.climb=pos; c.style.setProperty('--k', Math.min(pos,n)/n);
  const f=$(`.sp-spark[data-i="${pos}"]`);
  if(f){ sparkSplash(...SPARK_POS[pos-1]); await wait(D(350)); f.classList.add('out'); burst(f,'💧',3); }
  sfx.whoosh(); wkAnim($('#wkq'),'jump',750); monFace($('#mon'), sceneFace(pos));
  await wait(D(650));
}
// 後 2 題答對：沙僧潑水，仙女棒縮小
async function sparkPoke(){
  const wd=$('#sparkler'); sparkSplash(60,22); await wait(D(450)); sfx.hit();
  if(wd){ wd.dataset.left=Math.max(0,(+wd.dataset.left||0)-1); burst(wd,'💧',3); }
  await wait(D(300));
}
// ===== 第 4 關：追呼嚕嚕（.climb.garden 沿用爬山版型；背景 bg-gaolao-battle.jpg 上半部；座標 % 相對 .climb）=====
// 悟空沿菜園土路往上追：每答對一題跳過一排菜（.gd-row 用 CSS 畫），呼嚕嚕身影變大（--k）；追上後（第 8 格）他用大包子擋臉。
// 答錯：悟空腳邊絆到小蘿蔔、站穩，呼嚕嚕停下來吃一口（pig-hide）等你，不拉開距離、不倒退
const CHASE_PATH=[[50,93],[50,88.6],[50,84.2],[50,79.8],[50,75.4],[50,71],[50,66.6],[50,62.2],[50,57.8]]; // 0=起點，1..8=追過第幾排，8=追上（呼嚕嚕就在前面）
const CHASE_FACE=['cheeky','normal','normal','laugh','normal','normal','laugh','normal','laugh']; // 呼嚕嚕隨格數的表情；0＝打呼（剛被叫醒），最後一格大包子擋臉（pig-hide）
const gdRowY=i=>CHASE_PATH[i][1]-2.2; // 第 i 排菜（1..8）放在悟空要跳過的位置前方一點
function gardenHTML(pos){
  const [x,y]=CHASE_PATH[pos], k=Math.min(pos,L.chase.n)/L.chase.n;
  return `<div class="climb garden" id="climb" data-pos="${pos}" style="--k:${k};background-image:url(${L.bgBattle})">
    ${Array.from({length:L.chase.n},(_,j)=>{ const i=j+1; return `<div class="gd-row${i<=pos?' done':''}" data-i="${i}" style="top:${gdRowY(i)}%"><b></b><b></b><b></b><b></b><b></b></div>`; }).join('')}
    <div class="gd-pig" id="gpig" data-k="${k.toFixed(2)}">${monHTML('normal','cl-mon')}</div>
    <img class="gd-carrot" id="carrot" src="${IMG.carrot}" alt="小蘿蔔" draggable="false" style="top:${y}%">
    <div class="gd-wk" id="gwk" data-pos="${pos}" style="left:${x}%;top:${y}%">${wkHTML('stand','cl','wkq')}</div></div>`;
}
// 答對：悟空跳過一排菜（該排變淡），呼嚕嚕變大
async function gardenRun(pos){
  const c=$('#climb'), w=$('#gwk'); if(!c||!w) return; const [x,y]=CHASE_PATH[pos], k=Math.min(pos,L.chase.n)/L.chase.n;
  c.dataset.pos=pos; w.dataset.pos=pos; document.body.dataset.climb=pos; c.style.setProperty('--k',k); $('#gpig').dataset.k=k.toFixed(2);
  const row=$(`.gd-row[data-i="${pos}"]`); if(row) row.classList.add('done');
  sfx.whoosh(); w.style.left=x+'%'; w.style.top=y+'%'; wkAnim($('#wkq'),'jump',750);
  monFace($('#mon'), sceneFace(pos));
  await wait(D(800)); if(row) burst(row,'🥬',3);
}
function nextQ(){
  if(qi>=L.battle.length) return monkOn?monkChallenge():victory();
  const q=L.battle[qi]; const p=promptFor(q); cur=optionsFor(q); cur.t=q.t; cur.voice=p.voice; wrongs=0; locked=false;
  window.__ans=cur.ans; // 測試用
  const sc=PATHSC(), climbing=!!sc, pos=climbing?climbPos():0, n8=climbing?sc.n:0, total=L.battle.length+(monkOn?1:0);
  // #cnt 一律是「已答對題數」（測試鉤子）；爬山時顯示往上爬 n / 8，山頂顯示山頂第 k / 3 題
  const head=!climbing?`第 ${qi+1} / ${L.battle.length} 題　🐵 分身 <b id="cnt">${clones}</b> / ${L.battle.length}`
    :qi<n8?`${L.chase?'🥬 追呼嚕嚕':L.river?(L.river.lbl||'🪷 過河'):'🧗 往上爬'} <b id="cnt">${clones}</b> / ${n8}`
    :`${L.chase?'🐷 追到了':L.river?(L.river.end||'🏝️ 小島'):'⛰️ 山頂'}第 ${qi-n8+1} / ${total-n8} 題　<small>已答對 <b id="cnt">${clones}</b> / ${total}</small>`;
  el(`<div class="count">${head}</div>
   ${climbing?(L.chase?gardenHTML(pos):L.river?riverHTML(pos):climbHTML(pos)):stageHTML('point')}
   <div class="row prompt"><button class="btn blue" id="rep">${p.show} 🔊</button><div class="say" id="say">${p.text}</div></div>
   <div class="row choices">${cur.opts.map(o=>`<button class="choice ${cur.cls}" data-o="${o}">${cur.labels?cur.labels[o]:o}</button>`).join('')}</div>`);
  setPhase('battle-q'); document.body.dataset.qi=qi; document.body.dataset.climb=pos;
  if(climbing) monFace($('#mon'), sceneFace(pos)); else { placeClones(clones); monIdle($('#mon')); }
  if(battleStaff) $('#wkq').insertAdjacentHTML('beforeend','<i class="staff-mini" id="smini"></i>');
  $('#rep').onclick=()=>say(cur.voice); say(cur.voice);
  $$('.choice').forEach(b=>b.onclick=()=>pick(b));
}
const PRAISE=[['好棒！拔一根猴毛，呼～','好棒！'],['答對了！又多一個悟空！','答對了！'],['你好厲害！','你好厲害！']];
async function pick(b){
  if(locked) return; const o=b.dataset.o, sid=sceneId, wkN=$('#wkq'), mon=$('#mon');
  if(o===cur.ans){
    locked=true; clones++; const first=wrongs===0; if(first){ firstOk++; streak++; } else streak=0;
    const combo=battleStaff && first && streak>=3; if(combo) streak=0; sfx.ding(); burst(b); b.classList.add('glow'); $$('.choice').forEach(c=>{ if(c!==b) c.classList.add('fade'); });
    let [txt,vo]=PRAISE[Math.random()*PRAISE.length|0];
    const sc=PATHSC(); if(sc && qi<sc.n){ vo=sc.say[qi+1]||null; txt=vo||(L.chase?'好棒！追近一排菜！':L.river?(L.river.good||'好棒！跳到下一片荷葉！'):'好棒！往上爬一格！'); } // 爬山只有第 2、4、6、8 格念話，其餘只有音效＋動畫
    $('#say').textContent=txt;
    const v=say([...(cur.t==='T6'?[o]:[]), ...(vo?[vo]:[])]);
    setPhase('correct-anim');
    const bump=()=>{ const n=$('#cnt'); if(n){ n.textContent=clones; n.parentNode.classList.remove('pop'); void n.offsetWidth; n.parentNode.classList.add('pop'); } };
    if(sc){ // 爬山：前 8 題唐僧往上一格（悟空在山腳加油）；過河：悟空跳到新浮上來的荷葉；之後 2 題只打妖怪，位置不動
      if(qi<sc.n) await (L.chase?gardenRun(qi+1):L.river?riverHop(qi+1):Promise.all([climbTo(qi+1), wkCheer(wkN)])); else { if(L.river&&L.river.kind==='bridge') sandShrink(); if(L.river&&L.river.kind==='catch') await catchBlock(); if(L.river&&L.river.kind==='dress') await dressPoke(); if(L.river&&L.river.kind==='spark') await sparkPoke(); await wkCorrect(wkN, mon); }
      if(!alive(sid)) return; bump();
    } else {
      await wkCorrect(wkN, mon); if(!alive(sid)) return;
      const cs=placeClones(clones,{hideFrom:clones-1});
      await wkPluck(wkN, [cs[clones-1]], ()=>{ revealClone(cs[clones-1]); bump(); });
    }
    if(!alive(sid)) return; setPhase('correct-done');
    await sayUpTo(v, 3000); await wait(D(250)); if(!alive(sid)) return;
    if(combo){ await staffBurst(); if(!alive(sid)) return; }
    if(sc && qi===sc.n-1){ // 到頂／到島：妖怪全身站出來的短過場
      if(L.river) await riverHop(sc.n+1); if(!alive(sid)) return;
      monFace(mon,'laugh'); monAnim(mon,'mock',900); $('#say').textContent=L.chase?'追到了！呼嚕嚕用大包子擋住臉！':L.river?(L.river.arrive||'到小島了！水水出來了！'):'到山頂了！岩岩出來了！'; await wait(D(1000)); if(!alive(sid)) return; }
    qi++; nextQ();
  } else {
    wrongs++; streak=0; sfx.boop(); b.classList.add('shake','fade');
    $('#say').textContent = wrongs===1 ? (L.chase?'悟空：'+L.monster.wait:L.river&&L.river.oops?(L.river.oopsWho||L.monster.name)+'：'+L.river.oops:L.monster.oops) : '看！發光的那個就是答案喔';
    if(wrongs>=2) $$('.choice').forEach(c=>{ if(c.dataset.o===cur.ans) c.classList.add('glow'); });
    setPhase('wrong-anim');
    monMock(mon, wrongs===1?'laugh':'cheeky'); wkConfused(wkN);
    if(PATHSC()){ // 站穩不倒退：爬山＝腳下石階晃一下；過河＝腳下荷葉晃一下、水水噴點水；表情之後回到這一格該有的樣子
      if(L.chase){ const cr=$('#carrot'); if(cr){ cr.classList.remove('on'); void cr.offsetWidth; cr.classList.add('on'); } } // 悟空腳邊絆到小蘿蔔
      const st=L.chase?null:$(L.river?(L.river.kind==='catch'?`.cf-fruit[data-i="${clones+1}"]`:L.river.kind==='dress'?`.ds-item[data-i="${clones+1}"]`:L.river.kind==='spark'?`.sp-spark:not(.out)[data-i="${clones+1}"]`:`.rv-p[data-i="${climbPos()}"]`):`.cl-step[data-i="${climbPos()}"]`); if(st){ st.classList.remove('wob'); void st.offsetWidth; st.classList.add('wob'); }
      const sp=$('#spray'); if(sp){ sp.classList.remove('on'); void sp.offsetWidth; sp.classList.add('on'); }
      later(()=>{ if(mon&&!mon.dataset.busy) monFace(mon, sceneFace(climbPos())); }, 1900); }
    say(wrongs===1?[L.chase?L.monster.wait:(L.river&&L.river.oops)||'差一點點！再聽一次',...cur.voice]:cur.voice);
    later(()=>{ if(!locked) setPhase('battle-q'); }, 1400);
  }
}
async function victory(){
  setLevel(L.id,{cleared:true, stamps:2}); lastPeach=awardPeaches();
  el(`<h1 id="vt">集滿 ${clones} 個分身！</h1>${stageHTML('stand',true)}<div class="say" id="say">分身們，出來吧！</div><div class="row" id="end"></div>`);
  setPhase('victory-clones'); const sid=sceneId, wkN=$('#wkq'), mon=$('#mon');
  // 1) 拔毫毛，分身依序彈出圍成一圈
  const cs=placeClones(clones,{hideFrom:0,circle:true});
  say('分身們，出來吧！');
  await wait(D(300)); await wkPluck(wkN, cs, i=>revealClone(cs[i]), 180); if(!alive(sid)) return;
  setPhase('clones');
  $('#arena').classList.add('spin'); $('#say').textContent='分身們手牽手轉圈圈～'; sfx.win();
  monFace(mon,'cheeky'); await sayUpTo(sayFile('分身們手牽手轉圈圈～'), D(6000)); if(!alive(sid)) return; // 旁白：有 mp3 才播
  await Promise.all([sayUpTo(say([L.song[0][1],L.song[1][1]]), D(12000)), wait(D(2500))]); if(!alive(sid)) return; // 語音失敗時畫面也至少停一下
  // 2) 妖怪投降
  monFace(mon,'laugh'); monAnim(mon,'mock',900); $('#say').textContent=L.monster.name+'：'+L.monster.surrender;
  await Promise.all([sayUpTo(say(L.monster.surrender), D(6000)), wait(D(2800))]); if(!alive(sid)) return;
  if(L.ending==='huo') return huoEnding(sid); // 第 8 關：火火認輸「好啦，我不玩火花了。」搬進水簾洞
  if(L.ending==='bian') return bianEnding(sid); // 第 7 關：變變認輸「好啦，我不騙人了。」變回棉球滾進水簾洞
  if(L.ending==='ginseng') return ginsengEnding(sid); // 第 6 關：參參認輸「好吧，請你們吃。」搬進水簾洞
  if(L.ending==='sand') return sandEnding(sid); // 第 5 關：沙沙認輸，變成沙悟淨加入
  if(L.ending==='bajie') return bajieEnding(sid); // 第 4 關：呼嚕嚕認輸，變成八戒加入
  if(L.ending==='baima') return baimaEnding(sid); // 第 3 關：水水不被打倒，認輸後變成白龍馬
  // 3) 最後一棒：被打中 → 旋轉縮小 → 煙霧消失
  $('#say').textContent='悟空：看我的金箍棒！';
  const v=say('看我的金箍棒！');
  await wkCorrect(wkN, mon); if(!alive(sid)) return;
  setPhase('defeat'); sfx.poof();
  monAnim(mon,'defeat',1000); await wait(D(700)); const c=center(mon.querySelector('.mon-img')); poofAt(c.x, c.y, 220);
  await wait(D(500)); await sayUpTo(v, 1500); if(!alive(sid)) return;
  if(L.ending==='rescue') return rescue(sid);
  // 4) 勝利：石猴變乖（tame）+ 蓋印章
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin');
  sfx.win(); burst($('#arena'),'⭐',10);
  $('#vt').textContent='花果山過關！';
  $('#say').textContent='石頭頭變成乖猴子了！蓋上印章！';
  $('#end').innerHTML=`${IMG.stamp?`<img class="stamp mini" src="${IMG.stamp}" alt="印章">`:'<div class="stamp mini">🏮🐵</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory');
  await sayUpTo(sayFile('石頭頭變成乖猴子了！蓋上印章！'), D(7000)); if(!alive(sid)) return;
  say('花果山過關！');
}
// ===== 第 2 關結局：唐僧揭開山頂符咒，把悟空從五指山下救出來 =====
// 山＝mtn-wuzhishan.png、符咒＝talisman.png、山下悟空＝wukong-trapped.png（跳出後換 happy）
async function rescue(prevSid){
  setLevel(L.id,{cleared:true, stamps:2}); lastPeach=lastPeach||awardPeaches(); addSticker(L.clearSticker||L.name+'過關了');
  el(`<h1 id="vt">五指山</h1>
   <div class="rescue"><div class="rs-ts">${pic(IMG.tangseng.talk,'唐僧','wukong')}</div>
    <div class="mtn" id="mtn"><img class="mtn-e" src="${IMG.mtnWuzhi}" alt="五指山" draggable="false"><img class="fu" id="fu" src="${IMG.talisman}" alt="符咒" draggable="false"><div class="trap" id="trap">${wkHTML('trapped','sm','wkr')}</div></div></div>
   <div class="say" id="say">唐僧：悟空，師父來救你了。</div><div class="row" id="end"></div>`);
  setPhase('rescue'); const sid=sceneId, wkN=$('#wkr'), ts=$('.rs-ts img');
  await Promise.all([sayUpTo(say('悟空，師父來救你了。'), D(5000)), wait(D(2200))]); if(!alive(sid)) return;
  // 揭符咒：符咒飛走、山搖一搖
  ts.src=IMG.tangseng.praise; $('#say').textContent='唐僧：我把山上的符咒揭開。';
  $('#fu').classList.add('off'); $('#mtn').classList.add('quake'); sfx.whoosh();
  await Promise.all([sayUpTo(say('我把山上的符咒揭開。'), D(5000)), wait(D(1800))]); if(!alive(sid)) return;
  // 悟空跳出來
  $('#trap').classList.add('out'); wkPose(wkN,'happy'); sfx.poof();
  const mc=center($('#mtn')); poofAt(mc.x, mc.y+mc.h*.2, 200); burst($('#mtn'),'⭐',10); sfx.win();
  $('#say').textContent='悟空：師父！我出來了！';
  wkAnim(wkN,'jump',800);
  await Promise.all([sayUpTo(say('師父！我出來了！'), D(5000)), wait(D(1800))]); if(!alive(sid)) return;
  // 過關
  $('#vt').textContent='五指山過關！'; $('#say').textContent='悟空得救了！蓋上印章，得到貼紙！';
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮⛰️</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">🏵️</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory');
  await sayUpTo(sayFile('悟空得救了！蓋上印章，得到貼紙！'), D(7000)); if(!alive(sid)) return;
  say('五指山過關！');
}
// ===== 第 3 關結局：水水認輸 → 變成白龍馬 → 唐僧騎上去說謝謝 → 印章＋貼紙 =====
async function baimaEnding(sid){
  const mon=$('#mon'); addSticker(L.clearSticker||L.name+'過關了');
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin'); sfx.win(); burst($('#arena'),'⭐',10);
  $('#say').textContent='水水：'+L.monster.sorry;
  await Promise.all([sayUpTo(say(L.monster.sorry), D(5000)), wait(D(2200))]); if(!alive(sid)) return;
  // 換景：水水變成白龍馬，悟空、唐僧在旁邊
  el(`<h1 id="vt">鷹愁澗</h1><div class="ride" id="ride"><div class="rd-horse" id="rdh">${pic(IMG.baima,'白龍馬','')}</div>
    <div class="rd-ts" id="rdts">${pic(IMG.tangseng.talk,'唐僧','')}</div><div class="rd-wk">${wkHTML('happy','sm','wkr')}</div></div>
    <div class="say" id="say">水水變成白龍馬了！</div><div class="row" id="end"></div>`);
  setPhase('baima'); const s2=sceneId, hc=center($('#rdh')); poofAt(hc.x, hc.y, 220); sfx.poof(); burst($('#rdh'),'⭐',8); wkAnim($('#wkr'),'jump',800);
  await Promise.all([sayUpTo(sayFile('水水變成白龍馬了！'), D(5000)), wait(D(1400))]); if(!alive(s2)) return; // 旁白：有 mp3 才播
  $('#rdts').classList.add('up'); $('#rdts img').src=IMG.tangseng.praise; $('#say').textContent='唐僧：'+L.monster.thanks; // 唐僧騎上白龍馬
  await Promise.all([sayUpTo(say(L.monster.thanks), D(5000)), wait(D(2200))]); if(!alive(s2)) return;
  $('#vt').textContent='鷹愁澗過關！'; $('#say').textContent='白龍馬加入隊伍了！蓋上印章，得到小水滴貼紙！'; sfx.win();
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮🌊</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">💧</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory'); await sayUpTo(sayFile('白龍馬加入隊伍了！蓋上印章，得到小水滴貼紙！'), D(8000)); if(!alive(s2)) return; say('鷹愁澗過關！');
}
// ===== 第 4 關結局：呼嚕嚕認輸 → 八戒扛釘耙走進來、跟悟空要包子 → 印章＋貼紙 =====
async function bajieEnding(sid){
  const mon=$('#mon'); addSticker(L.clearSticker||L.name+'過關了');
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin'); sfx.win(); burst($('#arena'),'⭐',10);
  await wait(D(900)); if(!alive(sid)) return;
  el(`<h1 id="vt">高老莊</h1><div class="bj-scene" id="bjs"><div class="bj-wk">${wkHTML('happy','sm','wkr')}</div>
    <div class="bj-pig" id="bjp">${pic(IMG.bajie,'八戒','')}</div><div class="bj-bun">${pic(IMG.baozi,'大包子','')}</div></div>
    <div class="say" id="say">呼嚕嚕變成八戒了！</div><div class="row" id="end"></div>`);
  setPhase('bajie'); const s2=sceneId; wkAnim($('#wkr'),'jump',800);
  const nv=sayFile('呼嚕嚕變成八戒了！'); await wait(D(300)); $('#bjp').classList.add('in'); sfx.whoosh(); await Promise.all([sayUpTo(nv, D(5000)), wait(D(1500))]); if(!alive(s2)) return;
  $('#say').textContent='八戒：'+L.monster.hello; sfx.poof(); burst($('#bjs'),'🥟',6);
  await Promise.all([sayUpTo(say(L.monster.hello), D(5000)), wait(D(2200))]); if(!alive(s2)) return;
  $('#vt').textContent='高老莊過關！'; $('#say').textContent='八戒加入隊伍了！蓋上印章，得到菜園小蘿蔔貼紙！'; sfx.win();
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮🐷</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">🥕</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory'); await sayUpTo(sayFile('八戒加入隊伍了！蓋上印章，得到菜園小蘿蔔貼紙！'), D(8000)); if(!alive(s2)) return; say('高老莊過關！');
}
// ===== 第 5 關結局：沙沙認輸 → 沙堆變成沙悟淨「師父，我來幫忙挑東西。」→ 印章＋貼紙（五人到齊）=====
async function sandEnding(sid){
  const mon=$('#mon'); addSticker(L.clearSticker||L.name+'過關了');
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin'); sfx.win(); burst($('#arena'),'⭐',10);
  await wait(D(900)); if(!alive(sid)) return;
  el(`<h1 id="vt">流沙河</h1><div class="sd-scene" id="sds"><div class="sd-wk">${wkHTML('happy','sm','wkr')}</div>
    <div class="sd-sasa" id="sdsasa">${pic(IMG.sand.tame,'沙沙','')}</div><div class="sd-wj" id="sdwj">${pic(IMG.wujing,'沙悟淨','')}</div></div>
    <div class="say" id="say">沙堆縮小了，沙沙要變身！</div><div class="row" id="end"></div>`);
  setPhase('sand'); const s2=sceneId; wkAnim($('#wkr'),'jump',800);
  const nv=sayFile('沙堆縮小了，沙沙要變身！'); await wait(D(1200)); if(!alive(s2)) return;
  $('#sds').classList.add('morph'); sfx.poof(); const c0=center($('#sds')); poofAt(c0.x, c0.y, 200); burst($('#sds'),'⭐',8);
  await Promise.all([sayUpTo(nv, D(5000)), wait(D(900))]); if(!alive(s2)) return;
  $('#say').textContent='沙悟淨：'+L.monster.hello;
  await Promise.all([sayUpTo(say(L.monster.hello), D(5000)), wait(D(2200))]); if(!alive(s2)) return;
  $('#vt').textContent='流沙河過關！'; $('#say').textContent='沙悟淨加入隊伍了，五人到齊！蓋上印章，得到小沙堡貼紙！'; sfx.win();
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮🏖️</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">🏰</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory'); await sayUpTo(sayFile('沙悟淨加入隊伍了，五人到齊！蓋上印章，得到小沙堡貼紙！'), D(8000)); if(!alive(s2)) return; say('流沙河過關！');
}
// ===== 第 6 關結局：參參認輸 → 送上人參果「請你們吃」→ 印章＋人參果貼紙，參參搬進水簾洞 =====
async function ginsengEnding(sid){
  const mon=$('#mon'); addSticker(L.clearSticker||L.name+'過關了');
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin'); sfx.win(); burst($('#arena'),'⭐',10);
  await wait(D(900)); if(!alive(sid)) return;
  el(`<h1 id="vt">五莊觀</h1><div class="sd-scene" id="sds"><div class="sd-wk">${wkHTML('happy','sm','wkr')}</div>
    <div class="sd-sasa" id="sdsasa">${pic(IMG.sansan.tame,'參參','')}</div><i class="cf-fruit big on" id="gift"><b></b></i></div>
    <div class="say" id="say">參參：好吧，請你們吃。</div><div class="row" id="end"></div>`);
  setPhase('ginseng'); const s2=sceneId; wkAnim($('#wkr'),'jump',800); burst($('#sds'),'⭐',8);
  await wait(D(1200)); if(!alive(s2)) return;
  $('#say').textContent='參參：'+L.monster.hello;
  await Promise.all([sayUpTo(say(L.monster.hello), D(5000)), wait(D(2200))]); if(!alive(s2)) return;
  $('#vt').textContent='五莊觀過關！'; $('#say').textContent='參參要搬進水簾洞了！蓋上印章，得到人參果貼紙！'; sfx.win();
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮🌳</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">🧒</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory'); await sayUpTo(sayFile('參參要搬進水簾洞了！蓋上印章，得到人參果貼紙！'), D(8000)); if(!alive(s2)) return; say('五莊觀過關！');
}
// ===== 第 8 關結局：火火認輸 → 放下仙女棒，拿著小燈搬進水簾洞 → 印章＋小火花貼紙＋小水桶貼紙 =====
async function huoEnding(sid){
  const mon=$('#mon'); addSticker(L.clearSticker||L.name+'過關了'); addSticker('小水桶');
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin'); sfx.win(); burst($('#arena'),'⭐',10);
  await wait(D(900)); if(!alive(sid)) return;
  el(`<h1 id="vt">號山</h1><div class="sd-scene" id="sds"><div class="sd-wk">${wkHTML('happy','sm','wkr')}</div>
    <div class="sd-sasa" id="sdsasa">${pic(IMG.huo.tame,'火火','')}</div></div>
    <div class="say" id="say">火火：好啦，我不玩火花了。</div><div class="row" id="end"></div>`);
  setPhase('huo'); const s2=sceneId; wkAnim($('#wkr'),'jump',800); burst($('#sds'),'⭐',8);
  await wait(D(1200)); if(!alive(s2)) return;
  $('#say').textContent='火火：'+L.monster.hello;
  await Promise.all([sayUpTo(say(L.monster.hello), D(5000)), wait(D(2200))]); if(!alive(s2)) return;
  $('#vt').textContent='號山過關！'; $('#say').textContent='火火要搬進水簾洞了！蓋上印章，得到小火花貼紙和小水桶貼紙！'; sfx.win();
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮🔥</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">✨</div>'}<img class="stamp mini" src="${IMG.bucketSticker}" alt="小水桶" data-fb="🪣">${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory'); await sayUpTo(sayFile('火火要搬進水簾洞了！蓋上印章，得到小火花貼紙和小水桶貼紙！'), D(8000)); if(!alive(s2)) return; say('號山過關！');
}
// ===== 第 7 關結局：變變認輸 → 變回圓圓棉球，開心滾進水簾洞 → 印章＋小花帽貼紙 =====
async function bianEnding(sid){
  const mon=$('#mon'); addSticker(L.clearSticker||L.name+'過關了');
  monFace(mon,'tame'); monAnim(mon,'tamein',700); $('#arena').classList.remove('spin'); sfx.win(); burst($('#arena'),'⭐',10);
  await wait(D(900)); if(!alive(sid)) return;
  el(`<h1 id="vt">白虎嶺</h1><div class="sd-scene" id="sds"><div class="sd-wk">${wkHTML('happy','sm','wkr')}</div>
    <div class="sd-sasa bian-roll" id="sdsasa">${pic(IMG.bian.tame,'變變','')}</div><img class="ds-hat" id="gift" src="img/prop-hat.png" alt="" draggable="false"></div>
    <div class="say" id="say">變變：好啦，我不騙人了。</div><div class="row" id="end"></div>`);
  setPhase('bian'); const s2=sceneId; wkAnim($('#wkr'),'jump',800); burst($('#sds'),'⭐',8);
  await wait(D(1200)); if(!alive(s2)) return;
  $('#say').textContent='變變：'+L.monster.hello;
  await Promise.all([sayUpTo(say(L.monster.hello), D(5000)), wait(D(2200))]); if(!alive(s2)) return;
  $('#vt').textContent='白虎嶺過關！'; $('#say').textContent='變變要滾進水簾洞了！蓋上印章，得到小花帽貼紙！'; sfx.win();
  $('#end').innerHTML=`${L.stamp?`<img class="stamp mini" src="${L.stamp}" alt="印章">`:'<div class="stamp mini">🏮⛰️</div>'}${L.sticker?`<img class="stamp mini" src="${L.sticker}" alt="貼紙">`:'<div class="stamp mini">🌸</div>'}${peachRowHTML()}<button class="btn red" id="again">🔁 再玩一次</button><button class="btn blue" id="map">🗺️ 地圖</button>`;
  $('#again').onclick=battleStart; $('#map').onclick=mapScreen;
  setPhase('victory'); await sayUpTo(sayFile('變變要滾進水簾洞了！蓋上印章，得到小花帽貼紙！'), D(8000)); if(!alive(s2)) return; say('白虎嶺過關！');
}
// 蟠桃：只看對戰場第一輪答對題數（有唐僧念經挑戰就是 11 題）；寫入該關 peaches，只升不降
function awardPeaches(){ const total=L.battle.length+(monkOn?1:0), first=firstOk+(monkOk?1:0), n=peachTier(first,total);
  return {n, best:setPeaches(L.id,n), first, total}; }
function peachRowHTML(){ const p=lastPeach; lastPeach=null; return p?`<div class="peach-row" id="peachrow" data-n="${p.n}">${peachesHTML(p.n)}<small>第一輪答對 ${p.first} / ${p.total} 題</small></div>`:''; }
startScreen();
