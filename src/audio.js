// Procedural sound effects (no audio files needed)
let ctx;
const T=(f,d,type='square',v=.08,f2=f,delay=0)=>{
  if(!Sound.on)return;
  try{
    ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended')ctx.resume();
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d);
  }catch(e){}
};
export const Sound={
  on:true,
  jump:()=>T(300,.18,'square',.06,650),
  coin:()=>{T(880,.08,'triangle',.1);T(1320,.14,'triangle',.1,1320,.07)},
  die:()=>T(300,.5,'sawtooth',.1,60),
  land:()=>T(120,.08,'sine',.14,60),
  slide:()=>T(500,.3,'sawtooth',.03,150),
  click:()=>T(600,.05,'square',.04),
  checkpoint:()=>[660,880].forEach((f,i)=>T(f,.2,'triangle',.1,f,i*.1)),
  win:()=>[523,659,784,1047].forEach((f,i)=>T(f,.25,'triangle',.1,f,i*.12)),
};
