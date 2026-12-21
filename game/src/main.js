// Aurora Rescue: Night Winch over the Fjord — entry point and game loop.
import { W,H } from './config.js';
import { buildWorld } from './world.js';
import { updateFlight, speedOf } from './flight.js';
import { startMission, updateMission, pressSpace } from './missions.js';
import { drawScene } from './render.js';
import { drawHUD, drawTitle, drawDebrief, drawCrash, drawOverlay } from './hud.js';
import { attachInput, input } from './input.js';
import { initAudio, updateAudio, setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas=document.getElementById('game');
canvas.width=W; canvas.height=H;
const ctx=canvas.getContext('2d');
const params=new URLSearchParams(location.search);
const seed=parseInt(params.get('seed')||'1',10)||1;

const S={ screen:'title', selected:0, mission:0, camera:0, paused:false, help:false, muted:false,
  animT:0, time:0, score:0, stars:0, shake:0, message:'', messageT:0, warn:'',
  wind:{x:0,z:0}, snow:false, world:buildWorld(seed), heli:null,
  boats:[], crates:[], rings:[], winch:{state:'stowed',len:0,survivor:0},
  cargo:null, aboard:0, delivered:0, ringIdx:0, objective:'', crashReason:'' };
startMission(S,0); S.screen='title';
// a lively title backdrop: airborne over the fjord
Object.assign(S.heli,{x:60,y:210,z:260,heading:0.25,roll:0.14,landed:false,collective:0.6,vx:16,vz:32});

const shot=params.get('shot');
if(shot) stageShot(S,shot);

function action(code){
  initAudio();
  if(code==='KeyM'){ S.muted=!S.muted; setMuted(S.muted); return; }
  if(S.screen==='title'){
    if(code==='Digit1'||code==='Digit2'||code==='Digit3'){ S.selected=+code.slice(-1)-1; sfx.click(); }
    if(code==='ArrowLeft') S.selected=(S.selected+2)%3;
    if(code==='ArrowRight') S.selected=(S.selected+1)%3;
    if(code==='Enter'||code==='Space'){ startMission(S,S.selected); sfx.click(); }
    return;
  }
  if(code==='Escape'){ S.screen='title'; S.paused=false; S.help=false; return; }
  if(code==='KeyP'&&S.screen==='play') S.paused=!S.paused;
  if(code==='KeyH') S.help=!S.help;
  if(code==='KeyR'){ startMission(S,S.mission); return; }
  if(S.screen==='debrief'&&code==='Enter'){ S.selected=(S.mission+1)%3; startMission(S,S.selected); return; }
  if(S.screen!=='play'||S.paused) return;
  if(code==='Space') pressSpace(S);
  if(code==='KeyC') S.camera=S.camera?0:1;
  if(code==='KeyL') S.heli.searchlight=!S.heli.searchlight;
}
attachInput(canvas,action);
canvas.addEventListener('pointerdown',()=>{
  initAudio();
  const c=input.clicked; if(!c) return;
  if(S.screen==='title'){
    for(let i=0;i<3;i++){ const x=W/2-480+i*330;
      if(c.x>x&&c.x<x+300&&c.y>252&&c.y<402){ S.selected=i; startMission(S,i); sfx.click(); } }
  }
});

function step(dt){
  if(shot) return; // staged screenshot scenes stay frozen & deterministic
  S.animT+=dt;
  if(S.screen==='title'){ S.heli.heading+=dt*0.03; S.heli.rotor+=dt*26; return; }
  if(S.screen!=='play'||S.paused||S.help) return;
  S.messageT=Math.max(0,S.messageT-dt);
  S.shake=Math.max(0,S.shake-dt*1.6);
  S.warn='';
  updateFlight(S,dt);
  if(S.screen==='play') updateMission(S,dt);
  updateAudio(S.heli.collective,speedOf(S.heli),true);
}
function draw(){
  drawScene(ctx,S);
  if(S.screen==='title') drawTitle(ctx,S);
  else{
    drawHUD(ctx,S);
    if(S.screen==='debrief') drawDebrief(ctx,S);
    if(S.screen==='crash') drawCrash(ctx,S);
    drawOverlay(ctx,S);
  }
}
let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  step(dt); draw();
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&S.screen==='play') S.paused=true; });
requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for automated play-testing
window.__game={ S, startMission:id=>startMission(S,id), pressSpace:()=>pressSpace(S),
  step:(dt=1/60,n=1)=>{ for(let i=0;i<n;i++){ const keep=shot; if(keep){S.animT+=dt;
    if(S.screen==='play'&&!S.paused){ S.messageT=Math.max(0,S.messageT-dt); updateFlight(S,dt);
      if(S.screen==='play') updateMission(S,dt); } } else step(dt); } draw(); },
  action, draw };
