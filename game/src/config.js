// Aurora Rescue: Night Winch over the Fjord — shared constants and helpers.
export const W = 1280, H = 720;
export const GAME_TITLE = 'Aurora Rescue — Night Winch over the Fjord';
export const PAL = {
  skyTop:'#070b24', skyMid:'#10204a', skyLow:'#1d3a5f', aurora:'#3dffc8', aurora2:'#7a5cff',
  water:'#0a2e4a', waterHi:'#2e7fa8', snow:'#dfeaf5', pine:'#123528', rock:'#2a3550',
  warm:'#ffb347', heli:'#ff7a1a', heliWhite:'#f4f6f8', teal:'#25e6c8', red:'#ff4d5e',
  panel:'#0b1220', gauge:'#9fe8ff'
};
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const dist2=(ax,az,bx,bz)=>{const dx=ax-bx,dz=az-bz;return Math.hypot(dx,dz);};
export const wrapAngle=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
export const deg=r=>((r*180/Math.PI)%360+360)%360;
export function mulberry(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export const fmtTime=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
