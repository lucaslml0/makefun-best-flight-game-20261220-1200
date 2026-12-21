// Three night missions over the fjord: winch rescue, crate supply, aurora rings.
import { BOATS, RINGS, CRATES, PADS } from './world.js';
import { newHeli, speedOf, padAt } from './flight.js';
import { sfx } from './audio.js';

export const MISSIONS=[
 { id:0, name:'1 · FJORD RESCUE', desc:'Winch 3 survivors from stranded boats.\nDeliver them to the hospital helipad.' },
 { id:1, name:'2 · LIGHTHOUSE SUPPLY', desc:'Sling 3 crates from the village pad\nto the lighthouse, in gusting wind.' },
 { id:2, name:'3 · AURORA PATROL', desc:'Thread 8 aurora rings in order through\ncrosswind and snow, then land.' },
];
export function startMission(S,id){
  S.mission=id; S.screen='play'; S.time=0; S.score=0; S.paused=false;
  S.message=''; S.messageT=0; S.shake=0; S.warn='';
  S.wind={x:0,z:0}; S.snow = id===2;
  S.winch={state:'stowed',len:0,survivor:0}; S.cargo=null; S.aboard=0; S.delivered=0; S.ringIdx=0;
  S.boats=BOATS.map(b=>({...b,rescued:false}));
  S.crates=CRATES.map(c=>({...c,state:'waiting'}));
  S.rings=RINGS.map(r=>({...r,done:false}));
  if(id===0){ S.heli=newHeli(330,17,-520,0.2); S.objective='Lift off — fly north to the first boat'; }
  if(id===1){ S.heli=newHeli(300,19,620,-0.4); S.objective='Hover over a crate, press SPACE to sling it'; }
  if(id===2){ S.heli=newHeli(330,17,-520,0.1); S.objective='Fly through aurora ring 1 of 8'; }
  S.heli.collective=0.42;
  S.onTouchdown=()=>{
    const p=padAt(S.heli);
    if(p && Math.abs(S.heli.vy)<8 && speedOf(S.heli)<9){
      const bonus=Math.round(120+Math.max(0,60-speedOf(S.heli)*6));
      S.score+=bonus; S.message='Smooth touchdown +'+bonus; S.messageT=2; sfx.chime();
    }
  };
}
export function targetOf(S){
  if(S.mission===0){
    const b=S.boats.find(b=>!b.rescued);
    if(S.aboard>0 && !b) return {...PADS[0],label:'Hospital helipad'};
    if(b && S.aboard===0) return {x:b.x,z:b.z,y:10,label:b.name};
    if(b) return {x:b.x,z:b.z,y:10,label:b.name+' (or hospital)'};
    return {...PADS[0],label:'Hospital helipad'};
  }
  if(S.mission===1){
    if(S.cargo) return {...PADS[2],label:'Lighthouse pad — SPACE to drop'};
    const c=S.crates.find(c=>c.state==='waiting');
    return c?{x:c.x,z:c.z,y:20,label:'Supply crate'}:{...PADS[1],label:'Village pad — land to finish'};
  }
  const r=S.rings[S.ringIdx];
  return r?{x:r.x,z:r.z,y:r.y,label:'Aurora ring '+(S.ringIdx+1)}:{...PADS[0],label:'Hospital helipad — land'};
}
function win(S){
  S.screen='debrief';
  S.score+=Math.round(S.heli.fuel*6)+Math.round(S.heli.hull*4)+Math.max(0,600-Math.round(S.time));
  S.stars = S.score>2400?3:S.score>1500?2:1;
  sfx.win();
}
export function pressSpace(S){
  const h=S.heli;
  if(S.mission===0){
    if(S.winch.state==='stowed'){
      const b=S.boats.find(b=>!b.rescued && Math.hypot(h.x-b.x,h.z-b.z)<70);
      if(b && !h.landed && speedOf(h)<16){ S.winch={state:'lowering',len:0,survivor:0,boat:b}; sfx.winch(); }
      else { S.message='Hover slowly over a boat, then SPACE'; S.messageT=2; }
    } else if(S.winch.state==='lowering'||S.winch.state==='raising'){
      S.winch.state='stowed'; S.winch.len=0; S.message='Winch aborted'; S.messageT=1.5;
    }
  } else if(S.mission===1){
    if(!S.cargo){
      const c=S.crates.find(c=>c.state==='waiting' && Math.hypot(h.x-c.x,h.z-c.z)<55);
      if(c && speedOf(h)<18){ c.state='slung'; S.cargo=c; sfx.winch(); S.message='Crate slung — fly to the lighthouse'; S.messageT=2.5; }
      else { S.message='Hover over a crate, then SPACE'; S.messageT=2; }
    } else {
      const p=PADS[2];
      if(Math.hypot(h.x-p.x,h.z-p.z)<70){ S.cargo.state='delivered'; S.cargo=null; S.delivered++;
        S.score+=500; sfx.chime(); S.message='Crate delivered '+S.delivered+'/3  +500'; S.messageT=2.5;
        if(S.delivered>=3) S.objective='All crates delivered — land at the village pad';
      } else { S.message='Carry it to the lighthouse pad first'; S.messageT=2; }
    }
  }
}
export function updateMission(S,dt){
  const h=S.heli; S.time+=dt;
  // wind: mission 2 gusts, mission 3 crosswind + squall
  const t=S.time;
  if(S.mission===1) S.wind={x:Math.sin(t*0.35)*9+Math.sin(t*1.3)*4, z:Math.cos(t*0.22)*5};
  if(S.mission===2) S.wind={x:13+Math.sin(t*0.5)*7, z:Math.sin(t*0.3)*6};
  if(S.mission===0) S.wind={x:Math.sin(t*0.2)*2.5, z:0};

  // winch animation: cable down to the boat, survivor rises, comes aboard
  const w=S.winch;
  if(w.state==='lowering'){
    w.len+=dt*46;
    if(w.len>=Math.max(24,h.y-8)){ w.state='raising'; w.survivor=0; sfx.winch(); }
  } else if(w.state==='raising'){
    w.survivor+=dt/Math.max(1.2,(h.y-8)/38);
    w.len=Math.max(0,(h.y-8)*(1-w.survivor));
    if(w.survivor>=1){ w.state='stowed'; w.len=0; w.boat.rescued=true; S.aboard++;
      S.score+=600; sfx.chime();
      S.message='Survivor aboard! '+S.aboard+' rescued  +600'; S.messageT=3;
      S.objective = S.boats.every(b=>b.rescued)?'All rescued — land at the hospital helipad'
        :'Next boat — or drop survivors at the hospital';
    }
  }
  // hospital delivery / finish
  if(S.mission===0 && h.landed && padAt(h)?.id==='hospital'){
    if(S.aboard>0){ S.delivered+=S.aboard; S.score+=S.aboard*250; S.aboard=0; sfx.chime();
      S.message='Survivors handed over at hospital'; S.messageT=3; }
    if(S.boats.every(b=>b.rescued) && S.aboard===0) win(S);
  }
  if(S.mission===1 && S.delivered>=3 && h.landed && padAt(h)?.id==='village') win(S);
  // rings
  if(S.mission===2){
    const r=S.rings[S.ringIdx];
    if(r && Math.hypot(h.x-r.x,h.y-r.y,h.z-r.z)<52){
      r.done=true; S.ringIdx++; S.score+=350; sfx.ring();
      S.message='Ring '+S.ringIdx+'/8  +350'; S.messageT=2.2;
      S.objective=S.ringIdx>=8?'All rings threaded — land at the hospital helipad':'Aurora ring '+(S.ringIdx+1)+' of 8';
    }
    if(S.ringIdx>=8 && h.landed && padAt(h)?.id==='hospital') win(S);
  }
  if(h.hull<=0 && S.screen==='play'){ S.screen='crash'; S.crashReason=S.crashReason||'Hull integrity lost.'; }
}
