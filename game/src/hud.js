// HUD: big ALT / SPD / HDG, lit round gauges, compass strip, minimap, objective,
// warnings — plus title, debrief, crash, pause and help screens.
import { W,H,PAL,clamp,deg,fmtTime,wrapAngle } from './config.js';
import { fjordCenter, PADS } from './world.js';
import { speedOf, aglOf } from './flight.js';
import { MISSIONS, targetOf } from './missions.js';

function panel(ctx,x,y,w,h,r=12){
  ctx.fillStyle='rgba(7,13,26,0.72)'; ctx.strokeStyle='rgba(120,200,240,0.45)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill(); ctx.stroke();
}
function bigStat(ctx,x,y,label,value,unit,align='left'){
  panel(ctx,align==='left'?x:x-196,y,196,74);
  ctx.textAlign=align; const tx=align==='left'?x+16:x-16;
  ctx.fillStyle='#8fd8ff'; ctx.font='bold 15px system-ui'; ctx.fillText(label,tx,y+24);
  ctx.fillStyle='#fff'; ctx.font='bold 40px system-ui';
  ctx.fillText(value,tx,y+62);
  const vw=ctx.measureText(value).width;
  ctx.fillStyle='#ffd98a'; ctx.font='bold 16px system-ui';
  ctx.fillText(unit, align==='left'?tx+vw+7:tx-vw-34, y+62);
}
function gauge(ctx,cx,cy,r,label,frac,text,color){
  ctx.fillStyle='#0d1626'; ctx.strokeStyle='rgba(159,232,255,0.8)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.arc(cx,cy,r,0,7); ctx.fill(); ctx.stroke();
  for(let i=0;i<=10;i++){ const a=Math.PI*0.75+i/10*Math.PI*1.5;
    ctx.strokeStyle=i%5===0?'#eaf6ff':'rgba(160,200,230,0.6)'; ctx.lineWidth=i%5===0?2.4:1.2;
    ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*(r-4),cy+Math.sin(a)*(r-4));
    ctx.lineTo(cx+Math.cos(a)*(r-11),cy+Math.sin(a)*(r-11)); ctx.stroke(); }
  const a=Math.PI*0.75+clamp(frac,0,1)*Math.PI*1.5;
  ctx.strokeStyle=color; ctx.lineWidth=3.4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(a)*(r-13),cy+Math.sin(a)*(r-13)); ctx.stroke();
  ctx.fillStyle='#ffd23e'; ctx.beginPath(); ctx.arc(cx,cy,4,0,7); ctx.fill();
  ctx.fillStyle='#bfe6ff'; ctx.font='bold 11px system-ui'; ctx.textAlign='center';
  ctx.fillText(label,cx,cy+r-9);
  ctx.fillStyle='#fff'; ctx.font='bold 15px system-ui'; ctx.fillText(text,cx,cy+19);
}
function attitude(ctx,cx,cy,r,S){
  const h=S.heli;
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,r,0,7); ctx.clip();
  ctx.translate(cx,cy); ctx.rotate(-h.roll);
  ctx.fillStyle='#2e6ea8'; ctx.fillRect(-r*1.5,-r*1.5+h.pitch*70,r*3,r*1.5);
  ctx.fillStyle='#5a4028'; ctx.fillRect(-r*1.5,h.pitch*70,r*3,r*1.5);
  ctx.strokeStyle='#fff'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(-r,h.pitch*70); ctx.lineTo(r,h.pitch*70); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle='rgba(159,232,255,0.85)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.arc(cx,cy,r,0,7); ctx.stroke();
  ctx.strokeStyle='#ffd23e'; ctx.lineWidth=4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(cx-26,cy); ctx.lineTo(cx-9,cy); ctx.lineTo(cx,cy+7); ctx.lineTo(cx+9,cy); ctx.lineTo(cx+26,cy); ctx.stroke();
  ctx.fillStyle='#bfe6ff'; ctx.font='bold 11px system-ui'; ctx.textAlign='center'; ctx.fillText('ATTITUDE',cx,cy+r-8);
}
function minimap(ctx,S){
  const x=W-218,y=104,w=196,hh=252;
  panel(ctx,x,y,w,hh);
  const mx=wx=>x+w/2+wx*0.085, mz=wz=>y+hh-18-(wz+800)*0.062;
  ctx.strokeStyle='rgba(80,170,230,0.85)'; ctx.lineWidth=13; ctx.lineCap='round';
  ctx.beginPath();
  for(let z=-800;z<=2600;z+=120){ const px=mx(fjordCenter(z)), py=mz(z); z===-800?ctx.moveTo(px,py):ctx.lineTo(px,py); }
  ctx.stroke();
  ctx.fillStyle='#ffd98a'; ctx.font='bold 12px system-ui'; ctx.textAlign='left'; ctx.fillText('FJORD MAP',x+12,y+20);
  for(const p of PADS){ ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(mx(p.x),mz(p.z),5,0,7); ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='bold 10px system-ui'; ctx.fillText('H',mx(p.x)-3,mz(p.z)+3.5); }
  const tg=targetOf(S);
  ctx.strokeStyle='#3dffc8'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.arc(mx(tg.x),mz(tg.z),9+3*Math.sin(S.animT*4),0,7); ctx.stroke();
  const h=S.heli;
  ctx.save(); ctx.translate(mx(h.x),mz(h.z)); ctx.rotate(h.heading);
  ctx.fillStyle='#ff7a1a'; ctx.beginPath(); ctx.moveTo(0,-11); ctx.lineTo(7,8); ctx.lineTo(0,4); ctx.lineTo(-7,8); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function drawHUD(ctx,S){
  const h=S.heli;
  const altFt=Math.round(aglOf(h)*3.28), spdKt=Math.round(speedOf(h)*1.94), hdg=Math.round(deg(h.heading));
  bigStat(ctx,18,16,'ALTITUDE',String(altFt),'ft');
  bigStat(ctx,W-18,16,'SPEED',String(spdKt),'kt','right');
  // heading + compass strip top centre
  panel(ctx,W/2-230,16,460,74);
  ctx.textAlign='center'; ctx.fillStyle='#8fd8ff'; ctx.font='bold 14px system-ui';
  ctx.fillText('HEADING',W/2,38);
  ctx.fillStyle='#fff'; ctx.font='bold 34px system-ui';
  ctx.fillText(String(hdg).padStart(3,'0')+'°',W/2,72);
  ctx.font='bold 14px system-ui';
  for(let d=-60;d<=60;d+=15){
    const hd=((hdg+d)%360+360)%360, x=W/2+d*3.1;
    ctx.fillStyle=d===0?'#ffd23e':'#9fc6e8';
    const label=hd===0?'N':hd===90?'E':hd===180?'S':hd===270?'W':(hd%30===0?String(hd/10):'');
    if(Math.abs(d)>18) ctx.fillText(label,x,58);
    ctx.fillRect(x-1,80,2,7);
  }
  // objective banner
  panel(ctx,W/2-330,100,660,46,23);
  ctx.fillStyle='#3dffc8'; ctx.font='bold 20px system-ui'; ctx.textAlign='center';
  ctx.fillText('◎ '+S.objective,W/2,130);
  // score / timer / mission progress
  panel(ctx,18,104,252,96);
  ctx.textAlign='left'; ctx.fillStyle='#ffd98a'; ctx.font='bold 17px system-ui';
  ctx.fillText(MISSIONS[S.mission].name,34,130);
  ctx.fillStyle='#fff'; ctx.font='bold 24px system-ui';
  ctx.fillText('SCORE '+S.score,34,160);
  ctx.font='bold 18px system-ui'; ctx.fillStyle='#bfe6ff';
  const prog=S.mission===0?`Rescued ${S.boats.filter(b=>b.rescued).length}/3 · aboard ${S.aboard}`
    :S.mission===1?`Crates delivered ${S.delivered}/3`:`Rings ${S.ringIdx}/8`;
  ctx.fillText('⏱ '+fmtTime(S.time)+'   '+prog,34,186);
  minimap(ctx,S);
  // next-target arrow + distance
  const tg=targetOf(S);
  const dx=tg.x-h.x, dz=tg.z-h.z, distM=Math.round(Math.hypot(dx,dz));
  const rel=wrapAngle(Math.atan2(dx,dz)-h.heading);
  panel(ctx,W/2-190,156,380,42,21);
  ctx.save(); ctx.translate(W/2-150,177); ctx.rotate(rel);
  ctx.fillStyle='#3dffc8'; ctx.beginPath(); ctx.moveTo(0,-13); ctx.lineTo(9,9); ctx.lineTo(0,4); ctx.lineTo(-9,9); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle='#fff'; ctx.font='bold 18px system-ui'; ctx.textAlign='left';
  ctx.fillText(tg.label+' · '+distM+' m',W/2-128,184);
  // warnings
  const warns=[];
  if(h.fuel<22) warns.push('⚠ LOW FUEL');
  if(h.vy<-16 && aglOf(h)<160) warns.push('⚠ SINK RATE');
  if(aglOf(h)<42 && speedOf(h)>46) warns.push('⚠ TERRAIN');
  if(h.hull<45) warns.push('⚠ HULL '+Math.round(h.hull)+'%');
  if(S.warn) warns.push(S.warn);
  warns.slice(0,2).forEach((w,i)=>{
    if(S.animT*2%1<0.72){ ctx.fillStyle='rgba(120,10,22,0.82)';
      ctx.beginPath(); ctx.roundRect(W/2-150,208+i*40,300,34,8); ctx.fill();
      ctx.fillStyle='#fff'; ctx.font='bold 20px system-ui'; ctx.textAlign='center'; ctx.fillText(w,W/2,232+i*40); }
  });
  if(S.messageT>0){
    ctx.fillStyle='rgba(7,13,26,0.8)'; ctx.beginPath(); ctx.roundRect(W/2-300,292,600,44,22); ctx.fill();
    ctx.fillStyle='#ffd98a'; ctx.font='bold 22px system-ui'; ctx.textAlign='center';
    ctx.fillText(S.message,W/2,321);
  }
  // bottom instrument panel: lit round gauges
  ctx.fillStyle='rgba(6,10,20,0.88)'; ctx.fillRect(0,H-118,W,118);
  ctx.strokeStyle='rgba(120,200,240,0.5)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0,H-118); ctx.lineTo(W,H-118); ctx.stroke();
  const gy=H-59;
  attitude(ctx,86,gy,50,S);
  gauge(ctx,212,gy,50,'ALT ft',altFt/1600,String(altFt),'#3dffc8');
  gauge(ctx,338,gy,50,'SPEED kt',spdKt/180,String(spdKt),'#ffd23e');
  gauge(ctx,464,gy,50,'V/S',0.5+h.vy/70,(h.vy>=0?'+':'')+Math.round(h.vy*3.28),'#9fe8ff');
  gauge(ctx,590,gy,50,'FUEL',h.fuel/100,Math.round(h.fuel)+'%',h.fuel<22?'#ff4d5e':'#ffb347');
  gauge(ctx,716,gy,50,'HULL',h.hull/100,Math.round(h.hull)+'%',h.hull<45?'#ff4d5e':'#3dffc8');
  // collective bar
  ctx.fillStyle='#bfe6ff'; ctx.font='bold 13px system-ui'; ctx.textAlign='left';
  ctx.fillText('COLLECTIVE  W/S · wheel',792,H-96);
  ctx.fillStyle='#16233c'; ctx.beginPath(); ctx.roundRect(792,H-86,300,26,8); ctx.fill();
  const cg=ctx.createLinearGradient(792,0,1092,0); cg.addColorStop(0,'#25e6c8'); cg.addColorStop(1,'#ffb347');
  ctx.fillStyle=cg; ctx.beginPath(); ctx.roundRect(792,H-86,300*h.collective,26,8); ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.6)'; ctx.beginPath();
  ctx.moveTo(792+300*0.42,H-90); ctx.lineTo(792+300*0.42,H-56); ctx.stroke();
  ctx.fillStyle='#8fd8ff'; ctx.font='bold 14px system-ui';
  ctx.fillText(h.landed?'● ON GROUND — raise collective (W) to lift':'● AIRBORNE',792,H-34);
  ctx.fillStyle='#7fa8c8'; ctx.font='14px system-ui'; ctx.textAlign='right';
  ctx.fillText('Arrows/A,D tilt · Q/E yaw · SPACE winch · C camera · P pause · H help',W-18,H-12);
}
function dim(ctx,a=0.45){ ctx.fillStyle=`rgba(4,8,20,${a})`; ctx.fillRect(0,0,W,H); }
export function drawTitle(ctx,S){
  dim(ctx,0.34);
  ctx.textAlign='center';
  ctx.fillStyle='#3dffc8'; ctx.font='bold 26px system-ui';
  ctx.fillText('✦  SEARCH & RESCUE  ·  NIGHT SHIFT  ✦',W/2,86);
  ctx.shadowColor='rgba(61,255,200,0.65)'; ctx.shadowBlur=26;
  ctx.fillStyle='#fff'; ctx.font='bold 84px system-ui';
  ctx.fillText('AURORA RESCUE',W/2,168);
  ctx.shadowBlur=0;
  ctx.fillStyle='#ffd98a'; ctx.font='bold 30px system-ui';
  ctx.fillText('Night Winch over the Fjord',W/2,212);
  MISSIONS.forEach((m,i)=>{
    const x=W/2-480+i*330, y=252;
    ctx.fillStyle=S.selected===i?'rgba(16,52,66,0.92)':'rgba(8,16,32,0.85)';
    ctx.strokeStyle=S.selected===i?'#3dffc8':'rgba(120,200,240,0.5)'; ctx.lineWidth=S.selected===i?3.4:1.8;
    ctx.beginPath(); ctx.roundRect(x,y,300,150,16); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#fff'; ctx.font='bold 21px system-ui'; ctx.fillText(m.name,x+150,y+42);
    ctx.fillStyle='#c8e4f8'; ctx.font='16px system-ui';
    m.desc.split('\n').forEach((ln,j)=>ctx.fillText(ln,x+150,y+76+j*24));
    ctx.fillStyle='#ffd23e'; ctx.font='bold 16px system-ui';
    ctx.fillText('Press '+(i+1)+' or click',x+150,y+134);
  });
  panel(ctx,W/2-480,428,960,128);
  ctx.fillStyle='#fff'; ctx.font='bold 20px system-ui';
  ctx.fillText('HOW TO FLY',W/2,460);
  ctx.fillStyle='#c8e4f8'; ctx.font='18px system-ui';
  ctx.fillText('W / S collective (climb · sink)      ↑ ↓ ← → or A/D cyclic tilt      Q / E yaw pedals',W/2,492);
  ctx.fillText('SPACE winch / sling crate      Mouse drag = cyclic      Wheel = collective',W/2,522);
  ctx.fillText('C camera · L searchlight · P pause · R restart · M mute · H help',W/2,548);
  ctx.fillStyle='#3dffc8'; ctx.font='bold 24px system-ui';
  ctx.fillText('▶  ENTER — start selected mission',W/2,600);
}
export function drawDebrief(ctx,S){
  dim(ctx,0.42); panel(ctx,W/2-330,86,660,372,20);
  ctx.textAlign='center';
  ctx.fillStyle='#3dffc8'; ctx.font='bold 30px system-ui'; ctx.fillText('MISSION COMPLETE',W/2,142);
  ctx.fillStyle='#fff'; ctx.font='bold 52px system-ui'; ctx.fillText(MISSIONS[S.mission].name.split('· ')[1],W/2,200);
  ctx.font='64px system-ui';
  ctx.fillText('★★★'.slice(0,S.stars)+'☆☆☆'.slice(0,3-S.stars),W/2,272);
  ctx.fillStyle='#ffd98a'; ctx.font='bold 36px system-ui'; ctx.fillText('SCORE  '+S.score,W/2,326);
  ctx.fillStyle='#c8e4f8'; ctx.font='21px system-ui';
  ctx.fillText('Time '+fmtTime(S.time)+'   ·   Fuel left '+Math.round(S.heli.fuel)+'%   ·   Hull '+Math.round(S.heli.hull)+'%',W/2,366);
  ctx.fillText(S.mission===0?'Every survivor is safe at the hospital.':S.mission===1?'The lighthouse keeper sends thanks.':'The aurora patrol is complete.',W/2,398);
  ctx.fillStyle='#3dffc8'; ctx.font='bold 23px system-ui';
  ctx.fillText('ENTER next mission · R fly again · ESC title',W/2,440);
}
export function drawCrash(ctx,S){
  dim(ctx,0.55); panel(ctx,W/2-330,150,660,360,20);
  ctx.textAlign='center';
  ctx.fillStyle='#ff4d5e'; ctx.font='bold 58px system-ui'; ctx.fillText('✖  AIRCRAFT DOWN',W/2,238);
  ctx.fillStyle='#fff'; ctx.font='22px system-ui';
  ctx.fillText(S.crashReason||'The helicopter was lost.',W/2,292);
  ctx.fillStyle='#c8e4f8'; ctx.font='20px system-ui';
  ctx.fillText('Score '+S.score+'   ·   Time '+fmtTime(S.time),W/2,340);
  ctx.fillText('Tip: flare with ↓, keep sink under 500 ft/min near the ground,',W/2,386);
  ctx.fillText('and use the ground-effect cushion — hover, then settle gently.',W/2,416);
  ctx.fillStyle='#3dffc8'; ctx.font='bold 24px system-ui';
  ctx.fillText('R retry mission · ESC title',W/2,474);
}
export function drawOverlay(ctx,S){
  if(S.paused){ dim(ctx,0.5); ctx.textAlign='center'; ctx.fillStyle='#fff';
    ctx.font='bold 64px system-ui'; ctx.fillText('⏸ PAUSED',W/2,330);
    ctx.font='22px system-ui'; ctx.fillStyle='#c8e4f8'; ctx.fillText('P resume · R restart · ESC title',W/2,386); }
  if(S.help){ dim(ctx,0.55); panel(ctx,W/2-400,110,800,470,18); ctx.textAlign='center';
    ctx.fillStyle='#fff'; ctx.font='bold 36px system-ui'; ctx.fillText('PILOT HANDBOOK',W/2,168);
    ctx.fillStyle='#c8e4f8'; ctx.font='20px system-ui';
    ['W/S or mouse wheel — collective: climb and sink',
     'Arrow keys / A,D or mouse drag — cyclic tilt: move',
     'Q / E — yaw pedals: turn the nose',
     'SPACE — lower winch over a boat / sling & drop crates',
     'Hover slowly (under 30 kt) for winch work.',
     'Land gently on a glowing H pad: slow, flat, low sink.',
     'Watch FUEL, HULL, SINK RATE and TERRAIN warnings.',
     'C camera · L searchlight · M mute · P pause · R restart',
    ].forEach((ln,i)=>ctx.fillText(ln,W/2,222+i*40));
    ctx.fillStyle='#3dffc8'; ctx.font='bold 21px system-ui'; ctx.fillText('H close',W/2,552); }
}
