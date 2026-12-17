/* Geometría paramétrica original. Usada también por el Worker. */
'use strict';
function createBouquet(quality=1,butterflyOnly=false){
quality=Math.max(.25,Math.min(1,Number(quality)||1));
const TAU = Math.PI*2, PI = Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const rgb=(s)=>s.match(/../g).map(c=>parseInt(c,16)/255);
const mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],clamp(t)));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(v,s)=>v.map(n=>n*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=v=>mul(v,1/(Math.hypot(...v)||1));
let seed=41902;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
let storage = new Float32Array(Math.ceil((butterflyOnly?14000:520000) * quality) * 12);
const density=.66*Math.sqrt(quality);
let pointCount = 0;
function addPoint(p,n,c,phase,kind=0) {
  let noise=lerp(.86,1.13,rand());
  if((pointCount+1)*12>storage.length){const bigger=new Float32Array(Math.ceil(storage.length*1.25));bigger.set(storage);storage=bigger;}
  storage.set([...p,...n,...c.map(v=>clamp(v*noise)),phase,rand(),kind],pointCount*12);
  pointCount++;
}
function basis(axis,spin=0) {
  const z=norm(axis);let x=norm(cross(Math.abs(z[1])>.92?[0,0,1]:[0,1,0],z)),y=norm(cross(z,x));
  return [add(mul(x,Math.cos(spin)),mul(y,Math.sin(spin))),add(mul(y,Math.cos(spin)),mul(x,-Math.sin(spin))),z];
}
function local(origin,frame,x,y,z){
  return add(origin,add(add(mul(frame[0],x),mul(frame[1],y)),mul(frame[2],z)));
}
function surface(fn,col,nu,nv,phase,kind=0){
  nu=Math.max(3,Math.round(nu*density));nv=Math.max(3,Math.round(nv*density));
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=clamp((i+(rand()-.5)*.62)/nu),v=clamp((j+(rand()-.5)*.62)/nv);
    let p=fn(u,v),du=sub(fn(clamp(u+.003),v),fn(clamp(u-.003),v)),
      dv=sub(fn(u,clamp(v+.003)),fn(u,clamp(v-.003)));
    let n=norm(cross(du,dv));
    let color=col(u,v,p);
    addPoint(p,n,color,typeof phase==='function'?phase(u,v,p):phase,kind);
  }
}
if(!butterflyOnly){
const rosePaper=rgb('c77d9b'),paperLight=rgb('efd0dc'),paperDark=rgb('85465e');
// Capas de papel plisado: un cono abierto con bordes irregulares.
for(let layer=0;layer<3;layer++){
  const sheet=(u,v)=>{
    const a=TAU*v,fold=Math.sin(a*7+layer*1.4),wave=Math.cos(a*5+layer*2.2);
    const rr=.27+(2.06+layer*.115)*Math.pow(u,.91)+.10*fold*u*u+.055*wave*u;
    const rim=.54 + .34*Math.cos(a*3+layer*1.35)+.12*wave + layer*.13;
    const y=-1.75+(rim+1.75)*u + .07*Math.sin(a*8+u*8)*u*u;
    return [rr*Math.cos(a),y,rr*Math.sin(a)];
  };
  surface(sheet,(u,v)=>mix(mix(paperDark,rosePaper,.55+.30*Math.sin(v*TAU*7+layer)),
    paperLight,.8*smooth(.965,1,u)+.20*(layer===2)),100,680,(u)=>.13+.19*u+layer*.055);
}
// Papel inferior, tallos ocultos y el pequeño remate atado.
surface((u,v)=>{
  const a=v*TAU,r=.28+.35*Math.sin(u*PI*.68)+.035*Math.sin(a*9+u*9);
  return [r*Math.cos(a),-1.74-.88*u+.035*Math.sin(a*6)*u,r*Math.sin(a)];
},(u,v)=>mix(rosePaper,paperLight,.22+.17*Math.cos(v*TAU*8)),50,165,.16);
for(let k=0;k<13;k++){
  const a=rand()*TAU,r=.13*rand();
  surface((u,v)=>[r*Math.cos(a)+.018*Math.cos(v*TAU),-2.64+u*.71,r*Math.sin(a)+.018*Math.sin(v*TAU)],()=>rgb('7a8c4a'),28,7,.12);
}
// Cinta de satén marfil: banda, lazos curvados y dos colas.
const ribbon=rgb('f4e2d5'),ribbonShadow=rgb('b49a94');
surface((u,v)=>{let a=TAU*v;return [(.34+.018*Math.cos(a*4))*Math.cos(a),-1.76+.17*(u-.5)+.027*Math.sin(a*3),(.34+.018*Math.cos(a*4))*Math.sin(a)]},(u,v)=>mix(ribbonShadow,ribbon,.65+.25*Math.sin(v*TAU)),13,110,.29);
for(let side of [-1,1]){
  surface((u,v)=>{
    let a=u*TAU,spread=Math.sin(a/2),x=side*(.08+.68*spread),y=-1.72+.28*Math.sin(a)+.095*(v-.5)*Math.cos(a),z=.32+.23*spread+.09*(v-.5);
    return [x,y,z];
  },(u,v)=>mix(ribbonShadow,ribbon,.55+.42*Math.sin(v*PI)),85,19,.32);
  surface((u,v)=>[side*(.08+.20*u+.055*Math.sin(u*6))+(v-.5)*.15,-1.81-u*(side===1?.81:.58),.39+.09*Math.sin(u*5)+.035*Math.cos(v*PI)],(u,v)=>mix(ribbonShadow,ribbon,.55+.35*Math.sin(v*PI)),43,12,.32);
}
surface((u,v)=>{let a=v*TAU,b=(u-.5)*PI;return [.145*Math.cos(b)*Math.cos(a),-1.75+.125*Math.sin(b),.4+.11*Math.cos(b)*Math.sin(a)]},()=>ribbon,25,50,.32);
// Hojas afiladas, con pliegue central y dos tonos de verde.
const leafDark=rgb('142d22'),leafMid=rgb('426c4b'),leafLight=rgb('81a36c');
function leaf(origin,axis,len,w,spin=0){
 const f=basis(axis,spin);
 surface((u,v)=>{let s=v*2-1,width=w*Math.pow(Math.sin(PI*u),.82);
    return local(origin,f,width*s, .15*Math.sin(PI*u)-.12*u*u+.07*(1-Math.abs(s))*Math.sin(PI*u),len*u);
 },(u,v)=>mix(leafDark,mix(leafMid,leafLight,.25+.25*Math.sin(u*PI)),.7+.25*(1-Math.abs(v*2-1))),Math.round(len*55),Math.round(w*105),.40);
}
for(let i=0;i<26;i++){
  let a=TAU*i/26+rand()*.3,y=.55+rand()*.32,r=1.23+rand()*.30;
  leaf([r*Math.cos(a),y,r*Math.sin(a)],[Math.cos(a)*.9,.16+rand()*.23,Math.sin(a)*.9],.34+rand()*.28,.10+rand()*.08,rand()*TAU);
}
for(let i=0;i<22;i++){
 let a=rand()*TAU,r=rand()*1.6,y=.7+Math.sqrt(Math.max(0,1.7*1.7-r*r))*.55;
 leaf([r*Math.cos(a),y-.12,r*Math.sin(a)],[Math.cos(a)*.6,.65,Math.sin(a)*.6],.28+rand()*.22,.10+rand()*.07,rand()*TAU);
}
// Flores de seis pétalos. Su gradiente rosa-marfil incluye nervaduras y motas.
function lily(origin,axis,size,spin){
 let f=basis(axis,spin),inner=rgb('a72a65'),pink=rgb('e75099'),edge=rgb('fff0ea'),gold=rgb('d99b4c');
 for(let k=0;k<6;k++){
    let angle=k*TAU/6,dx=Math.cos(angle),dy=Math.sin(angle),tx=-dy,ty=dx;
    const petal=(u,v)=>{
      let s=v*2-1,rad=size*(.025+.99*u),w=size*(k%2?.31:.27)*Math.pow(Math.sin(PI*u),.78);
      let shape=.09+.27*Math.sin(PI*u*.90)-.44*u*u+.12*s*s*Math.sin(PI*u);
      return local(origin,f,dx*rad+tx*w*s,dy*rad+ty*w*s,size*shape);
    };
    const color=(u,v)=>{
      let s=Math.abs(v*2-1),tone=smooth(.04,.4,u),c=mix(inner,pink,tone*.92);
      c=mix(c,edge,.98*smooth(.55,1,s)+.32*smooth(.80,1,u)+.30*(1-smooth(0,.19,u)));
      c=mix(c,edge,.12*Math.pow(Math.cos(v*PI*8+u*PI),12));
      if(u>.18&&u<.73&&s<.58&&rand()<.026)c=mix(c,rgb('962155'),.7);
      return c;
    };
    surface(petal,color,Math.ceil(size*64),Math.ceil(size*37),.49+rand()*.09);
 }
 // Estambres curvos con anteras naranjas.
 for(let k=0;k<6;k++){
    let a=k*TAU/6+.17,dir=[Math.cos(a),Math.sin(a)];
    surface((u,v)=>local(origin,f,size*(dir[0]*(.035+.36*u)+.012*Math.cos(v*TAU)),size*(dir[1]*(.035+.36*u)+.012*Math.sin(v*TAU)),size*(.10+.56*u-.11*u*u)),()=>rgb('dee4b1'),28,7,.65);
    surface((u,v)=>{let b=(u-.5)*PI,r=.046*Math.cos(b),a2=v*TAU;return local(origin,f,size*(dir[0]*.38+dir[0]*.09*Math.sin(b)-dir[1]*r*Math.cos(a2)),size*(dir[1]*.38+dir[1]*.09*Math.sin(b)+dir[0]*r*Math.cos(a2)),size*(.57+r*Math.sin(a2)))},(u,v)=>mix(rgb('984b20'),gold,.45+.42*Math.cos(v*TAU)),18,24,.66);
 }
 surface((u,v)=>local(origin,f,size*.022*Math.cos(v*TAU),size*.022*Math.sin(v*TAU),size*(.12+.70*u)),()=>rgb('c9deb4'),34,9,.66);
 surface((u,v)=>{let a=v*TAU,b=(u-.5)*PI;return local(origin,f,size*.054*Math.cos(b)*Math.cos(a),size*.045*Math.cos(b)*Math.sin(a),size*(.82+.046*Math.sin(b)))},()=>rgb('b77a9e'),12,20,.67);
}
// Rosas: pétalos solapados en espiral, de dentro hacia fuera.
function rose(origin,axis,size,spin,cream=false){
 let f=basis(axis,spin),deep=rgb(cream?'8e7950':'7b2e4c'),mid=rgb(cream?'d9b985':'cc708c'),light=rgb(cream?'fff0c9':'f5b1c3');
 let rings=6;
 for(let ring=0;ring<rings;ring++){
   const q=ring/(rings-1),num=ring<2?3:Math.ceil(4+ring*.8),radius=size*(.14+.90*q);
   for(let k=0;k<num;k++){
    let angle=k*TAU/num+ring*.81,span=TAU/num*.77;
    surface((u,v)=>{
      let s=v*2-1,theta=angle+s*span*(.40+.60*u);
      let r=radius*(.36+.64*u)*(1-.12*Math.pow(Math.abs(s),5)*u);
      let z=size*(.22+.35*(1-q)*u+.13*q*Math.sin(u*PI)+.10*u-.20*q*u*u+.07*Math.cos(s*PI)*u);
      return local(origin,f,r*Math.cos(theta),r*Math.sin(theta),z);
    },(u,v)=>mix(mix(deep,mid,smooth(.05,.87,u)),light,.77*smooth(.79,1,u)+.14*Math.abs(v*2-1)),Math.round(16+size*20),Math.round(12+size*25),.52+q*.10);
   }
 }
}
// Distribución radial en tres alturas: lirios, rosas y relleno vegetal.
for(let i=0;i<7;i++){
 let a=TAU*i/7+.08,r=1.51;
 lily([r*Math.cos(a),1.12+.09*Math.sin(a*3),r*Math.sin(a)],[Math.cos(a)*.98,.62,Math.sin(a)*.98],.75+(i%3)*.045,a*.61);
 let b=a+TAU/14;
 rose([1.43*Math.cos(b),1.35,1.43*Math.sin(b)],[Math.cos(b)*.77,.88,Math.sin(b)*.77],.49+.035*(i%3),b*.72,i%3===1);
}
for(let i=0;i<5;i++){
 let a=TAU*i/5+.6,r=.91;
 lily([r*Math.cos(a),1.96,r*Math.sin(a)],[Math.cos(a)*.66,1,Math.sin(a)*.66],.72,a+.4);
 let b=a+TAU/10;
 rose([.88*Math.cos(b),2.02,.88*Math.sin(b)],[Math.cos(b)*.47,1,Math.sin(b)*.47],.43,b,i%2===0);
}
rose([0,2.43,0],[.13,1,.05],.54,.9,false);
for(let i=0;i<4;i++){
 let a=TAU*i/4+.4;
 rose([.41*Math.cos(a),2.29,.41*Math.sin(a)],[.27*Math.cos(a),1,.27*Math.sin(a)],.34,a,true);
}
}
// Mariposa de alas azules; sus alas se animan de forma independiente.
const butterflyInk=rgb('182444'),blue=rgb('246cd2'),cyan=rgb('8de3ff');
for(let side of [-1,1])for(let upper of [false,true]){
 const wing=(u,v)=>{
    let a=TAU*v,s=Math.sin(a),c=Math.cos(a);
    let x=(upper?.28:.19)+(upper?.36:.25)*c*(.82+.18*s),y=(upper?.19:-.15)+(upper?.27:.22)*s;
    return [side*(.025+Math.max(0,x)*u),y*u,.03+.065*u*Math.sin(a*2)];
 };
 surface(wing,(u,v)=>{
    let vein=Math.pow(Math.abs(Math.sin(v*TAU*6+u*2)),18),col=mix(blue,cyan,.65*Math.sin(PI*u)+.13*Math.sin(v*TAU));
    return mix(col,butterflyInk,.93*smooth(.86,1,u)+.29*vein);
 },41,150,.02,1);
}
surface((u,v)=>{let a=v*TAU;return [.033*Math.cos(a),-.24+.51*u,.034*Math.sin(a)]},()=>rgb('39455f'),40,25,.02,1);
for(let side of [-1,1])surface((u,v)=>[side*.13*u+.008*Math.cos(v*TAU),.22+.22*u,.008*Math.sin(v*TAU)],()=>butterflyInk,21,5,.02,1);

return storage.slice(0,pointCount*12);
}
if(typeof module!=='undefined'&&module.exports)module.exports=createBouquet;
