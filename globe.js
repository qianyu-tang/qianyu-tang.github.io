// Rotating sphere of picture cards, one per work. Cards on the far side are drawn behind the title, cards on the near side in front of it.
(function(){
document.documentElement.classList.add('js');
const $=s=>document.querySelector(s),D=window.DATA,G=window.GLOBE,W=D.works,M=D.mods,TAU=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.rv').forEach(e=>io.observe(e));
addEventListener('keydown',e=>{if(e.key==='Escape'){const c=document.querySelector('.case:target');if(c)location.hash='w-'+c.id}});

const stage=$('#stage'),hit=$('#hit'),side=$('#side'),box=$('#info'),home=box.innerHTML,ttl=$('#title'),name=$('#mod'),btns=[...$('#legend').children];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
// CAM: viewer's distance, nearer = deeper perspective. FIT keeps the front cards at their size. FAR: how much more the cards behind shrink
const CAM=2.6,FIT=.92,FAR=.12,FLAT=.96,ROLL=-.24,TILT=.12,cR=Math.cos(ROLL),sR=Math.sin(ROLL),sec=y=>{let m=M.length-1;while(m&&y<G.edge[m])m--;return m};
const C=G.cards.map((g,i)=>{const w=W.find(w=>w.id===g.id),p=g.p,e=nrm(cross([0,1,0],p));return{i,p,e,n:cross(p,e),w,hw:g.w,hh:g.w/1.5,b:.2,h:0,v:0,s:1,big:.56/FIT,f:0,img:g.img}});

let yaw=-G.mid[0],pitch=TILT,vy=0,vp=0,goal=null,hov=null,pin=null,mod=-1,hold=0,last=0;
// name of the module in front; the light at the centre takes its colour and stirs
let stir=0,tint=null;
function show(m){if(m===mod)return;const first=mod<0;mod=m;stir=1;btns.forEach((b,i)=>b.setAttribute('aria-pressed',i===m));
 const set=()=>{name.textContent=M[m].n;ttl.style.setProperty('--c',M[m].c);name.classList.remove('sw')};
 clearTimeout(show.t);if(first||calm)set();else{name.classList.add('sw');show.t=setTimeout(set,420)}}
const turn=(lon,p)=>{const y=-lon;goal={y:yaw+Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw)),p};vy=vp=0;kick()};
btns.forEach((b,i)=>b.addEventListener('click',()=>{btns.forEach(x=>x.classList.toggle('big',x===b));clearTimeout(b.t);b.t=setTimeout(()=>b.classList.remove('big'),1800);hold=performance.now()+7000;turn(G.mid[i],TILT);pin=null;panel(null)}));
const local=u=>!/^https?:/.test(u);
function panel(c){const k=c?c.w.id:'';if(k===panel.k)return;panel.k=k;box.innerHTML=c?`<h2 class="serif">${c.w.t}</h2><p>${c.w.k}<br>${c.w.r}</p><a class="go" href="${c.w.u}"${local(c.w.u)?'':' target="_blank" rel="noopener"'}>View project</a>`:home}
panel.k='';

// every card is a fine mesh, bent to follow the sphere it sits on
const BEND=.3,NX=18,NY=12,mesh=(()=>{const d=[];for(let y=0;y<NY;y++)for(let x=0;x<NX;x++)for(const[i,j]of[[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])d.push((x+i)/NX*2-1,(y+j)/NY*2-1);return new Float32Array(d)})();
const bend=c=>BEND*(1-.55*c.h);
function layer(cv,tw,th){const o={antialias:true,alpha:true,premultipliedAlpha:true},gl2=cv.getContext('webgl2',o),gl=gl2||cv.getContext('webgl',o);if(!gl2)tw=th=tw>1000?1024:512;if(!gl)return null;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec2 a;uniform vec3 P,E,U,N;uniform vec2 S,O;uniform float X,K;varying vec2 t,q;varying vec3 n,p;
void main(){vec3 o=E*a.x+U*a.y;float L=dot(o,o),d=L*K*K;vec3 v=P+o*(1.-d/6.)-N*K*L*.5*(1.-d/12.);q=a;p=v;n=N+o*K;float w=(${CAM.toFixed(2)}-v.z)/${CAM.toFixed(2)};gl_Position=vec4(v.xy*S+O*w,-v.z*.2*w,w);t=vec2(a.x*X*.5+.5,.5-a.y*.5);}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D I;uniform float B,A,H,F;varying vec2 t,q;varying vec3 n,p;
// lit like a print in a dark room: one soft light from the upper left, a faint sheen where a card catches it, shadows that stay deep as a card dims
void main(){vec2 s=vec2(1.5,1.)*H,r=(1.-abs(q))*s;float a=smoothstep(0.,.004,min(r.x,r.y))*A;
vec3 e=normalize(vec3(0.,0.,${CAM.toFixed(2)})-p),m=normalize(n),w=vec3(-.9,1.25,1.7)-p,l=normalize(w);if(dot(m,e)<0.)m=-m;
float d=.5+.5*dot(m,l),f=clamp(1.-dot(w,w)*.085,0.,1.),u=smoothstep(.1,1.5,t.x*.55+t.y),g=mix((.84+.2*d)*(.92+.1*f)*mix(1.05,.95,u),1.,F),k=pow(max(dot(m,normalize(l+e)),0.),22.)*.03*(1.-F)*B;
vec3 c=texture2D(I,t,-.35).rgb;c=mix(c,c*c*(3.-2.*c),.16);float y=dot(c,vec3(.3,.59,.11));c*=1.-(.1-.05*F)*smoothstep(.7,1.,y);
c=pow(c,vec3(1.+.25*(1.-B)))*B*g+k*vec3(1.,.96,.9);gl_FragColor=vec4(c*a,a);}`));
 gl.linkProgram(p);gl.useProgram(p);const u={};['P','E','U','N','K','S','O','X','B','A','H','F'].forEach(k=>u[k]=gl.getUniformLocation(p,k));
 const quadBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 gl.enable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const T=[],an=gl.getExtension('EXT_texture_filter_anisotropic');
 return{gl,cv,use(){gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)},tex(i,m){const c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,tw,th);
   gl.bindTexture(gl.TEXTURE_2D,T[i]=gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))},
 begin(){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(u.S,Rad*2/w,Rad*2/h);gl.uniform2f(u.O,cx*2/w-1,1-cy*2/h)},
 card(c){if(!T[c.i])return;const a=c.hw*c.s,b=c.hh*c.s;gl.bindTexture(gl.TEXTURE_2D,T[c.i]);gl.uniform3f(u.P,...c.q);gl.uniform3f(u.E,c.re[0]*a,c.re[1]*a,c.re[2]*a);gl.uniform3f(u.U,c.rn[0]*b,c.rn[1]*b,c.rn[2]*b);
  gl.uniform3f(u.N,...c.rp);gl.uniform1f(u.K,bend(c));gl.uniform1f(u.X,(CAM-c.q[2])*c.rp[2]-c.q[0]*c.rp[0]-c.q[1]*c.rp[1]>=0?1:-1);gl.uniform1f(u.H,c.hh*c.s);gl.uniform1f(u.B,c.b);gl.uniform1f(u.A,c.f);gl.uniform1f(u.F,c.h);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,NX*NY*6);gl.disable(gl.DEPTH_TEST)}}}
// the light at the centre: strands of particles that flow around a small sphere
function light(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec4 a;uniform vec2 S,O;uniform float T,E,D;varying float b,m;
void main(){float th=a.x*6.28318,k=a.y,j=a.z;
 float n=sin(th*2.+T*.5+k*9.)*.56+sin(th*3.-T*.38+k*14.)*.44,tw=sin(th*2.-T*.33+k*21.);
 float r=.84+(.085+.12*E)*n+j*(.035+.075*tw*tw);
 vec3 q=vec3(cos(th)*r,sin(th)*r,n*.2+j*.16*cos(th*3.+T*.27+k*17.));
 float u=.35+k*3.3+.3*sin(T*.13+k*5.),v=k*6.28318+T*.09;
 q=vec3(q.x,q.y*cos(u)-q.z*sin(u),q.y*sin(u)+q.z*cos(u));q=vec3(q.x*cos(v)+q.z*sin(v),q.y,-q.x*sin(v)+q.z*cos(v));
 float z=q.z*.5+.5;gl_Position=vec4(q.xy*S*(1.+q.z*.12)+O,0.,1.);
 float pulse=.5+.5*sin(th-T*.7+k*11.);b=(.26+1.25*z*z)*(.3+.7*pulse*pulse)*(.6+.4*a.w)*(1.-.45*j*j)*(.95+.8*E);m=clamp(.5+.6*n+.3*j,0.,1.);gl_PointSize=(1.15+.75*z+step(.99,a.w)*1.3)*D;}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec3 C;uniform float A;varying float b,m;
void main(){float d=length(gl_PointCoord-.5),s=smoothstep(.5,.12,d)*b*A;vec3 c=mix(mix(C,vec3(1.),.34),C*C*vec3(1.5,1.5,1.75),m);gl_FragColor=vec4(c*s,0.);}`));
 gl.linkProgram(p);const u={};['S','O','T','E','D','C','A'].forEach(k=>u[k]=gl.getUniformLocation(p,k));
 const R5=5,K=phone?9:15,N=phone?300:520,d=new Float32Array(R5*K*N*4);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let g=0,i=0;g<R5;g++)for(let k=0;k<K;k++)for(let n=0;n<N;n++){d[i++]=(n+(k%2)*.5)/N;d[i++]=g/R5;d[i++]=k/(K-1)*2-1;d[i++]=rnd()}
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');
 return(T,E,C,A)=>{const R=Rad/FIT*(small?.6:.58);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,0,0);gl.blendFunc(gl.ONE,gl.ONE);
  gl.uniform2f(u.S,R*2/w,R*2/h);gl.uniform2f(u.O,cx*2/w-1,1-cy*2/h);gl.uniform1f(u.T,T);gl.uniform1f(u.E,E);gl.uniform1f(u.D,dpr*(small?.9:1));gl.uniform3f(u.C,...C);gl.uniform1f(u.A,A);gl.drawArrays(gl.POINTS,0,R5*K*N)}}
let w=0,h=0,dpr=1,Rad=1,cx=0,cy=0,small=false,ready=0;
const phone=innerWidth<=700,back=layer($('#back'),phone?512:768,phone?256:512),front=back&&layer($('#front'),phone?750:1500,phone?500:1000);
if(!front){show(0);return}
const orb=light(back.gl);tint=rgb(M[0].c);
C.forEach(c=>{const m=new Image();m.onload=()=>{back.tex(c.i,m);front.tex(c.i,m);c.on=true;ready++;kick()};m.src=c.img});

function size(){w=stage.clientWidth;h=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,2);[back,front].forEach(l=>{l.cv.width=w*dpr;l.cv.height=h*dpr});small=w<=700;
 const tall=!small&&h>w,sq=!small&&!tall&&(w<h*1.5||w<1180);Rad=small?Math.min(w*.56,h*.31):tall?Math.min(w*.46,h*.32):Math.min(w*(sq?.34:.38),h*.53);cy=small?h*.37:tall?h*.35:sq?h*.43:h*.5;
 cx=small||h>w?w/2:w*(sq&&w<1180?.55:.52);
 stage.style.setProperty('--cy',cy+'px');stage.style.setProperty('--dx',(cx-w/2)+'px');stage.style.setProperty('--r',Rad+'px');Rad*=FIT;kick()}
let cY=1,sY=0,cP=1,sP=0;const rot=p=>{const x=cY*p[0]+sY*p[2],z=-sY*p[0]+cY*p[2];const y=cP*p[1]-sP*z;return[x*cR-y*sR,x*sR+y*cR,sP*p[1]+cP*z]};
const scr=q=>{const k=CAM/(CAM-q[2]);return[cx+q[0]*k*Rad,cy-q[1]*k*Rad]};
const quad=c=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const L=(c.hw*c.hw+c.hh*c.hh)*c.s*c.s,K=bend(c),d=L*K*K;return scr([0,1,2].map(k=>c.q[k]+(c.re[k]*a*c.hw+c.rn[k]*b*c.hh)*c.s*(1-d/6)-c.rp[k]*K*L*.5*(1-d/12)))});
const inside=(q,x,y)=>{let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],d=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(!d)continue;if(s&&Math.sign(d)!==s)return false;s=Math.sign(d)}return true};
// the card pointed at grows and turns to face the viewer; cards around it shrink and move aside
const cl=(v,a,b)=>a>b?(a+b)/2:Math.min(b,Math.max(a,v)),mixv=(a,b,t)=>nrm(a.map((v,i)=>v+(b[i]-v)*t));
function grow(){const act=C.filter(c=>c.h>.001),L=small?12:box.offsetWidth+side.offsetLeft+16,Z=small?0:150;
 for(const c of C){c.s=c.far;let x=0,y=0;for(const a of act){if(a===c||c.q[2]<-.2)continue;const dx=c.o0[0]-a.o0[0],dy=c.o0[1]-a.o0[1],d=Math.hypot(dx,dy)||1,n=a.h*(1-c.h)*Math.exp(-d*d/1.3);c.s*=1-.46*n;x+=dx/d*n*.3;y+=dy/d*n*.2}c.q[0]+=x;c.q[1]+=y}
 for(const c of act){const k=CAM/(CAM-c.q[2]),B=c.big*(small?1.3:1)/k,H=B*k*Rad,V=H/1.5,p=scr(c.q),R=w-20-Z*Math.min(1,Math.max(0,p[1]/h*7-3.5)),m=Math.max(0,H-c.hw*k*Rad)*.85+(small?0:90*Math.min(1,Math.max(0,p[1]/h*7-4))),n=Math.max(0,V-c.hh*k*Rad*.7);
  const X=p[0]+cl(cl(p[0],L+H,R-H)-p[0],-m,m)*c.h,Y=p[1]+cl(cl(p[1],(small?24:70)+V,h-24-V)-p[1],-n,n+(small?0:46))*c.h;
  c.q[0]=(X-cx)/k/Rad;c.q[1]=(cy-Y)/k/Rad;c.s*=1+c.h*(B/c.hw/c.far-1);c.re=mixv(c.re,[1,0,0],c.h);c.rn=mixv(c.rn,[0,1,0],c.h);c.rp=mixv(c.rp,[0,0,1],c.h)}}
let order=[];const pick=(x,y)=>{for(let i=order.length-1;i>=0;i--){const c=order[i];if(c.q[2]<.1)continue;if(inside(quad(c),x,y))return c}return null};

// after a drag the globe glides on by a few degrees at most: GLIDE is the top speed it keeps, it fades within a second
const GLIDE=.42;let dn=null,mx=-1,my=-1,moved=false;
const loc=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},ui=e=>e.target.closest('#info,#legend');
stage.addEventListener('pointerdown',e=>{if(ui(e)||e.button)return;dn={x:e.clientX,y:e.clientY,id:e.pointerId,t:e.pointerType,n:performance.now()};moved=false;goal=null;vy=vp=0;kick()});
addEventListener('pointermove',e=>{if(dn&&e.pointerId===dn.id){const x=e.clientX-dn.x,y=e.clientY-dn.y;if(!moved&&Math.hypot(x,y)<6)return;moved=true;pin=null;panel(null);hold=0;stage.classList.add('drag');dn.x=e.clientX;dn.y=e.clientY;
   const g=.42/Rad,n=performance.now(),s=Math.max(8,n-dn.n)/1000,k=Math.min(1,s/.06);dn.n=n;vy+=(x*g/s-vy)*k;yaw+=x*g;if(dn.t!=='touch'){vp+=(y*g/s-vp)*k;pitch=Math.max(-.6,Math.min(.6,pitch+y*g))}}
  if(e.pointerType!=='touch'){if(e.target.closest&&e.target.closest('#stage')&&!ui(e))[mx,my]=loc(e);else mx=-1}},{passive:true});
const up=e=>{if(!dn||e.pointerId!==dn.id)return;stage.classList.remove('drag');const t=dn.t,g=performance.now()-dn.n>90?0:1;dn=null;vy=cl(vy,-GLIDE,GLIDE)*g;vp=cl(vp,-GLIDE,GLIDE)*g;if(e.type==='pointercancel'||moved||t!=='touch')return;
 pin=pick(...loc(e));panel(pin);if(pin){hold=performance.now()+1e9;turn(Math.atan2(pin.p[0],pin.p[2]),Math.asin(pin.p[1])*.4)}else hold=0};
addEventListener('pointerup',up);addEventListener('pointercancel',up);document.documentElement.addEventListener('pointerleave',()=>{mx=-1});
hit.addEventListener('click',e=>{if(moved)e.preventDefault()});hit.addEventListener('dragstart',e=>e.preventDefault());
let sy=scrollY;addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(!calm&&!goal)yaw-=d*.0004},{passive:true});
let vis=true,raf=0,run=1;new IntersectionObserver(e=>{vis=e[0].isIntersecting;stage.classList.toggle('away',!vis);if(vis)kick()}).observe(stage);
function kick(){if(!raf&&vis&&!document.hidden)raf=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',kick);

function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;const f=1-Math.exp(-dt*6);
 const at=()=>((-yaw)%TAU+TAU)%TAU;
 if(goal){yaw+=(goal.y-yaw)*f*.6;pitch+=(goal.p-pitch)*f*.6;if(Math.abs(goal.y-yaw)+Math.abs(goal.p-pitch)<.002)goal=null}
 else if(!dn){yaw+=vy*dt;run+=((hov?0:1)-run)*f;pitch=Math.max(-.6,Math.min(.6,pitch+vp*dt));const d=Math.exp(-dt*3.2);vy*=d;vp*=d;
  // turns slowly while a module faces the viewer, faster between modules
  if(!calm&&now>hold){const m=sec(at()),d=(at()-G.edge[m])/(G.edge[m+1]-G.edge[m])*2-1;yaw-=run*dt*(.02+.016*d*d);pitch+=(TILT-pitch)*(1-Math.exp(-dt*.7))}}
 cY=Math.cos(yaw);sY=Math.sin(yaw);cP=Math.cos(pitch);sP=Math.sin(pitch);
 show(sec(at()));
 for(const c of C){c.q=rot(c.p);c.q[1]*=FLAT;c.re=rot(c.e);c.rn=rot(c.n);c.rp=rot(c.p);c.o0=[c.q[0],c.q[1]];{const u=Math.min(1,Math.max(0,.55-c.q[2])/1.45);c.s=c.far=1-FAR*u*u*(3-2*u)}c.rest=c===hov?quad(c):null;
  if(calm)c.h=c===hov||c===pin?1:0;else{const T=c===hov||c===pin?1:0,W=T?8.5:7;c.v+=((T-c.h)*W*W-2*W*c.v)*dt;c.h=Math.max(0,c.h+c.v*dt)}}
 grow();order=[...C].sort((a,b)=>a.q[2]+a.h*9-b.q[2]-b.h*9);
 hov=dn?moved?null:hov:mx<0?null:hov&&(inside(quad(hov),mx,my)||hov.rest&&inside(hov.rest,mx,my))?hov:pick(mx,my);const foc=Math.max(...C.map(c=>c.h));
 back.use();back.begin();front.begin();let moving=ready<C.length;
 for(const c of order){const z=c.q[2],on=c.w.m===mod,sel=c===hov||c===pin,t=sel?1:(z<0?.2+.42*(1+z)*(1+z):.62+.38*Math.min(1,z*1.7))*(on||z<0?1:.92)*(1-.4*foc);
  if(c.on&&c.f<1){c.f=calm?1:Math.min(1,c.f+dt*1.3);moving=true}
  if(Math.abs(t-c.b)>.004)moving=true;c.b+=(t-c.b)*f;if(c.v>1e-3||c.v<-1e-3)moving=true;(z<0?back:front).card(c)}
 stir*=Math.exp(-dt*.9);const m=rgb(M[mod].c);tint=tint.map((v,i)=>v+(m[i]-v)*(calm?1:f*.4));orb(calm?8:now/1000,stir,tint,.62*(1-.6*foc));
 ttl.style.opacity=1-.08*foc;
 if(hov){const q=quad(hov),xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),u=hov.w.u;if(hit.dataset.i!=hov.i){hit.dataset.i=hov.i;hit.href=u;hit.setAttribute('aria-label',hov.w.t);local(u)?hit.removeAttribute('target'):hit.target='_blank'}
  hit.style.cssText=`display:block;transform:translate(${x}px,${y}px);width:${Math.max(...xs)-x}px;height:${Math.max(...ys)-y}px`}else if(!dn)hit.style.display='none';
 if(!calm||goal||dn||hov||moving||Math.abs(vy)>1e-4)kick();else setTimeout(kick,200)}
window.__globe={C,scr,quad,turn,get s(){return{yaw,pitch,mod,hov:hov&&hov.w.id,pin:pin&&pin.w.id}}};
addEventListener('resize',size);size();if(document.fonts)document.fonts.ready.then(size);
})();
