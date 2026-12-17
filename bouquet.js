/* Renderizado WebGL 1. No usa bibliotecas ni servicios externos. */
'use strict';
const ART_DURATION=19.5;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(v,s)=>v.map(n=>n*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=v=>mul(v,1/(Math.hypot(...v)||1));
const vertex=`
attribute vec3 a_position; attribute vec3 a_normal; attribute vec3 a_color;
attribute float a_phase;attribute float a_seed;attribute float a_kind;
uniform mat4 u_view,u_projection;uniform float u_time,u_reveal,u_pixels;
varying vec3 v_color;varying float v_alpha,v_glyph;
void main(){
 vec3 p=a_position,n=a_normal;
 if(a_kind>0.5){
   p*=.82;
   float wing=sin(u_time*12.5)*.64+.32;
   float xx=p.x;
   p.x=xx*cos(wing);p.z+=abs(xx)*sin(wing);
   float angle=u_time*0.63+0.6;
   mat2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
   p.xz=rot*p.xz;
   float r=2.35+.18*sin(u_time*1.8);
   p+=vec3(cos(angle)*r,2.1+.50*sin(u_time*1.5+.6),sin(angle)*r);
   n=normalize(vec3(.1, .35,1.0));
 }
 float formed=smoothstep(a_phase-.12,a_phase+.15,u_reveal);
 if(a_kind>0.5)formed=1.0;
 float h=a_seed*6.2831853;
 vec3 scatter=vec3(cos(h)*3.2+sin(h*11.0)*1.5, sin(h*7.0)*2.4, sin(h)*3.1);
 vec3 flying=p+scatter*(1.0-formed);
 flying.y+=sin(u_time*3.0+h*6.0)*(1.0-formed)*.27;
 vec4 v=u_view*vec4(flying,1.0);
 gl_Position=u_projection*v;
 gl_PointSize=clamp(u_pixels*9.3/max(2.0,-v.z)*mix(.48,1.0,formed),1.0,10.0);
 float light=0.67+0.33*abs(dot(normalize(n+vec3(.00001)),normalize(vec3(-.5,.9,.7))));
 v_color=a_color*light;
 v_alpha=(a_kind>0.5?1.0:formed*.99+(.14+.23*a_seed)*(1.0-formed)*smoothstep(.0,.16,u_reveal));
 v_glyph=floor(a_seed*8.0);
}`;
const fragment=`
precision mediump float;
uniform sampler2D u_atlas;uniform float u_glyphs;
varying vec3 v_color;varying float v_alpha,v_glyph;
void main(){
 vec2 q=gl_PointCoord-.5;
 float m=1.0-smoothstep(.30,.53,length(q));
 if(u_glyphs>.5){vec2 uv=vec2((gl_PointCoord.x+v_glyph)/8.0,gl_PointCoord.y);
   float glyph=texture2D(u_atlas,uv).r;
   m=max(glyph, m*.70);
 }
 if(m<.16 || v_alpha<.02)discard;
 gl_FragColor=vec4(v_color,v_alpha*m);
}`;

function createRenderer(canvas,data,deviceScale=1) {
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:true,preserveDrawingBuffer:false,powerPreference:'high-performance'}) ||
    canvas.getContext('experimental-webgl',{alpha:false,antialias:false,depth:true});
 if(!gl)throw new Error('WebGL no disponible.');
 const shader=(type,src)=>{
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const err=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(err);}
   return s;
 };
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.deleteShader(vs);gl.deleteShader(fs);gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 for(const [name,n,offset] of [['a_position',3,0],['a_normal',3,3],['a_color',3,6],['a_phase',1,9],['a_seed',1,10],['a_kind',1,11]]){
   const loc=gl.getAttribLocation(program,name);if(loc<0)throw new Error('Atributo inválido: '+name);
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,48,offset*4);
 }
 const uniforms={};for(const name of ['view','projection','time','reveal','pixels','atlas','glyphs']){
   uniforms[name]=gl.getUniformLocation(program,'u_'+name);
   if(uniforms[name]===null)throw new Error('Uniforme inválido: '+name);
 }
 const glyphCanvas=document.createElement('canvas');glyphCanvas.width=256;glyphCanvas.height=32;
 const ctx=glyphCanvas.getContext('2d');if(!ctx)throw new Error('No se pudo crear la textura tipográfica.');
 ctx.fillStyle='#000';ctx.fillRect(0,0,256,32);ctx.fillStyle='#fff';ctx.font='bold 27px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 ['+','0','x','⋅','·','1','*','o'].forEach((g,i)=>ctx.fillText(g,i*32+16,17));
 const atlas=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,glyphCanvas);
 for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
 gl.uniform1i(uniforms.atlas,0);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.clearColor(8/255,7/255,11/255,1);
 if(gl.getError()!==gl.NO_ERROR)throw new Error('No se pudo inicializar WebGL.');
 let scale=deviceScale;const maxSize=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||2048;
 function view(eye,target){
   const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
   return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
 }
 function projection(fov,aspect){
   const f=1/Math.tan(fov/2),near=.1,far=100;
   return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
 }
 function resize(){
   const r=canvas.getBoundingClientRect();
   if(!r.width||!r.height)return false;
   const dpr=Math.min(window.devicePixelRatio||1,scale,maxSize/r.width,maxSize/r.height,Math.sqrt(1550000/(r.width*r.height)));
   const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
   if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
   return true;
 }
 const count=data.length/12;
 // La geometría termina con los vértices de las alas, el cuerpo y las antenas.
 let butterflyStart=count;
 while(butterflyStart>0&&data[12*(butterflyStart-1)+11]===1)butterflyStart--;
 return {
   count,get scale(){return scale;},set scale(v){scale=clamp(v,.65,1.65);},
   draw(t,{offset=0,pitch=.19,zoom=1,glyphs=true}={},flight=null){
     if(gl.isContextLost())throw new Error('Contexto WebGL perdido.');
     if(!resize())return;
     const reveal=smooth(.35,4.6,t)*(1-smooth(17.0,19.4,t));
     const close=smooth(7.1,9.5,t)*(1-smooth(12.5,15.4,t));
     const aspect=canvas.width/Math.max(1,canvas.height);
     const baseDist=Math.max(7.1,6.2/Math.max(.55,aspect));
     const dist=baseDist*lerp(1,.62,close)/zoom,angle=t*.40+offset+.24;
     const target=[0,lerp(.1,1.30,close),0];
     // Seguir el centro de la órbita original mientras la mariposa escribe.
     // Al soltar la cámara, la matriz converge a la del primer cuadro del ramo.
     if(flight){
       const a=t*.63+.6,r=2.35+.18*Math.sin(t*1.8);
       target[0]=Math.cos(a)*r*flight.follow;
       target[1]=lerp(.1,2.1+.50*Math.sin(t*1.5+.6),flight.follow);
       target[2]=Math.sin(a)*r*flight.follow;
     }
     const eye=[target[0]+Math.sin(angle)*dist*Math.cos(pitch),target[1]+dist*Math.sin(pitch),target[2]+Math.cos(angle)*dist*Math.cos(pitch)];
     const camera=view(eye,target),lens=projection(Math.PI/3.50,aspect);
     if(flight){
       camera[12]+=(2*flight.x-1)*dist*flight.follow/lens[0];
       camera[13]+=(1-2*flight.y)*dist*flight.follow/lens[5];
     }
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.uniformMatrix4fv(uniforms.view,false,camera);gl.uniformMatrix4fv(uniforms.projection,false,lens);
     gl.uniform1f(uniforms.time,t);gl.uniform1f(uniforms.reveal,reveal);
     gl.uniform1f(uniforms.pixels,Math.max(1.8,canvas.height*.0044));gl.uniform1f(uniforms.glyphs,glyphs?1:0);
     const first=flight?butterflyStart:0;
     gl.drawArrays(gl.POINTS,first,count-first);
   },
   destroy(){gl.deleteTexture(atlas);gl.deleteBuffer(buf);gl.deleteProgram(program);}
 };
}
