// Hold-to-look mouse capture. Touch gestures remain in app.js.
export function installMouseLook({element,doc=globalThis.document,win=globalThis.window,onMove,isPaused=()=>false,onDenied=()=>{}}){
 let held=false,locked=false,pointer=null,lastX=0,lastY=0;
 const listeners=[];
 const listen=(target,type,fn)=>{target.addEventListener(type,fn);listeners.push(()=>target.removeEventListener(type,fn));};
 function stop(){held=false;if(doc.pointerLockElement===element)doc.exitPointerLock();if(pointer!==null&&element.hasPointerCapture?.(pointer))element.releasePointerCapture(pointer);pointer=null;}
 listen(element,'pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||isPaused())return;
  held=true;pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
  try{element.setPointerCapture?.(pointer);}catch{}
  try{element.requestPointerLock?.()?.catch?.(()=>{if(held)onDenied();});}catch{onDenied();}
 });
 listen(doc,'pointerlockchange',()=>{
  const active=doc.pointerLockElement===element;
  if(active&&!held){doc.exitPointerLock();return;}
  if(locked&&!active)stop();
  locked=active;
 });
 listen(doc,'mousemove',e=>{
  if(!held)return;if(isPaused()){stop();return;}
  const active=doc.pointerLockElement===element;
  const dx=active?e.movementX:e.clientX-lastX,dy=active?e.movementY:e.clientY-lastY;
  lastX=e.clientX;lastY=e.clientY;
  if(Number.isFinite(dx)&&Number.isFinite(dy))onMove(dx,dy);
 });
 listen(win,'mouseup',e=>{if(e.button===0)stop();});
 listen(win,'pointerup',e=>{if(e.pointerType==='mouse'&&e.button===0)stop();});
 listen(win,'pointercancel',e=>{if(e.pointerType==='mouse')stop();});
 listen(win,'blur',stop);
 listen(doc,'visibilitychange',()=>{if(doc.hidden)stop();});
 listen(doc,'keydown',e=>{if(e.code==='Escape')stop();});
 return {stop,dispose(){stop();for(const remove of listeners)remove();}};
}
