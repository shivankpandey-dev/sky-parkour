// Procedural level generator: same level number = same level, difficulty rises each level.
export const MAX_LEVEL=10;
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PAL=[0x2196f3,0xffc107,0xf44336,0x43a047,0xab47bc,0xff7043];

export function buildLevel(n){
  const r=rng(n*7919+13), d=Math.min(1,(n-1)/(MAX_LEVEL-1));
  const L={platforms:[],spinners:[],coins:[],checkpoints:[],finish:null};
  const add=(x,top,z,w,dd,extra={})=>{
    const p={x,y:top-.5,z,w,h:1,d:dd,color:PAL[L.platforms.length%PAL.length],...extra};
    L.platforms.push(p);return p;
  };
  let x=0,y=0,z=0,pd=8;
  add(0,0,0,8,8);
  const count=12+n*3;
  for(let i=1;i<=count;i++){
    const last=i===count, cp=!last&&i%6===0, big=last||cp;
    let w=big?8:Math.max(2.6,5.5-d*2.8-r()), dd=big?8:Math.max(2.6,5.5-d*2.8-r());
    const spin=!big&&i>2&&r()<.12+d*.25;
    if(spin)w=dd=6.5;
    const mov=!big&&!spin&&r()<.15+d*.3;
    if(mov)w=Math.max(w,3.4);
    const gap=1.6+d*2.2+r()*1.2;
    const dy=big?0:[0,0,.8,-1,.6][Math.floor(r()*5)];
    const px=x,py=y,pz=z;
    z=z-(pd/2+gap+dd/2);
    x=Math.max(-14,Math.min(14,x+(r()-.5)*(3+d*6)));
    y+=dy;pd=dd;
    const p=add(x,y,z,w,dd);
    if(mov)p.mv={ax:3,sp:.7+d*.5,ph:r()*6};
    if(spin){
      const low=r()<.5;
      L.spinners.push({x,z,y0:y+(low?.1:1.0),y1:y+(low?.7:1.6),len:6.2,sp:(1.2+d*1.2)*(r()<.5?-1:1)});
    }
    L.coins.push({x,y:y+1.2,z});
    L.coins.push({x:(x+px)/2,y:Math.max(y,py)+2.2,z:(z+pz)/2});
    if(cp)L.checkpoints.push({x,y,z});
    if(last)L.finish={x,y,z};
  }
  L.par=count*2.2;
  return L;
}
