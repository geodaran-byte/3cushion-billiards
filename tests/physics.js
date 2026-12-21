// Independent physical invariants for the V0.6 engine.
const fs=require('fs'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),engine=html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
new Function('assert',engine+`
function approx(a,b,t,msg){assert(Math.abs(a-b)<=t,msg||a+' vs '+b)}
function ball(x,y,vx=0,vy=0,qx=0,qy=0,z=0){return {x,y,vx,vy,qx,qy,z}}
let rng=934721;function rand(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296}
const sign=()=>rand()*2-1;
function energy(s){return s.bs.reduce((v,b)=>v+kinetic(b),0)}
// Analytic v_roll=(5v+2q)/7; the transition does not lose time or teleport.
{
 const b=ball(0,0,2800,0,0,0),t=2800/(3.5*SLIDE),m=motion(b,t,{});
 approx(m.vx,2000,1e-8);approx(m.qx,m.vx,1e-8);
 approx(m.dx,(2800+2000)*t/2,1e-8,'sliding distance');
 const roll=ball(0,0,1000,0,1000,0),r=motion(roll,.05,{});
 assert(r.vx<1000&&r.vx>0);approx(r.qx,r.vx,1e-9);assert(r.dx<50&&r.dx>49);
}
// Head-on equal masses: restitution and opposite impulses, including spin.
{
 let a=ball(0,0,1000),b=ball(DIAM,0);collideBalls(a,b,1,0);
 approx(a.vx+b.vx,1000,1e-9);approx(b.vx-a.vx,.965*1000,1e-9);
}
let maxMomentum=0,maxPairGain=0,maxRailGain=0,maxRailSpeedGain=0;
for(let i=0;i<2000;i++){
 let phi=TAU*rand(),nx=Math.cos(phi),ny=Math.sin(phi),tx=-ny,ty=nx;
 let a=ball(0,0,sign()*8000,sign()*8000,sign()*12000,sign()*12000,sign()*16000),b=ball(DIAM*nx,DIAM*ny,sign()*8000,sign()*8000,sign()*12000,sign()*12000,sign()*16000);
 if((b.vx-a.vx)*nx+(b.vy-a.vy)*ny>0)[a,b]=[b,a];
 let px=a.vx+b.vx,py=a.vy+b.vy,en=kinetic(a)+kinetic(b);collideBalls(a,b,nx,ny);
 maxMomentum=Math.max(maxMomentum,Math.hypot(px-a.vx-b.vx,py-a.vy-b.vy));maxPairGain=Math.max(maxPairGain,kinetic(a)+kinetic(b)-en);
 const vn=-1-rand()*8500,vt=sign()*8500,c=ball(0,0,vn*nx+vt*tx,vn*ny+vt*ty,sign()*12000,sign()*12000,sign()*16000);
 let before=Math.hypot(c.vx,c.vy),energyBefore=kinetic(c);cushion(c,nx,ny);maxRailGain=Math.max(maxRailGain,kinetic(c)-energyBefore);maxRailSpeedGain=Math.max(maxRailSpeedGain,Math.hypot(c.vx,c.vy)-before);const e=clamp(.895-Math.max(0,-vn-1200)*.000019,.75,.895)*clamp(-vn/25,0,1);approx(c.vx*nx+c.vy*ny,-e*vn,1e-7,'normal restitution');assert(c.vx*nx+c.vy*ny>=-1e-7)
}
assert(maxMomentum<1e-7);assert(maxPairGain<1e-5);assert(maxRailGain<1e-5);assert(maxRailSpeedGain<1e-7);
console.log('IMPACT INVARIANTS',{cases:2000,maxMomentum,maxPairGain,maxRailGain,maxRailSpeedGain});
// First rail at an analytic intersection, then opposite side spin produces
// consistently different rebound angles, without a translational speed burst.
{
 let directions=[];
 for(let sx of [-.7,-.35,0,.35,.7]){
  let s=makeShot([{x:500,y:700},{x:2500,y:1300},{x:2300,y:400}],0,-Math.PI/3,65,sx,.1);s.railHits=[];
  while(!s.done&&!s.railHits.length)physics(s);let h=s.railHits[0],b=s.bs[0];assert(h&&h.k===2);approx(h.x,500+(700-R)/Math.sqrt(3),.002);assert(h.after<=h.before+1e-7);directions.push(Math.atan2(b.vy,b.vx)*180/Math.PI)
 }
 assert(directions.every((a,i)=>!i||a<directions[i-1]));assert(directions[0]-directions[4]>15);console.log('SIDE SPIN ANGLES',directions)
}
// High-power, dense corner/rail and near kiss cases, including many different
// starting arrangements. Never outside cushions, deep overlap, or energy gain.
let worstOverlap=0,largestGain=0,largestFirstObjectGain=0,fallbacks=0,closed=0;
for(let i=0;i<240;i++){
 let layout,angle;
 if(i<150){layout=fresh();angle=i*2.399963}
 else if(i<180){layout=[ball(R+20, R+20),ball(R+DIAM+20.5,R+20),ball(R+20,R+DIAM+20.5)];angle=TAU*rand()}
 else if(i<210){layout=[ball(500,R+1),ball(560+DIAM,R+1),ball(560+DIAM,R+DIAM+1.2)];angle=sign()*.18}
 else{layout=[ball(W/2,H/2),ball(W/2+DIAM+.05,H/2),ball(W/2+2*(DIAM+.05),H/2)];angle=sign()*.035}
 let s=makeShot(layout,0,angle,100,.78*sign(),.65*sign());s.railHits=[];s.contactHits=[];let prev=energy(s),steps=0;
 while(!s.done&&steps++<19000){
  physics(s);let e=energy(s);largestGain=Math.max(largestGain,e-prev);prev=e;
  assert(s.bs.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.x>=R-1e-7&&b.y>=R-1e-7&&b.x<=W-R+1e-7&&b.y<=H-R+1e-7));
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)worstOverlap=Math.max(worstOverlap,DIAM-Math.hypot(s.bs[i].x-s.bs[j].x,s.bs[i].y-s.bs[j].y))
 }
 assert(s.done&&s.t<38);closed++;fallbacks+=s.contactFallbacks||0;
 if(s.contactHits[0])largestFirstObjectGain=Math.max(largestFirstObjectGain,s.contactHits[0].after-s.contactHits[0].before);
 assert(s.railHits.every((h,i)=>h.after<=h.before+1e-6&&(!i||h.t>=s.railHits[i-1].t)));
}
assert(largestGain<.001);assert(worstOverlap<.03);assert.equal(fallbacks,0);
console.log('DENSE/CORNER STRESS',{closed,worstOverlap,largestGain,largestFirstObjectGain,fallbacks});
// First collision and post-contact draw/follow are driven by spin transfer.
let displacements=[];
for(let sy of [-.7,0,.7]){
 let s=makeShot([{x:500,y:700},{x:1100,y:700},{x:2400,y:1100}],0,0,45,0,sy);s.contactHits=[];
 while(!s.done&&!s.contactHits.length)physics(s);let x0=s.bs[0].x,hit=s.contactHits[0];assert(hit&&hit.after<=hit.before+1e-6);
 for(let i=0;i<Math.round(.8/DT);i++)physics(s);displacements.push(s.bs[0].x-x0)
}
assert(displacements[0]<-100&&displacements[2]>100&&displacements[0]<displacements[1]&&displacements[1]<displacements[2]);console.log('FOLLOW/DRAW mm',displacements);

// Aiming power supplies a fixed total stroke energy, not extra free energy
// when adding extreme spin. Centre hit keeps twice the original V0.2 speed.
{
 for(let p of [5,24,65,100])for(let r of [0,.2,.4,.6,.78])for(let phi of [0,.7,1.5,2.8]){
  let b=makeShot(fresh(),0,.42,p,r*Math.cos(phi),r*Math.sin(phi)).bs[0];
  approx(kinetic(b),(84*p)**2,1e-6,'stroke energy');
  approx(Math.hypot(b.vx,b.vy),84*p/Math.sqrt(1+2.5*r*r),1e-8);
 }
 assert(makeShot(fresh(),0,0,100,0,.6).bs[0].vx<8400);
 console.log('STROKE ENERGY: constant at each power, centre 8400mm/s');
}
// Exact sliding-to-rolling and spin decay should give the same result across
// subdivision, including the moment the ball stops.
{
 for(let b of [ball(0,0,4000,700,-1500,3800,6000),ball(0,0,1000,500,1000,500,-1200),ball(0,0,15,0,15,0,30)]){
  let whole=motion(b,1.25,{}),part={...b};
  for(let i=0;i<100;i++)applyMotion(part,motion(part,.0125,{}),.0125,false);
  approx(part.x,whole.dx,1e-7);approx(part.y,whole.dy,1e-7);
  for(let k of ['vx','vy','qx','qy','z'])approx(part[k],whole[k],1e-7)
 }
}
// Construct a collision where the chord misses by less than 1 micron, but
// the accelerated trajectory intersects. Also detect a rail hit before a
// backspin reversal even though the end point is safely inside the table.
{
 let a=ball(500,500,5000,0,5000,4000),m=motion(a,DT,{}),mid=motion(a,DT/2,{}),v=Math.hypot(mid.vx,mid.vy);
 let b=ball(a.x+mid.dx+(DIAM-.00025)*mid.vy/v,a.y+mid.dy-(DIAM-.00025)*mid.vx/v),n=motion(b,DT,{});
 const x=b.x-a.x,y=b.y-a.y,dx=-m.dx,dy=-m.dy,f=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy),0,1);
 assert(Math.hypot(x+f*dx,y+f*dy)>DIAM,'old chord misses true grazing collision');
 const hit={};assert(firstImpact([a,b,ball(2200,1000)],[m,n,motion(ball(2200,1000),DT,{})],hit,DT));assert.equal(hit.type,2);
 const t=hit.f*DT,pos=motion(a,t,{});approx(Math.hypot(a.x+pos.dx-b.x,a.y+pos.dy-b.y),DIAM,1e-7);
 let c=ball(R+.0001,400,-1,0,1000,0),cm=motion(c,DT,{});assert(c.x+cm.dx>R);
 const rt=railTime(c,cm,0,R,DT,{});assert(rt>0&&rt<1/1750);approx(c.x+motion(c,rt,{}).dx,R,1e-8);
 console.log('CURVED CONTACT: captured grazing contact and rail reversal');
}
// End-to-end integration consistency for varied shots at 480 and 960 Hz.
{
 let avg=0,worst=0,maxTime=0,maxThickness=0;
 for(let i=0;i<36;i++){
  let a=i*2.399963,p=35+(i%5)*15,sx=.6*Math.sin(i),sy=.45*Math.cos(i),layout=[ball(710,1030),ball(1300,400),ball(2300,730)];
  function run(dt){let s=makeShot(layout,0,a,p,sx,sy);s.railHits=[];s.contactHits=[];while(!s.done)physics(s,dt);return s}
  const l=run(1/480),h=run(1/960),d=Math.max(...l.bs.map((b,j)=>Math.hypot(b.x-h.bs[j].x,b.y-h.bs[j].y)));
  avg+=d/36;worst=Math.max(worst,d);assert.equal(l.point,h.point);
  const events=s=>[...s.railHits.map(r=>({...r,kind:'r'+r.k})),...s.contactHits.map(r=>({...r,kind:'b'+r.obj}))].sort((a,b)=>a.t-b.t),ca=events(l),cb=events(h);
  assert.deepEqual(ca.map(x=>x.kind),cb.map(x=>x.kind));
  for(let j=0;j<ca.length;j++){maxTime=Math.max(maxTime,Math.abs(ca[j].t-cb[j].t));if(ca[j].thickness!=null)maxThickness=Math.max(maxThickness,Math.abs(ca[j].thickness-cb[j].thickness))}
 }
 assert(worst<.005);assert(maxTime<1e-6);assert(maxThickness<1e-6);
 console.log('480/960 Hz CONSISTENCY',{shots:36,meanFinalPositionDeltaMm:avg,maxFinalPositionDeltaMm:worst,maxImpactTimeDeltaSeconds:maxTime,maxThicknessDelta:maxThickness});
}

// V0.7.3 terminal roll: match high-speed law, continuous retarding force,
// finite natural rest, no invented directional drift or energy input.
{
 const rolling=v=>ball(0,0,v,0,v,0);
 const oldStop=v=>Math.log1p(ROLL_SPEED*v/ROLL)/ROLL_SPEED;
 const oldDistance=v=>(v-ROLL*oldStop(v))/ROLL_SPEED;
 const stopTime=v=>{let lo=0,hi=20;for(let i=0;i<48;i++){let t=(lo+hi)/2;if(motion(rolling(v),t,{}).vx>1e-8)lo=t;else hi=t}return hi};
 const lowA=ROLL_TAIL+ROLL_TAIL_SPEED*ROLL_TRANSITION;
 approx(lowA,ROLL+ROLL_SPEED*ROLL_TRANSITION,1e-9,'continuous rolling acceleration');
 const speed=1000,t=.3,prior=decaySpeed(speed,ROLL,ROLL_SPEED,t),m=motion(rolling(speed),t,{});
 approx(m.vx,prior,1e-8,'high-speed rolling unchanged');
 approx(m.dx,(speed-prior-ROLL*t)/ROLL_SPEED,1e-8,'high-speed distance unchanged');
 let summary=[];
 for(let v of [10,30,50,100,150,180,200,500]){
  let end=motion(rolling(v),20,{}),t=stopTime(v);
  assert(end.dx>oldDistance(v));assert.equal(end.vx,0);assert.equal(end.qx,0);assert(t>oldStop(v)&&t<8);
  let dir=.87,b=ball(500,700,v*Math.cos(dir),v*Math.sin(dir),v*Math.cos(dir),v*Math.sin(dir)),before=kinetic(b),elapsed=0;
  while(Math.hypot(b.vx,b.vy)>1e-8&&elapsed<20){applyMotion(b,motion(b,DT,{}),DT,false);assert(kinetic(b)<=before+1e-8);before=kinetic(b);elapsed+=DT}
  approx(Math.hypot(b.x-500,b.y-700),end.dx,1e-7);
  approx((b.x-500)*Math.sin(dir)-(b.y-700)*Math.cos(dir),0,1e-7);
  summary.push({speed:v,oldMm:Math.round(oldDistance(v)*10)/10,newMm:Math.round(end.dx*10)/10,oldSeconds:+oldStop(v).toFixed(2),newSeconds:+t.toFixed(2)});
 }
 assert(summary.find(x=>x.speed===100).newMm>75&&summary.find(x=>x.speed===100).newMm<90);
 // Crossing the threshold within one long time step equals subdivided motion.
 const cross=rolling(190),whole=motion(cross,3.1,{}),part={...cross};
 for(let i=0;i<310;i++)applyMotion(part,motion(part,.01,{}),.01,false);
 approx(whole.dx,part.x,1e-7);approx(whole.vx,part.vx,1e-7);
 // A slow cue may now actually reach an object in the final few centimeters.
 // It must be observed by the collision solver, not just by the renderer.
 const s=makeShot([ball(400,700),ball(400+DIAM+65,700),ball(2400,1000)],0,0,0);
 s.bs[0].vx=s.bs[0].qx=100;s.contactHits=[];
 while(!s.done)physics(s);
 assert.equal(s.contactHits.length,1);assert.equal(s.contactHits[0].obj,1);assert.equal(s.rails,0);assert(s.t<8);
 assert(s.bs.every(b=>b.vx===0&&b.vy===0&&b.qx===0&&b.qy===0));
 console.log('TERMINAL ROLL: continuous controlled tail, finite stop, physical late contact',summary);
}

`)(assert);

// V0.7.8: cloth side-spin drag and bounded elastic cushion recovery.
// Reverse and running spin are defined relative to the cushion tangent.
new Function('assert',engine+`
{
 const make=(z,vx=600,vy=-1200)=>({x:500,y:R,vx,vy,qx:vx,qy:vy,z});
 const z=600,b=make(z),m=motion({...b,vx:700,vy:0,qx:700,qy:0},2,{});
 const old=decaySpeed(z,195,SPIN_SPEED,2);
 assert(m.z>0&&m.z<old*.2);
 assert.equal(motion(b,3,{}).z,0);
 assert.equal(motion({...b,z:-z},3,{}).z,0);
 assert(Math.abs(motion({...b,z:-z},2,{}).z+m.z)<1e-9);
 // A weak check spin can be neutralised/reversed by friction at a cushion,
 // but strong check spin must survive when the available impulse is limited.
 const weak=make(600),strong=make(2400),straight=make(0),mirror=make(-600,-600,-1200);
 const energy=kinetic(weak);cushion(weak,0,1);cushion(strong,0,1);cushion(straight,0,1);cushion(mirror,0,1);
 assert(weak.z<0&&weak.vx>0&&weak.vx<600&&kinetic(weak)<=energy);
 assert(strong.z>0&&strong.z<2400&&strong.vx>0&&strong.vx<600);
 assert(straight.z<0);assert(Math.abs(weak.z+mirror.z)<1e-8&&Math.abs(weak.vx+mirror.vx)<1e-8);
 // A nearly depleted check-spin at the final cushion does not get forcibly
 // carried through, and any new spin comes from the contact impulse.
 const late=make(100,180,-420);const initial=kinetic(late);cushion(late,0,1);assert(late.z<0&&kinetic(late)<=initial);
 console.log('REVERSE SPIN RELEASE',{oldAfter2s:old,newAfter2s:m.z,weakReversed:weak.z,strongResidual:strong.z,lateReversed:late.z});
}
`)(assert);

// Multi-cushion check spin should diminish and may actually become running
// spin late in a shot, without assuming every check-spin shot must reverse.
new Function('assert',engine+`
{
 const original=cushion;
 function route(deg,p,sx){
  let s=makeShot([{x:800,y:760},{x:2750,y:1300},{x:2750,y:140}],0,deg*Math.PI/180,p,sx,.15),hits=[];
  cushion=function(b,nx,ny){
   const z=b.z,vt=-ny*b.vx+nx*b.vy,k=nx===1?0:nx===-1?1:ny===1?2:3;
   const f=original(b,nx,ny);
   if(b===s.bs[0]&&f>1)hits.push({k,z,out:b.z,vt,t:s.t});
   return f
  };
  try{while(!s.done)physics(s)}finally{cushion=original}
  return hits
 }
 const h=route(-65,55,-.35),later=h[2],g=route(-50,65,-.15),last=g[4];
 assert(later&&later.z*later.vt<0&&later.out*later.vt>0);
 assert(last&&last.z*last.vt<0&&last.out*last.vt>0);
 const strong=route(-60,65,-.65);assert(strong[0].z*strong[0].vt<0&&strong[0].out*strong[0].z>0);
 console.log('MULTI-CUSHION RELEASE',{third:later,fifth:last,strongFirst:strong[0]});
 for(const seed of [12345,67890,13579,24680,97531]){
  const ai=makeSearch(fresh(),1,'normal',seed);while(!ai.next()){}const q=ai.result,s=makeShot(fresh(),1,q.a,q.p,q.x,q.y);while(!s.done)physics(s);assert(s.point,'AI score using new cushion and spin model');
 }
 console.log('AI: five seeded normal-level opening searches scored with the new shared engine');
}
`)(assert);

// V0.7.9: fixed 11-point match, precise 300-mm table zone and actual
// cue-only passage, with conventional carom eligibility unchanged.
new Function('assert',engine+`
{
 assert.equal(MATCH_GOAL,11);assert.equal(PLUS_RADIUS*2,300);
 const bs=fresh();let z=newPlusZone(bs);
 for(let i=0;i<100;i++){
  assert(z.x>=PLUS_RADIUS&&z.x<=W-PLUS_RADIUS&&z.y>=PLUS_RADIUS&&z.y<=H-PLUS_RADIUS);
  assert(bs.every(b=>Math.hypot(b.x-z.x,b.y-z.y)>PLUS_RADIUS+R));
  const next=newPlusZone(bs,z);assert(Math.hypot(next.x-z.x,next.y-z.y)>PLUS_RADIUS);z=next
 }
 z={x:500,y:500};
 assert.equal(zoneEntryFraction(200,500,600,0,z),.25);
 assert.equal(zoneEntryFraction(200,650,600,0,z),.5);
 assert.equal(zoneEntryFraction(200,650.01,600,0,z),null);
 assert.equal(zoneEntryFraction(200,660,600,0,z),null,'edge of ball must NOT qualify');
 assert.equal(zoneEntryFraction(500,500,0,0,z),null);
 assert.equal(zoneEntryFraction(500,500,20,0,z),0,'a ball starting inside must actually move');
 const trial=makeShot([{x:200,y:500},{x:200,y:500},{x:2600,y:1200}],0,0,20,0,0,z);
 const m={dx:600,dy:0,vx:300,vy:0,qx:300,qy:0,z:0};
 commitShotMotion(trial,1,m,1,false);assert(!trial.zoneHit,'object ball cannot qualify');
 commitShotMotion(trial,0,m,1,false);assert(trial.zoneHit);assert.equal(trial.zoneHitAt,.25);
 assert.equal(shotPoints(trial),0,'zone alone cannot score');
 trial.t=2;trial.bs[0].x=200;commitShotMotion(trial,0,m,1,false);assert.equal(trial.zoneHitAt,.25,'one zone bonus per shot');
 for(let railFirst of [false,true])for(let zoneHit of [false,true]){
  assert.equal(shotPoints({point:false,railFirst,zoneHit}),0);
  assert.equal(shotPoints({point:true,railFirst,zoneHit}),1+Number(railFirst)+Number(zoneHit))
 }
 const locked=makeShot(fresh(),0,0,20,0,0,z);locked.mask=6;locked.point=true;locked.bs[0].x=200;locked.bs[0].y=500;commitShotMotion(locked,0,m,1,false);
 assert(!locked.zoneHit,'after the scoring contact no late zone bonus');
 const q={a:2.920161676884541,p:99.80983807146549,x:0.3927318060770631,y:0.0617812923155725};
 function full(zone){
  let s=makeShot(fresh(),1,q.a,q.p,q.x,q.y,zone);s.railHits=[];s.contactHits=[];
  while(!s.done)physics(s);return s
 }
 const withZone=full({x:1420,y:710}),without=full(null),outside=full({x:250,y:140});
 assert(withZone.point&&withZone.railFirst&&withZone.zoneHit&&withZone.railHits[0].mask===0);
 assert.equal(shotPoints(withZone),3);assert.equal(shotPoints(without),2);assert.equal(shotPoints(outside),2);
 assert.deepEqual(withZone.bs,without.bs,'zone must not affect physical movement');assert.deepEqual(withZone.railHits,without.railHits);
 assert.deepEqual(withZone.contactHits,without.contactHits);
 const ai=makeSearch(fresh(),1,'normal',12345,{x:1420,y:710},11);while(!ai.next()){}
 const cand=ai.result,play=makeShot(fresh(),1,cand.a,cand.p,cand.x,cand.y,{x:1420,y:710});while(!play.done)physics(play);
 assert.equal(shotPoints(play),3,'AI finds actual 3-point shot with same rules');
 console.log('PLUS ZONE + RULES OK: 100 new zones, exact centre sweep, tangent and near miss, object-only, failed shot, duplicate pass, post-score freeze, rail-first 2/3 and AI 3-point shot');
}
`)(assert);
