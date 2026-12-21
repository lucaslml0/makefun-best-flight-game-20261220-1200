// Keyboard + mouse cyclic. Mouse drag/move tilts the stick, wheel is collective.
export const input = { keys:{}, mouseX:0, mouseY:0, mouseActive:false, wheel:0, clicked:null };
export function attachInput(canvas, onAction){
  addEventListener('keydown', e=>{
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if(!e.repeat){ input.keys[e.code]=true; onAction(e.code); }
  });
  addEventListener('keyup', e=>{ input.keys[e.code]=false; });
  let dragging=false, sx=0, sy=0;
  canvas.addEventListener('pointerdown', e=>{ dragging=true; sx=e.clientX; sy=e.clientY;
    const r=canvas.getBoundingClientRect();
    input.clicked={ x:(e.clientX-r.left)/r.width*1280, y:(e.clientY-r.top)/r.height*720 }; });
  addEventListener('pointerup', ()=>{ dragging=false; input.mouseActive=false; input.mouseX=0; input.mouseY=0; });
  addEventListener('pointermove', e=>{
    if(!dragging) return;
    input.mouseActive=true;
    input.mouseX=Math.max(-1,Math.min(1,(e.clientX-sx)/130));
    input.mouseY=Math.max(-1,Math.min(1,(e.clientY-sy)/130));
  });
  canvas.addEventListener('contextmenu', e=>e.preventDefault());
  canvas.addEventListener('wheel', e=>{ e.preventDefault(); input.wheel += (e.deltaY<0?1:-1)*0.06; }, {passive:false});
}
export const down = (...codes)=>codes.some(c=>input.keys[c]);
