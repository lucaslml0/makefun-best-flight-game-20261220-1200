// Helicopter flight model: collective, cyclic tilt, yaw pedals, hover stability,
// ground-effect cushion, fuel burn and hull damage on hard contact.
import { clamp, wrapAngle } from './config.js';
import { terrainH, PADS } from './world.js';
import { input, down } from './input.js';
import { sfx } from './audio.js';

export function newHeli(x,y,z,heading){
  return { x,y,z, vx:0,vy:0,vz:0, heading, pitch:0, roll:0,
    collective:0.42, fuel:100, hull:100, landed:true, rotor:0, searchlight:true };
}
export const speedOf = h => Math.hypot(h.vx,h.vz);
export const aglOf = h => h.y - terrainH(h.x,h.z);

export function updateFlight(S, dt){
  const h=S.heli;
  // --- controls ---
  let cycX=0, cycY=0; // right / forward tilt -1..1
  if(down('ArrowLeft','KeyA')) cycX-=1;
  if(down('ArrowRight','KeyD')) cycX+=1;
  if(down('ArrowUp')) cycY+=1;
  if(down('ArrowDown')) cycY-=1;
  if(input.mouseActive){ cycX+=input.mouseX; cycY-=input.mouseY; }
  cycX=clamp(cycX,-1,1); cycY=clamp(cycY,-1,1);
  if(down('KeyW')) h.collective+=dt*0.55;
  if(down('KeyS')) h.collective-=dt*0.55;
  if(input.wheel){ h.collective+=input.wheel; input.wheel=0; }
  h.collective=clamp(h.collective,0,1);
  let yaw=0; if(down('KeyQ')) yaw-=1; if(down('KeyE')) yaw+=1;
  h.heading=wrapAngle(h.heading + yaw*dt*0.85);
  h.pitch += ((-cycY*0.42)-h.pitch)*Math.min(1,dt*4);
  h.roll  += (( cycX*0.5)-h.roll)*Math.min(1,dt*4);
  S.cycX=cycX; S.cycY=cycY;

  const ground=terrainH(h.x,h.z), agl=h.y-ground;
  const powered = h.fuel>0;
  if(powered && !h.landed) h.fuel=Math.max(0,h.fuel-dt*(0.16+h.collective*0.30));
  if(powered && h.landed && h.collective>0.55) h.fuel=Math.max(0,h.fuel-dt*0.12);

  // --- vertical: lift vs gravity, ground-effect cushion, hover damping ---
  const lift = powered ? (h.collective-0.42)*72 : -14;
  const cushion = (agl<26 ? (26-agl)*0.55 : 0) * clamp(h.collective/0.5,0,1); // fades as collective is lowered, so you can settle
  h.vy += (lift + cushion - h.vy*0.55)*dt;
  if(h.landed && h.collective<=0.55){ h.vy=Math.min(h.vy,0); h.collective+=(0.42-h.collective)*dt*0.8; }

  // --- horizontal: tilt accelerates along heading frame, drag + wind ---
  const fx=Math.sin(h.heading), fz=Math.cos(h.heading);
  const rx=Math.cos(h.heading), rz=-Math.sin(h.heading);
  const air = h.landed?0.12:1;
  h.vx += (fx*cycY*34 + rx*cycX*30)*air*dt + S.wind.x*dt*0.35*air;
  h.vz += (fz*cycY*34 + rz*cycX*30)*air*dt + S.wind.z*dt*0.35*air;
  const drag = h.landed?2.6:0.16;
  h.vx-=h.vx*drag*dt; h.vz-=h.vz*drag*dt;
  const sp=speedOf(h); if(sp>95){ h.vx*=95/sp; h.vz*=95/sp; }

  h.x+=h.vx*dt; h.z+=h.vz*dt; h.y+=h.vy*dt;
  h.x=clamp(h.x,-1500,1500); h.z=clamp(h.z,-1300,3000);
  h.rotor += dt*(14+h.collective*30);

  // --- ground contact ---
  const g2=terrainH(h.x,h.z);
  if(h.y<=g2+3){
    const hard = h.vy<-17 || speedOf(h)>34;
    const slope = Math.abs(terrainH(h.x+18,h.z)-terrainH(h.x-18,h.z))>26;
    if(!h.landed && (hard || (slope && speedOf(h)>16))){
      h.hull-= hard?55:30; S.shake=1; sfx.crash();
      S.message = hard?'HARD IMPACT!':'SLOPE STRIKE!'; S.messageT=2.2;
      if(h.hull<=0){ S.screen='crash'; S.crashReason='The airframe broke up on impact.'; }
    } else if(!h.landed && h.vy<-7){
      h.hull-=12; S.shake=0.5; sfx.thud(); S.message='Heavy touchdown — hull damaged'; S.messageT=2;
    } else if(!h.landed){ sfx.thud(); if(S.onTouchdown) S.onTouchdown(); }
    h.y=g2+3; if(h.vy<0)h.vy=0; h.landed=true;
    h.pitch*=0.8; h.roll*=0.8;
  } else if(agl>6) h.landed=false;
  if(h.fuel<=0 && !h.landed && h.vy<-20) S.warn='NO FUEL — AUTOROTATE!';
  return { cycX, cycY };
}
export function padAt(h){
  for(const p of PADS) if(Math.hypot(h.x-p.x,h.z-p.z)<p.r && Math.abs(h.y-(p.y+3))<9) return p;
  return null;
}
