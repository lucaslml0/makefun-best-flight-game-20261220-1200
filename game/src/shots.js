// Deterministic staged scenes for screenshots: ?shot=flight|title|winch|debrief&seed=1
import { startMission } from './missions.js';
export function stageShot(S,name){
  S.animT=3.2; S.camera=0;
  if(name==='title'){
    startMission(S,0); S.screen='title'; S.selected=0;
    Object.assign(S.heli,{x:60,y:210,z:260,heading:0.25,roll:0.16,pitch:-0.08,landed:false,collective:0.62,vx:18,vz:34,vy:2});
  } else if(name==='winch'){
    startMission(S,0);
    const b=S.boats[0];
    Object.assign(S.heli,{x:b.x+4,y:98,z:b.z-180,heading:0.12,roll:0.05,pitch:-0.02,landed:false,collective:0.5,vx:2,vz:3,vy:0,fuel:78});
    S.winch={state:'raising',len:38,survivor:0.45,boat:b};
    S.score=600; S.time=96; S.objective='Winching survivor from '+b.name;
    S.message='Hold the hover — survivor rising…'; S.messageT=9;
  } else if(name==='debrief'){
    startMission(S,0);
    S.boats.forEach(b=>b.rescued=true); S.delivered=3; S.aboard=0;
    Object.assign(S.heli,{x:330,y:17,z:-520,heading:-0.55,roll:0,pitch:0,landed:true,collective:0.3,fuel:64,hull:92});
    S.score=3350; S.time=284; S.stars=3; S.screen='debrief';
    S.objective='All rescued — land at the hospital helipad';
  } else { // flight (cover): banking chase view, village + ring ahead, searchlight on
    startMission(S,0);
    Object.assign(S.heli,{x:70,y:185,z:330,heading:0.18,roll:0.3,pitch:-0.16,landed:false,
      collective:0.66,vx:14,vz:44,vy:3,fuel:86,hull:100,searchlight:true});
    S.score=600; S.time=74; S.aboard=1; S.boats[0].rescued=true;
    S.objective='Next boat — or drop survivors at the hospital';
    S.message='Survivor aboard! 1 rescued  +600'; S.messageT=9;
  }
}
