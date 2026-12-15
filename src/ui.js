'use strict';
const marks={
  music:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 4q8 8 0 16"/>',
  mute:'<path d="M11 4 5 9H2v6h3l6 5zM15 9l6 6m0-6-6 6"/>',
  full:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  pin:'<path d="M12 22Q3 13 5 8a7.1 7.1 0 0 1 14 0q2 5-7 14Z"/><circle cx="12" cy="9" r="2.5"/>',
  tape:'<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="11" r="2.5"/><circle cx="16" cy="11" r="2.5"/><path d="M8 13.5h8M6 20l2-3h8l2 3"/>',
  skip:'<path d="m4 5 11 7-11 7zM19 5v14"/>',
  shield:'<path d="M12 2Q6 5 3 5q0 12 9 17 9-5 9-17-3 0-9-3Z"/><path d="M12 6v12"/>',
  heal:'<path d="M9 3v6H3v6h6v6h6v-6h6V9h-6V3Z"/>',
  shock:'<path d="m14 2-11 12h8l-1 8 11-13h-9Z"/>',
  punch:'<path d="m4 12-2-5 5 2 2-7 4 6 7-4-2 7 5 2-6 3 1 5-7-3-7 3 2-5-5-2z"/>',
  wave:'<path d="M2 12h3l2-6 4 13 3-16 3 12 2-3h3"/>',
  boost:'<path d="m3 14 9-9 9 9m-16 5 7-7 7 7"/>',
  close:'<path d="M4 4l16 16m0-16L4 20"/>'
};
function icon(id){return `<svg viewBox="0 0 24 24" aria-hidden="true">${marks[id]}</svg>`;}
function utility(id,label,img){return `<button class="utility" data-action="${id}" title="${label}" aria-label="${label}">${icon(img)}</button>`;}
function topbar(){
  let s=utility('music',opt.muted||opt.volume===0?'开启声音 (M)':'静音 (M)',opt.muted||opt.volume===0?'mute':'music')+utility('full','全屏 (F)','full');
  if(!['title','end'].includes(G.screen))s+=utility('menu','菜单 (Esc)','menu');
  if(G.dialog)s=utility('log','对白记录 (L)','book')+utility('skip','跳过这段对白','skip')+s;
  $('#corners').innerHTML=G.popup?'':s;
}
const nav=(id,text,extra='',disabled=false)=>`<button class="nav ${extra}" data-action="${id}" ${disabled?'disabled':''}><span>${text}</span></button>`;
function navItems(){return $$(G.popup?'#pane .nav:not(:disabled)':'#ui .nav:not(:disabled)');}
function highlight(i,audible=false){
  const list=navItems();
  if(!list.length)return;
  let n=(i%list.length+list.length)%list.length;
  if(audible&&n!==G.select)Score.sound('move');
  G.select=n;
  list.forEach((el,j)=>el.classList.toggle('on',j===n));
  if(!G.popup&&G.screen==='battle'&&!G.dialog&&!G.busy){G.skill=n;skillDesc();}
}
const keys=(pairs)=>`<div class="keys">${pairs.map(([k,s])=>`<span><kbd>${k}</kbd>${s}</span>`).join('')}</div>`;
const emblem=`<div class="crest"><i></i><img src="assets/sigil.svg" alt=""><i></i></div>`;
function drawTitle(){
  const saved=readSave();
  ui.innerHTML=`<section class="titleblock">
    ${emblem}<h1>潮声未尽</h1><div class="english">ECHOES OF THE TIDE</div>
    <div class="chapter"><i></i>序章　 第十三声钟<i></i></div>
    <nav class="titlemenu">${nav('new','开始旅程')}${nav('resume','继续旅程','',!saved)}${nav('settings','游戏设置')}${nav('guide','旅人手册')}</nav>
  </section>${keys([['↑ ↓','选择'],['Enter','确认']])}<div class="version">DEMO　<span>◆</span>　1.0</div>`;
  highlight(saved?1:0);
}
function drawFieldUI(){
  const d=G.data;
  ui.innerHTML=`<div class="area"><div>${icon('pin')}${zone(d)}</div><p>${goal(d)}</p></div>
  <div class="markers">${places().map(p=>`<button class="mark ${p.main?'gold':''}" aria-label="${p.label}" data-action="walk-${p.id}" id="mark-${p.id}"><b>${p.main?'!':p.actor?'…':'✦'}</b><span>${p.label}</span></button>`).join('')}</div>
  <div class="nearby"></div>
  ${keys([['WASD','移动'],['Shift','奔跑'],['E','调查 / 交谈'],['Esc','菜单']])}
  <button class="tapes" data-action="journal">${icon('tape')} 旧录音　${tapes()} / 2</button>`;
  camera();updateMarkers();
}
function updateMarkers(){
  const d=G.data;
  const all=places();
  for(const p of all){
    const el=document.getElementById('mark-'+p.id);
    if(!el)continue;
    const [x,y]=toScreen(p.x,p.y-(p.actor?158:75));
    const edge=x<45||x>1555;
    el.classList.toggle('edge',edge);
    el.style.left=clamp(x,50,1550)+'px';el.style.top=(edge?365:y)+'px';
    el.style.setProperty('--dir',x<45?'-1':'1');
    el.classList.toggle('near',G.near?.id===p.id);
  }
  const hint=$('.nearby');if(!hint)return;
  if(G.near){
    if(hint.dataset.key!==G.near.id){
      hint.dataset.key=G.near.id;hint.innerHTML=`<button data-action="talk"><kbd>E</kbd>${G.near.label}</button>`;
    }
  }else {hint.dataset.key='';hint.innerHTML='';}
}
function drawDialogue(){
  const dl=G.dialog,[who]=dl.lines[dl.i],[name,role,id]=Cast[who];
  ui.innerHTML=`<div class="dialogue ${id==null?'narrate':''}" data-action="next">
    ${id==null?'':`<div class="face p${id}"></div>`}
    <div class="speech">
    ${name?`<div class="speaker">${name}<small>${role}</small></div>`:'<div class="speaker narrator">◆</div>'}
    <div class="line"></div><div class="next">继续　<span>◆</span></div></div>
  </div>`;tickLine();
}
function tickLine(){
  const dl=G.dialog,full=dl.lines[dl.i][1],el=$('.line');
  if(!el)return;
  const n=dl.all||opt.speed===2?full.length:Math.floor((G.now-dl.start)*(opt.speed===0?17:36))+1;
  if(n>=full.length)dl.all=true;
  const content=full.slice(0,n);if(el.textContent!==content)el.textContent=content;
}
const skillIcons=['punch','wave','shock','shield','heal'];
function bar(value,total,color=''){
  return `<div class="bar ${color}"><i style="width:${value*100/total}%"></i></div>`;
}
function drawBattleUI(){
  const b=G.battle,[intent,dmg]=TideCombat.intent(b);
  const weak=b.weak.map(i=>`<span>${icon(skillIcons[i])}${TideCombat.types[i]}</span>`).join('');
  ui.innerHTML=`<div class="combat">
    <div class="enemy plate"><div class="statline"><strong>${b.boss?'海钟 · 失声者':'潮生螺'}</strong><small>${b.enemy} / ${b.maxEnemy}</small></div>
    ${bar(b.enemy,b.maxEnemy,'red')}<div class="traits">${b.broken?'<b>击破　伤害 × 2.5</b>':`<b>${icon('shield')} ${b.shield}</b> 弱点　${weak}`}</div></div>
    <div class="turn"><i></i>回合　${String(b.turn).padStart(2,'0')}<i></i></div>
    <div class="intent ${dmg>65?'danger':''}">${b.broken?'敌方失衡 · 无法行动':`敌方意图　<b>${intent}</b>　−${dmg}`}</div>
    <div class="battlefloor">
    <div class="actions">${TideCombat.skills.map((s,i)=>nav('use-'+i,`${icon(skillIcons[i])}<span>${s.name}</span><small>${i===4?'× '+b.kits:i===3?'+5 能量':s.cost?s.cost+' 能量':'+2 能量'}</small>`,b.ep<s.cost||i===4&&!b.kits?'scarce':'')).join('')}</div>
    <div class="explain"></div>
    <div class="pilot">
      <div class="statline"><strong>白鲸　<em>叶澄</em></strong>${b.assist?'<small>剧情模式</small>':''}</div>
      <div class="statline"><label>耐久</label>${bar(b.hp,b.maxHp,b.hp<50?'red':'green')}<small>${b.hp} / ${b.maxHp}</small></div>
      <div class="statline"><label>能量</label>${bar(b.ep,b.maxEp,'blue')}<small>${b.ep} / ${b.maxEp}</small></div>
      <div class="power"><label>蓄能</label>${[1,2,3].map(n=>`<i class="${n<=G.boost?'lit':n<=b.bp?'filled':''}"></i>`).join('')}
      <button data-action="minus" aria-label="减少蓄能">−</button><button data-action="plus" aria-label="增加蓄能">＋</button></div>
    </div></div>
    ${keys([['↑ ↓','指令'],['Q / R','调整蓄能'],['Enter','执行'],['H','帮助']])}
    </div>`;
  if(G.busy){
    $('.combat').classList.add('busy');$('.explain').textContent=G.actionLabel||'';
  }else highlight(G.skill);
}
function skillDesc(){
  const i=G.skill,b=G.battle,p=TideCombat.preview(b,i,i>=3?0:G.boost);
  if(!$('.explain'))return;
  let title=i>=3?(i===3?'防御 · 保留蓄能':'修复 · 保留蓄能'):TideCombat.types[i]+(G.boost?'　蓄能 × '+G.boost:'');
  const info=p.error||(i<3?`预计伤害　${p.damage}${p.shield?`　 · 　削盾 ${p.shield}`:''}`:i===3?`预计承伤　${Math.ceil(TideCombat.intent(b)[1]*.2)}`:'每场战斗自动补满修复匣');
  $('.explain').innerHTML=`<b>${title}${p.weak&&!b.broken?'　◆ 弱点':''}</b><p>${TideCombat.skills[i].desc}</p><span>${info}</span>`;
}
function drawEnd(){
  const [name,line,en]=Endings[G.ending];
  ui.innerHTML=`<div class="endblock">${emblem}<div class="english">${en}</div>
  <h2>${name}</h2><p>${line}</p>
  <div class="chapter"><i></i>序章 完　·　结局 ${unlocked.length} / 3<i></i></div>
  <nav class="titlemenu">${nav('replay','重选结局')}${nav('home','返回标题')}</nav></div>`;
  highlight(0);
}
function paint(){
  if(G.dialog)drawDialogue();else if(G.screen==='title')drawTitle();else if(G.screen==='field')drawFieldUI();
  else if(G.screen==='battle')drawBattleUI();else drawEnd();
  topbar();
}
function showPopup(title,body,buttons,back=null,kind='',sel=0){
  clearMotion();
  G.popup={back,kind,buttons};
  pane.innerHTML=`<div class="veil"><section class="panel ${kind}">${back?utility('close','返回','close'):''}
    <h2 aria-label="${title}">${title}</h2>${body?`<div class="copy">${body}</div>`:''}
    <nav>${buttons.map(([label,fn,off],i)=>nav('pick-'+i,label,'',off)).join('')}</nav></section></div>`;
  topbar();highlight(sel);
}
function hidePopup(){
  G.popup=null;pane.innerHTML='';paint();
}
function closePopup(){
  const fn=G.popup?.back;if(fn){Score.sound('cancel');fn();}
}
