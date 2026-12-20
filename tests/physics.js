// Independent physical invariants for the V0.5 engine.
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
 let before=Math.hypot(c.vx,c.vy),energyBefore=kinetic(c);cushion(c,nx,ny);maxRailGain=Math.max(maxRailGain,kinetic(c)-energyBefore);maxRailSpeedGain=Math.max(maxRailSpeedGain,Math.hypot(c.vx,c.vy)-before);assert(c.vx*nx+c.vy*ny>=-1e-7)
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
`)(assert);
