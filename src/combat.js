'use strict';
// One deterministic turn. The renderer plays the events in order and can be interrupted by pause.
const TideCombat = (() => {
  const types = ['冲击','声波','电弧'];
  const skills = [
    {name:'破浪拳',cost:0,base:26,hits:1,desc:'单次冲击，回复 2 点能量。'},
    {name:'双重奏',cost:3,base:18,hits:2,desc:'两段声波，每段独立削盾。'},
    {name:'雷潮',cost:5,base:54,hits:1,desc:'高伤电弧，对失衡目标尤其有效。'},
    {name:'稳住机体',cost:0,desc:'本回合减伤 80%，回复 5 能量和 1 蓄能。'},
    {name:'应急修复',cost:0,desc:'消耗一个修复匣，恢复 85 耐久和 4 能量。'}
  ];
  const waves = [
    [['试探',15],['卷浪',22],['涡旋',44],['回流',18]],
    [['失语',28],['沉降',36],['覆城之潮',79],['余震',27],['碎梦',42]],
    [['逆流',41],['钟鸣',46],['深海葬歌',102],['碎梦',42]]
  ];
  function create(boss, extra=false, assist=false) {
    const maxHp = assist?280:190;
    const maxEnemy = boss?1000:325;
    return {boss,assist,phase:boss?1:0,turn:1,step:0,enemy:maxEnemy,maxEnemy,
      shield:boss?5:3,maxShield:boss?5:3,broken:false,weak:boss?[0,2]:[0,1],
      hp:maxHp,maxHp,ep:12,maxEp:12,bp:1,kits:(extra?3:2),over:''};
  }
  function intent(s) {
    if(s.broken) return ['失衡',0];
    const pattern=waves[s.phase], [name,dmg]=pattern[s.step%pattern.length];
    return [name, s.assist?Math.ceil(dmg*.6):dmg];
  }
  function preview(s,index,boost=0) {
    const skill=skills[index];
    if (!skill || !Number.isInteger(boost) || boost<0 || boost>s.bp || (index>=3&&boost)) return {error:'无法蓄能'};
    if (s.ep<skill.cost) return {error:'能量不足，可用破浪拳或防御回能'};
    if (index===4 && s.kits===0) return {error:'修复匣已用完'};
    const weak = s.weak.includes(index);
    return {weak, damage: index<3?Math.round(skill.base*skill.hits*(1+boost*.7)*(s.broken?2.5:weak?1.2:1)):0,
      shield: !s.broken&&weak?Math.min(s.shield,skill.hits+boost):0};
  }
  function advance(s,index,boost=0) {
    const p=preview(s,index,boost);
    if(s.over || p.error) return null;
    const t={...s,bp:s.bp-boost,ep:s.ep-skills[index].cost};
    if(index===0) t.ep+=2;
    if(index===3){ t.ep+=5; t.bp++; }
    if(index===4){ t.kits--; t.hp=Math.min(t.hp+85,s.maxHp); t.ep+=4; }
    t.ep=Math.min(t.ep,t.maxEp);
    t.enemy=Math.max(0,s.enemy-p.damage);
    t.shield-=p.shield;
    const brokenNow=!s.broken && t.shield===0;
    if (brokenNow) t.broken=true;
    const hitState={...t};
    let taken=0,shift=false;
    if(t.enemy===0) t.over='win';
    else {
      if (s.broken) {
        t.broken=false;
        t.shield=t.maxShield;
        t.weak=t.phase===1?[1,2]:t.phase===2?[0,1]:[0,1];
      } else if (!brokenNow) {
        taken=Math.ceil(intent(s)[1]*(index===3?.2:1));
        t.hp=Math.max(0,t.hp-taken);
        t.step++;
        if(!t.hp) t.over='loss';
      }
      if (!t.over && t.phase===1 && t.enemy<=t.maxEnemy*.5) {
        shift=true;
        t.phase=2; t.step=0;
        t.maxShield=6;
        t.weak=[0,1];
        if(!t.broken) t.shield=6;
      }
      t.bp=Math.min(3,t.bp+1); t.turn++;
    }
    return {state:t,hitState,taken,shift,brokenNow,...p};
  }
  return {types,skills,create,intent,preview,advance};
})();
if(typeof module!=='undefined')module.exports=TideCombat;
