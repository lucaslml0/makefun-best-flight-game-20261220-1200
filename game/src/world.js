// The fjord: a winding water channel between pine slopes, a village, a lighthouse.
import { mulberry, clamp } from './config.js';
export const fjordCenter = z => 130*Math.sin(z*0.0011) + 60*Math.sin(z*0.00037+1.7);
export function terrainH(x,z){
  const d = Math.abs(x - fjordCenter(z));
  for(const p of PADS){ const pd=Math.hypot(x-p.x,z-p.z); if(pd<60) return p.y; } // pad shelves first
  if(d < 210) return 0;                       // open water
  const t = clamp((d-210)/520, 0, 1);
  let h = t*t*340 + 26*Math.sin(z*0.004+x*0.002)*t;
  // flatten shelves for the village / hospital / lighthouse pads
  for(const p of PADS){ const pd=Math.hypot(x-p.x,z-p.z); if(pd<150) h = h*(pd/150) + p.y*(1-pd/150); }
  return Math.max(0,h);
}
export const PADS = [
  { id:'hospital', name:'Hospital Helipad', x:330, z:-520, y:14, r:46, color:'#ff4d5e' },
  { id:'village',  name:'Village Pad',      x:300, z:620,  y:16, r:42, color:'#ffb347' },
  { id:'lighthouse',name:'Lighthouse Pad',  x:-330,z:2050, y:34, r:42, color:'#25e6c8' },
];
export const BOATS = [
  { x:-40, z:180,  name:'Fishing boat "Maren"', bob:0.0 },
  { x:90,  z:980,  name:'Sailboat "Siv"' },
  { x:-120,z:1560, name:'Workboat "Odd"' },
];
export const RINGS = [
  {x:0,z:80,y:150},{x:120,z:520,y:190},{x:-60,z:900,y:160},{x:80,z:1280,y:230},
  {x:-140,z:1650,y:200},{x:40,z:1980,y:260},{x:180,z:1400,y:300},{x:300,z:300,y:180},
];
export const CRATES = [ {x:272,z:590},{x:328,z:592},{x:300,z:648} ];
export function buildWorld(seed){
  const rnd = mulberry(seed*7919+13);
  const houses=[], trees=[], stars=[];
  for(let i=0;i<34;i++){ // village cluster on the east shelf
    const a=rnd()*Math.PI*2, r=60+rnd()*190;
    const x=330+Math.cos(a)*r, z=700+Math.sin(a)*r*1.25;
    if(Math.hypot(x-300,z-620)<70) continue;
    houses.push({x,z,y:terrainH(x,z),w:16+rnd()*14,h:12+rnd()*12,lit:rnd()});
  }
  for(let i=0;i<26;i++){ const x=330+(rnd()-0.5)*260, z=-520+(rnd()-0.5)*300;
    if(Math.hypot(x-330,z+520)<80) continue;
    houses.push({x,z,y:terrainH(x,z),w:18+rnd()*16,h:14+rnd()*18,lit:rnd(),town:true}); }
  for(let i=0;i<520;i++){
    const z=-900+rnd()*3600, side=rnd()<0.5?-1:1;
    const x=fjordCenter(z)+side*(235+rnd()*620);
    trees.push({x,z,y:terrainH(x,z),s:0.7+rnd()*0.9});
  }
  for(let i=0;i<220;i++) stars.push({x:rnd(),y:rnd()*0.55,r:rnd()*1.6+0.4,tw:rnd()*6.28});
  return { houses, trees, stars };
}
