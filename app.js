/* Experiencia minimalista: escena continua, respaldo automático y música. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('art'),poster=$('poster'),video=$('fallback');
const audio=$('musicAudio'),musicToggle=$('musicToggle');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const compact=window.matchMedia('(max-width:680px)').matches || (navigator.maxTouchPoints||0)>1;
const lowMemory=typeof navigator.deviceMemory==='number' && navigator.deviceMemory<=3;
const density=lowMemory?.42:compact?.55:1;
const initialScale=lowMemory?.9:compact?1.15:1.5;
const duration=typeof ART_DURATION==='number'?ART_DURATION:19.5;
let state={time:reduced?5.5:0,playing:!reduced,offset:0,pitch:.19,zoom:1,glyphs:true};
let mode='loading',renderer=null,worker=null,generation=0,dirty=true,last=0,frameSamples=[],lastAdjust=0,videoToken=0;
const dedication=$('dedication');
let intro=null,introTime=0,introPending=!reduced;

function modeUI(){
 canvas.hidden=mode!=='3d'&&!(mode==='intro'&&renderer);
 video.hidden=mode!=='video';
 poster.hidden=mode!=='static';
 dedication.hidden=mode!=='intro';
}
function beginIntro(){
 if(!introPending)return false;
 introPending=false;
 try{
   intro=createDedication(dedication,density);
   mode='intro';last=0;modeUI();
   return true;
 }catch(error){
   console.warn('No se pudo preparar la dedicatoria.',error);
   return false;
 }
}
function finishIntro(){
 intro=null;
 dedication.width=dedication.height=1;
 if(!renderer){enterVideo();return;}
 mode='3d';last=0;frameSamples=[];lastAdjust=performance.now();dirty=true;modeUI();
 try{renderer.draw(state.time,state);}
 catch(error){renderer=null;enterVideo();}
}
function stopWorker(){if(worker){worker.terminate();worker=null;}generation++;}
function setVideoTime(t){
 if(video.readyState>=1){try{video.currentTime=Math.min(Math.max(0,t),Number.isFinite(video.duration)?Math.max(0,video.duration-.02):duration-.02);}catch{}}
}
async function playVideo(){
 const token=++videoToken;
 if(mode!=='video'||!state.playing||document.hidden)return;
 try{await video.play();if(mode!=='video'||!state.playing||document.hidden)video.pause();}
 catch(e){
   // El navegador puede requerir un gesto: la portada queda visible,
   // y se reintenta cuando el visitante toque la página.
   if(token===videoToken&&mode==='video')console.info('Video: se reintentará con una interacción.',e.name);
 }
}
function enterStatic(){
 ++videoToken;mode='static';video.pause();stopWorker();state.playing=false;modeUI();
}
function enterVideo(){
 stopWorker();
 // Preparar el primer fotograma mientras se escribe la dedicatoria.
 if(introPending)video.preload='auto';
 video.muted=true;video.defaultMuted=true;video.playsInline=true;
 if(!video.getAttribute('src')||video.error){video.src='assets/ramo-respaldo.mp4';video.load();}
 if(beginIntro())return;
 mode='video';modeUI();setVideoTime(state.time);
 if(state.playing)playVideo();else video.pause();
}
function generate(qualityValue,id){
 return new Promise((resolve,reject)=>{
   let timeout=0,settled=false,ownWorker=null;
   const cleanup=()=>{clearTimeout(timeout);if(ownWorker){ownWorker.terminate();if(worker===ownWorker)worker=null;ownWorker=null;}};
   const finish=(fn,value)=>{if(settled)return;settled=true;cleanup();fn(value);};
   if(location.protocol==='file:'||typeof Worker==='undefined'){
     setTimeout(()=>{if(id!==generation){finish(reject,new Error('Cancelado'));return;}try{finish(resolve,createBouquet(qualityValue));}catch(e){finish(reject,e);}},50);
     return;
   }
   try{
     ownWorker=new Worker('geometry-worker.js');worker=ownWorker;
     ownWorker.onmessage=e=>{if(e.data&&e.data.buffer instanceof ArrayBuffer)finish(resolve,new Float32Array(e.data.buffer));else finish(reject,new Error(e.data?.error||'Geometría inválida'));};
     ownWorker.onerror=()=>finish(reject,new Error('No se pudo iniciar el Worker.'));
     timeout=setTimeout(()=>finish(reject,new Error('Tiempo de preparación excedido.')),15000);
     ownWorker.postMessage({quality:qualityValue});
   }catch(e){finish(reject,e);}
 });
}
async function enter3D(){
 stopWorker();const id=generation;++videoToken;mode='loading';video.pause();modeUI();
 try{
   if(typeof createRenderer!=='function'||typeof createBouquet!=='function')throw new Error('No se cargaron los scripts.');
   const probe=canvas.getContext('webgl',{alpha:false,antialias:false,depth:true,preserveDrawingBuffer:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl');
   if(!probe||probe.isContextLost())throw new Error('WebGL no disponible.');
   if(!renderer){
     const data=await generate(density,id);
     if(id!==generation||mode!=='loading')return;
     if(!data.length||data.length%12!==0)throw new Error('Geometría vacía.');
     renderer=createRenderer(canvas,data,initialScale);
   }
   if(id!==generation||mode!=='loading')return;
   if(!beginIntro())finishIntro();
 }catch(e){
   if(id!==generation||(mode!=='loading'&&mode!=='3d'))return;
   console.info('Modo de respaldo:',e.message);renderer=null;enterVideo();
 }
}
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault();renderer=null;
 if(mode==='intro')modeUI();
 if(mode==='3d'||mode==='loading')enterVideo();
});
canvas.addEventListener('webglcontextrestored',()=>{renderer=null;});
video.addEventListener('loadedmetadata',()=>{if(mode==='video'){setVideoTime(state.time);if(state.playing)playVideo();}});
video.addEventListener('timeupdate',()=>{if(mode==='video'&&Number.isFinite(video.currentTime))state.time=video.currentTime;});
video.addEventListener('error',()=>{if(mode==='video')enterStatic();});
// También se reintenta si la plataforma interrumpió la reproducción del video.
document.addEventListener('pointerdown',()=>{
 if(mode==='video'&&state.playing&&video.paused)playVideo();
},{passive:true});

let fingers=new Map(),pinch=0;
canvas.addEventListener('pointerdown',e=>{
 if(mode!=='3d')return;try{canvas.setPointerCapture(e.pointerId);}catch{}
 fingers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;
});
canvas.addEventListener('pointermove',e=>{
 if(!fingers.has(e.pointerId)||mode!=='3d')return;
 const [x,y]=fingers.get(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);
 if(fingers.size===1){state.offset+=(e.clientX-x)*.008;state.pitch=Math.max(-.12,Math.min(1,state.pitch+(e.clientY-y)*.005));}
 if(fingers.size===2){const [a,b]=[...fingers.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&d>0)state.zoom=Math.max(.65,Math.min(1.9,state.zoom*d/pinch));pinch=d;}
 dirty=true;
});
const release=e=>{fingers.delete(e.pointerId);pinch=0;};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
canvas.addEventListener('wheel',e=>{if(mode==='3d'){e.preventDefault();state.zoom=Math.max(.65,Math.min(1.9,state.zoom*Math.exp(-e.deltaY*.0015)));dirty=true;}},{passive:false});
window.addEventListener('resize',()=>{dirty=true;});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{dirty=true;}).observe(canvas.parentElement);
document.addEventListener('visibilitychange',()=>{
 last=0;frameSamples=[];
 if(document.hidden){if(mode==='video')video.pause();}
 else if(mode==='video'&&state.playing)playVideo();
 dirty=true;
});
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden){last=0;return;}
 const dt=last?now-last:0;last=now;
 if(mode==='intro'){
   introTime+=Math.min(dt,170)/1000;
   if(introTime>=intro.duration){finishIntro();return;}
   try{intro.draw(introTime,renderer);}
   catch(error){
     console.warn('Error al dibujar la dedicatoria.',error);
     if(renderer){renderer=null;modeUI();}else finishIntro();
   }
   return;
 }
 if(mode!=='3d'||!renderer)return;
 if(state.playing){state.time=(state.time+Math.min(dt,170)/1000)%duration;dirty=true;}
 if(!dirty)return;
 try{renderer.draw(state.time,state);dirty=false;}
 catch(e){renderer=null;enterVideo();return;}
 if(state.playing&&dt>0&&dt<1000){
   frameSamples.push(dt);if(frameSamples.length>36)frameSamples.shift();
   if(frameSamples.length>=30&&now-lastAdjust>2800){
     const mean=frameSamples.reduce((a,b)=>a+b,0)/frameSamples.length;
     if(mean>50&&renderer.scale>.74){renderer.scale=Math.max(.7,renderer.scale*.77);dirty=true;}
     else if(mean>85&&renderer.scale<=.74){enterVideo();}
     lastAdjust=now;frameSamples=[];
   }
 }
}
requestAnimationFrame(loop);

// El audio tiene su propio bucle, independiente de la duración del ramo.
let audioToken=0,waitingForGesture=true,musicFailed=false;
try{audio.volume=.65;}catch{}
function musicUI(){
 const on=!musicFailed&&!audio.paused&&!audio.ended;
 musicToggle.setAttribute('aria-pressed',String(on));
 $('musicText').textContent=musicFailed?'Reintentar música':on?'Pausar música':'Poner música';
 $('musicIcon').textContent=on?'Ⅱ':'♫';
}
function audioError(error){
 if(musicFailed)return; // El evento error y la promesa pueden avisar del mismo fallo.
 const media=audio.error;
 if(media?.code===1||(!media&&(error.name==='NotAllowedError'||error.name==='AbortError'))){
   waitingForGesture=true;
   $('musicStatus').textContent='Pulsa Poner música para iniciar la reproducción.';
   musicUI();
   return;
 }
 musicFailed=true;
 waitingForGesture=false;
 const reason=({2:'Error de red',3:'Error al decodificar el audio',4:'Archivo no disponible o incompatible'})[media?.code]||'No se pudo reproducir la música';
 console.error('Música:',reason,audio.currentSrc||audio.src,media?.code,media?.message||error);
 $('musicStatus').textContent=reason+'. Pulsa de nuevo para reintentar.';
 musicUI();
}
async function startMusic(){
 const token=++audioToken;
 const reload=musicFailed||audio.error;
 musicFailed=false;
 $('musicStatus').textContent='';
 try{
   if(reload)audio.load();
   await audio.play();
   if(token===audioToken)musicUI();
 }catch(error){
   if(token===audioToken)audioError(error);
 }
}
function firstInteraction(event){
 if(!waitingForGesture||!audio.paused||musicToggle.contains(event.target))return;
 if(event.type==='keydown'&&(event.repeat||event.ctrlKey||event.altKey||event.metaKey))return;
 // En pantallas táctiles el gesto se completa al levantar el dedo.
 if(event.type==='pointerdown'&&event.pointerType!=='mouse')return;
 startMusic();
}
for(const event of ['pointerdown','pointerup','touchend','click','keydown']){
 document.addEventListener(event,firstInteraction,{passive:true});
}
musicToggle.addEventListener('click',()=>{
 if(musicFailed||audio.paused||audio.ended)startMusic();
 else{
   waitingForGesture=false;
   ++audioToken;
   audio.pause();
   musicUI();
 }
 if(mode==='video'&&state.playing&&video.paused)playVideo();
});
for(const e of ['play','pause','ended'])audio.addEventListener(e,musicUI);
audio.addEventListener('playing',()=>{
 if(audio.paused||audio.error)return;
 waitingForGesture=false;
 musicFailed=false;
 $('musicStatus').textContent='';
 musicUI();
});
audio.addEventListener('error',()=>{if(audio.error)audioError(audio.error);});
musicUI();modeUI();
startMusic();
const params=new URLSearchParams(location.search);
if(params.get('modo')==='video')enterVideo();else enter3D();
})();
