'use strict';
function leavePane(){G.popup=null;pane.innerHTML='';}
function home(){
  leavePane();G.data=null;G.battle=null;G.history=[];
  screen('title');paint();
}
function startGame(saved){
  leavePane();G.data=saved||startData();G.history=[];G.facing=1;
  if(G.data.mission===3){finalChoice();return;}
  screen('field');save();paint();
  if(!saved)talk('opening');
}
function newGame(){
  if(!readSave()){startGame();return;}
  showPopup('开始新旅程','这会覆盖上一次旅程的进度。已解锁的结局会保留。',[
    ['返回',hidePopup],['重新出发',()=>startGame()]],hidePopup);
}
function talk(key,done=paint){
  clearMotion();leavePane();
  G.dialog={lines:Story[key],i:0,start:G.now,all:false,done};
  G.history.push(Story[key][0]);paint();
}
function nextLine(skip=false){
  const dl=G.dialog;if(!dl)return;
  if(!skip&&!dl.all){dl.all=true;tickLine();return;}
  if(skip||dl.i===dl.lines.length-1){
    if(skip)G.history.push(...dl.lines.slice(dl.i+1));
    G.dialog=null;dl.done();return;
  }
  dl.i++;dl.start=G.now;dl.all=false;
  G.history.push(dl.lines[dl.i]);drawDialogue();
}
function logbook(){
  showPopup('对白记录',G.history.map(([w,s])=>`<p><b>${Cast[w][0]||'独白'}</b>　${s}</p>`).join(''),[['返回对白',hidePopup]],hidePopup,'log');
  const el=$('.log .copy');el.scrollTop=el.scrollHeight;
}
function settings(back=hidePopup,sel=0){
  const rows=[
    ['音量',opt.volume+'%',dir=>{opt.volume=(opt.volume+dir*10+110)%110;opt.muted=false;}],
    ['静音',opt.muted?'开启':'关闭',()=>opt.muted=!opt.muted],
    ['文字速度',['舒缓','标准','即时'][opt.speed],dir=>opt.speed=(opt.speed+dir+3)%3],
    ['战斗难度',opt.assist?'剧情':'标准',()=>{
      opt.assist=!opt.assist;
      if(G.screen==='battle')toast('难度设置在下次进入战斗时生效');
    }],
    ['动态效果',opt.motion?'开启':'减弱',()=>opt.motion=!opt.motion]
  ];
  showPopup('游戏设置','',[
    ...rows.map(([name,v,fn],i)=>[`${name}<em>‹　${v}　›</em>`,(dir=1)=>{fn(dir);updateOptions();settings(back,i);}]),
    ['返回',back]],back,'settings',sel);
}
function guide(back=hidePopup){
  showPopup('旅人手册',`<p><b>探索</b>　方向键或 WASD 移动，Shift 奔跑。靠近光标按 E，或直接点选场景中的标记。金色叹号指向主线。</p>
  <p><b>对白</b>　空格、回车或点击继续。L 查阅记录，Esc 暂停。F 切换全屏，M 切换静音。</p>
  <p><b>战斗</b>　命中弱点可以削盾。击破会打断敌方行动，下一回合再造成 2.5 倍伤害。每回合恢复 1 点蓄能，上限 3 点，按 R 追加、Q 减少，提升伤害和削盾量。</p>
  <p><b>存档</b>　关键事件后自动保存到当前浏览器。重新进入战斗会从首回合开始。两段旧录音可以开启第三个结局。</p>`,[['返回',back]],back,'guide');
}
function journal(back=hidePopup){
  const d=G.data;
  showPopup('航行日志',`<p><b>${zone(d)}</b>　·　${goal(d)}</p>
    <p>旧录音　${tapes()} / 2</p><p><small>${d.ticket?'◆ 八岁的心愿':'◇ 电车里有人遗落了一件行李'}<br>${d.log?'◆ 灯塔下的手':'◇ 维修台下藏着一份日志'}<br>${d.supply?'◆ 已取得备用修复匣':'◇ 机库里还有备用物资'}</small></p>
    <p>结局　${unlocked.length} / 3</p>`,[['返回',back]],back);
}
function pause(){
  if(G.popup||G.screen==='title'||G.screen==='end')return;
  if(G.screen==='field')save();
  showPopup('暂停',`<small>${G.screen==='field'?zone(G.data):'临港外海'}　·　${Math.floor(G.data.seconds/60)} 分 ${Math.floor(G.data.seconds%60)} 秒</small>`,[
    ['继续游戏',hidePopup],['航行日志',()=>journal(pause)],['游戏设置',()=>settings(pause)],
    ['旅人手册',()=>guide(pause)],['返回标题',()=>showPopup('返回标题','进度将在上一个自动存档点恢复。',[['继续游戏',hidePopup],['返回标题',home]],pause)]
  ],hidePopup);
}
function places(){
  const d=G.data;
  if(d.area==='quay')return [
    {id:'ticket',x:297,y:515,label:d.ticket?'重听录音':'电车包裹'},
    {id:'captain',x:790,y:560,label:'纪岚',actor:6,main:d.mission===0},
    {id:'light',x:1030,y:507,label:'眺望海面'},
    {id:'lift',x:1495,y:528,label:'升降梯',main:d.mission>0}
  ];
  return [
    {id:'back',x:115,y:687,label:'返回站台'},
    {id:'log',x:193,y:580,label:d.log?'重听日志':'维修台'},
    {id:'tech',x:813,y:612,label:'陆弥',actor:7,main:d.mission===1},
    {id:'supply',x:1305,y:580,label:d.supply?'空储物柜':'储物柜'},
    {id:'gate',x:1480,y:584,label:'出击气闸',main:d.mission===2}
  ];
}
function route(x,y){
  const d=G.data;
  const [left,right,top,bottom]=d.area==='quay'?[96,1518,502,695]:[85,1520,582,731];
  return {x:clamp(x,left,right),y:clamp(y,top,bottom)};
}
function touchPoint(p){
  return route(p.x+(p.actor?(G.data.x<p.x?-78:78):0),p.y+(p.actor?16:38));
}
function approach(p){
  if(!p)return;
  if(G.near?.id===p.id)return interact(p.id);
  G.target={...touchPoint(p),id:p.id};
}
function move(dt){
  const d=G.data,oldX=d.x,oldY=d.y;
  const down=(a,b)=>Number(held.has(a)||held.has(b));
  let x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),y=down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  const step=dt*(down('ShiftLeft','ShiftRight')?420:264);
  let arrived=false;
  if(x||y)G.target=null;
  if(G.target){
    x=G.target.x-d.x;y=(G.target.y-d.y)/.68;arrived=Math.hypot(x,y)<=step;
  }
  const dist=Math.hypot(x,y)||1,r=arrived?1:step/dist;
  if(x||y){
    let next=route(d.x+x*r,d.y+y*r*.68);
    // Keep feet outside the other actor's footprint. Slide around the stage-facing edge when steering by click.
    for(const p of places().filter(p=>p.actor)){
      const dx=next.x-p.x,dy=(next.y-p.y)*1.8,sep=Math.hypot(dx,dy);
      if(sep<47){
        if(G.target){next.y=p.y+27;}
        else {next.x=p.x+dx*47/(sep||1);next.y=p.y+dy*47/(sep||1)/1.8;}
      }
    }
    d.x=next.x;d.y=next.y;
    G.facing=Math.abs(x)>Math.abs(y)*.35?Math.sign(x):Math.sign(y)*2;
  }
  const travel=Math.hypot(d.x-oldX,d.y-oldY);
  G.moving=travel>.1;
  if(G.moving){
    if(Math.floor((G.dist+travel)/38)!==Math.floor(G.dist/38))Score.sound('step');
    G.dist+=travel;
  }
  const close=places().map(p=>({...p,dist:Math.hypot(p.x-d.x,(p.y-d.y)*1.23)})).sort((a,b)=>a.dist-b.dist)[0];
  G.near=close.dist<150?close:null;
  if(arrived){
    let id=G.target.id;G.target=null;G.moving=false;
    if(id)interact(id);
  }
}
function interact(id){
  const d=G.data;
  clearMotion();
  if(!id){toast('靠近标记按 E，或直接点击标记');return;}
  if(id==='captain'){
    G.facing=d.x<790?1:-1;
    if(d.mission)talk('captainAgain');
    else talk('captain',()=>{d.mission=1;save();paint();Score.sound('item');toast('获得机库钥匙　·　升降梯已开启');});
  }
  if(id==='ticket'||id==='log'||id==='supply'){
    if(id==='supply'&&d.supply){toast('储物柜已经空了');return;}
    const seen=d[id];
    talk(id,()=>{
      d[id]=true;save();paint();
      if(!seen){Score.sound('item');toast(id==='supply'?'每场战斗额外获得 1 个修复匣':'找回旧录音　'+tapes()+' / 2');}
    });
  }
  if(id==='light')talk('light');
  if(id==='lift'||id==='back'){
    if(!d.mission){toast('升降梯已锁，请先向纪岚领取钥匙');return;}
    const dock=id==='lift';
    d.area=dock?'hangar':'quay';d.x=dock?322:1310;d.y=dock?666:618;
    G.facing=dock?1:-1;
    Score.sound('tide');screen('field');paint();
    if(dock&&!d.visited){d.visited=true;talk('arrival');}
    save();
  }
  if(id==='tech'){
    if(d.mission===1)talk('tech',()=>{paint();tuning();});
    else talk('afterTech');
  }
  if(id==='gate'){
    if(d.mission<2){toast('声纹锁尚未解除，请先找陆弥');return;}
    showPopup('驶向外海',`<p>旧录音　${tapes()} / 2　·　修复匣　${d.supply?3:2}</p>${tapes()<2?'<small>出发后将无法继续收集录音。</small>':'<small>两段录音都已找回。</small>'}`,[
      ['确认出击',()=>{save();talk('final',()=>startBattle(true));}],['继续探索',hidePopup]],hidePopup);
  }
}
const song=[2,0,1,3,2],sounds=['礁','浪','风','星'];
function tuning(pos=0,sel=0,msg='按从左到右的顺序，奏响五个音。'){
  const notes=song.map((v,i)=>`<span class="${i<pos?'played':i===pos?'current':''}">${sounds[v]}</span>`).join('');
  showPopup('白鲸 · 声纹锁',`<div class="notes">${notes}</div><small>${msg}</small>`,[
    ...sounds.map((s,i)=>[`${i+1}　${s}`,()=>{
      Score.sound(i);
      if(i!==song[pos]){tuning(0,i,'音序不对，从第一个音重新开始。');return;}
      if(pos===song.length-1){talk('test',()=>startBattle(false));return;}
      tuning(pos+1,i);
    }]),['暂时离开',hidePopup]],hidePopup,'tuning',sel);
}
function battleHelp(back=hidePopup){
  showPopup('战斗指引',`<p><b>击破</b>　用敌人弱点对应的招式削减护盾。护盾归零时，敌人将跳过本回合和下一回合，失衡期间受伤 2.5 倍。</p>
    <p><b>蓄能</b>　每回合恢复 1 点。按 R 或点 ＋ 强化当前攻击，每点增加 70% 基础伤害，命中弱点时额外削盾 1 点。</p>
    <p><b>提示</b>　对声波弱点使用「双重奏」，击破后叠加蓄能使用「雷潮」。敌方意图会显示即将受到的伤害，必要时可防御或修复。</p>`,[['继续',back]],back,'guide');
}
function startBattle(boss){
  leavePane();G.battle=TideCombat.create(boss,G.data.supply,opt.assist);
  G.boost=0;G.skill=boss?0:1;
  screen('battle');Score.sound('tide');paint();
  if(!boss)battleHelp();
}
function boost(dir){
  if(G.busy||G.dialog)return;
  if(G.skill>=3&&dir>0)G.skill=G.battle.weak.find(i=>TideCombat.skills[i].cost<=G.battle.ep)??0;
  G.boost=clamp(G.boost+dir,0,G.battle.bp);Score.sound('move');drawBattleUI();
}
function useSkill(i){
  if(G.busy||G.dialog||G.popup)return;
  G.skill=i;const b=G.battle,k=i>=3?0:G.boost;
  const preview=TideCombat.preview(b,i,k);
  if(preview.error){Score.sound('cancel');toast(preview.error);return;}
  const result=TideCombat.advance(b,i,k);
  const label=TideCombat.skills[i].name+(k?'　× '+k:'');
  G.busy=true;G.turnResult=result;G.actionLabel=label;
  G.fx={side:'player',skill:i,start:G.now,duration:opt.motion?.83:.46,
    text:i<3?'−'+result.damage:i===3?'防御':'+'+(result.hitState.hp-b.hp),color:i>=3?'#acffe1':result.weak?'#ffdc7a':'#fff2ce'};
  drawBattleUI();
}
function animateTurn(){
  const f=G.fx;if(!f)return;
  const result=G.turnResult,p=(G.now-f.start)/f.duration;
  if(!f.hit&&p>=.28){
    f.hit=true;
    if(f.side==='player'){
      G.battle=result.hitState;G.boost=0;
      Score.sound(f.skill>=3?'heal':result.brokenNow?'break':'hit');
      if(result.brokenNow)G.actionLabel='击破　·　敌方失衡';
      spray(f.skill>=3?1200:390,390,f.skill===1?'#79eaff':'#ffcd7f',result.brokenNow?100:52);
    }else{
      G.battle=result.state;Score.sound('heavy');spray(1200,390,'#ff9567',64);
    }
    drawBattleUI();
  }
  if(p<1)return;
  if(f.side==='player'&&result.taken){
    G.actionLabel=TideCombat.intent(G.battle)[0];
    G.fx={side:'enemy',skill:0,start:G.now,duration:opt.motion?.75:.42,text:'−'+result.taken,color:'#ff9a89'};
    drawBattleUI();return;
  }
  G.fx=null;G.busy=false;
  const b=G.battle=result.state;
  if(b.over){resolveBattle(b);return;}
  if(result.shift){talk('phase');return;}
  paint();
}
function resolveBattle(b){
  paint();
  if(b.over==='loss'){
    Score.sound('cancel');
    showPopup('白鲸沉默了','在重击前防御，或利用击破打断对方的行动。',[
      ['重新挑战',()=>startBattle(b.boss)],['以剧情难度重试',()=>{opt.assist=true;updateOptions();startBattle(b.boss);}],
      ['返回机库',()=>{leavePane();screen('field');paint();}]]);
    return;
  }
  Score.sound('win');
  G.data.mission=b.boss?3:2;save();
  showPopup('战斗胜利',`<p>${b.boss?'海钟的外壳碎裂了':'港口航道已畅通'}</p><small>战斗回合　${b.turn}　　 剩余耐久　${b.hp}</small>`,[
    [b.boss?'倾听最后的回声':'返回机库',()=>{
      if(b.boss)finalChoice();
      else {leavePane();screen('field');talk('after');}
    }]]);
}
function finalChoice(){
  leavePane();G.battle={...TideCombat.create(true),over:'win',enemy:0};
  screen('battle');Score.track('hangar');
  talk('choice',chooseEnd);
}
function chooseEnd(){
  paint();
  showPopup('最后一声钟',`<small>旧录音　${tapes()} / 2</small>`,[
    ['敲响海钟，独自返航',()=>finish(0)],
    ['留下来，陪他吃一顿饭',()=>finish(1)],
    [tapes()===2?'播放拼好的录音':'需要两段旧录音',()=>finish(2),tapes()!==2]]);
}
function finish(n){
  leavePane();G.ending=n;
  talk(['endingA','endingB','endingC'][n],()=>{
    if(!unlocked.includes(n)){unlocked.push(n);store.set('ends',unlocked);}
    G.data.complete=true;save();screen('end');Score.sound('win');paint();
  });
}
function act(cmd){
  if(!G.ready||!cmd)return;
  if(cmd==='music'){opt.muted=opt.volume? !opt.muted:false;if(!opt.volume)opt.volume=50;updateOptions();topbar();return;}
  if(cmd==='full'){
    (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('请使用浏览器全屏功能'));return;
  }
  if(G.popup){
    if(cmd==='close'){closePopup();return;}
    if(!cmd.startsWith('pick-'))return;
    const idx=Number(cmd.slice(5)),item=G.popup.buttons[idx];
    if(!item||item[2])return;
    if(G.popup.kind!=='tuning')Score.sound('ok');item[1]();return;
  }
  if(cmd==='menu'){pause();return;}
  if(G.dialog){
    if(cmd==='log')logbook();
    if(cmd==='next'){Score.sound('move');nextLine();}
    if(cmd==='skip')showPopup('跳过这段对白？','可在本次游玩期间按 L 查阅已跳过的对白。',[
      ['跳过',()=>{leavePane();nextLine(true);}],['继续阅读',hidePopup]],hidePopup);
    return;
  }
  if(G.busy)return;
  if(cmd.startsWith('walk-')){approach(places().find(p=>p.id===cmd.slice(5)));return;}
  if(cmd.startsWith('use-')){useSkill(Number(cmd.slice(4)));return;}
  if(cmd==='plus'||cmd==='minus'){boost(cmd==='plus'?1:-1);return;}
  Score.sound('ok');
  switch(cmd){
    case 'new':newGame();break;
    case 'resume':if(readSave())startGame(readSave());break;
    case 'settings':settings();break;
    case 'guide':guide();break;
    case 'home':home();break;
    case 'replay':finalChoice();break;
    case 'journal':journal();break;
    case 'talk':interact(G.near?.id);break;
  }
}
const directions=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
function key(e){
  if(!G.ready||e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.code;
  const confirm=['Enter','NumpadEnter','Space','KeyE','KeyZ'].includes(k);
  const up=k==='KeyW'||k==='ArrowUp',dn=k==='KeyS'||k==='ArrowDown',left=k==='KeyA'||k==='ArrowLeft',right=k==='KeyD'||k==='ArrowRight';
  const back=k==='Escape'||k==='KeyX';
  if(confirm||back||directions.includes(k))e.preventDefault();
  if(e.repeat)return;
  Score.init();
  if(k==='KeyF'||k==='KeyM'){act(k==='KeyF'?'full':'music');return;}
  if(G.popup){
    if(back){closePopup();return;}
    if(G.popup.kind==='tuning'&&/^Digit[1-4]$/.test(k)){act('pick-'+(Number(k.at(-1))-1));return;}
    if(G.popup.kind==='settings'&&(left||right)&&G.select<5){
      Score.sound('move');G.popup.buttons[G.select][1](left?-1:1);return;
    }
    if(G.popup.kind==='log'&&(up||dn)){$('.log .copy').scrollBy(0,up?-140:140);return;}
    if(up||dn||left||right){
      const steps=G.popup.kind==='tuning'&&(up||dn)?2:1;
      highlight(G.select+(up||left?-steps:steps),true);
    }
    if(confirm)act(navItems()[G.select]?.dataset.action);
    return;
  }
  if(back){pause();return;}
  if(k==='KeyL'&&G.history.length){logbook();return;}
  if(G.dialog){if(confirm)act('next');return;}
  if(G.busy)return;
  if(G.screen==='field'){
    if(directions.includes(k)||k.startsWith('Shift'))held.add(k);
    if(confirm)act('talk');
    if(k==='KeyJ')journal();
    return;
  }
  if(G.screen==='battle'){
    if(k==='KeyH')return battleHelp();
    if(k==='KeyQ'||left)return boost(-1);
    if(k==='KeyR'||right)return boost(1);
    if(/^Digit[1-5]$/.test(k)){useSkill(Number(k.at(-1))-1);return;}
  }
  if(up||dn||left||right)highlight(G.select+(up||left?-1:1),true);
  if(confirm)act(navItems()[G.select]?.dataset.action);
}
window.addEventListener('keydown',key);
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',clearMotion);
window.addEventListener('pagehide',()=>{if(G.screen==='field')save();});
stage.addEventListener('pointerdown',()=>Score.init());
stage.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||G.busy&&!G.popup)return;
  const el=e.target.closest('.nav:not(:disabled)');
  if(el&&!el.classList.contains('on'))highlight(navItems().indexOf(el),true);
});
stage.addEventListener('click',e=>{
  const target=e.target.closest('[data-action]');
  if(target){act(target.dataset.action);return;}
  if(G.popup||G.dialog||G.screen!=='field'||!G.ready)return;
  const [sx,sy]=clientPoint(e);
  const x=(sx+G.cx)/G.zoom,y=(sy+G.cy)/G.zoom;
  const p=places().find(p=>Math.abs(p.x-x)<(p.actor?50:80)&&y>p.y-150&&y<p.y+15);
  if(p)approach(p);else G.target=route(x,y);
});
async function boot(){
  const list=['overture','quay','hangar','sound','foe','crew','walk','titan'];
  const bar=$('progress');
  try{
    await Promise.all(list.map(async name=>{
      const img=new Image();img.src='assets/'+name+'.png';
      try{await img.decode();}catch{throw new Error(name);}
      imgs[name]=img;bar.value++;
    }));
    await document.fonts.load('800 100px Tide','潮声未尽').catch(()=>{});
    updateOptions();G.ready=true;$('#loading').remove();
    home();requestAnimationFrame(frame);
  }catch(e){
    $('#loading').textContent='加载失败，请检查 assets 目录中的文件　'+e.message;
    console.error(e);
  }
}
boot();
