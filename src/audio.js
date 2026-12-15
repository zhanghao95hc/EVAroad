'use strict';
// Original score. Each bar shares the four-note signal motif with the dock console.
const Score=(()=>{
  let ctx,out,music,fx,dry,noise,timer,when=0,pos=0,mode='title',loud=.54,muted=false;
  const sea=[[38,45,53,57,64],[34,41,50,53,60],[41,48,55,57,64],[36,43,52,55,62],
             [38,45,53,57,64],[34,41,48,53,57],[31,38,46,53,57],[33,40,49,55,64]];
  const tune=[[69,0,72,0,76,74,0,0],[65,0,0,0,64,0,62,0],[60,0,0,65,69,0,67,0],[64,0,0,0,0,0,0,0],
              [69,0,72,0,76,77,0,0],[74,0,0,0,72,0,69,0],[67,0,69,0,70,69,65,0],[64,0,0,0,61,0,0,0]];
  function gain(parent,value) {
    const g=ctx.createGain();g.gain.value=value;g.connect(parent);return g;
  }
  function init(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      const limiter=ctx.createDynamicsCompressor();limiter.connect(ctx.destination);
      out=gain(limiter,muted?0:loud);music=gain(out,.76);fx=gain(out,.84);
      const echo=ctx.createDelay(1);echo.delayTime.value=.35;
      const feedback=gain(echo,.23);
      echo.connect(feedback);echo.connect(out);
      dry=gain(music,.95);dry.connect(gain(echo,.25));
      noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const f=noise.getChannelData(0);for(let j=0;j<f.length;j++)f[j]=Math.random()*2-1;
      when=ctx.currentTime+.07;
      timer=setInterval(schedule,90);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function note(midi,at,dur,level,wave='sine',bus=dry,rise=.012,slide=0) {
    if(!ctx || !midi)return;
    const o=ctx.createOscillator(),amp=gain(bus,0);
    const hz=440*Math.pow(2,(midi-69)/12);
    o.type=wave;o.frequency.setValueAtTime(hz,at);
    if(slide)o.frequency.exponentialRampToValueAtTime(hz*slide,at+dur);
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(level,at+rise);
    amp.gain.exponentialRampToValueAtTime(.00008,at+dur);
    o.connect(amp);o.start(at);o.stop(at+dur+.02);
  }
  function rush(at,dur,level,frequency,rise=.01,bus=fx){
    if(!ctx)return;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=gain(bus,0);
    src.buffer=noise;src.loop=true;
    filter.type='lowpass';filter.frequency.value=frequency;
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(level,at+rise);
    amp.gain.exponentialRampToValueAtTime(.0001,at+dur);
    src.connect(filter);filter.connect(amp);src.start(at);src.stop(at+dur+.02);
  }
  const bell=(m,at,duration=1.6,v=.14,bus=dry)=>{
    note(m,at,duration,v,'sine',bus);note(m+12,at,duration*.46,v*.31,'triangle',bus);
    note(m+19,at,duration*.27,v*.12,'sine',bus);
  };
  function schedule(){
    if(ctx.state!=='running'||muted||document.hidden)return;
    when=Math.max(when,ctx.currentTime+.01);
    const fight=mode==='battle'||mode==='boss';
    const beat=fight?(mode==='boss'?.207:.247):mode==='hangar'?.49:.395;
    while(when<ctx.currentTime+.28){
      const bar=Math.floor(pos/8)%8,k=pos%8, chord=sea[bar],a=when;
      if(k===0){
        note(chord[0],a,beat*11,.22,'sine',dry,.12);
        chord.slice(1,4).forEach((n,i)=>note(n,a+i*.032,beat*11,.05,'triangle',dry,beat*1.8));
        if(!fight&&bar%2===0)rush(a,5.9,.165,780,2.4,music);
      }
      if(fight){
        const bass=chord[0]+[0,12,0,7,0,0,12,7][k];
        note(bass,a,beat*1.55,.17,'triangle');
        if(k%2===0 || k===7)note(48,a,.28,.34,'sine',music,.004,.24);
        if(k===2||k===6)rush(a,.24,.22,2300,.006,music);
        rush(a,.065,.035,7200,.004,music);
        note(chord[[1,2,3,2,4,3,2,3][k]]+12,a,beat*1.7,.06,'triangle');
      } else if(mode!=='hangar'||k%2===0) {
        bell(chord[[1,2,3,4,2,3,4,3][k]],a,1.9,k%2?.035:.07);
      }
      const n=tune[bar][k];
      if(n && mode!=='hangar')bell(n+(mode==='end'?12:0),a+.035,fight?.8:2.45,.14);
      pos++;when+=beat;
    }
  }
  function sound(id){
    if(!ctx||muted)return;
    const a=ctx.currentTime+.01;
    if(typeof id==='number'){bell([62,65,69,72][id],a,1.5,.28,fx);return;}
    if(id==='move')note(80,a,.095,.052,'sine',fx);
    if(id==='ok'){bell(74,a,.42,.12,fx);bell(81,a+.068,.5,.085,fx);}
    if(id==='cancel')note(58,a,.18,.09,'triangle',fx,.01,.76);
    if(id==='hit'||id==='heavy'||id==='break'){
      rush(a,.46,.56,1700);note(53,a,.5,.52,'sine',fx,.004,.14);
      note(64,a,.21,.18,'triangle',fx,.004,.19);
      if(id==='heavy')rush(a+.1,1.3,.54,530,.12);
      if(id==='break')[78,81,86,93].forEach((m,i)=>bell(m,a+i*.04,.87,.18,fx));
    }
    if(id==='win'||id==='item'||id==='heal'){
      const seq=id==='win'?[62,69,72,74,77,81]:[69,74,81];
      seq.forEach((m,i)=>bell(m,a+i*(id==='win'?.145:.08),1.7,.15,fx));
    }
    if(id==='step')rush(a,.099,.055,540);
    if(id==='tide'){rush(a,2,.63,920,.57);note(38,a,2,.31,'sine',fx,.25,.48);}
  }
  const set=(v,off)=>{loud=v;muted=off;if(out)out.gain.setTargetAtTime(off?0:v,ctx.currentTime,.04);};
  function track(m){if(mode===m)return;mode=m;pos=0;if(ctx)when=ctx.currentTime+.16;}
  document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{});});
  return {init,set,sound,track};
})();
