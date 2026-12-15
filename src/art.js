'use strict';
const ctx=canvas.getContext('2d',{alpha:false});
const TAU=Math.PI*2;
const walkCells=[
  [126,10,214,390],[568,10,195,390],[1004,10,207,390],[1456,10,194,390],
  [121,462,201,404],[566,461,198,405],[989,446,224,420],[1456,452,195,414]
];
const seeds=Array.from({length:145},(_,i)=>[(Math.sin(i*35.72)+1)*.5,(i*.61803)%1,((i+2)*.34323)%1,((i+1)*.17214)%1]);
const tile=document.createElement('canvas');tile.width=tile.height=96;
const tc=tile.getContext('2d');
const radial=tc.createRadialGradient(48,48,0,48,48,48);
radial.addColorStop(0,'#fffbcb');radial.addColorStop(.18,'#ffda82ad');radial.addColorStop(.5,'#ffb44732');radial.addColorStop(1,'#ff903000');
tc.fillStyle=radial;tc.fillRect(0,0,96,96);
function glow(x,y,size,opacity){
  ctx.save();ctx.globalAlpha=clamp(opacity,0,1);ctx.globalCompositeOperation='lighter';
  ctx.drawImage(tile,x-size/2,y-size/2,size,size);ctx.restore();
}
function gradient(x,y,dx,dy,stops){
  const grad=ctx.createLinearGradient(x,y,dx,dy);
  for(const pair of stops)grad.addColorStop(...pair);
  ctx.fillStyle=grad;ctx.fillRect(0,0,1600,900);
}
function drawSky(t){
  ctx.drawImage(imgs.overture,0,0,1600,900);
  gradient(0,0,1020,0,[[0,'#020e218a'],[.45,'#05132e57'],[1,'#07143500']]);
  gradient(0,0,0,900,[[0,'#010a191f'],[.65,'#00000000'],[1,'#00081aa6']]);
  dust(t,0,0,true);
}
function dust(t,px,py,bright=false){
  for(let i=0;i<(bright?99:56);i++){
    const [a,b,c,d]=seeds[i];
    const x=((a*1800+t*(5+13*c)-px*.2*d+1800)%1800)-100;
    const y=((b*1060-t*(4+12*d)+Math.sin(c*8+t*.76)*17-py*.08+1060000)%1060)-80;
    const k=.5+.47*Math.sin(13*d+t*(.8+c));
    const r=1.5+3.2*c;
    if(c>.44)glow(x,y,6*r,k*.56);
    ctx.fillStyle='rgba(255,228,156,'+(.08+k*.81)+')';ctx.fillRect(x,y,r*.75,r);
  }
}
function camera(){
  const d=G.data;
  G.zoom=d.area==='quay'?1.285:1.195;
  G.cx=clamp((d.x-160)*.36,0,1600*(G.zoom-1));
  G.cy=clamp((d.area==='quay'?101:55)+(d.y-610)*.34,0,900*(G.zoom-1));
}
const toScreen=(x,y)=>[x*G.zoom-G.cx,y*G.zoom-G.cy];
function actor(x,y,id,mirror,walk,t){
  const cell=walkCells[id];
  const h=(id>5?128:121)*(1+(y-585)*.00087);
  const w=h*cell[2]/cell[3];
  const bob=walk?0:Math.sin(t*2.6+x*.004)*1.35;
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#0210264a';ctx.beginPath();ctx.ellipse(0,0,w*.52,8,0,0,TAU);ctx.fill();
  ctx.fillStyle='#031121ab';ctx.beginPath();ctx.ellipse(0,0,w*.34,5,0,0,TAU);ctx.fill();
  ctx.scale(mirror?-1:1,1);
  if(G.data.area==='quay'){
    ctx.save();ctx.scale(1,-.26);ctx.transform(1,0,-.56,1,0,0);ctx.globalAlpha=.35;
    ctx.drawImage(imgs.walk,...cell,-w/2,-h,w,h);ctx.restore();
  }
  ctx.drawImage(imgs.walk,...cell,-w/2,-h+2+bob,w,h-bob);
  ctx.restore();
}
function drawField(t){
  camera();
  const d=G.data,isDock=d.area==='hangar';
  ctx.save();ctx.translate(-G.cx,-G.cy);ctx.scale(G.zoom,G.zoom);
  ctx.drawImage(imgs[d.area],0,0,1600,900);
  if(!isDock){
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<86;i++){
      const [a,b,c,f]=seeds[i],k=Math.sin(t*(1+c)+a*36);
      if(k<.45)continue;
      const x=460+b*600+Math.cos(t*.56+i)*6,y=320+f*78;
      ctx.fillStyle='rgba(255,239,181,'+(k-.45)+')';ctx.fillRect(x,y,c*14+1,1.8);
    }
    ctx.restore();
  }
  if(G.target&&!G.target.id){
    ctx.strokeStyle='#ffecad';ctx.lineWidth=2;ctx.beginPath();
    ctx.ellipse(G.target.x,G.target.y,14+Math.cos(t*5)*3,6,0,0,TAU);ctx.stroke();
  }
  const people=places().filter(p=>p.actor).map(p=>({x:p.x,y:p.y,id:p.actor}));
  const vertical=Math.abs(G.facing)===2;
  const id=vertical?(G.facing===-2?5:4):G.moving?Math.floor(G.dist/19)%4:1;
  people.push({x:d.x,y:d.y,id,player:true});
  for(const p of people.sort((a,b)=>a.y-b.y)){
    const stride=p.player&&vertical&&G.moving&&opt.motion?Math.sin(G.dist*Math.PI/38):0;
    actor(p.x+stride*1.8,p.y-Math.abs(stride)*2.6,p.id,p.player&&G.facing===-1,p.player&&G.moving,t);
  }
  ctx.restore();
  gradient(0,0,0,900,[[0,'#020a1c87'],[.23,'#00132400'],[.78,'#00122300'],[1,'#01091dc7']]);
  dust(t,G.cx,G.cy);
  if(!G.dialog)updateMarkers();
}
function spray(x,y,hue,count,power=1) {
  if(!opt.motion)return;
  for(let i=0;i<count;i++){
    const a=Math.random()*TAU,s=(140+Math.random()*510)*power;
    G.particles.push({x,y,vx:s*Math.cos(a),vy:s*Math.sin(a)-100,age:0,max:.22+Math.random()*.59,hue});
  }
}
function drawSparks(dt){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const p of G.particles){
    p.age+=dt;p.vy+=dt*430;p.x+=p.vx*dt;p.y+=p.vy*dt;
    ctx.globalAlpha=Math.max(0,1-p.age/p.max);
    ctx.strokeStyle=p.hue;ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(p.x,p.y);
    ctx.lineTo(p.x-p.vx*.038,p.y-p.vy*.038);ctx.stroke();
  }
  ctx.restore();G.particles=G.particles.filter(p=>p.age<p.max);
}
function surf(x,y,w,t,col){
  ctx.save();
  ctx.translate(x,y);ctx.scale(1,.165);
  for(let i=0;i<8;i++){
    ctx.globalAlpha=.17+.2*Math.sin(i+t*1.8);ctx.strokeStyle=col;ctx.lineWidth=3+(i%3);
    const a=i*4+t*.38;ctx.beginPath();ctx.arc(0,0,w*(.45+.075*i)+Math.sin(t+i)*10,a,a+Math.PI*1.24);ctx.stroke();
  }
  ctx.restore();
}
function battleFigure(tex,crop,x,y,w,h,alpha){
  ctx.save();ctx.globalAlpha=clamp(alpha*.22,0,1);ctx.translate(x,y);ctx.scale(1,-.51);
  ctx.drawImage(tex,...crop,-w/2,-h,w,h);ctx.restore();
  ctx.save();ctx.globalAlpha=clamp(alpha,0,1);
  ctx.drawImage(tex,...crop,x-w/2,y-h,w,h);ctx.restore();
}
function slash(x,y,n,skill,fromLeft){
  if(n<0||n>1)return;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(x,y);ctx.scale(fromLeft?-1:1,1);
  ctx.globalAlpha=Math.sin(Math.PI*n);
  const color=fromLeft?'#ff725f':['#ffca72','#62efff','#b0baff','#7bfbff','#70ffbc'][skill];
  ctx.shadowColor=color;ctx.shadowBlur=22;ctx.strokeStyle=color;ctx.lineWidth=6;
  if(skill===2&&!fromLeft){
    for(let k=0;k<3;k++){
      ctx.beginPath();ctx.moveTo(120-k*60,-560);
      for(let j=7;j>=0;j--)ctx.lineTo(18*j+Math.sin(k*53+j*13+n*8)*42,-j*54);
      ctx.lineTo(0,80);ctx.stroke();
    }
  }else if(skill===0||fromLeft){
    for(let j=0;j<3;j++){
      ctx.lineWidth=(3-j)*4;ctx.beginPath();ctx.moveTo(370,-159+j*31);ctx.quadraticCurveTo(0,-50+j*30,-217,162+j*50);ctx.stroke();
    }
  }else {
    for(let j=0;j<3;j++){
      ctx.beginPath();ctx.ellipse(0,0,n*115+j*38,n*183+j*45,.32,0,TAU);ctx.stroke();
    }
  }
  ctx.restore();glow(x,y,440,Math.sin(n*Math.PI)*.9);
}
function drawBattle(t,dt){
  const b=G.battle,f=G.fx;
  let a=f?(G.now-f.start)/f.duration:2;
  const enemy=f?.side==='enemy';
  const reacts=opt.motion&&a<1?a:2;
  const kick=reacts>.28&&reacts<.65?Math.sin((reacts-.28)*Math.PI/.37):0;
  const lunge=reacts<.8&&f.skill<3?Math.sin(reacts*Math.PI/.8):0;
  ctx.save();
  if(kick)ctx.translate(Math.cos(a*114)*8*kick,Math.sin(a*120)*5*kick);
  ctx.drawImage(imgs.sound,-10,-10,1620,920);
  gradient(0,0,0,900,[[0,'#02081e99'],[.2,'#09132c24'],[.6,'#020b2000'],[1,'#000519cf']]);
  const x=394+(enemy?lunge*102:-kick*33),y=(b.boss?572:523)+Math.sin(t*1.87)*10+(b.broken?35:0);
  const w=b.boss?517:350, h=w*(b.boss?946/1170:380/475);
  const right=1210+(enemy?kick*31:-lunge*136);
  surf(x,609,w*.49,t,'#ff9999');
  battleFigure(imgs.foe,b.boss?[0,0,1170,946]:[1187,314,475,380],x,y,w,h,b.over==='win'?0:1);
  if(b.broken)for(let j=0;j<4;j++)glow(x+Math.cos(t*3+j*1.57)*121,y-h+Math.sin(t*3+j*1.57)*26,43,1);
  const tex=imgs.titan,th=470,tw=th*tex.width/tex.height;
  battleFigure(tex,[0,0,tex.width,tex.height],right,613+Math.sin(t*2)*2,tw,th,b.over==='loss'?.52:1);
  surf(right,612,tw*.48,t,'#c5fbff');
  ctx.save();ctx.lineWidth=1.3;ctx.strokeStyle='#addaff5c';ctx.beginPath();
  for(let i=0;i<143;i++){
    const [a,b,c]=seeds[i],u=(b*1760-t*226+1760000)%1760-60,v=(c*980+t*(480+260*a))%980-60;
    ctx.moveTo(u,v);ctx.lineTo(u-5-a*4,v+11+a*10);
  }
  ctx.stroke();ctx.restore();
  if(a<1){
    const aimRight=enemy||f.skill>=3;
    const tx=aimRight?1200:398;
    if(opt.motion)slash(tx,395,(a-.22)/.67,f.skill,enemy);
    if(a>.26){
      ctx.save();ctx.shadowBlur=9;ctx.shadowColor='#071328';ctx.textAlign='center';ctx.lineWidth=6;
      ctx.font='bold 68px Georgia,serif';ctx.fillStyle=f.color;ctx.strokeStyle='#071122';
      const fy=317-59*Math.min(.6,a-.26);ctx.strokeText(f.text,tx,fy);ctx.fillText(f.text,tx,fy);ctx.restore();
    }
  }
  drawSparks(dt);
  ctx.restore();
}
function frame(ms){
  const dt=Math.min((ms-(G.last||ms))/1000,.05);G.last=ms;
  if(G.ready&&!document.hidden){
    if(!G.popup){
      G.now+=dt;
      if(opt.motion)G.t+=dt;
      if(G.data&&['battle','field'].includes(G.screen))G.data.seconds+=dt;
      if(G.dialog)tickLine();else if(G.screen==='field')move(dt);
      if(G.screen==='battle'&&G.busy)animateTurn();
    }
    if(G.screen==='field')drawField(G.t);
    else if(G.screen==='battle')drawBattle(G.t,G.popup?0:dt);
    else drawSky(G.t);
  }
  requestAnimationFrame(frame);
}
