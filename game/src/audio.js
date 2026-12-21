// Synthesised WebAudio: rotor thump, wind, winch, chimes. No audio files.
let ctx=null, master=null, rotorOsc=null, rotorGain=null, windGain=null, muted=false;
export function initAudio(){
  if(ctx) { if(ctx.state==='suspended') ctx.resume(); return; }
  try{
    ctx = new (window.AudioContext||window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted?0:0.55; master.connect(ctx.destination);
    rotorOsc = ctx.createOscillator(); rotorOsc.type='sawtooth'; rotorOsc.frequency.value=38;
    const lp = ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=220;
    rotorGain = ctx.createGain(); rotorGain.gain.value=0;
    rotorOsc.connect(lp).connect(rotorGain).connect(master); rotorOsc.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate);
    const d = buf.getChannelData(0); let last=0;
    for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[i]=last*3.2; }
    const src = ctx.createBufferSource(); src.buffer=buf; src.loop=true;
    const bp = ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=480; bp.Q.value=0.6;
    windGain = ctx.createGain(); windGain.gain.value=0;
    src.connect(bp).connect(windGain).connect(master); src.start();
  }catch(e){ ctx=null; }
}
export function setMuted(m){ muted=m; if(master) master.gain.value=m?0:0.5; }
export function updateAudio(collective, speed, flying){
  if(!ctx) return;
  const t=ctx.currentTime;
  rotorGain.gain.setTargetAtTime(flying?0.05+collective*0.10:0, t, 0.15);
  rotorOsc.frequency.setTargetAtTime(30+collective*26, t, 0.2);
  windGain.gain.setTargetAtTime(Math.min(0.14, speed*0.0012), t, 0.3);
}
function tone(f0,f1,dur,type='sine',vol=0.2,delay=0){
  if(!ctx) return; const t=ctx.currentTime+delay;
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g).connect(master); o.start(t); o.stop(t+dur+0.05);
}
export const sfx = {
  chime(){ tone(880,880,0.18,'sine',0.18); tone(1318,1318,0.3,'sine',0.16,0.12); },
  ring(){ tone(660,990,0.25,'triangle',0.2); tone(1320,1320,0.3,'sine',0.14,0.1); },
  winch(){ tone(300,520,0.5,'square',0.05); },
  thud(){ tone(90,40,0.35,'sine',0.35); },
  crash(){ tone(160,30,0.9,'sawtooth',0.3); tone(70,24,1.1,'sine',0.4,0.05); },
  warn(){ tone(1046,1046,0.12,'square',0.07); },
  win(){ [523,659,784,1046].forEach((f,i)=>tone(f,f,0.4,'triangle',0.18,i*0.14)); },
  click(){ tone(740,740,0.06,'triangle',0.1); },
};
