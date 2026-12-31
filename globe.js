// Rotating sphere of picture cards, one per work. Cards on the far side are drawn behind the title, cards on the near side in front of it.
(function(){
document.documentElement.classList.add('js');
const $=s=>document.querySelector(s),D=window.DATA,G=window.GLOBE,W=D.works,M=D.mods,TAU=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.rv').forEach(e=>io.observe(e));
addEventListener('keydown',e=>{if(e.key==='Escape'){const c=document.querySelector('.case:target');if(c)location.hash='w-'+c.id}});

const stage=$('#stage'),hit=$('#hit'),side=$('#side'),box=$('#info'),home=box.innerHTML,sign=$('#sign'),ttl=$('#title'),slab=$('#slab'),btns=[...$('#legend').children];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const CAM=3.4,FLAT=.84,SEC=TAU/M.length;
const C=G.cards.map((g,i)=>{const w=W.find(w=>w.id===g.id),p=g.p,e=nrm(cross([0,1,0],p));return{i,p,e,n:cross(p,e),w,hw:g.w,hh:g.w/1.5,c:rgb(M[w.m].c),b:.3,h:0,v:0,s:1,big:.27+g.w*.85,o:0,la:0,f:0,img:g.img}});

let yaw=-G.mid[0],pitch=.015,vy=0,vp=0,goal=null,hov=null,pin=null,mod=-1,hold=0,last=0;
// the raised sign under the title: layers stacked in depth give it a body
slab.innerHTML=Array.from({length:12},(_,i)=>`<i style="transform:translateZ(${-(i+1)*1.6}px)"></i>`).join('')+'<b class="serif"></b>';
function show(m){if(m===mod)return;const first=mod<0;mod=m;btns.forEach((b,i)=>b.setAttribute('aria-pressed',i===m));
 const set=()=>{slab.lastChild.textContent=M[m].n;sign.style.setProperty('--c',M[m].c);sign.classList.remove('sw')};
 clearTimeout(show.t);if(first||calm)set();else{sign.classList.add('sw');show.t=setTimeout(set,240)}}
const turn=(lon,p)=>{const y=-lon;goal={y:yaw+Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw)),p};vy=vp=0;kick()};
btns.forEach((b,i)=>b.addEventListener('click',()=>{hold=performance.now()+7000;turn(G.mid[i],.015);pin=null;panel(null)}));
const local=u=>!/^https?:/.test(u);
function panel(c){const k=c?c.w.id:'';if(k===panel.k)return;panel.k=k;box.innerHTML=c?`<h2 class="serif">${c.w.t}</h2><p>${c.w.k}<br>${c.w.r}</p><a class="go" href="${c.w.u}"${local(c.w.u)?'':' target="_blank" rel="noopener"'}>View project</a>`:home}
panel.k='';

function layer(cv,tw,th){const gl=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true});if(!gl)return null;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec2 a;uniform vec3 P,E,U;uniform vec2 S,O;uniform float X;varying vec2 t,q;
void main(){vec3 v=P+E*a.x+U*a.y;q=a;float w=(${CAM.toFixed(2)}-v.z)/${CAM.toFixed(2)};gl_Position=vec4(v.xy*S+O*w,0.,w);t=vec2(a.x*X*.5+.5,.5-a.y*.5);}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D I;uniform vec3 C;uniform float B,L,A,H;varying vec2 t,q;
void main(){vec2 s=vec2(1.5,1.)*H;float R=.022;vec2 r=abs(q)*s-s+R;float d=length(max(r,0.))-R,a=smoothstep(.002,-.003,d)*A;vec3 c=mix(texture2D(I,t).rgb*B,C,L*smoothstep(-.0085,-.0055,d));gl_FragColor=vec4(c*a,a);}`));
 gl.linkProgram(p);gl.useProgram(p);const u={};['P','E','U','S','O','X','C','B','L','A','H'].forEach(k=>u[k]=gl.getUniformLocation(p,k));
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const T=[],an=gl.getExtension('EXT_texture_filter_anisotropic');
 return{gl,cv,tex(i,m){const c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,tw,th);
   gl.bindTexture(gl.TEXTURE_2D,T[i]=gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))},
 begin(){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(u.S,Rad*2/w,Rad*2/h);gl.uniform2f(u.O,cx*2/w-1,1-cy*2/h)},
 card(c){if(!T[c.i])return;const a=c.hw*c.s,b=c.hh*c.s;gl.bindTexture(gl.TEXTURE_2D,T[c.i]);gl.uniform3f(u.P,...c.q);gl.uniform3f(u.E,c.re[0]*a,c.re[1]*a,c.re[2]*a);gl.uniform3f(u.U,c.rn[0]*b,c.rn[1]*b,c.rn[2]*b);
  gl.uniform1f(u.X,c.q[2]>=0?1:-1);gl.uniform1f(u.H,c.hh*c.s);gl.uniform3f(u.C,...c.c);gl.uniform1f(u.B,c.b);gl.uniform1f(u.L,c.o);gl.uniform1f(u.A,c.f);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}}
let w=0,h=0,dpr=1,Rad=1,cx=0,cy=0,small=false,ready=0;
const phone=innerWidth<=700,back=layer($('#back'),512,256),front=back&&(phone?layer($('#front'),512,512):layer($('#front'),1024,1024));
if(!front){show(0);return}
const labs=C.map(c=>{const s=document.createElement('span');s.className='lab';s.style.setProperty('--c',M[c.w.m].c);s.innerHTML=`<b>${c.w.t}</b><i>${c.w.k}</i>`;stage.append(s);return s});
C.forEach(c=>{const m=new Image();m.onload=()=>{back.tex(c.i,m);front.tex(c.i,m);c.on=true;ready++;kick()};m.src=c.img});

function size(){w=stage.clientWidth;h=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,2);[back,front].forEach(l=>{l.cv.width=w*dpr;l.cv.height=h*dpr});small=w<=700;
 const tall=!small&&h>w;Rad=small?Math.min(w*.6,h*.33):tall?Math.min(w*.46,h*.32):Math.min(w*.345,h*.53);cy=small?h*.37:tall?h*.35:h*.485;
 // keep clear of the column at the left, without drifting far from the middle
 cx=w/2;if(!small&&w>h)cx=Math.min(w*.56,Math.max(cx,side.offsetLeft+$('#legend').offsetWidth+30+Rad*1.03));
 stage.style.setProperty('--cy',cy+'px');stage.style.setProperty('--dx',(cx-w/2)+'px');stage.style.setProperty('--r',Rad+'px');kick()}
let cY=1,sY=0,cP=1,sP=0;const rot=p=>{const x=cY*p[0]+sY*p[2],z=-sY*p[0]+cY*p[2];return[x,cP*p[1]-sP*z,sP*p[1]+cP*z]};
const scr=q=>{const k=CAM/(CAM-q[2]);return[cx+q[0]*k*Rad,cy-q[1]*k*Rad]};
const quad=c=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>scr([0,1,2].map(k=>c.q[k]+(c.re[k]*a*c.hw+c.rn[k]*b*c.hh)*c.s)));
const inside=(q,x,y)=>{let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],d=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(!d)continue;if(s&&Math.sign(d)!==s)return false;s=Math.sign(d)}return true};
// the card pointed at grows and turns to face the viewer; cards around it shrink and move aside
const cl=(v,a,b)=>a>b?(a+b)/2:Math.min(b,Math.max(a,v)),mixv=(a,b,t)=>nrm(a.map((v,i)=>v+(b[i]-v)*t));
function grow(){const act=C.filter(c=>c.h>.001),L=small?12:box.offsetWidth+side.offsetLeft+16;
 for(const c of C){c.s=1;let x=0,y=0;for(const a of act){if(a===c||c.q[2]<-.2)continue;const dx=c.o0[0]-a.o0[0],dy=c.o0[1]-a.o0[1],d=Math.hypot(dx,dy)||1,n=a.h*(1-c.h)*Math.exp(-d*d/1.3);c.s*=1-.46*n;x+=dx/d*n*.3;y+=dy/d*n*.2}c.q[0]+=x;c.q[1]+=y}
 for(const c of act){const k=CAM/(CAM-c.q[2]),B=c.big*(small?1.3:1)/k,H=B*k*Rad,V=H/1.5,p=scr(c.q),m=Math.max(0,H-c.hw*k*Rad)*.85,n=Math.max(0,V-c.hh*k*Rad*.7);
  const X=p[0]+cl(cl(p[0],L+H,w-20-H)-p[0],-m,m)*c.h,Y=p[1]+cl(cl(p[1],24+V,h-24-V)-p[1],-n,n)*c.h;
  c.q[0]=(X-cx)/k/Rad;c.q[1]=(cy-Y)/k/Rad;c.s*=1+c.h*(B/c.hw-1);c.re=mixv(c.re,[1,0,0],c.h);c.rn=mixv(c.rn,[0,1,0],c.h)}}
let order=[];const pick=(x,y)=>{for(let i=order.length-1;i>=0;i--){const c=order[i];if(c.q[2]<.1)continue;if(inside(quad(c),x,y))return c}return null};

let dn=null,mx=-1,my=-1,moved=false;
const loc=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},ui=e=>e.target.closest('#info,#legend');
stage.addEventListener('pointerdown',e=>{if(ui(e)||e.button)return;dn={x:e.clientX,y:e.clientY,id:e.pointerId,t:e.pointerType};moved=false;goal=null;vy=vp=0;kick()});
addEventListener('pointermove',e=>{if(dn&&e.pointerId===dn.id){const x=e.clientX-dn.x,y=e.clientY-dn.y;if(!moved&&Math.hypot(x,y)<6)return;moved=true;pin=null;panel(null);hold=0;stage.classList.add('drag');dn.x=e.clientX;dn.y=e.clientY;
   vy=x/Rad*.8;vp=dn.t==='touch'?0:y/Rad*.8;yaw+=vy;pitch=Math.max(-.6,Math.min(.6,pitch+vp))}
  if(e.pointerType!=='touch'){if(e.target.closest&&e.target.closest('#stage')&&!ui(e))[mx,my]=loc(e);else mx=-1}},{passive:true});
const up=e=>{if(!dn||e.pointerId!==dn.id)return;stage.classList.remove('drag');const t=dn.t;dn=null;if(e.type==='pointercancel'||moved||t!=='touch')return;
 pin=pick(...loc(e));panel(pin);if(pin){hold=performance.now()+1e9;turn(Math.atan2(pin.p[0],pin.p[2]),Math.asin(pin.p[1])*.4)}else hold=0};
addEventListener('pointerup',up);addEventListener('pointercancel',up);document.documentElement.addEventListener('pointerleave',()=>{mx=-1});
hit.addEventListener('click',e=>{if(moved)e.preventDefault()});hit.addEventListener('dragstart',e=>e.preventDefault());
let sy=scrollY;addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(!calm&&!goal)yaw-=d*.0009},{passive:true});
let vis=true,raf=0,run=1;new IntersectionObserver(e=>{vis=e[0].isIntersecting;stage.classList.toggle('away',!vis);if(vis)kick()}).observe(stage);
function kick(){if(!raf&&vis&&!document.hidden)raf=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',kick);

function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;const f=1-Math.exp(-dt*6);
 const at=()=>((-yaw)%TAU+TAU)%TAU;
 if(goal){yaw+=(goal.y-yaw)*f*.6;pitch+=(goal.p-pitch)*f*.6;if(Math.abs(goal.y-yaw)+Math.abs(goal.p-pitch)<.002)goal=null}
 else if(!dn){yaw+=vy;run+=((hov?0:1)-run)*f;pitch=Math.max(-.6,Math.min(.6,pitch+vp));const d=Math.exp(-dt*3);vy*=d;vp*=d;
  // turns slowly while a module faces the viewer, faster between modules
  if(!calm&&now>hold){const d=(at()%SEC)/SEC*2-1;yaw-=run*dt*(.04+.16*d*d);pitch+=(.015-pitch)*(1-Math.exp(-dt*.7))}}
 cY=Math.cos(yaw);sY=Math.sin(yaw);cP=Math.cos(pitch);sP=Math.sin(pitch);
 show(Math.min(M.length-1,Math.floor(at()/SEC)));
 for(const c of C){c.q=rot(c.p);c.q[1]*=FLAT;c.re=rot(c.e);c.rn=rot(c.n);c.o0=[c.q[0],c.q[1]];
  if(calm)c.h=c===hov||c===pin?1:0;else{const T=c===hov||c===pin?1:0,W=T?8.5:7;c.v+=((T-c.h)*W*W-2*W*c.v)*dt;c.h=Math.max(0,c.h+c.v*dt)}}
 grow();order=[...C].sort((a,b)=>a.q[2]+a.h*9-b.q[2]-b.h*9);
 hov=dn?moved?null:hov:mx<0?null:hov&&inside(quad(hov),mx,my)?hov:pick(mx,my);const foc=Math.max(...C.map(c=>c.h));
 back.begin();front.begin();let moving=ready<C.length;
 for(const c of order){const z=c.q[2],on=c.w.m===mod,sel=c===hov||c===pin,t=sel?1:(z<0?.26+.2*(1+z):on?.66+.34*Math.min(1,z*2.2):.5+.26*z)*(1-.45*foc),o=sel?1:on&&z>.25?.8:0;
  if(c.on&&c.f<1){c.f=calm?1:Math.min(1,c.f+dt*1.3);moving=true}
  if(Math.abs(t-c.b)>.004||Math.abs(o-c.o)>.01)moving=true;c.b+=(t-c.b)*f;c.o+=(o-c.o)*f;if(c.v>1e-3||c.v<-1e-3)moving=true;(z<0?back:front).card(c)}
 ttl.style.opacity=1-.55*foc;
 // names: every work of the module in front, and whatever is pointed at
 for(const c of C){const q=quad(c),l=labs[c.i],sel=c===hov||c===pin,a=sel||!small&&!hov&&c.w.m===mod&&c.q[2]>.35?1:0;c.la+=(a-c.la)*f;l.style.opacity=c.la<.02?0:c.la;l.classList.toggle('full',sel);
  if(c.la>.02){l.w=l.w||l.offsetWidth;const g=cl((cx-(q[0][0]+q[1][0])/2)/Rad*1.6,0,1),x=Math.min(q[0][0],q[3][0]+30)+g*Math.max(0,q[1][0]-q[0][0]-l.w),y=Math.max(q[0][1],(q[0][1]+q[1][1])/2)-13;l.style.transform=`translate(${(x+(q[0][0]+14-x)*c.h).toFixed(1)}px,${(y+(q[0][1]-86-y)*c.h).toFixed(1)}px) scale(${(1+.2*c.h).toFixed(3)})`};l.style.zIndex=c===hov?4:3}
 if(hov){const q=quad(hov),xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),u=hov.w.u;if(hit.dataset.i!=hov.i){hit.dataset.i=hov.i;hit.href=u;local(u)?hit.removeAttribute('target'):hit.target='_blank'}
  hit.style.cssText=`display:block;transform:translate(${x}px,${y}px);width:${Math.max(...xs)-x}px;height:${Math.max(...ys)-y}px`}else if(!dn)hit.style.display='none';
 if(!calm||goal||dn||hov||moving||Math.abs(vy)>1e-4)kick();else setTimeout(kick,200)}
window.__globe={C,scr,quad,turn,get s(){return{yaw,pitch,mod,hov:hov&&hov.w.id,pin:pin&&pin.w.id}}};
addEventListener('resize',size);size();if(document.fonts)document.fonts.ready.then(()=>{labs.forEach(l=>l.w=0);size()});
})();
