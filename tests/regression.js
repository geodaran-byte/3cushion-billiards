const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8'),scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const dashedCalls=[],overlapLabels=[];const ctx=new Proxy({fillText:(t,...args)=>{if(String(t).startsWith("두께 "))overlapLabels.push(t)},setLineDash:v=>dashedCalls.push(Array.from(v)),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const elements={};const elem=id=>elements[id]||=( {id,value:{mode:'ai',power:'24',level:'normal',goal:'11',drill:'five50'}[id]||'',textContent:'',checked:['guide','practiceGuide','practiceActual'].includes(id),classList:{toggle(){},add(){},remove(){}},addEventListener(){},setAttribute(){},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:760,height:405}),showModal(){this.open=true},close(){this.open=false}});
const sandbox={console,document:{getElementById:elem,addEventListener(){},documentElement:{}},requestAnimationFrame(){},setTimeout(fn){return 1},clearTimeout(){},window:{},atob:s=>Buffer.from(s,"base64").toString("binary"),Math,performance,assert,dashedCalls,overlapLabels};
vm.createContext(sandbox);vm.runInContext(scripts.join('\n'),sandbox);vm.runInContext(`
assert.equal(mode,'ai');assert($('practiceBtn').hidden);draw();assert.equal($('playerLabel').textContent,'나');
for(const id of Object.keys(drills)){
 drillId=id;$('mode').value='practice';reset();assert.equal(mode,'practice');assert(!$('practiceBtn').hidden);
 assert.equal($('s0').textContent,0);assert.equal($('s1').textContent,0);draw();
 let q=defaultPractice(id);let s=makeShot(q.bs,0,q.a,q.p,q.sx,q.sy);recordStart(s);while(!s.done){let n=s.rails;physics(s);traceSample(s,s.rails!==n)}let o=practiceOutcome(s);console.log(id,JSON.stringify(o),s.railHits.slice(0,3).map(h=>h.k));if(id!=='free')assert(o.ok,id+' must pass reference');
 shoot(angle,+$('power').value,spinX,spinY);while(!shot.done)physics(shot);finish();assert.equal(stats.attempts,1);if(id!=='free')assert.equal(stats.success,1);assert(practiceFinished);draw();humanShoot();assert(!practiceFinished);assert.equal(stats.attempts,1);assert.deepEqual(balls.map(b=>[b.x,b.y]),q.bs.map(b=>[b.x,b.y]));if(drills[id].kind==='position'){let before=aimedContact();assert.equal(before.obj,2);$('thick').onclick();let after=aimedContact();assert.equal(after.obj,2);assert(after.thickness>=before.thickness);$('flip').onclick();let flipped=aimedContact();assert.equal(flipped.obj,2);assert(Math.abs(flipped.thickness-after.thickness)<.001);assert.equal(flipped.side,-after.side);}
}
$('editLayout').onclick();assert(editMode);let b=balls[0];practiceAim({type:'pointerdown'},b.x,b.y);practiceAim({type:'pointermove'},b.x+100,b.y+100);$('editLayout').onclick();assert(!editMode);assert.equal(practiceBase[0].x,810);$('repeat').onclick();assert.equal(balls[0].x,810);
$('mode').value='ai';reset();assert.equal(mode,'ai');assert.equal(turn,0);assert.equal($('playerLabel').textContent,'나');draw();console.log('UI, all reference course shots and repeat, free drag, return to match OK');
`,sandbox)

// Engine regression: swept contact error against analytic straight-line geometry.
vm.runInContext("\nfunction accuracy(step){\n let errs=[],max=0,missed=0;for(let p of [35,65,100])for(let f of [.02,.05,.08,.125,.25,.375,.5,.625,.75,.875,.98])for(let ph of [0,.63,1.27,2.3]){\n  let c={x:W/2-350*Math.cos(ph),y:H/2-350*Math.sin(ph)},r={x:W/2+250*Math.cos(ph),y:H/2+250*Math.sin(ph)},a=ph+Math.asin(2*R*(1-f)/600),s=makeShot([c,{x:W-100,y:100},r],0,a,p,0,.4);\n  s.contactHits=[];while(!s.done&&!s.contactHits.length&&s.t<1)step(s);\n  if(!s.contactHits.length||s.contactHits[0].obj!==2){missed++;continue}\n  let err=Math.abs(s.contactHits[0].thickness-f);errs.push(err);max=Math.max(max,err);\n }\n return {n:errs.length,missed,meanPercentPts:100*errs.reduce((x,y)=>x+y,0)/errs.length,maxPercentPts:100*max}\n}\nconst fine=accuracy(physics);console.log('THICKNESS ERROR',fine);assert(fine.meanPercentPts<.001);assert(fine.maxPercentPts<.005);assert(fine.missed===0);\nfunction energy(s){return s.bs.reduce((sum,b)=>sum+b.vx*b.vx+b.vy*b.vy+.4*(b.qx*b.qx+b.qy*b.qy+b.z*b.z),0)}\nlet invalid=0,stopped=0,maxGain=0,maxRails=0;\nfor(let i=0;i<100;i++){let s=makeShot(fresh(),0,i*2.399963,100,.7*Math.sin(i),.7*Math.cos(i)),pre=energy(s);while(!s.done){physics(s);let e=energy(s);maxGain=Math.max(maxGain,e-pre);pre=e;if(s.bs.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y)||b.x<R-2||b.x>W-R+2||b.y<R-2||b.y>H-R+2)){invalid++;break}}if(s.done&&s.t<38)stopped++;maxRails=Math.max(maxRails,s.rails)}\nconsole.log('MAX POWER', {invalid,stopped,maxGain,maxRails});assert.equal(invalid,0);assert.equal(stopped,100);assert(maxGain<.001);\nlet result=[];for(let seed of [12345,67890,13579,24680,97531]){let ai=makeSearch(fresh(),1,'normal',seed);while(!ai.next());let q=ai.result,s=makeShot(fresh(),1,q.a,q.p,q.x,q.y);while(!s.done)physics(s);result.push({seed,point:s.point,rails:s.rails,score:q.score})}console.log('AI',result);assert(result.every(x=>x.point));\nfor(let sy of [-.7,0,.7]){let s=makeShot([{x:500,y:700},{x:1100,y:700},{x:2400,y:1100}],0,0,45,0,sy);while(!s.mask&&!s.done)physics(s);let firstX=s.bs[0].x,peak=0;for(let i=0;i<Math.round(.8/DT);i++){physics(s);peak=Math.max(peak,Math.hypot(s.bs[0].vx,s.bs[0].vy))}console.log('FOLLOW/DRAW',{sy,dx:Math.round(s.bs[0].x-firstX),vx:Math.round(s.bs[0].vx),peak:Math.round(peak)})}\n",sandbox);



// The two-contact preview uses exactly the full engine's first two events,
// but must not reveal any later path, even if those events share a timestamp.
vm.runInContext(`
{
function allContacts(f){return [...f.railHits.map(h=>({...h,type:'rail'})),...f.contactHits.map(h=>({...h,type:'hit'}))].sort((a,b)=>a.t-b.t)}
function fullShot(bs,cue,a,p,x,y){let s=makeShot(bs,cue,a,p,x,y);recordStart(s);while(!s.done){let n=s.rails,k=s.contactHits.length;physics(s);traceSample(s,s.rails!==n||s.contactHits.length!==k)}traceSample(s,true);return s}
function previewDrawn(){return dashedCalls.some(v=>v[0]===25&&v[1]===17)}
const sample={trace:[{x:0,y:0,t:0},{x:1,y:0,t:1},{x:1,y:1,t:2},{x:0,y:1,t:3},{x:0,y:2,t:4}],railHits:[{x:1,y:0,t:1,k:0},{x:0,y:1,t:3,k:1}],contactHits:[{x:1,y:1,t:2,obj:2},{x:0,y:2,t:4,obj:1}]};
const original=JSON.stringify(sample),last=p=>p.path[p.path.length-1];
let clip=clippedForecast(sample);assert.equal(clip.reason,'contact');assert.equal(clip.contacts.length,2);assert.deepEqual(clip.contacts.map(h=>h.type),['rail','hit']);assert.equal(last(clip).t,2);assert.equal(last(clip).x,1);assert.equal(last(clip).y,1);assert.equal(JSON.stringify(sample),original);
let simultaneous={...sample,railHits:[{x:1,y:0,t:1,k:0},{x:1,y:1,t:2,k:1}],contactHits:[{x:0,y:1,t:2,obj:2},{x:0,y:2,t:4,obj:1}]};
clip=clippedForecast(simultaneous);assert.equal(clip.contacts.length,2);assert.deepEqual(clip.contacts.map(h=>h.type),['rail','rail']);assert.equal(last(clip).x,1);
let short=clippedForecast({...sample,railHits:[],contactHits:[]});assert.equal(short.reason,'stop');assert.equal(last(short).t,4);
for(let id of Object.keys(drills)){
 let q=defaultPractice(id),f=simulateForecast(makeShot(q.bs,0,q.a,q.p,q.sx,q.sy)),full=fullShot(q.bs,0,q.a,q.p,q.sx,q.sy),clip=clippedForecast(f);
 assert.deepEqual(clip.contacts,allContacts(full).slice(0,2),id+' exact first two contacts');
 assert(clip.contacts.length<=2);
 if(clip.contacts.length===2)assert.equal(last(clip).t,clip.contacts[1].t);
 if(id!=='free')assert(!f.done,id+' forecast computation should stop early');
}
for(let [layout,a,types] of [
 [[{x:400,y:700},{x:1500,y:1200},{x:2200,y:400}],Math.PI,['rail','rail']],
 [[{x:600,y:700},{x:1800,y:1200},{x:310,y:680}],Math.PI,['hit','rail']],
 [[{x:500,y:500},{x:1500,y:1200},{x:500,y:250}],-2.356194490192345,['rail','hit']]
]){
 // First two contacts must always match the full simulation, regardless of type.
 let f=simulateForecast(makeShot(layout,0,a,100,0,0)),full=fullShot(layout,0,a,100,0,0);
 assert.deepEqual(clippedForecast(f).contacts,allContacts(full).slice(0,2));
}
$('mode').value='local';reset();let q=defaultPractice('back1');balls=q.bs;turn=0;angle=q.a;spinX=q.sx;spinY=q.sy;$('power').value=q.p;
let f=simulateForecast(makeShot(balls,turn,angle,q.p,spinX,spinY)),full=fullShot(balls,turn,angle,q.p,spinX,spinY);
prediction=f;predictKey=planKey(turn,angle,q.p,spinX,spinY);dashedCalls.length=0;draw();assert(previewDrawn());assert.deepEqual(clippedForecast(f).contacts.map(h=>h.type),['hit','rail']);
shoot(angle,q.p,spinX,spinY);assert(!prediction&&!shot.forecast);dashedCalls.length=0;draw();assert(!previewDrawn());
while(!shot.done&&shot.t<1)physics(shot);
$('matchGuideToggle').onclick();$('matchGuideToggle').onclick();schedulePrediction();dashedCalls.length=0;draw();assert(!prediction&&!shot.forecast&&!previewDrawn());
while(!shot.done)physics(shot);assert.equal(shot.point,full.point);for(let i=0;i<3;i++)assert(Math.hypot(shot.bs[i].x-full.bs[i].x,shot.bs[i].y-full.bs[i].y)<.001);finish();assert(!prediction);
assert(canDrawGuide());prediction=simulateForecast(makeShot(balls,turn,angle,30,0,0));dashedCalls.length=0;draw();assert(previewDrawn());$('matchGuideToggle').onclick();dashedCalls.length=0;draw();assert(!previewDrawn());$('matchGuideToggle').onclick();
$('mode').value='ai';reset();turn=1;assert(!canDrawGuide());aiPlan={a:0,p:100,x:0,y:.1};q=aimPlan();assert(canDrawGuide());prediction=simulateForecast(makeShot(balls,turn,q.a,q.p,q.x,q.y));dashedCalls.length=0;draw();assert(previewDrawn());aiPlan=null;shoot(q.a,q.p,q.x,q.y);dashedCalls.length=0;draw();assert(!previewDrawn());
$('mode').value='practice';drillId='back1';reset();q=defaultPractice(drillId);prediction=simulateForecast(makeShot(q.bs,0,q.a,q.p,q.sx,q.sy));dashedCalls.length=0;draw();assert(previewDrawn());practiceReadout();assert(!$('practiceReadout').textContent.includes('예상'));shoot(angle,+$('power').value,spinX,spinY);dashedCalls.length=0;draw();assert(!previewDrawn());$('traceToggle').onclick();$('traceToggle').onclick();schedulePrediction();assert(!prediction);while(!shot.done)physics(shot);finish();dashedCalls.length=0;draw();assert(!previewDrawn());assert(!canDrawGuide());humanShoot();assert(canDrawGuide());
drillId='five50';reset();q=defaultPractice(drillId);prediction=simulateForecast(makeShot(q.bs,0,q.a,q.p,q.sx,q.sy));assert.deepEqual(clippedForecast(prediction).contacts.map(h=>h.type),['rail','rail']);practiceReadout();assert(!$('practiceReadout').textContent.includes('예상'));
console.log('Two-contact preview: mixed contacts, same-time cutoff, exact engine parity, no prediction after shooting or toggling, all modes OK.');
}
`,sandbox);

// Live replay recording, analysis and restoration must never modify the game
// during review, and must reproduce actual positions rather than forecasting.
vm.runInContext(`
{
function playRecorded(){
 while(!shot.done){let n=shot.rails,k=shot.contactHits.length;physics(shot,DT,sound);let c=shot.rails!==n||shot.contactHits.length!==k;traceSample(shot,c);sampleReplay(shot,c)}
 const end=shot.bs.map(b=>[b.x,b.y]),points=shot.point,t=shot.t;finish();return {end,points,t}
}
$('mode').value='practice';drillId='back1';reset();let q=defaultPractice(drillId);
assert($('replayBtn').disabled);shoot(q.a,q.p,q.sx,q.sy);assert(shot.replayRecord);assert(!replayHistory.length);
let actual=playRecorded(),rec=replayHistory[0];assert(!$('replayBtn').disabled);assert(rec.frames.length>50);assert.equal(rec.duration,actual.t);assert.equal(rec.point,actual.points);assert(rec.point);assert.equal(rec.scoringRails,3);assert.equal(rec.events.filter(h=>h.type==='hit').length,2);
const near=(a,b)=>Math.abs(a-b)<.001;
assert(replayBallsAt(rec,0).every((b,i)=>near(b.x,q.bs[i].x)&&near(b.y,q.bs[i].y)));
assert(replayBallsAt(rec,rec.duration).every((b,i)=>near(b.x,actual.end[i][0])&&near(b.y,actual.end[i][1])));
for(let f of rec.frames.filter((_,i)=>i%100===0)){let bs=replayBallsAt(rec,f.t);assert(bs.every((b,i)=>near(b.x,f.data[i*11])&&near(b.y,f.data[i*11+1])))}
let liveBefore=JSON.stringify({balls,scores,innings,stats,turn,practiceFinished});
openReplay();assert(replayView&&$('replayDialog').open);assert(!canDrawGuide());assert.equal(replayView.t,0);
$('replayPath').checked=true;drawReplay();jumpReplay(1);assert.equal(replayView.t,rec.events[0].t);jumpReplay(1);assert.equal(replayView.t,rec.events[1].t);jumpReplay(-1);assert.equal(replayView.t,rec.events[0].t);
setReplayTime(0);$('replayPlay').onclick();$('replaySpeed').value='0.25';advanceReplay(.4);assert(near(replayView.t,.1));$('replayPlay').onclick();let paused=replayView.t;advanceReplay(1);assert.equal(replayView.t,paused);setReplayTime(rec.duration);assert(!replayView.playing);assert.equal(JSON.stringify({balls,scores,innings,stats,turn,practiceFinished}),liveBefore);
closeReplay();assert(!replayView&&!$('replayDialog').open);assert.equal(JSON.stringify({balls,scores,innings,stats,turn,practiceFinished}),liveBefore);
openReplay();restoreReplay();assert(!replayView);assert(!practiceFinished);assert.equal(stats.attempts,1);assert.equal(stats.success,1);assert.equal(angle,q.a);assert.equal(+$('power').value,q.p);assert.equal(spinX,q.sx);assert.equal(spinY,q.sy);assert.deepEqual(balls.map(b=>[b.x,b.y]),q.bs.map(b=>[b.x,b.y]));
shoot(angle,+$('power').value,spinX,spinY);let repeated=playRecorded();assert.deepEqual(repeated.end,actual.end);assert.equal(stats.attempts,2);assert.equal(stats.success,2);
// Bound history and ensure choosing an older completed shot does not change play.
for(let i=0;i<8;i++){humanShoot();shoot(angle,5,0,0);playRecorded()}
assert.equal(replayHistory.length,REPLAY_HISTORY);openReplay();$('replaySelect').value='5';$('replaySelect').onchange();assert.equal(replayView.rec,replayHistory[5]);closeReplay();
// Match replay: opening during a subsequent shot pauses its simulation.
$('mode').value='local';reset();balls=q.bs;turn=0;shoot(q.a,q.p,q.sx,q.sy);playRecorded();assert.equal(scores[0],replayHistory[0].points);shoot(0,50,0,0);let stamp=shot.t;openReplay();frame(100);frame(180);assert.equal(shot.t,stamp);closeReplay();frame(260);assert(shot.t>stamp);playRecorded();
// AI shot timer is deferred while replay is open; review cannot trigger a hidden shot.
$('mode').value='ai';reset();balls=q.bs;turn=0;shoot(q.a,q.p,q.sx,q.sy);playRecorded();turn=1;aiPlan={a:0,p:55.345,x:-.3,y:.2};openReplay();fireAI(token);assert(pendingAI===token);assert(!shot&&aiPlan);closeReplay();fireAI(token);assert(shot&&shot.cue===1);assert(!aiPlan);
let aiActual=playRecorded();let aiRec=replayHistory[0];assert.equal(aiRec.cue,1);assert.equal(aiRec.plan.p,55.345);assert.equal(aiRec.who,'AI');
openReplay();window.confirm=()=>false;restoreReplay();assert(replayView&&mode==='ai');window.confirm=()=>true;restoreReplay();assert(!replayView&&mode==='practice'&&drillId==='free');assert(!shot&&!aiPlan&&!thinking);assert.equal(+$('power').value,55.345);assert.equal(angle,aiRec.plan.a);assert.equal(spinX,aiRec.plan.x);assert.deepEqual(balls.map(b=>[b.x,b.y]),[aiRec.start[1],aiRec.start[0],aiRec.start[2]].map(b=>[b.x,b.y]));assert.equal(stats.attempts,0);assert.equal(replayHistory.length,0);
console.log('Replay: completed shots, actual sampled positions, all-ball interpolation, collision steps, slow motion, immutable match, AI pause, exact restoration, history cap OK.');
}
`,sandbox);

// Direct target overlap: analytic thickness, contact centre, projection, nearest
// object selection, mirrored sides, and aiming-only visibility.
vm.runInContext(`
{
 const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' != '+b);
 const seen=()=>overlapLabels.length>0;
 $('mode').value='local';reset();turn=0;
 for(let ph of [0,.63,1.5,2.7])for(let f of [.01,.125,.25,.5,.75,.875,1])for(let side of [-1,1]){
  let b={x:W/2-300*Math.cos(ph),y:H/2-300*Math.sin(ph)},r={x:W/2+300*Math.cos(ph),y:H/2+300*Math.sin(ph)};
  balls=[b,{x:W-100,y:100},r];angle=ph+side*Math.asin(2*R*(1-f)/600);
  let q=aimOverlap();assert(q&&q.obj===2);near(q.thickness,f);
  near(Math.hypot(q.contactX-r.x,q.contactY-r.y),2*R);
  near(Math.hypot(q.projectX-r.x,q.projectY-r.y),2*R*(1-f));
  if(f!==1)assert.equal(q.side,side);
  overlapLabels.length=0;draw();assert.deepEqual(overlapLabels,['두께 '+Math.round(f*1000+1e-8)/10+'%']);
 }
 balls=[{x:300,y:500},{x:800,y:500},{x:1100,y:500}];angle=0;assert.equal(aimOverlap().obj,1);
 angle=Math.PI;assert(!aimOverlap());overlapLabels.length=0;draw();assert(!seen());
 angle=0;overlapLabels.length=0;$('guide').checked=false;draw();assert(!seen());$('guide').checked=true;
 // Neither a live shot nor replay may leave an aiming overlay.
 shoot(angle,50,0,0);overlapLabels.length=0;draw();assert(!seen()&&!aimOverlap());while(!shot.done)physics(shot);finish();
 $('mode').value='practice';drillId='back1';reset();overlapLabels.length=0;draw();assert(seen());
 $('practiceGuide').checked=false;overlapLabels.length=0;draw();assert(!seen());$('practiceGuide').checked=true;
 editMode=true;overlapLabels.length=0;draw();assert(!seen());editMode=false;
 practiceFinished=true;overlapLabels.length=0;draw();assert(!seen());practiceFinished=false;
 replayView={};overlapLabels.length=0;draw();assert(!seen());replayView=null;
 $('mode').value='ai';reset();balls=[{x:900,y:900},{x:300,y:500},{x:800,y:500}];turn=1;angle=Math.PI;
 assert(!aimOverlap());aiPlan={a:0,p:30,x:0,y:0};assert.equal(aimOverlap().obj,2);
 overlapLabels.length=0;draw();assert(seen());
 console.log('Aim overlap: analytic thickness, tangent ghost, projected overlap, nearest target, all modes and aiming-only visibility OK.');
}
`,sandbox);

// V0.7 original impact waveforms, independent levels, preferences and actual
// cue/ball/rail dispatch. Fake Web Audio isolates this from device hardware.
vm.runInContext(`
{
 let zr=[],peaks=[],durations=[];
 for(let k of ['cue','ball','rail']){
  let w=impactWave(k,48000,1),w2=impactWave(k,48000,2);
  assert(w.length>3000&&w.every(Number.isFinite));assert(w.some((v,i)=>v!==w2[i]));assert.equal(w[0],0);
  let peak=w.reduce((p,v)=>Math.max(p,Math.abs(v)),0);assert(peak>.85&&peak<.9);assert(Math.abs(w[w.length-1])<.001);
  let count=0;for(let i=1;i<960;i++)if(w[i]*w[i-1]<0)count++;zr.push(count);peaks.push(peak);durations.push(w.length/48000);
  assert(impactGain(k,600)>0&&impactGain(k,600)<impactGain(k,8400));
 }
 assert(zr[1]>zr[2]*2,'hard ball impact must be brighter than cushion');assert(durations[0]<durations[1]&&durations[1]<durations[2]);
 console.log('IMPACT WAVEFORMS', {zeroCrossingsFirst20ms:zr,peaks,durations});

 const played=[],stored={};let bufCount=0;
 window.localStorage={getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v};
 const node=()=>({gain:{value:1,setTargetAtTime(v){this.value=v}},connect(target){this.target=target;return target},disconnect(){}});
 window.AudioContext=class {
  constructor(){this.sampleRate=48000;this.currentTime=0;this.destination={};this.state='suspended'}
  resume(){this.state='running';return Promise.resolve()}
  createGain(){return node()}
  createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  createBuffer(ch,n,rate){bufCount++;const data=new Float32Array(n);return {length:n,sampleRate:rate,getChannelData:()=>data}}
  createBufferSource(){let s={playbackRate:{value:1},connect(target){this.target=target},disconnect(){},start(){played.push({buffer:this.buffer,gain:this.target.gain.value,rate:this.playbackRate.value})}};return s}
 };
 $('volume').value='70';$('mute').checked=false;enableAudio();assert.equal(bufCount,13);assert.equal(audio.state,'running');assert(Math.abs(audioMaster.gain.value-.616)<1e-9);
 sound('cue',1200);sound('ball',6000);sound('rail',2500);
 assert.equal(played.length,3);assert(audioSamples.cue.includes(played[0].buffer));assert(audioSamples.ball.includes(played[1].buffer));assert(audioSamples.rail.includes(played[2].buffer));
 $('mute').checked=true;saveAudioPrefs();assert.equal(audioMaster.gain.value,0);sound('cue',7000);assert.equal(played.length,3);
 $('mute').checked=false;$('volume').value='35';saveAudioPrefs();assert(Math.abs(audioMaster.gain.value-.308)<1e-9);$('volume').value='70';initAudioPrefs();assert.equal(Number($('volume').value),35);
 $('testRail').onclick();assert.equal(played.length,4);assert(audioSamples.rail.includes(played[3].buffer));assert.equal(bufCount,13,'sample cache');
 $('mode').value='local';reset();balls=[{x:400,y:700},{x:2700,y:1300},{x:1000,y:700}];turn=0;
 const oldCount=played.length;shoot(0,45,0,0);assert(shot.cueVisual&&shot.cueVisual.x===400);assert(audioSamples.cue.includes(played[oldCount].buffer));
 while(!shot.done){physics(shot,DT,sound)}
 assert.equal(played.slice(oldCount+1).filter(x=>audioSamples.firstBall.includes(x.buffer)).length,1);finish();
 const first=impactWave('firstBall',48000,1);assert(first.every(Number.isFinite));assert(Math.max(...first.map(Math.abs))<.9);
 for(const f of [100,600,2500,4200,8400]){
  assert(impactGain('firstBall',f)/impactGain('ball',f)>1.55);assert(impactGain('firstBall',f)/impactGain('ball',f)<1.65);
  assert(impactGain('firstBall',f)*.88*.88<1,'single voice headroom at 100% volume');
 }
 const previewBefore=played.length;$('testBall').onclick();assert.equal(played.length,previewBefore+1);assert(audioSamples.firstBall.includes(played.at(-1).buffer));
 // Actual first-cue contact, including rail-first shots, and ordinary later contacts.
 for(const id of ['back1','front1','big1','five50']){
  const q=defaultPractice(id),s=makeShot(q.bs,0,q.a,q.p,q.sx,q.sy),events=[];
  while(!s.done)physics(s,DT,(kind,force,firstCue)=>events.push({kind,force,firstCue}));
  const ballEvents=events.filter(e=>e.kind==='ball');
  if(s.mask){assert.equal(ballEvents.filter(e=>e.firstCue).length,1,id);assert(ballEvents[0].firstCue,id);assert(ballEvents.slice(1).every(e=>!e.firstCue),id)}
  assert(events.filter(e=>e.kind==='rail').every(e=>!e.firstCue),id);
 }
 // Non-cue object collision must not trigger first-object audio.
 const events=[],s=makeShot([{x:500,y:300},{x:1200,y:700},{x:1200+2*R,y:700}],0,0,5,0,0);
 s.bs[1].vx=900;s.bs[1].vy=0;s.bs[2].vx=0;s.bs[2].vy=0;
 resolveImpact(s,{type:2,i:1,j:2},(kind,force,firstCue)=>events.push({kind,firstCue}));
 assert.deepEqual(events,[{kind:'ball',firstCue:false}]);assert.equal(s.mask,0);
 // First contact for yellow cue and subsequent contact receive different samples.
 let yellow=makeShot([{x:1000,y:700},{x:400,y:700},{x:2700,y:1300}],1,0,45,0,0),yellowEvents=[];
 while(!yellow.done)physics(yellow,DT,(kind,force,firstCue)=>yellowEvents.push({kind,firstCue}));
 assert.equal(yellowEvents.filter(e=>e.kind==='ball'&&e.firstCue).length,1);
 console.log('FIRST OBJECT IMPACT OK: one accent per shot, both cue colors, rail and object-only contacts retain ordinary sounds, headroom, preview');

 // Success sound is not a ball impact, and triggers only on the first
 // transition to a valid three-cushion score in the actual live step.
 const crowd=scoreCrowdWave();assert.equal(SCORE_PCM_RATE,22050);assert.equal(crowd.length,59536);assert.equal(crowd[0],0);assert.equal(crowd.at(-1),0);assert(crowd.every(Number.isFinite));const peak=Math.max(...crowd.map(Math.abs));assert(peak>.95&&peak<.98);assert.equal(scoreSample.sampleRate,SCORE_PCM_RATE);assert.equal(scoreSample.length,crowd.length);assert(crowd.slice(22050,44000).some(x=>Math.abs(x)>.15));
 const crowdCount=()=>played.filter(x=>x.buffer===scoreSample).length;
 let count=crowdCount();$('testScore').onclick();assert.equal(crowdCount(),count+1);
 $('mute').checked=true;saveAudioPrefs();assert($('testScore').disabled);count=crowdCount();playScoreSound();assert.equal(crowdCount(),count);
 $('mute').checked=false;$('volume').value='0';saveAudioPrefs();assert($('testScore').disabled);playScoreSound();assert.equal(crowdCount(),count);
 $('volume').value='70';saveAudioPrefs();assert(!$('testScore').disabled);
 // Known scoring layouts, for both the white and yellow cue balls.
 for(let cue of [0,1]){
  let q=defaultPractice('back1'),layout=q.bs.map(b=>({...b}));if(cue===1)[layout[0],layout[1]]=[layout[1],layout[0]];
  let scoring=makeShot(layout,cue,q.a,q.p,q.sx,q.sy),count=crowdCount(),tScore=-1;
  while(!scoring.done){let before=scoring.point;stepLiveShot(scoring);if(!before&&scoring.point){assert.equal(crowdCount(),count+1);tScore=scoring.t}else assert.equal(crowdCount(),count+(tScore>=0?1:0))}
  assert(scoring.point);assert(tScore>0&&tScore<scoring.t);assert.equal(crowdCount(),count+1);
  stepLiveShot(scoring);assert.equal(crowdCount(),count+1);
  let preview=makeShot(layout,cue,q.a,q.p,q.sx,q.sy),previous=crowdCount();while(!preview.done)physics(preview);assert(preview.point);assert.equal(crowdCount(),previous);
 }
 let miss=makeShot(fresh(),0,0,5),beforeCheers=crowdCount();while(!miss.done)stepLiveShot(miss);assert(!miss.point);assert.equal(crowdCount(),beforeCheers);
 // Two object balls without enough cushions are not a score.
 let direct=makeShot([{x:500,y:700},{x:900,y:700},{x:1300,y:700}],0,0,5);direct.mask=2;direct.rails=2;direct.bs[0].x=1300-DIAM;direct.bs[0].vx=200;resolveImpact(direct,{type:2,i:0,j:2},sound);assert(!direct.point);
 assert.equal(crowdCount(),beforeCheers);
 // Replay advances recorded state but must not play a new crowd cheer.
 $('mode').value='local';reset();let q=defaultPractice('back1');balls=q.bs;turn=0;shoot(q.a,q.p,q.sx,q.sy);
 while(!shot.done){let c=shot.contactHits.length,r=shot.rails;stepLiveShot(shot);sampleReplay(shot,c!==shot.contactHits.length||r!==shot.rails)}finish();let recorded=crowdCount();openReplay();setReplayTime(replayView.rec.duration);closeReplay();assert.equal(crowdCount(),recorded);
 console.log('SCORE CROWD OK: real CC0 crowd cheer and applause, cached PCM, both cue colors, exact valid-score transition, no failed shots/preview/replay sound, respects volume and mute');
 console.log('EFFECTS OK: cue, ball, rail samples cached; volume, mute, preview, persistence, actual shot/impact dispatch');
}
`,sandbox);

// V0.7.7: running and check english depend on cushion approach, not fixed tip side.
vm.runInContext(`
{
 assert.equal(railSpinLabel(.4,2,1,-1),'정회전');
 assert.equal(railSpinLabel(.4,2,-1,-1),'역회전');
 assert.equal(railSpinLabel(-.4,2,1,-1),'역회전');
 assert.equal(railSpinLabel(.4,3,1,1),'역회전');
 assert.equal(railSpinLabel(.4,0,-1,1),'역회전');
 assert.equal(railSpinLabel(.4,1,1,1),'정회전');
 assert.equal(railSpinLabel(.4,2,0,-1),'측회전');
 $('mode').value='local';reset();balls=cloneLayout([{x:1420,y:710},{x:2500,y:1200},{x:2700,y:1000}]);turn=0;
 spinX=.4;spinY=.3;angle=-Math.PI/4;drawTip();assert.equal($('tipname').textContent,'밀어치기 · 정회전');
 angle=-3*Math.PI/4;draw();assert.equal($('tipname').textContent,'밀어치기 · 역회전');
 spinX=-.4;drawTip();assert.equal($('tipname').textContent,'밀어치기 · 정회전');
 spinY=0;spinX=0;drawTip();assert.equal($('tipname').textContent,'중앙 당점');
 let q=defaultPractice('back1');balls=q.bs;angle=q.a;spinX=q.sx;spinY=q.sy;$('power').value=q.p;
 assert(aimedContact());$('guide').checked=false;clearPrediction();assert(!canDrawGuide());assert(canCalculatePrediction());
 prediction=simulateForecast(makeShot(balls,turn,angle,q.p,spinX,spinY));predictKey=planKey(turn,angle,q.p,spinX,spinY);
 const clip=clippedForecast(prediction),label=firstRailSpinLabel(spinX,clip.contacts,clip.path);assert(['정회전','역회전'].includes(label));draw();assert($('tipname').textContent.includes(label));assert(!canDrawGuide());
 assert(touchLabel({x:spinX,y:spinY},{events:clip.contacts,path:clip.path}).includes(label));
 clearPrediction();draw();assert($('tipname').textContent.includes('측회전'));
 $('guide').checked=true;reset();
 console.log('SPIN TERMS OK: mirrored shots, all four cushions, flipped side english, perpendicular fallback, object-first with guide OFF, replay terminology');
}
`,sandbox);

// V0.7.9 end-to-end match scoring through live shot and replay.
vm.runInContext(`
{
 function complete(){while(!shot.done)physics(shot);const s=shot;finish();return s}
 $('mode').value='local';reset();assert.equal(goal,11);let previous=plusZone;reset();assert(Math.hypot(plusZone.x-previous.x,plusZone.y-previous.y)>PLUS_RADIUS);
 // Object-first, successful zone passage awards normal point +1.
 let q=defaultPractice('back1');balls=q.bs;turn=0;plusZone={x:1690,y:967};
 const z=plusZone;shoot(q.a,q.p,q.sx,q.sy);let s=complete();
 assert(s.point&&!s.railFirst&&s.zoneHit);assert.equal(scores[0],2);assert.equal(turn,0);assert.equal(plusZone,z);
 assert.equal(replayHistory[0].points,2);assert.deepEqual(replayHistory[0].zone,z);assert(replayHistory[0].zoneHitAt!==null);
 assert($('message').textContent.includes('플러스존'));openReplay();assert($('replayResult').textContent.includes('2점'));closeReplay();assert.equal(scores[0],2);
 // Fixed zone across alternating players; passing it without scoring is zero.
 reset();balls=cloneLayout([{x:500,y:500},{x:2500,y:1200},{x:2400,y:200}]);plusZone={x:750,y:500};let z2=plusZone;
 shoot(0,20,0,0);s=complete();assert(s.zoneHit&&!s.point);assert.equal(scores[0],0);assert.equal(turn,1);assert.equal(plusZone,z2);assert.equal(replayHistory[0].points,0);
 // Cushion-first successful shot, through zone, is three points and wins.
 for(const start of [8,10]){
  reset();turn=1;plusZone={x:1420,y:710};scores=[7,start];
  shoot(2.920161676884541,99.80983807146549,.3927318060770631,.0617812923155725);s=complete();
  assert.equal(shotPoints(s),3);assert.equal(scores[1],start+3);assert(over);assert($('winner').textContent.includes('승리'));assert.equal(replayHistory[0].points,3);assert.equal(turn,1);
 }
 // Practice mode remains traditional, with no random zone or match bonus.
 $('mode').value='practice';drillId='back1';reset();assert.equal(plusZone,null);q=defaultPractice(drillId);shoot(q.a,q.p,q.sx,q.sy);s=complete();assert(s.point&&s.zone===null);assert.equal(stats.success,1);
 $('mode').value='local';reset();assert(plusZone);assert.equal(goal,11);
 console.log('MATCH POINTS OK: object-first 2, failed zone 0, same match zone, replay, 8+3 and 10+3 wins, new match positions and unaffected practice');
}
`,sandbox);
