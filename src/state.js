'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const stage=$('#stage'),ui=$('#ui'),pane=$('#pane'),canvas=$('#world');
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const store={
  get(k,alt){try{return JSON.parse(localStorage.getItem('tide.1.'+k))??alt;}catch{return alt;}},
  set(k,v){try{localStorage.setItem('tide.1.'+k,JSON.stringify(v));return true;}catch{return false;}}
};
const opt=Object.assign({volume:50,muted:false,speed:1,assist:false,motion:true},store.get('options',{}));
const unlocked=store.get('ends',[]);
const held=new Set(),imgs={};
const G={
  screen:'title',data:null,dialog:null,popup:null,select:0,ready:false,t:0,now:0,
  moving:false,facing:1,dist:0,target:null,near:null,zoom:1,cx:0,cy:0,
  battle:null,skill:0,boost:0,fx:null,particles:[],busy:false,history:[],ending:0
};
function startData(){
  return {area:'quay',x:345,y:640,mission:0,ticket:false,log:false,supply:false,complete:false,seconds:0};
}
function readSave(){
  const d=store.get('auto',null);
  if(!d||!['quay','hangar'].includes(d.area)||![0,1,2,3].includes(d.mission)
    ||!Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<0||d.x>1600||d.y<0||d.y>900)return null;
  return {...startData(),...d};
}
let saveFailed=false;
function save(){
  if(G.data&&!store.set('auto',G.data)&&!saveFailed){saveFailed=true;toast('当前浏览器禁止存档，请保持本页开启');}
}
function tapes(){return Number(G.data.ticket)+Number(G.data.log);}
function zone(d){return d.area==='quay'?'临港终点站':'白鲸机库';}
function goal(d){
  if(d.mission===3)return '决定海钟的命运';
  if(!d.mission)return '与站台上的纪岚交谈';
  if(d.area==='quay')return '乘右侧升降梯前往机库';
  return d.mission===1?'找陆弥校准白鲸的声纹锁':'从右侧气闸驶向外海';
}
function updateOptions(){
  Score.set(opt.volume/100,opt.muted);
  stage.classList.toggle('still',!opt.motion);
  store.set('options',opt);
}
function fit(){
  const k=Math.min(innerWidth/1600,innerHeight/900);
  stage.style.transform='translate(-50%,-50%) scale('+k+')';
}
window.addEventListener('resize',fit);fit();
function clientPoint(e){
  const r=stage.getBoundingClientRect();
  return [(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height];
}
let toastId;
function toast(s){
  const el=$('#notice');el.textContent=s;el.classList.add('show');
  clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('show'),2500);
}
function reveal(){
  const c=$('#curtain');c.getAnimations().forEach(a=>a.cancel());
  if(opt.motion)c.animate([{opacity:1},{opacity:0}],{duration:560,easing:'ease-out'});
}
function clearMotion(){held.clear();G.moving=false;G.target=null;}
function screen(name){
  G.screen=name; G.dialog=G.popup=G.fx=null;G.busy=false;G.particles=[];
  clearMotion();G.near=null;
  let art=name==='field'?G.data.area:name==='battle'?'sound':'overture';
  if(!imgs[art])return;
  $('#ambience').style.backgroundImage='url('+imgs[art].src+')';
  Score.track(name==='field'?art:name==='battle'?(G.battle.boss?'boss':'battle'):name);
  reveal();
}
