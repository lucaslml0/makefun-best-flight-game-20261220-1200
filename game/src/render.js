// Pseudo-3D canvas rendering: aurora sky, fjord terrain mesh, projected world
// objects and the rescue helicopter in chase / close camera.
import { W,H,PAL,clamp,lerp,deg } from './config.js';
import { terrainH, fjordCenter, PADS } from './world.js';

export function cameraOf(S){
  const h=S.heli, close=S.camera===1;
  const back=close?16:58, up=close?6:20;
  return { x:h.x-Math.sin(h.heading)*back, y:h.y+up, z:h.z-Math.cos(h.heading)*back,
           heading:h.heading, roll:h.roll, pitch:h.pitch, close };
}
export function projector(S){
  const cam=cameraOf(S), focal=760;
  const sh=Math.sin(cam.heading), ch=Math.cos(cam.heading);
  const horizon=H*0.46 + cam.pitch*190 - (S.winch&&S.winch.state!=='stowed'?160:0); // look down at the winch
  return function project(x,y,z){
    const dx=x-cam.x, dz=z-cam.z;
    const f=dx*sh+dz*ch, r=dx*ch-dz*sh;
    if(f<6) return null;
    let sx=W/2 + (r/f)*focal, sy=horizon - ((y-cam.y)/f)*focal;
    // bank the whole world a little around screen centre
    const a=-cam.roll*0.42, cx=W/2, cy=H/2;
    const ox=sx-cx, oy=sy-cy;
    sx=cx+ox*Math.cos(a)-oy*Math.sin(a); sy=cy+ox*Math.sin(a)+oy*Math.cos(a);
    return { x:sx, y:sy, f, s:Math.min(2.4,focal/f) }; // cap near-camera object scale
  };
}
function sky(ctx,S,t){
  const g=ctx.createLinearGradient(0,0,0,H*0.62);
  g.addColorStop(0,PAL.skyTop); g.addColorStop(0.55,PAL.skyMid); g.addColorStop(1,PAL.skyLow);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  const hdg=S.heli.heading;
  for(const st of S.world.stars){
    let x=((st.x - hdg/6.28)%1+1)%1*W, y=st.y*H;
    ctx.globalAlpha=0.45+0.55*Math.abs(Math.sin(t*0.7+st.tw));
    ctx.fillStyle='#eaf4ff'; ctx.beginPath(); ctx.arc(x,y,st.r,0,7); ctx.fill();
  }
  ctx.globalAlpha=1;
  // moon with halo
  const mx=W*0.82-((hdg*90)%160), my=92;
  const halo=ctx.createRadialGradient(mx,my,8,mx,my,90);
  halo.addColorStop(0,'rgba(230,242,255,0.5)'); halo.addColorStop(1,'rgba(230,242,255,0)');
  ctx.fillStyle=halo; ctx.fillRect(mx-95,my-95,190,190);
  ctx.fillStyle='#f2f7ff'; ctx.beginPath(); ctx.arc(mx,my,26,0,7); ctx.fill();
  ctx.fillStyle='rgba(180,200,225,0.55)';
  ctx.beginPath(); ctx.arc(mx-8,my-4,5,0,7); ctx.arc(mx+9,my+8,4,0,7); ctx.fill();
  // aurora ribbons
  for(let band=0;band<3;band++){
    ctx.beginPath();
    for(let x=0;x<=W;x+=16){
      const y=58+band*44+Math.sin(x*0.004+t*0.35+band*1.7)*30+Math.sin(x*0.011-t*0.2)*12;
      x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    for(let x=W;x>=0;x-=16){
      const y=58+band*44+Math.sin(x*0.004+t*0.35+band*1.7)*30+Math.sin(x*0.011-t*0.2)*12+64+band*18;
      ctx.lineTo(x,y);
    }
    ctx.closePath();
    const ag=ctx.createLinearGradient(0,30+band*40,0,210+band*40);
    ag.addColorStop(0,band===1?'rgba(122,92,255,0.30)':'rgba(61,255,200,0.34)');
    ag.addColorStop(1,'rgba(61,255,200,0)');
    ctx.fillStyle=ag; ctx.fill();
  }
  // distant snow peaks, parallax by heading
  ctx.fillStyle='#16264a'; ctx.beginPath(); ctx.moveTo(0,H*0.52);
  for(let x=0;x<=W;x+=40){
    const ph=x*0.006+hdg*2.2;
    ctx.lineTo(x,H*0.52-Math.abs(Math.sin(ph))*95-Math.abs(Math.sin(ph*2.7))*36);
  }
  ctx.lineTo(W,H*0.52); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(223,234,245,0.8)';
  for(let x=20;x<W;x+=80){ const ph=x*0.006+hdg*2.2;
    const y=H*0.52-Math.abs(Math.sin(ph))*95-Math.abs(Math.sin(ph*2.7))*36;
    ctx.beginPath(); ctx.moveTo(x-13,y+17); ctx.lineTo(x,y); ctx.lineTo(x+13,y+17); ctx.closePath(); ctx.fill(); }
}
function ground(ctx,S,project,t){
  const h=S.heli;
  const rows=[]; for(let d=2400;d>=40;d*=0.82) rows.push(d);
  const cols=[]; for(let i=-10;i<=10;i++) cols.push(i*150);
  const fx=Math.sin(h.heading), fz=Math.cos(h.heading), rx=Math.cos(h.heading), rz=-Math.sin(h.heading);
  const pt=(d,c)=>{ const x=h.x+fx*d+rx*c, z=h.z+fz*d+rz*c; return {x,z,y:terrainH(x,z)}; };
  for(let ri=0;ri<rows.length-1;ri++){
    for(let ci=0;ci<cols.length-1;ci++){
      const a=pt(rows[ri],cols[ci]), b=pt(rows[ri],cols[ci+1]), c=pt(rows[ri+1],cols[ci+1]), e=pt(rows[ri+1],cols[ci]);
      const pa=project(a.x,a.y,a.z), pb=project(b.x,b.y,b.z), pc=project(c.x,c.y,c.z), pe=project(e.x,e.y,e.z);
      if(!pa||!pb||!pc||!pe) continue;
      const yAvg=(a.y+b.y+c.y+e.y)/4, water=yAvg<1;
      let col;
      if(water){ const gl=0.5+0.5*Math.sin((a.x+a.z)*0.05+t*1.6);
        col=`rgb(${14+gl*20|0},${64+gl*44|0},${102+gl*56|0})`; }
      else if(yAvg>262) col='#c9d9ea';
      else if(yAvg>150) col='#3a4a6b';
      else if(yAvg>38) col='#1b3a34';
      else col='#17352c';
      ctx.fillStyle=col; ctx.beginPath();
      ctx.moveTo(pa.x,pa.y); ctx.lineTo(pb.x,pb.y); ctx.lineTo(pc.x,pc.y); ctx.lineTo(pe.x,pe.y);
      ctx.closePath(); ctx.fill();
    }
  }
  // moon-glitter lane on the water
  ctx.strokeStyle='rgba(190,225,255,0.35)'; ctx.lineWidth=2;
  for(let d=90;d<1500;d+=70){
    const z=h.z+fz*d, x=fjordCenter(z)+Math.sin(t*2+d)*22;
    const p=project(x,0.6,z); if(!p) continue;
    ctx.beginPath(); ctx.moveTo(p.x-p.s*14,p.y); ctx.lineTo(p.x+p.s*14,p.y); ctx.stroke();
  }
}
function ellipseAt(ctx,p,rx,ry,fill,stroke,lw=2){
  ctx.beginPath(); ctx.ellipse(p.x,p.y,Math.max(1,rx),Math.max(0.6,ry),0,0,7);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}
}
function objects(ctx,S,project,t){
  const items=[];
  const add=(x,y,z,fn)=>{ const p=project(x,y,z); if(p&&p.f<2600) items.push({p,fn}); };
  for(const tr of S.world.trees) add(tr.x,tr.y,tr.z,p=>{
    const s=p.s*tr.s; if(s<0.25)return;
    ctx.fillStyle='#0f2c22';
    ctx.beginPath(); ctx.moveTo(p.x-9*s,p.y); ctx.lineTo(p.x,p.y-34*s); ctx.lineTo(p.x+9*s,p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(223,234,245,0.75)';
    ctx.beginPath(); ctx.moveTo(p.x-4*s,p.y-20*s); ctx.lineTo(p.x,p.y-34*s); ctx.lineTo(p.x+4*s,p.y-20*s); ctx.closePath(); ctx.fill();
  });
  for(const hs of S.world.houses) add(hs.x,hs.y,hs.z,p=>{
    const s=p.s; if(s<0.2)return; const w=hs.w*s, hh=hs.h*s;
    ctx.fillStyle=hs.town?'#27334f':'#3a2f3d'; ctx.fillRect(p.x-w/2,p.y-hh,w,hh);
    ctx.fillStyle='#141c30'; ctx.beginPath();
    ctx.moveTo(p.x-w/2-3*s,p.y-hh); ctx.lineTo(p.x,p.y-hh-9*s); ctx.lineTo(p.x+w/2+3*s,p.y-hh); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,205,120,0.95)';
    const n=2+(hs.lit*3|0);
    for(let i=0;i<n;i++) ctx.fillRect(p.x-w/2+4*s+i*(w/Math.max(2,n)), p.y-hh+5*s+(i%2)*7*s, Math.max(1.4,3.4*s), Math.max(1.4,4.4*s));
  });
  // lighthouse with rotating beam
  add(-392,34,2090,p=>{ const s=p.s;
    ctx.fillStyle='#e8eef4'; ctx.beginPath();
    ctx.moveTo(p.x-11*s,p.y); ctx.lineTo(p.x-7*s,p.y-86*s); ctx.lineTo(p.x+7*s,p.y-86*s); ctx.lineTo(p.x+11*s,p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#d8404f';
    ctx.fillRect(p.x-9.4*s,p.y-58*s,18.8*s,13*s); ctx.fillRect(p.x-8*s,p.y-30*s,16*s,13*s);
    ctx.fillStyle='#ffd98a'; ctx.beginPath(); ctx.arc(p.x,p.y-92*s,7*s,0,7); ctx.fill();
    const ba=t*0.55;
    const bg=ctx.createLinearGradient(p.x,p.y-92*s,p.x+Math.cos(ba)*420*s,p.y-92*s+Math.sin(ba)*70*s);
    bg.addColorStop(0,'rgba(255,230,160,0.55)'); bg.addColorStop(1,'rgba(255,230,160,0)');
    ctx.fillStyle=bg; ctx.beginPath(); ctx.moveTo(p.x,p.y-92*s);
    ctx.lineTo(p.x+Math.cos(ba)*430*s,p.y-120*s+Math.sin(ba)*70*s);
    ctx.lineTo(p.x+Math.cos(ba)*430*s,p.y-64*s+Math.sin(ba)*70*s); ctx.closePath(); ctx.fill();
  });
  // hospital building with red cross
  add(392,14,-580,p=>{ const s=p.s;
    ctx.fillStyle='#2b3a58'; ctx.fillRect(p.x-46*s,p.y-64*s,92*s,64*s);
    ctx.fillStyle='rgba(255,215,150,0.9)';
    for(let i=0;i<5;i++)for(let j=0;j<3;j++) ctx.fillRect(p.x-38*s+i*17*s,p.y-54*s+j*17*s,8*s,9*s);
    ctx.fillStyle='#ff4d5e'; ctx.fillRect(p.x-4*s,p.y-84*s,8*s,24*s); ctx.fillRect(p.x-12*s,p.y-76*s,24*s,8*s);
  });
  for(const pad of PADS) add(pad.x,pad.y+0.6,pad.z,p=>{
    ellipseAt(ctx,p,pad.r*p.s,pad.r*p.s*0.34,'#1c2739',pad.color,Math.max(1.5,2.4*p.s));
    ellipseAt(ctx,p,pad.r*0.62*p.s,pad.r*0.21*p.s,null,'rgba(255,255,255,0.55)',1.4);
    ctx.fillStyle='#fff'; ctx.font=`bold ${Math.max(9,26*p.s)}px system-ui`; ctx.textAlign='center';
    ctx.fillText('H',p.x,p.y+8*p.s);
    const pulse=0.5+0.5*Math.sin(t*3);
    ellipseAt(ctx,p,(pad.r+8+pulse*7)*p.s,(pad.r+8+pulse*7)*p.s*0.34,null,pad.color,2);
  });
  for(const b of S.boats||[]) add(b.x,0,b.z,p=>{ const s=p.s, bob=Math.sin(t*1.4+b.z)*2*s;
    ellipseAt(ctx,p,52*s,10*s,'rgba(120,200,255,0.20)');
    ctx.fillStyle=b.rescued?'#33506b':'#7a3b2e'; ctx.beginPath();
    ctx.moveTo(p.x-34*s,p.y+bob); ctx.lineTo(p.x+38*s,p.y+bob); ctx.lineTo(p.x+26*s,p.y+11*s+bob); ctx.lineTo(p.x-24*s,p.y+11*s+bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#e8eef4'; ctx.fillRect(p.x-10*s,p.y-17*s+bob,24*s,17*s);
    ctx.strokeStyle='#cfd9e4'; ctx.lineWidth=Math.max(1,2*s);
    ctx.beginPath(); ctx.moveTo(p.x+16*s,p.y+bob); ctx.lineTo(p.x+16*s,p.y-42*s+bob); ctx.stroke();
    if(!b.rescued){
      ctx.fillStyle='#ffd23e'; ctx.beginPath(); ctx.arc(p.x-20*s,p.y-12*s+bob,4.4*s,0,7); ctx.fill();
      ctx.strokeStyle='rgba(255,210,62,'+(0.5+0.5*Math.sin(t*4))+')'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(p.x,p.y-10*s+bob,(30+7*Math.sin(t*4))*s,0,7); ctx.stroke();
      // waving survivor
      ctx.strokeStyle='#ffe08a'; ctx.lineWidth=Math.max(1.4,3*s);
      ctx.beginPath(); ctx.moveTo(p.x-20*s,p.y-6*s+bob); ctx.lineTo(p.x-20*s,p.y-18*s+bob);
      ctx.lineTo(p.x-27*s,p.y-27*s+Math.sin(t*7)*3*s); ctx.stroke();
    }
  });
  for(const c of S.crates||[]){ if(c.state!=='waiting') continue;
    add(c.x,20,c.z,p=>{ const s=p.s;
      ctx.fillStyle='#c98a3a'; ctx.fillRect(p.x-11*s,p.y-11*s,22*s,22*s);
      ctx.strokeStyle='#7a4d16'; ctx.lineWidth=Math.max(1,2*s); ctx.strokeRect(p.x-11*s,p.y-11*s,22*s,22*s);
      ctx.beginPath(); ctx.moveTo(p.x-11*s,p.y-11*s); ctx.lineTo(p.x+11*s,p.y+11*s);
      ctx.moveTo(p.x+11*s,p.y-11*s); ctx.lineTo(p.x-11*s,p.y+11*s); ctx.stroke();
    }); }
  if(S.mission===2) (S.rings||[]).forEach((r,i)=>{ if(r.done) return;
    add(r.x,r.y,r.z,p=>{ const s=p.s, active=i===S.ringIdx;
      ctx.strokeStyle=active?'#3dffc8':'rgba(122,92,255,0.75)';
      ctx.lineWidth=Math.max(2,(active?7:4)*s);
      ctx.shadowColor=ctx.strokeStyle; ctx.shadowBlur=active?22:8;
      ctx.beginPath(); ctx.ellipse(p.x,p.y,50*s,50*s,0,0,7); ctx.stroke(); ctx.shadowBlur=0;
      ctx.fillStyle='#fff'; ctx.font=`bold ${Math.max(10,24*s)}px system-ui`; ctx.textAlign='center';
      ctx.fillText(String(i+1),p.x,p.y-56*s);
    }); });
  items.sort((a,b)=>b.p.f-a.p.f).forEach(it=>it.fn(it.p));
}
export function drawHeli(ctx,S,t,project){
  const h=S.heli, close=S.camera===1;
  let cx=W/2, cy=close?H*0.66:H*0.58, sc=close?1.55:1.0;
  if(S.screen==='title'){ cx=188; cy=614; sc=0.58; }
  if(S.screen==='debrief'||S.screen==='crash'){ cy=H*0.73; sc=0.82; }
  // searchlight cone + pool first (under the airframe)
  if(h.searchlight && !h.landed){
    const gp=project(h.x+Math.sin(h.heading)*46, terrainH(h.x,h.z)+0.8, h.z+Math.cos(h.heading)*46);
    if(gp){
      const g=ctx.createLinearGradient(cx,cy+30*sc,gp.x,gp.y);
      g.addColorStop(0,'rgba(255,244,190,0.5)'); g.addColorStop(1,'rgba(255,244,190,0.03)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(cx-8*sc,cy+26*sc);
      ctx.lineTo(gp.x-58*gp.s*2.2,gp.y); ctx.lineTo(gp.x+58*gp.s*2.2,gp.y); ctx.lineTo(cx+10*sc,cy+26*sc);
      ctx.closePath(); ctx.fill();
      ellipseAt(ctx,gp,64*gp.s*2.2,20*gp.s*2.2,'rgba(255,240,180,0.30)');
    }
  }
  // rotor-wash rings when low over water
  const agl=h.y-terrainH(h.x,h.z);
  if(!h.landed && agl<70 && terrainH(h.x,h.z)<1){
    const p=project(h.x,0.8,h.z);
    if(p) for(let i=0;i<3;i++){ const rr=((t*46+i*30)%90)+18;
      ellipseAt(ctx,p,rr*p.s*2.4,rr*p.s*0.8,null,'rgba(190,230,255,'+(0.4-rr/260)+')',2); }
  }
  // winch cable + survivor / slung crate
  const cableLen = S.winch.state!=='stowed' ? Math.max(30,S.winch.len*2.6) : (S.cargo?86:0);
  if(cableLen>0){
    const sway=Math.sin(t*1.8)*10 - h.roll*46;
    ctx.strokeStyle='#e8f2fa'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(cx+34*sc,cy+18*sc);
    ctx.quadraticCurveTo(cx+34*sc+sway*0.4,cy+cableLen*0.6,cx+34*sc+sway,cy+cableLen); ctx.stroke();
    const ex=cx+34*sc+sway, ey=cy+cableLen;
    if(S.cargo){ ctx.fillStyle='#c98a3a'; ctx.fillRect(ex-17,ey,34,30);
      ctx.strokeStyle='#7a4d16'; ctx.strokeRect(ex-17,ey,34,30);
      ctx.beginPath(); ctx.moveTo(ex-17,ey); ctx.lineTo(ex+17,ey+30); ctx.moveTo(ex+17,ey); ctx.lineTo(ex-17,ey+30); ctx.stroke();
    } else if(S.winch.state==='raising'||S.winch.state==='lowering'){
      ctx.fillStyle='#ffd23e'; ctx.beginPath(); ctx.arc(ex,ey+8,8,0,7); ctx.fill(); // helmet
      ctx.strokeStyle='#ff7a1a'; ctx.lineWidth=6; ctx.beginPath();
      ctx.moveTo(ex,ey+15); ctx.lineTo(ex,ey+40);
      ctx.moveTo(ex,ey+22); ctx.lineTo(ex-13,ey+8); ctx.moveTo(ex,ey+22); ctx.lineTo(ex+13,ey+10);
      ctx.moveTo(ex,ey+40); ctx.lineTo(ex-10,ey+60); ctx.moveTo(ex,ey+40); ctx.lineTo(ex+11,ey+58); ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(h.roll*0.55); ctx.scale(sc,sc);
  ctx.scale(1,1-Math.abs(h.pitch)*0.14);
  // tail boom + fin + tail rotor
  ctx.fillStyle=PAL.heliWhite; ctx.beginPath();
  ctx.moveTo(-6,-16); ctx.lineTo(-118,-34); ctx.lineTo(-124,-22); ctx.lineTo(-8,4); ctx.closePath(); ctx.fill();
  ctx.fillStyle=PAL.heli; ctx.beginPath();
  ctx.moveTo(-118,-34); ctx.lineTo(-132,-62); ctx.lineTo(-116,-64); ctx.lineTo(-106,-36); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(-124,-46); ctx.rotate(h.rotor*3.1);
  ctx.strokeStyle='rgba(230,240,250,0.85)'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.moveTo(0,-24); ctx.lineTo(0,24); ctx.moveTo(-5,0); ctx.lineTo(5,0); ctx.stroke(); ctx.restore();
  ctx.fillStyle=PAL.heli; ctx.fillRect(-96,-30,34,9); // tail stripe
  // fuselage
  const fg=ctx.createLinearGradient(0,-52,0,44);
  fg.addColorStop(0,'#ffffff'); fg.addColorStop(0.45,'#f0f3f6'); fg.addColorStop(0.52,PAL.heli); fg.addColorStop(1,'#c6530d');
  ctx.fillStyle=fg; ctx.beginPath();
  ctx.moveTo(-34,-38); ctx.quadraticCurveTo(38,-52,72,-24);
  ctx.quadraticCurveTo(96,-4,82,22); ctx.quadraticCurveTo(60,44,8,44);
  ctx.quadraticCurveTo(-38,42,-46,8); ctx.quadraticCurveTo(-50,-22,-34,-38); ctx.closePath(); ctx.fill();
  // cockpit glass with lit instruments glow
  const gg=ctx.createLinearGradient(0,-44,0,4);
  gg.addColorStop(0,'#9fe8ff'); gg.addColorStop(0.5,'#1d4e6e'); gg.addColorStop(1,'#0d2c44');
  ctx.fillStyle=gg; ctx.beginPath();
  ctx.moveTo(16,-42); ctx.quadraticCurveTo(58,-44,76,-20); ctx.quadraticCurveTo(84,-6,72,2);
  ctx.lineTo(22,0); ctx.quadraticCurveTo(10,-22,16,-42); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(61,255,200,0.85)';
  for(let i=0;i<4;i++) ctx.fillRect(30+i*11,-8,6,4);
  ctx.fillStyle='rgba(255,179,71,0.9)'; ctx.fillRect(34,-16,26,3);
  // cabin windows + rescue stripe + cross
  ctx.fillStyle='#173a56';
  ctx.fillRect(-28,-34,17,17); ctx.fillRect(-6,-36,17,17);
  ctx.fillStyle='rgba(159,232,255,0.7)'; ctx.fillRect(-26,-32,13,5); ctx.fillRect(-4,-34,13,5);
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(-16,18,13,0,7); ctx.fill();
  ctx.fillStyle='#ff4d5e'; ctx.fillRect(-19,9,6,18); ctx.fillRect(-25,15,18,6);
  ctx.fillStyle='#10233c'; ctx.font='bold 13px system-ui'; ctx.textAlign='left';
  ctx.fillText('RESCUE',16,26);
  // engine deck + mast
  ctx.fillStyle='#39465e'; ctx.fillRect(-24,-56,52,12);
  ctx.fillStyle='#222d42'; ctx.fillRect(-3,-68,7,14);
  // skids
  ctx.strokeStyle='#1c2739'; ctx.lineWidth=5; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-34,40); ctx.lineTo(-30,58); ctx.moveTo(38,40); ctx.lineTo(44,58);
  ctx.moveTo(-52,60); ctx.lineTo(66,60); ctx.quadraticCurveTo(80,60,82,50); ctx.stroke();
  // nav lights
  ctx.fillStyle=(t*1.6%1<0.5)?'#ff4d5e':'#7a1620';
  ctx.beginPath(); ctx.arc(-130,-62,4.5,0,7); ctx.fill();
  ctx.fillStyle='#3dffc8'; ctx.beginPath(); ctx.arc(84,10,4,0,7); ctx.fill();
  // main rotor blur disc + blades
  ctx.fillStyle='rgba(210,230,248,0.28)';
  ctx.beginPath(); ctx.ellipse(0,-70,168,17,0,0,7); ctx.fill();
  ctx.strokeStyle='rgba(225,240,252,0.55)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(0,-70,168,17,0,0,7); ctx.stroke();
  ctx.save(); ctx.translate(0,-70); ctx.rotate(Math.sin(h.rotor)*0.05);
  const bl=Math.cos(h.rotor);
  ctx.strokeStyle='rgba(24,34,52,0.9)'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(-168*bl,-8*Math.sin(h.rotor)); ctx.lineTo(168*bl,8*Math.sin(h.rotor)); ctx.stroke();
  ctx.strokeStyle='rgba(24,34,52,0.45)'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.moveTo(-120*Math.sin(h.rotor),10*bl); ctx.lineTo(120*Math.sin(h.rotor),-10*bl); ctx.stroke();
  ctx.restore();
  ctx.fillStyle='#ffd23e'; ctx.beginPath(); ctx.arc(0,-70,7,0,7); ctx.fill();
  ctx.restore();
  if(S.shake>0){ /* shake applied by caller via translate */ }
}
export function drawScene(ctx,S){
  const t=S.animT;
  ctx.save();
  if(S.shake>0) ctx.translate((Math.sin(t*71)*9*S.shake),(Math.cos(t*83)*7*S.shake));
  sky(ctx,S,t);
  const project=projector(S);
  ground(ctx,S,project,t);
  objects(ctx,S,project,t);
  drawHeli(ctx,S,t,project);
  if(S.snow && S.screen==='play'){
    ctx.fillStyle='rgba(240,248,255,0.85)';
    for(let i=0;i<170;i++){
      const x=((i*137.5 + t*(90+i%40))% (W+60))-30;
      const y=((i*89.3 + t*(130+i%70))% (H+40))-20;
      ctx.beginPath(); ctx.arc(x,y,1.4+(i%3),0,7); ctx.fill();
    }
  }
  ctx.restore();
  return project;
}
export { deg };
