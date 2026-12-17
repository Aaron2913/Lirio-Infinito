/* Dedicatoria de una sola pasada. Las coordenadas de vuelo y de las letras
   se expresan en el mismo espacio, independiente de la resolución de pantalla. */
'use strict';
function createDedication(canvas,quality){
 const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('Canvas 2D no disponible.');
 const hold=6.75,release=hold+3,duration=release+2;
 const tau=Math.PI*2;
 let seed=674;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const lines=[
   {text:'Para ti,',width:.62,y:-.125,start:.55,end:2.5},
   {text:'Allyson',width:1,y:.125,start:3.65,end:6.05}
 ];

 // El lienzo auxiliar solo se lee una vez. Cada muestra tiene su propia
 // emisión, trayectoria, brillo y velocidad de dispersión.
 const dots=[],mask=document.createElement('canvas');
 mask.width=1400;mask.height=450;
 const ink=mask.getContext('2d',{willReadFrequently:true});
 for(const line of lines){
   ink.clearRect(0,0,mask.width,mask.height);
   ink.font='italic 300px Georgia, "Times New Roman", serif';
   ink.textBaseline='alphabetic';
   const metrics=ink.measureText(line.text);
   const w=metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight;
   const h=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent;
   if(!w||!h)throw new Error('No se pudieron medir las letras.');
   ink.fillText(line.text,metrics.actualBoundingBoxLeft,metrics.actualBoundingBoxAscent);
   const pixels=ink.getImageData(0,0,mask.width,mask.height).data;
   const step=w/(line.width*(quality<.7?260:370));
   for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
     const u=x+random()*step,v=y+random()*step;
     if(pixels[(Math.floor(v)*mask.width+Math.floor(u))*4+3]<90)continue;
     const angle=random()*tau,speed=.05+random()**2*.39;
     dots.push({
       x:(u/w-.5)*line.width,y:line.y+(v-h*.5)*line.width/w,
       born:lerp(line.start,line.end,u/w),settle:.4+.29*random(),
       dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-.07,
       phase:random()*tau,size:.62+random()*.75,tone:Math.floor(random()*3),
       sparkle:random()<.012,delay:.4*random()
     });
   }
 }
 // Texturas compartidas de polvo luminoso y destellos de cuatro puntas.
 function sprite(color,star=false){
   const s=document.createElement('canvas');s.width=s.height=48;
   const c=s.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);
   g.addColorStop(0,'#fffaff');g.addColorStop(.13,color);
   g.addColorStop(.27,color+'88');g.addColorStop(.55,color+'26');g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(0,0,48,48);
   if(star){
     c.fillStyle='#fff4ff';c.beginPath();
     for(let i=0;i<8;i++){
       const a=tau*i/8,r=i%2?2:23;
       c.lineTo(24+Math.cos(a)*r*.72,24+Math.sin(a)*r);
     }
     c.fill();
   }
   return s;
 }
 const lights=['#6820fa','#9c45ff','#dca4ff'].map(c=>sprite(c));
 const star=sprite('#db9cff',true);
 const dust=Array.from({length:quality<.7?460:850},()=>({
   age:random(),a:random()*tau,r:random()**1.4,size:random(),tone:Math.floor(random()*3)
 }));
 // Se enlazan los dos barridos con un arco suave. La ondulación conserva
 // la frecuencia de la órbita y el aleteo del renderizador del ramo.
 function flightAt(t){
   const [a,b]=lines;
   let x,y;
   if(t<a.start){
     x=-.44+.13*smooth(0,a.start,t);y=a.y-.17*(1-smooth(0,a.start,t));
   }else if(t<a.end){
     x=a.width*((t-a.start)/(a.end-a.start)-.5);y=a.y;
   }else if(t<b.start){
     const q=(t-a.end)/(b.start-a.end);
     x=lerp(a.width/2,-.5,smooth(0,1,q))+.065*Math.sin(tau*q);
     y=lerp(a.y,b.y,smooth(0,1,q));
   }else if(t<b.end){
     x=(t-b.start)/(b.end-b.start)-.5;y=b.y;
   }else{
     const q=t-b.end;
     x=.50+.38*q*Math.exp(-6*q)-.79*smooth(.35,2.8,q)+.65*smooth(2.8,5.7,q);
     y=lerp(b.y,-.35+.026*Math.sin(q*3),smooth(0,1.28,q));
   }
   const wave=.047*Math.sin(t*4.15)+.035*Math.sin((t-duration)*1.5+.6);
   y+=wave*lerp(1,.2,smooth(b.end,b.end+1.28,t))-.03;
   return {x,y};
 }
 for(const p of dots)p.source=flightAt(p.born);
 // Sin WebGL, el video recibe la misma introducción con los vértices
 // originales de la mariposa proyectados en el lienzo 2D.
 let wings=null;
 function drawWings(x,y,t,w,h){
   if(!wings){
     const data=createBouquet(.28,true);
     wings=[];
     for(let i=0;i<data.length;i+=12){
       const color=data.subarray(i+6,i+9);
       wings.push({x:data[i]*.82,y:data[i+1]*.82,z:data[i+2]*.82,
         color:'rgb('+Array.from(color,v=>Math.round(225*v)).join(',')+')'});
     }
   }
   const angle=Math.sin(t*12.5)*.64+.32,cs=Math.cos(angle),sn=Math.sin(angle);
   const scale=h/(2*Math.tan(Math.PI/7)*Math.max(7.1,6.2/Math.max(.55,w/h)));
   const size=Math.max(1,.035*scale);
   ctx.globalCompositeOperation='source-over';
   ctx.globalAlpha=1-smooth(-.45,0,t);
   for(const p of wings){
     ctx.fillStyle=p.color;
     ctx.fillRect(x+p.x*cs*scale,y-(p.y*.982-(p.z+Math.abs(p.x)*sn)*.19)*scale,size,size);
   }
 }
 function draw(t,renderer){
   const bounds=canvas.getBoundingClientRect();
   if(!bounds.width||!bounds.height)return;
   const dpr=Math.min(devicePixelRatio||1,quality<.5?1.3:2,Math.sqrt(1600000/(bounds.width*bounds.height)));
   const w=Math.round(bounds.width*dpr),h=Math.round(bounds.height*dpr);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   ctx.clearRect(0,0,w,h);
   const unit=Math.min(w*.78,h*.95),cx=w/2,cy=h/2;
   const time=t-duration,fly=flightAt(t),follow=1-smooth(release+.45,duration,t);
   if(renderer){
     renderer.draw(time,{offset:(time*.23+.36)*follow},{
       x:.5+fly.x*unit/w,y:.5+fly.y*unit/h,follow
     });
   }
   ctx.globalCompositeOperation='lighter';
   function light(texture,x,y,size,opacity){
     if(opacity<.015)return;
     ctx.globalAlpha=Math.min(1,opacity);
     ctx.drawImage(texture,cx+x*unit-size/2,cy+y*unit-size/2,size,size);
   }
   const radius=Math.max(3,unit*(quality<.7?.015:.0105)),pulse=.065*Math.sin(t*2.6);
   for(const p of dots){
     const age=t-p.born;
     if(age<0)continue;
     const q=smooth(0,p.settle,age),r=smooth(release+p.delay,duration-.12,t);
     const arc=Math.sin(q*Math.PI),twinkle=Math.sin(p.phase+t*3.2);
     const x=lerp(p.source.x,p.x,q)+arc*p.dx*.27+r*(p.dx+.04*Math.sin(p.phase+4*r));
     const y=lerp(p.source.y,p.y,q)+arc*p.dy*.38+r*p.dy;
     const alpha=(1-r)*(.48+.17*twinkle+pulse)*smooth(0,.18,age);
     light(lights[p.tone],x,y,radius*p.size,alpha);
     if(p.sparkle&&twinkle>.78)light(star,x,y,radius*4*p.size,alpha*(twinkle-.78)*7);
   }
   // Rastro continuo: cada chispa nace en una posición anterior de la mariposa.
   const fade=1-smooth(release-.5,release+.45,t);
   if(fade>0)for(const p of dust){
     const q=(t*.94+p.age)%1,birth=t-q/.94;
     if(birth<0)continue;
     const origin=flightAt(birth),spread=(.012+.15*q)*p.r;
     const x=origin.x+spread*Math.cos(p.a+q*2),y=origin.y+spread*Math.sin(p.a+q*2)+q*q*.08;
     const alpha=fade*(1-q)*smooth(0,.06,q)*(.4+.55*p.size);
     light(p.size>.978?star:lights[p.tone],x,y,radius*(.65+1.85*p.size**4),alpha);
   }
   if(!renderer)drawWings(cx+fly.x*unit,cy+fly.y*unit,time,w,h);
 }
 return {duration,draw};
}
