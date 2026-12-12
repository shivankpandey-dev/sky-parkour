import * as THREE from 'three';
import {buildLevel,MAX_LEVEL} from './levels.js';
import {Sound} from './audio.js';

const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;

// ---------- Save data ----------
const S={unlocked:1,best:{},coins:0,sound:true,sens:1,quality:1};
try{Object.assign(S,JSON.parse(localStorage.getItem('skyparkour')||'{}'))}catch(e){}
const persist=()=>{try{localStorage.setItem('skyparkour',JSON.stringify(S))}catch(e){}};
Sound.on=S.sound;

// ---------- Renderer / scene ----------
const cv=$('#c');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8fd3ff);
scene.fog=new THREE.Fog(0x8fd3ff,70,220);
const cam=new THREE.PerspectiveCamera(60,1,.1,400);
scene.add(new THREE.HemisphereLight(0xffffff,0x6699cc,1.1));
const sun=new THREE.DirectionalLight(0xffffff,1.5);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:120});
scene.add(sun,sun.target);
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,[1,1.5,2][S.quality]));
  renderer.setSize(innerWidth,innerHeight,false);
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();

const BOX=new THREE.BoxGeometry(1,1,1),mats={};
const mat=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
const box=(w,h,d,c)=>{const m=new THREE.Mesh(BOX,mat(c));m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m};

// ---------- Hero ----------
function makeHero(){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);
  const part=(w,h,d,c,x,y,z,par=b)=>{const m=box(w,h,d,c);m.position.set(x,y,z);par.add(m);return m};
  part(.7,.7,.4,0xe53935,0,1.15,0);part(.46,.46,.46,0xffcc99,0,1.75,0);part(.5,.2,.5,0x4e342e,0,1.98,0);
  const limb=(x,y,h,c)=>{const p=new THREE.Group();p.position.set(x,y,0);b.add(p);part(.22,h,.22,c,0,-h/2,0,p);return p};
  g.u={b,aL:limb(-.47,1.45,.65,0xe53935),aR:limb(.47,1.45,.65,0xe53935),lL:limb(-.18,.8,.8,0x263238),lR:limb(.18,.8,.8,0x263238)};
  return g;
}
const hero=makeHero();scene.add(hero);

// ---------- Level state ----------
let LG=null,plats=[],movers=[],spins=[],coinL=[],cps=[],fin=null,lvl=null,Lv=1;
function load(n){
  if(LG)scene.remove(LG);
  LG=new THREE.Group();scene.add(LG);Lv=n;lvl=buildLevel(n);
  plats=lvl.platforms;movers=[];spins=[];coinL=[];cps=[];
  for(const o of plats){
    o.mesh=box(o.w,o.h,o.d,o.color);o.mesh.position.set(o.x,o.y,o.z);o.dx=0;LG.add(o.mesh);
    if(o.mv){o.bx=o.x;movers.push(o)}
  }
  for(const s of lvl.spinners){
    const m=box(s.len,s.y1-s.y0,.5,0xff1744);m.position.set(s.x,(s.y0+s.y1)/2,s.z);LG.add(m);
    const post=box(.5,s.y1-s.y0+.4,.5,0x37474f);post.position.set(s.x,(s.y0+s.y1)/2,s.z);LG.add(post);
    spins.push({...s,mesh:m,a:0});
  }
  const cg=new THREE.CylinderGeometry(.38,.38,.1,18),cm=new THREE.MeshLambertMaterial({color:0xffc400,emissive:0x664400});
  for(const c of lvl.coins){
    const g=new THREE.Group(),m=new THREE.Mesh(cg,cm);m.rotation.x=Math.PI/2;g.add(m);
    g.position.set(c.x,c.y,c.z);LG.add(g);coinL.push({...c,g,got:false});
  }
  for(const c of lvl.checkpoints){
    const pole=box(.15,2.6,.15,0xeceff1),flag=box(1,.6,.1,0xff5252);
    pole.position.set(c.x+2.5,c.y+1.3,c.z);flag.position.set(c.x+3,c.y+2.3,c.z);LG.add(pole,flag);
    cps.push({...c,flag});
  }
  fin=lvl.finish;
  for(const sx of[-3,3]){const p=box(.5,5,.5,0x222222);p.position.set(fin.x+sx,fin.y+2.5,fin.z);LG.add(p)}
  for(let i=0;i<6;i++){const t=box(1,.9,.4,i%2?0x111111:0xffffff);t.position.set(fin.x-2.5+i,fin.y+4.6,fin.z);LG.add(t)}
  const beam=box(5.4,.1,5,0x66ffcc);beam.material=new THREE.MeshBasicMaterial({color:0x66ffcc,transparent:true,opacity:.35});beam.position.set(fin.x,fin.y+.1,fin.z);beam.castShadow=false;LG.add(beam);
  // decor: clouds + floating islands
  const zEnd=fin.z-20,cmat=new THREE.MeshLambertMaterial({color:0xffffff});
  for(let i=0;i<45;i++){
    const s=4+Math.random()*7,m=new THREE.Mesh(new THREE.SphereGeometry(s,8,6),cmat);
    m.scale.y=.45;m.position.set((Math.random()-.5)*160,-25+Math.random()*50-(Math.random()<.5?20:0),20-Math.random()*(20-zEnd+60));
    if(Math.abs(m.position.x)<12)m.position.x+=30;LG.add(m);
  }
  for(let i=0;i<14;i++){
    const x=(Math.random()<.5?-1:1)*(28+Math.random()*30),z=20-Math.random()*(20-zEnd),y=-8-Math.random()*10;
    const a=box(10,4,10,0x8d6e63),b=box(10.4,1,10.4,0x66bb6a);a.position.set(x,y,z);b.position.set(x,y+2.4,z);LG.add(a,b);
  }
}

// ---------- Player ----------
const R=.4,H=1.8,SH=.9,SPEED=8,GRAV=28,JUMP=10.5;
const P={pos:new THREE.Vector3(),vel:new THREE.Vector3(),grounded:false,ground:null,jumps:0,coy:0,buf:0,sliding:false,slideT:0,sd:{x:0,z:-1},respawn:{x:0,y:0,z:0},ph:0};
let state='menu',time=0,score=0,gotCoins=0,deaths=0,camYaw=0,camPitch=.35,wantJump=false,wantSlide=false,shake=0;
const keys={},joy={x:0,y:0};

function respawn(){
  P.pos.set(P.respawn.x,P.respawn.y+.05,P.respawn.z);P.vel.set(0,0,0);
  P.sliding=false;P.jumps=0;P.ground=null;P.grounded=false;
}
function startLevel(n){
  load(n);P.respawn={x:0,y:0,z:0};time=0;score=0;gotCoins=0;deaths=0;camYaw=0;camPitch=.35;
  respawn();hero.rotation.y=Math.PI;state='play';
  ui.classList.add('hidden');$('#hud').classList.remove('hidden');
  $('#touch').classList.toggle('hidden',!isTouch);
  toast('Level '+n);
}
let toastT;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),1200)}
function flash(){const f=$('#flash');f.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.remove('on')))}
function die(){if(state!=='play')return;deaths++;Sound.die();flash();shake=.4;respawn()}
function doJump(n){P.vel.y=JUMP;P.jumps=n;P.buf=0;P.coy=0;P.grounded=false;P.ground=null;P.sliding=false;Sound.jump()}

function update(dt){
  for(const o of movers){
    const nx=o.bx+Math.sin(time*o.mv.sp+o.mv.ph)*o.mv.ax;
    o.dx=nx-o.x;o.x=nx;o.mesh.position.x=nx;
  }
  if(P.ground&&P.ground.dx)P.pos.x+=P.ground.dx;

  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
  let iy=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joy.y;
  const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m}
  const sn=Math.sin(camYaw),cs=Math.cos(camYaw);
  const wx=-sn*iy+cs*ix,wz=-cs*iy-sn*ix;

  if(wantSlide&&P.grounded&&!P.sliding){
    P.sliding=true;P.slideT=.75;
    const sp=Math.hypot(P.vel.x,P.vel.z);
    P.sd=sp>.5?{x:P.vel.x/sp,z:P.vel.z/sp}:{x:Math.sin(hero.rotation.y),z:Math.cos(hero.rotation.y)};
    Sound.slide();
  }
  wantSlide=false;
  if(P.sliding){
    P.slideT-=dt;if(P.slideT<=0)P.sliding=false;
    const f=.5+.5*(P.slideT/.75);
    P.vel.x=P.sd.x*SPEED*1.4*f;P.vel.z=P.sd.z*SPEED*1.4*f;
  }else{
    const k=1-Math.exp(-(P.grounded?16:5)*dt);
    P.vel.x+=(wx*SPEED-P.vel.x)*k;P.vel.z+=(wz*SPEED-P.vel.z)*k;
  }

  P.buf-=dt;P.coy-=dt;
  if(wantJump){P.buf=.12;wantJump=false}
  if(!P.grounded&&P.coy<=0&&P.jumps===0)P.jumps=1;
  if(P.buf>0){if(P.grounded||P.coy>0)doJump(1);else if(P.jumps<2)doJump(2)}

  const prevFeet=P.pos.y,h0=P.sliding?SH:H;
  P.vel.y=Math.max(-35,P.vel.y-GRAV*dt);
  const fallV=P.vel.y;
  P.pos.addScaledVector(P.vel,dt);

  // collisions
  const wasGrounded=P.grounded;P.grounded=false;P.ground=null;
  const h=P.sliding?SH:H,prevHead=prevFeet+h0;
  for(const o of plats){
    const hw=o.w/2,hh=o.h/2,hd=o.d/2,top=o.y+hh,bot=o.y-hh;
    const ox=Math.abs(P.pos.x-o.x)-(hw+R),oz=Math.abs(P.pos.z-o.z)-(hd+R);
    if(ox>=0||oz>=0)continue;
    const feet=P.pos.y,head=feet+h;
    if(feet<top&&head>bot){
      if(P.vel.y<=0&&prevFeet>=top-.3){
        P.pos.y=top;P.vel.y=0;P.grounded=true;P.ground=o;P.jumps=0;P.coy=.1;
        if(!wasGrounded&&fallV<-9)Sound.land();
      }else if(P.vel.y>0&&prevHead<=bot+.1){P.pos.y=bot-h;P.vel.y=0}
      else if(-ox<-oz){P.pos.x+=Math.sign(P.pos.x-o.x||1)*-ox;P.vel.x=0}
      else{P.pos.z+=Math.sign(P.pos.z-o.z||1)*-oz;P.vel.z=0}
    }
  }

  // hazards
  for(const s of spins){
    s.a+=s.sp*dt;s.mesh.rotation.y=s.a;
    const dx=P.pos.x-s.x,dz=P.pos.z-s.z,c=Math.cos(s.a),n=Math.sin(s.a);
    const lx=dx*c-dz*n,lz=dx*n+dz*c;
    if(Math.abs(lx)<s.len/2+R*.6&&Math.abs(lz)<.25+R*.6&&P.pos.y<s.y1&&P.pos.y+h>s.y0){die();return}
  }
  if(P.pos.y<Math.min(...plats.map(p=>p.y))-14){die();return}

  // pickups
  for(const c of coinL){
    if(c.got)continue;c.g.rotation.y+=dt*3;
    if(Math.hypot(P.pos.x-c.x,P.pos.y+.9-c.y,P.pos.z-c.z)<1.1){c.got=true;c.g.visible=false;gotCoins++;score+=10;Sound.coin()}
  }
  for(const c of cps){
    if(P.respawn.z!==c.z&&Math.hypot(P.pos.x-c.x,P.pos.z-c.z)<5&&Math.abs(P.pos.y-c.y)<3){
      P.respawn={x:c.x,y:c.y,z:c.z};c.flag.material=mat(0x00e676);Sound.checkpoint();toast('Checkpoint!');
    }
  }
  if(Math.hypot(P.pos.x-fin.x,P.pos.z-fin.z)<3.5&&Math.abs(P.pos.y-fin.y)<3){win();return}

  // hero animation
  const sp=Math.hypot(P.vel.x,P.vel.z),u=hero.u;
  hero.position.copy(P.pos);
  if(sp>.8){const t=Math.atan2(P.vel.x,P.vel.z);let d=t-hero.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));hero.rotation.y+=d*Math.min(1,dt*14)}
  P.ph+=dt*sp*1.6;
  const sw=P.grounded?Math.sin(P.ph)*Math.min(1,sp/SPEED)*.9:0;
  u.lL.rotation.x=sw;u.lR.rotation.x=-sw;
  u.aL.rotation.x=P.grounded?-sw:-2.6;u.aR.rotation.x=P.grounded?sw:-2.6;
  u.b.scale.y=P.sliding?.55:1;u.b.rotation.x=P.sliding?-.5:0;
  hero.scale.y=1;
}

function win(){
  state='win';Sound.win();
  const bonus=Math.max(0,Math.round((lvl.par-time)*5)),total=Math.max(0,score+bonus-deaths*20);
  const prev=S.best[Lv],rec=!prev||time<prev;
  if(rec)S.best[Lv]=+time.toFixed(2);
  S.coins+=gotCoins;if(Lv<MAX_LEVEL)S.unlocked=Math.max(S.unlocked,Lv+1);persist();
  menu(`<h2>Level ${Lv} Complete!</h2>
   <div class="stat"><span>Time</span><span>${time.toFixed(1)}s ${rec?'(New best!)':''}</span></div>
   <div class="stat"><span>Coins</span><span>${gotCoins}/${coinL.length}</span></div>
   <div class="stat"><span>Time bonus</span><span>+${bonus}</span></div>
   <div class="stat"><span>Falls</span><span>-${deaths*20}</span></div>
   <div class="stat"><span>Total score</span><span>${total}</span></div>
   ${Lv<MAX_LEVEL?'<button class="g" data-a="next">Next level</button>':'<p><b>All levels cleared!</b></p>'}
   <button data-a="retry">Play again</button><button class="s" data-a="home">Menu</button>`);
}

// ---------- Menus ----------
const ui=$('#ui');
function menu(h){ui.innerHTML=`<div class="card">${h}</div>`;ui.classList.remove('hidden');$('#hud').classList.add('hidden');$('#touch').classList.add('hidden')}
const homeMenu=()=>{state='menu';load(1);menu(`<h1>Sky Parkour 3D</h1><p>Run, jump and slide to the finish.</p>
  <p>Best coins collected: <b>${S.coins}</b> &middot; Unlocked level: <b>${S.unlocked}</b></p>
  <button class="g" data-a="play">Play (Level ${S.unlocked})</button><button data-a="levels">Select level</button>
  <button class="o" data-a="help">How to play</button><button class="s" data-a="settings">Settings</button>`)};
const levelsMenu=()=>menu(`<h2>Select level</h2><div class="grid">${Array.from({length:MAX_LEVEL},(_,i)=>`<button data-a="lv" data-v="${i+1}" ${i+1>S.unlocked?'disabled':''}>${i+1}</button>`).join('')}</div>
  <p>${Object.keys(S.best).length?'Best times: '+Object.entries(S.best).map(([k,v])=>`L${k} ${v}s`).join(' &middot; '):'No best times yet.'}</p><button class="s" data-a="home">Back</button>`);
const settingsMenu=()=>menu(`<h2>Settings</h2>
  <div class="row">Sound <button data-a="snd">${S.sound?'On':'Off'}</button></div>
  <div class="row">Camera speed <span><button data-a="sens" data-v="-1">-</button> ${S.sens.toFixed(1)} <button data-a="sens" data-v="1">+</button></span></div>
  <div class="row">Graphics <button data-a="qual">${['Low','Medium','High'][S.quality]}</button></div>
  <div class="row">Progress <button class="o" data-a="reset">Reset</button></div>
  <button class="s" data-a="home">Back</button>`);
const helpMenu=()=>menu(`<h2>How to play</h2><p><b>Phone:</b> left stick = move, drag right side = camera, Jump button (tap twice for double jump), Slide button.</p>
  <p><b>PC:</b> WASD move, Space jump (twice = double jump), Shift/C slide, mouse drag camera, P pause, R restart from checkpoint.</p>
  <p>Jump over low red bars, slide under high ones. Touch green flags to save progress. Reach the finish gate!</p><button class="s" data-a="home">Back</button>`);
const pauseMenu=()=>{if(state!=='play')return;state='pause';menu(`<h2>Paused</h2><button class="g" data-a="resume">Resume</button><button data-a="retry">Restart level</button><button class="s" data-a="home">Main menu</button>`)};
function act(a,v){
  if(a==='play')startLevel(S.unlocked);
  else if(a==='levels')levelsMenu();
  else if(a==='lv')startLevel(+v);
  else if(a==='help')helpMenu();
  else if(a==='settings')settingsMenu();
  else if(a==='home')homeMenu();
  else if(a==='snd'){S.sound=Sound.on=!S.sound;persist();settingsMenu()}
  else if(a==='sens'){S.sens=clamp(+(S.sens+.2*v).toFixed(1),.4,2.4);persist();settingsMenu()}
  else if(a==='qual'){S.quality=(S.quality+1)%3;persist();resize();settingsMenu()}
  else if(a==='reset'){S.unlocked=1;S.best={};S.coins=0;persist();settingsMenu()}
  else if(a==='resume'){state='play';ui.classList.add('hidden');$('#hud').classList.remove('hidden');$('#touch').classList.toggle('hidden',!isTouch)}
  else if(a==='retry')startLevel(Lv);
  else if(a==='next')startLevel(Lv+1);
}
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){Sound.click();act(b.dataset.a,b.dataset.v)}});
$('#pauseBtn').addEventListener('click',pauseMenu);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMenu()});

// ---------- Input ----------
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(e.code==='Space'){wantJump=true;e.preventDefault()}
  if(['ShiftLeft','ShiftRight','KeyC','ControlLeft'].includes(e.code))wantSlide=true;
  if(e.code==='KeyP'||e.code==='Escape')state==='pause'?act('resume'):pauseMenu();
  if(e.code==='KeyR'&&state==='play')die();
});
addEventListener('keyup',e=>keys[e.code]=false);
const press=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();fn()});
press('#jumpBtn',()=>wantJump=true);press('#slideBtn',()=>wantSlide=true);
const jz=$('#joy'),knob=$('#knob');let jid=null,jc=null;
function jmove(e){let dx=e.clientX-jc.x,dy=e.clientY-jc.y;const m=Math.hypot(dx,dy),RR=55;if(m>RR){dx*=RR/m;dy*=RR/m}knob.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/RR;joy.y=-dy/RR}
jz.addEventListener('pointerdown',e=>{jid=e.pointerId;jz.setPointerCapture(jid);const r=jz.getBoundingClientRect();jc={x:r.left+r.width/2,y:r.top+r.height/2};jmove(e)});
jz.addEventListener('pointermove',e=>{if(e.pointerId===jid)jmove(e)});
const jend=e=>{if(e.pointerId===jid){jid=null;joy.x=joy.y=0;knob.style.transform=''}};
jz.addEventListener('pointerup',jend);jz.addEventListener('pointercancel',jend);
let cid=null,lx=0,ly=0;
cv.addEventListener('pointerdown',e=>{if(cid===null){cid=e.pointerId;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(cid)}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId!==cid)return;
  camYaw-=(e.clientX-lx)*.006*S.sens;camPitch=clamp(camPitch+(e.clientY-ly)*.004*S.sens,.05,1.25);lx=e.clientX;ly=e.clientY;
});
const cend=e=>{if(e.pointerId===cid)cid=null};
cv.addEventListener('pointerup',cend);cv.addEventListener('pointercancel',cend);

// ---------- Main loop ----------
let last=performance.now();
function frame(t){
  requestAnimationFrame(frame);
  const dt=Math.min(.033,(t-last)/1000);last=t;
  if(state==='play'){
    time+=dt;update(dt);
    $('#score').textContent=score;$('#coins').textContent=gotCoins+'/'+coinL.length;$('#lvl').textContent=Lv;$('#time').textContent=time.toFixed(1);
  }
  if(state==='play'||state==='pause'||state==='win'){
    const tx=P.pos.x,ty=P.pos.y+1.4,tz=P.pos.z,cp=Math.cos(camPitch),dist=7.5;
    const sk=shake>0?(shake-=dt,(Math.random()-.5)*.4*shake):0;
    cam.position.lerp(new THREE.Vector3(tx+Math.sin(camYaw)*cp*dist+sk,ty+Math.sin(camPitch)*dist,tz+Math.cos(camYaw)*cp*dist),1-Math.exp(-10*dt));
    cam.lookAt(tx,ty,tz);
    sun.position.set(tx+20,ty+40,tz+10);sun.target.position.set(tx,ty,tz);
  }else{
    const a=t*.0002;cam.position.set(Math.sin(a)*16,9,-6+Math.cos(a)*16);cam.lookAt(0,1,-12);
    hero.position.set(0,0,0);hero.rotation.y=a*3;
  }
  for(const c of coinL)if(!c.got)c.g.rotation.y+=dt*2;
  renderer.render(scene,cam);
}
homeMenu();
requestAnimationFrame(frame);
