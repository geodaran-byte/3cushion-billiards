const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8'),scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const elements={};const elem=id=>elements[id]||=( {id,value:{mode:'ai',power:'24',level:'normal',goal:'10',drill:'five50'}[id]||'',textContent:'',checked:['guide','practiceGuide','practiceActual'].includes(id),classList:{toggle(){},add(){},remove(){}},addEventListener(){},setAttribute(){},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:760,height:405}),showModal(){this.open=true},close(){this.open=false}});
const sandbox={console,document:{getElementById:elem,addEventListener(){},documentElement:{}},requestAnimationFrame(){},setTimeout(fn){return 1},clearTimeout(){},window:{},Math,performance,assert};
vm.createContext(sandbox);vm.runInContext(scripts.join('\n'),sandbox);vm.runInContext(`
assert.equal(mode,'ai');draw();assert.equal($('playerLabel').textContent,'나');
for(const id of Object.keys(drills)){
 drillId=id;$('mode').value='practice';reset();assert.equal(mode,'practice');
 assert.equal($('s0').textContent,0);assert.equal($('s1').textContent,0);draw();
 let q=defaultPractice(id);let s=makeShot(q.bs,0,q.a,q.p,q.sx,q.sy);recordStart(s);while(!s.done){let n=s.rails;physics(s);traceSample(s,s.rails!==n)}let o=practiceOutcome(s);console.log(id,JSON.stringify(o),s.railHits.slice(0,3).map(h=>h.k));if(id!=='free')assert(o.ok,id+' must pass reference');
 shoot(angle,+$('power').value,spinX,spinY);while(!shot.done)physics(shot);finish();assert.equal(stats.attempts,1);if(id!=='free')assert.equal(stats.success,1);assert(practiceFinished);draw();humanShoot();assert(!practiceFinished);assert.equal(stats.attempts,1);assert.deepEqual(balls.map(b=>[b.x,b.y]),q.bs.map(b=>[b.x,b.y]));if(drills[id].kind==='position'){let before=aimedContact();assert.equal(before.obj,2);$('thick').onclick();let after=aimedContact();assert.equal(after.obj,2);assert(after.thickness>=before.thickness);$('flip').onclick();let flipped=aimedContact();assert.equal(flipped.obj,2);assert(Math.abs(flipped.thickness-after.thickness)<.001);assert.equal(flipped.side,-after.side);}
}
$('editLayout').onclick();assert(editMode);let b=balls[0];practiceAim({type:'pointerdown'},b.x,b.y);practiceAim({type:'pointermove'},b.x+100,b.y+100);$('editLayout').onclick();assert(!editMode);assert.equal(practiceBase[0].x,810);$('repeat').onclick();assert.equal(balls[0].x,810);
$('mode').value='ai';reset();assert.equal(mode,'ai');assert.equal(turn,0);assert.equal($('playerLabel').textContent,'나');draw();console.log('UI, all reference course shots and repeat, free drag, return to match OK');
`,sandbox)

// Engine regression: same refined engine, compared with its unrefined fixed step.
vm.runInContext("\nfunction accuracy(step){\n let errs=[],max=0,missed=0;for(let p of [35,65,100])for(let f of [.08,.125,.25,.375,.5,.625,.75,.875])for(let ph of [0,.63,1.27,2.3]){\n  let c={x:W/2-350*Math.cos(ph),y:H/2-350*Math.sin(ph)},r={x:W/2+250*Math.cos(ph),y:H/2+250*Math.sin(ph)},a=ph+Math.asin(2*R*(1-f)/600),s=makeShot([c,{x:W-100,y:100},r],0,a,p,0,.4);\n  s.contactHits=[];while(!s.done&&!s.contactHits.length&&s.t<1)step(s);\n  if(!s.contactHits.length||s.contactHits[0].obj!==2){missed++;continue}\n  let err=Math.abs(s.contactHits[0].thickness-f);errs.push(err);max=Math.max(max,err);\n }\n return {n:errs.length,missed,meanPercentPts:100*errs.reduce((x,y)=>x+y,0)/errs.length,maxPercentPts:100*max}\n}\nconst coarse=accuracy(physicsStep),fine=accuracy(physics);console.log('THICKNESS ERROR',coarse,fine);assert(fine.meanPercentPts<coarse.meanPercentPts*.3);assert(fine.missed===0);\nfunction energy(s){return s.bs.reduce((sum,b)=>sum+b.vx*b.vx+b.vy*b.vy+.4*(b.qx*b.qx+b.qy*b.qy+b.z*b.z),0)}\nlet invalid=0,stopped=0,maxGain=0,maxRails=0;\nfor(let i=0;i<100;i++){let s=makeShot(fresh(),0,i*2.399963,100,.7*Math.sin(i),.7*Math.cos(i)),pre=energy(s);while(!s.done){physics(s);let e=energy(s);maxGain=Math.max(maxGain,e-pre);pre=e;if(s.bs.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y)||b.x<R-2||b.x>W-R+2||b.y<R-2||b.y>H-R+2)){invalid++;break}}if(s.done&&s.t<38)stopped++;maxRails=Math.max(maxRails,s.rails)}\nconsole.log('MAX POWER', {invalid,stopped,maxGain,maxRails});assert.equal(invalid,0);assert.equal(stopped,100);assert(maxGain<.001);\nlet result=[];for(let seed of [12345,67890,13579,24680,97531]){let ai=makeSearch(fresh(),1,'normal',seed);while(!ai.next());let q=ai.result,s=makeShot(fresh(),1,q.a,q.p,q.x,q.y);while(!s.done)physics(s);result.push({seed,point:s.point,rails:s.rails,score:q.score})}console.log('AI',result);assert(result.every(x=>x.point));\nfor(let sy of [-.7,0,.7]){let s=makeShot([{x:500,y:700},{x:1100,y:700},{x:2400,y:1100}],0,0,45,0,sy);while(!s.mask&&!s.done)physics(s);let firstX=s.bs[0].x,peak=0;for(let i=0;i<Math.round(.8/DT);i++){physics(s);peak=Math.max(peak,Math.hypot(s.bs[0].vx,s.bs[0].vy))}console.log('FOLLOW/DRAW',{sy,dx:Math.round(s.bs[0].x-firstX),vx:Math.round(s.bs[0].vx),peak:Math.round(peak)})}\n",sandbox);


// Full-path preview, actual-ball parity and mid-shot guide toggling.
vm.runInContext(`
$('mode').value='local';reset();balls=defaultPractice('back1').bs;turn=0;
let q=defaultPractice('back1');angle=q.a;spinX=q.sx;spinY=q.sy;$('power').value=q.p;
let f=simulateForecast(makeShot(balls,turn,angle,+$('power').value,spinX,spinY));
assert(f.point);assert(f.contactHits.length>=2);assert(f.railHits.length>=3);
assert(f.trace.some(p=>p.t>f.contactHits[0].t));assert(f.trace.some(p=>p.t>f.railHits[0].t));
const initial=balls.map(b=>[b.x,b.y]);
prediction=f;predictKey=planKey(turn,angle,+$('power').value,spinX,spinY);
drawMatchForecast();assert.deepEqual(balls.map(b=>[b.x,b.y]),initial);
shoot(angle,+$('power').value,spinX,spinY);assert.equal(shot.forecast,f);
while(!shot.done && (!shot.railHits.length || !shot.contactHits.length))physics(shot);
assert(!shot.done);drawMatchForecast();assert(shot.forecast.trace.some(p=>p.t>shot.t));
$('matchGuideToggle').onclick();assert(!guideEnabled());drawMatchForecast();
$('matchGuideToggle').onclick();assert(guideEnabled());drawMatchForecast();
// Reconstruct a remaining prediction when enabled only after shooting.
shot.forecast=null;schedulePrediction();assert(shot.forecast);assert(shot.forecast.trace[0].t===shot.t);
let remaining=shot.forecast;assert.deepEqual(remaining.railHits.map(h=>h.k),f.railHits.map(h=>h.k));
while(!shot.done)physics(shot);
assert.equal(shot.point,f.point);
for(let i=0;i<3;i++)assert(Math.hypot(shot.bs[i].x-f.bs[i].x,shot.bs[i].y-f.bs[i].y)<.001);
finish();assert(!prediction);
$('mode').value='ai';reset();turn=1;aiPlan={a:0,p:100,x:0,y:.1};q=aimPlan();
assert.equal(q.p,100);assert.equal(q.a,0);f=simulateForecast(makeShot(balls,turn,q.a,q.p,q.x,q.y));
assert.equal(f.cue,1);assert(f.railHits.length>1);
prediction=f;predictKey=planKey(turn,q.a,q.p,q.x,q.y);
aiPlan=null;shoot(q.a,q.p,q.x,q.y);assert.equal(shot.forecast,f);
drawMatchForecast();console.log('Match guide: predicts ball/rail collisions, both cue balls, remaining path, toggle, parity OK.');
`,sandbox);

// Guide rendering limits must stop at the earliest enabled criterion,
// preserve the full simulation, and restart the display horizon at live position.
vm.runInContext(`
{
const sample={cue:0,trace:[
 {x:0,y:0,t:0},{x:1000,y:0,t:1},{x:1000,y:1000,t:2},
 {x:0,y:1000,t:3},{x:0,y:2000,t:4},{x:1000,y:2000,t:5}
],railHits:[{x:1000,y:0,t:1},{x:0,y:1000,t:3}],contactHits:[{x:1000,y:1000,t:2,obj:2},{x:0,y:2000,t:4,obj:1}]};
const original=JSON.stringify(sample),last=p=>p.path[p.path.length-1];
let clip=clippedForecast(sample,null,{rails:1,hits:0,distance:0});
assert.equal(clip.reason,'rail');assert.deepEqual(last(clip),sample.railHits[0]);
clip=clippedForecast(sample,null,{rails:0,hits:1,distance:0});
assert.equal(clip.reason,'hit');assert.equal(clip.endTime,2);
clip=clippedForecast(sample,null,{rails:2,hits:1,distance:0});
assert.equal(clip.reason,'hit');
clip=clippedForecast(sample,null,{rails:2,hits:2,distance:1500});
assert.equal(clip.reason,'distance');assert.equal(clip.travel,1500);assert.equal(last(clip).x,1000);assert.equal(last(clip).y,500);assert.equal(clip.endTime,1.5);
clip=clippedForecast(sample,null,{rails:0,hits:0,distance:0});
assert.equal(clip.reason,'stop');assert.equal(clip.endTime,5);assert.equal(clip.travel,5000);
const live={t:1.5,cue:0,bs:[{x:1000,y:500}]};
clip=clippedForecast(sample,live,{rails:1,hits:0,distance:0});
assert.equal(clip.reason,'rail');assert.equal(clip.endTime,3);assert.equal(clip.travel,1500);
clip=clippedForecast(sample,live,{rails:0,hits:0,distance:750});
assert.equal(clip.reason,'distance');assert.equal(last(clip).x,750);assert.equal(last(clip).y,1000);assert.equal(clip.travel,750);
assert.equal(JSON.stringify(sample),original);
const qp=defaultPractice('back1'),real=simulateForecast(makeShot(qp.bs,0,qp.a,qp.p,qp.sx,qp.sy));
clip=clippedForecast(real,null,{rails:1,hits:0,distance:0});
assert.equal(clip.reason,'rail');assert.equal(clip.endTime,real.railHits[0].t);
clip=clippedForecast(real,null,{rails:0,hits:2,distance:0});
assert.equal(clip.reason,'hit');assert.equal(clip.endTime,real.contactHits[1].t);
clip=clippedForecast(real,null,{rails:0,hits:0,distance:1000});
assert.equal(clip.reason,'distance');assert(Math.abs(clip.travel-1000)<.001);
assert(real.point);assert.deepEqual(guideLimits(),{rails:3,hits:2,distance:6000});
$('guideRails').value='4';$('guideHits').value='0';$('guideDistance').value='3000';
assert.deepEqual(guideLimits(),{rails:4,hits:0,distance:3000});
$('guideRails').value='invalid';assert.equal(guideLimits().rails,3);
console.log('Guide limits: exact rail/hit cutoff, cumulative distance, earliest condition, remaining horizon, unlimited, unchanged simulation OK.');
}
`,sandbox);
