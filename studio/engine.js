'use strict';
// Kitchen Studio engine – raw WebGL1, no libraries. Textured PBR-ish materials, two shadow-mapped lights, filmic tone mapping.
// A scene is a set of mesh groups ("slots"); every slot has a material that the UI can swap at runtime.
(function(){
// ---------- math ----------
const persp=(f,a,n,fa)=>{const t=1/Math.tan(f/2);return [t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0];};
const ortho=(l,r,b,t,n,f)=>[2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1];
function lookAt(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2];let l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
 let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz);xx/=l;xy/=l;xz/=l;
 const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
 return [xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1];}
function mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;}
function inv(m){const o=new Array(16);
o[0]=m[5]*m[10]*m[15]-m[5]*m[11]*m[14]-m[9]*m[6]*m[15]+m[9]*m[7]*m[14]+m[13]*m[6]*m[11]-m[13]*m[7]*m[10];
o[4]=-m[4]*m[10]*m[15]+m[4]*m[11]*m[14]+m[8]*m[6]*m[15]-m[8]*m[7]*m[14]-m[12]*m[6]*m[11]+m[12]*m[7]*m[10];
o[8]=m[4]*m[9]*m[15]-m[4]*m[11]*m[13]-m[8]*m[5]*m[15]+m[8]*m[7]*m[13]+m[12]*m[5]*m[11]-m[12]*m[7]*m[9];
o[12]=-m[4]*m[9]*m[14]+m[4]*m[10]*m[13]+m[8]*m[5]*m[14]-m[8]*m[6]*m[13]-m[12]*m[5]*m[10]+m[12]*m[6]*m[9];
o[1]=-m[1]*m[10]*m[15]+m[1]*m[11]*m[14]+m[9]*m[2]*m[15]-m[9]*m[3]*m[14]-m[13]*m[2]*m[11]+m[13]*m[3]*m[10];
o[5]=m[0]*m[10]*m[15]-m[0]*m[11]*m[14]-m[8]*m[2]*m[15]+m[8]*m[3]*m[14]+m[12]*m[2]*m[11]-m[12]*m[3]*m[10];
o[9]=-m[0]*m[9]*m[15]+m[0]*m[11]*m[13]+m[8]*m[1]*m[15]-m[8]*m[3]*m[13]-m[12]*m[1]*m[11]+m[12]*m[3]*m[9];
o[13]=m[0]*m[9]*m[14]-m[0]*m[10]*m[13]-m[8]*m[1]*m[14]+m[8]*m[2]*m[13]+m[12]*m[1]*m[10]-m[12]*m[2]*m[9];
o[2]=m[1]*m[6]*m[15]-m[1]*m[7]*m[14]-m[5]*m[2]*m[15]+m[5]*m[3]*m[14]+m[13]*m[2]*m[7]-m[13]*m[3]*m[6];
o[6]=-m[0]*m[6]*m[15]+m[0]*m[7]*m[14]+m[4]*m[2]*m[15]-m[4]*m[3]*m[14]-m[12]*m[2]*m[7]+m[12]*m[3]*m[6];
o[10]=m[0]*m[5]*m[15]-m[0]*m[7]*m[13]-m[4]*m[1]*m[15]+m[4]*m[3]*m[13]+m[12]*m[1]*m[7]-m[12]*m[3]*m[5];
o[14]=-m[0]*m[5]*m[14]+m[0]*m[6]*m[13]+m[4]*m[1]*m[14]-m[4]*m[2]*m[13]-m[12]*m[1]*m[6]+m[12]*m[2]*m[5];
o[3]=-m[1]*m[6]*m[11]+m[1]*m[7]*m[10]+m[5]*m[2]*m[11]-m[5]*m[3]*m[10]-m[9]*m[2]*m[7]+m[9]*m[3]*m[6];
o[7]=m[0]*m[6]*m[11]-m[0]*m[7]*m[10]-m[4]*m[2]*m[11]+m[4]*m[3]*m[10]+m[8]*m[2]*m[7]-m[8]*m[3]*m[6];
o[11]=-m[0]*m[5]*m[11]+m[0]*m[7]*m[9]+m[4]*m[1]*m[11]-m[4]*m[3]*m[9]-m[8]*m[1]*m[7]+m[8]*m[3]*m[5];
o[15]=m[0]*m[5]*m[10]-m[0]*m[6]*m[9]-m[4]*m[1]*m[10]+m[4]*m[2]*m[9]+m[8]*m[1]*m[6]-m[8]*m[2]*m[5];
let det=m[0]*o[0]+m[1]*o[4]+m[2]*o[8]+m[3]*o[12];det=1/det;return o.map(v=>v*det);}
const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
const s2l=c=>Math.pow(c,2.2);
function hex(h){ const n=parseInt(h.slice(1),16); return [s2l((n>>16&255)/255),s2l((n>>8&255)/255),s2l((n&255)/255)]; }

// ---------- mesh builder (groups by slot) ----------
class Mesh {
  constructor(){ this.g={}; this.pick=[]; this.tag=0; this.bounds=[1e9,1e9,1e9,-1e9,-1e9,-1e9]; }
  arr(slot){ return this.g[slot]||(this.g[slot]=[]); }
  tri(slot,a,b,c,n){ const A=this.arr(slot),t=this.tag; for(const p of [a,b,c]){ A.push(p[0],p[1],p[2],n[0],n[1],n[2],t); }
    const B=this.bounds; for(const p of [a,b,c]){ for(let i=0;i<3;i++){ B[i]=Math.min(B[i],p[i]); B[i+3]=Math.max(B[i+3],p[i]); } } }
  quad(slot,a,b,c,d,n){ this.tri(slot,a,b,c,n); this.tri(slot,a,c,d,n); }
  // axis-aligned box; faces: string of any of 'xXyYzZ' (lower = -axis face, upper = +axis face) to emit; default all
  box(slot,x0,y0,z0,x1,y1,z1,faces,pickId){
    if(x0>x1)[x0,x1]=[x1,x0]; if(y0>y1)[y0,y1]=[y1,y0]; if(z0>z1)[z0,z1]=[z1,z0];
    faces=faces||'xXyYzZ'; const f=ch=>faces.indexOf(ch)>=0, q=(a,b,c,d,n)=>this.quad(slot,a,b,c,d,n);
    if(f('Y')) q([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[0,1,0]);
    if(f('y')) q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);
    if(f('z')) q([x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[0,0,-1]);
    if(f('Z')) q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);
    if(f('x')) q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);
    if(f('X')) q([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],[1,0,0]);
    if(pickId) this.pick.push({id:pickId,b:[x0,y0,z0,x1,y1,z1]});
  }
  cyl(slot,cx,cz,r,y0,y1,seg,caps){ seg=seg||24;
    for(let i=0;i<seg;i++){ const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,am=(a0+a1)/2;
      const x0=cx+Math.cos(a0)*r,z0=cz+Math.sin(a0)*r,x1=cx+Math.cos(a1)*r,z1=cz+Math.sin(a1)*r;
      const n=[Math.cos(am),0,Math.sin(am)];
      this.quad(slot,[x0,y0,z0],[x0,y1,z0],[x1,y1,z1],[x1,y0,z1],n);
      if(caps!==false){ this.tri(slot,[cx,y1,cz],[x1,y1,z1],[x0,y1,z0],[0,1,0]); this.tri(slot,[cx,y0,cz],[x0,y0,z0],[x1,y0,z1],[0,-1,0]); } }
  }
  // rounded-edge feel for worktops etc. is done with thin stacked boxes in the scene; nothing fancy here
}

// ---------- shaders ----------
const VS=`attribute vec3 aP;attribute vec3 aN;attribute float aT;
uniform mat4 uVP;uniform mat4 uL0;uniform mat4 uL1;
varying vec3 vP;varying vec3 vN;varying float vT;varying vec4 vS0;varying vec4 vS1;
void main(){vP=aP;vN=aN;vT=aT;vec4 pn=vec4(aP+aN*0.012,1.0);vS0=uL0*pn;vS1=uL1*pn;gl_Position=uVP*vec4(aP,1.0);}`;
const FS=`#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 vP;varying vec3 vN;varying float vT;varying vec4 vS0;varying vec4 vS1;
uniform vec3 uEye;uniform vec3 uL0Dir;uniform vec3 uL0C;uniform vec3 uL1Dir;uniform vec3 uL1C;uniform float uAmb;uniform float uExp;uniform vec2 uWin;
uniform sampler2D uTex;uniform sampler2D uSh0;uniform sampler2D uSh1;
uniform vec3 uColor;uniform float uHasTex;uniform vec2 uInvSize;uniform float uRot;uniform float uRough;uniform float uSpec;uniform float uBump;uniform float uMetal;uniform float uEmis;uniform float uSh0On;uniform float uTexScale;uniform float uSh0R;uniform float uSh1R;uniform float uNoise;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1.0,0.0)),f.x),mix(h1(i+vec2(0.0,1.0)),h1(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.0;a*=0.5;}return s;}
float unpack(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}
uniform sampler2D uDepth;uniform vec2 uRes;uniform mat4 uInvVP;uniform float uAOr;uniform float uAOi;uniform float uFocal;uniform float uSeed;
vec3 rayDir(vec2 fc){ vec2 nd=fc/uRes*2.0-1.0; vec4 p=uInvVP*vec4(nd,1.0,1.0); return normalize(p.xyz/p.w-uEye); }
// normal-oriented screen-space AO from the linear depth pre-pass
float ssao(vec3 P,vec3 N){
  if(uAOi<=0.0) return 1.0;
  float d0=length(uEye-P); float rpx=clamp(uAOr*uFocal/d0,3.0,uRes.y*0.25);
  vec2 fc=gl_FragCoord.xy+uSeed*vec2(37.1,59.3); float ang=fract(52.9829189*fract(dot(fc,vec2(0.06711056,0.00583715))))*6.2831853, occ=0.0;
  for(int i=0;i<16;i++){
    float fi=(float(i)+0.5)/16.0, a=ang+float(i)*2.39996;
    vec2 sp=gl_FragCoord.xy+vec2(cos(a),sin(a))*sqrt(fi)*rpx;
    if(sp.x<0.0||sp.y<0.0||sp.x>=uRes.x||sp.y>=uRes.y) continue;
    float ds=unpack(texture2D(uDepth,sp/uRes))*40.0; vec3 v=uEye+rayDir(sp)*ds-P; float l=length(v)+1e-4;
    occ+=max(dot(N,v/l)-0.12,0.0)*(1.0-smoothstep(uAOr*0.6,uAOr*1.6,l)); }
  return clamp(1.0-uAOi*occ/16.0*2.2,0.0,1.0);
}
float shadow(sampler2D sm,vec4 s,float r,float bias){
  vec3 p=s.xyz/s.w*0.5+0.5; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0) return 1.0;
  float t=1.0/2048.0,v=0.0;
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){ vec2 o=vec2(float(i),float(j))*r*t*0.5; v+= (p.z-bias>unpack(texture2D(sm,p.xy+o)))?0.0:1.0; }
  return v/25.0;
}
vec3 env(vec3 R){ // window-lit room: bright towards the east/south glazing, soft ceiling, darker floor
  float w=max(dot(normalize(vec2(R.x,R.z)),uWin),0.0)*(1.0-abs(R.y)); w=smoothstep(0.45,0.95,w);
  vec3 base=mix(vec3(0.16,0.15,0.14),vec3(0.62,0.62,0.64),R.y*0.5+0.5);
  return base+vec3(1.5,1.5,1.5)*w;
}
vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}
void main(){
  vec3 N=normalize(vN);vec3 V=normalize(uEye-vP);if(dot(N,V)<0.0)N=-N;
  vec3 an=abs(N);vec2 uv;
  if(an.y>0.6) uv=vP.xz; else if(an.x>0.6) uv=vec2(vP.z,vP.y); else uv=vec2(vP.x,vP.y);
  vec3 alb=uColor;float hgt=0.5;
  if(uHasTex>0.5){
    vec2 q=uv; if(uRot>0.5) q=q.yx;
    q=q*uInvSize/uTexScale+vec2(h1(vec2(vT,1.3)),h1(vec2(vT,7.1)));
    vec3 t=texture2D(uTex,q).rgb; alb=pow(t,vec3(2.2)); hgt=dot(t,vec3(0.3,0.59,0.11));
  }
  alb*=1.0+uNoise*(fbm(vP.xz*3.0+vP.y*5.0+vT)-0.5);
  vec3 Nb=N;
  #ifdef GL_OES_standard_derivatives
  if(uBump>0.0){ vec3 dpx=dFdx(vP),dpy=dFdy(vP);float dhx=dFdx(hgt),dhy=dFdy(hgt);vec3 r1=cross(dpy,N),r2=cross(N,dpx);float det=dot(dpx,r1);
    vec3 g=sign(det)*(dhx*r1+dhy*r2); Nb=normalize(abs(det)*N-uBump*0.0035*g); }
  #endif
  float b0=0.0016+0.0035*(1.0-max(dot(N,uL0Dir),0.0)), b1=0.0022+0.0045*(1.0-max(dot(N,uL1Dir),0.0));
  float s0=uSh0On>0.5?shadow(uSh0,vS0,uSh0R,b0):1.0, s1=shadow(uSh1,vS1,uSh1R,b1);
  float ao=ssao(vP,N);
  float d0=max(dot(Nb,uL0Dir),0.0)*s0, d1=max(dot(Nb,uL1Dir),0.0)*s1;
  float hemi=mix(0.82,1.0,N.y*0.5+0.5);
  vec3 diffuse=alb*(1.0-uMetal)*(uAmb*hemi*ao*(0.62+0.38*s1)+uL0C*d0+uL1C*d1);
  // specular: GGX-lite for both lights + environment reflection
  float a=max(uRough*uRough,0.002),a2=a*a;vec3 R=reflect(-V,Nb);
  float NV=max(dot(Nb,V),0.0);vec3 F0=mix(vec3(0.04+uSpec),alb,uMetal);vec3 F=F0+(1.0-F0)*pow(1.0-NV,5.0);
  vec3 spec=vec3(0.0);
  vec3 H0=normalize(uL0Dir+V);float nh0=max(dot(Nb,H0),0.0);float D0=a2/(3.14159*pow(nh0*nh0*(a2-1.0)+1.0,2.0));spec+=uL0C*s0*D0*0.25*F*max(dot(Nb,uL0Dir),0.0);
  float ef=(1.0-uRough)*(1.0-uRough);spec+=env(R)*F*ef*(s1*0.9+0.1)*mix(1.0,ao,0.8);
  vec3 col=diffuse+spec+alb*uEmis;
  col=aces(col*uExp);col=pow(col,vec3(1.0/2.2));
  gl_FragColor=vec4(col,1.0);
}`;
const SVS=`attribute vec3 aP;uniform mat4 uVP;varying float vD;void main(){gl_Position=uVP*vec4(aP,1.0);vD=gl_Position.z/gl_Position.w*0.5+0.5;}`;
const SFS=`precision highp float;varying float vD;
vec4 pack(float d){vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return e;}
void main(){gl_FragColor=pack(clamp(vD,0.0,0.99999));}`;

const DVS=`attribute vec3 aP;uniform mat4 uVP;varying vec3 vW;void main(){vW=aP;gl_Position=uVP*vec4(aP,1.0);}`;
const DFS=`precision highp float;varying vec3 vW;uniform vec3 uEye;
vec4 pack(float d){vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return e;}
void main(){gl_FragColor=pack(clamp(length(vW-uEye)/40.0,0.0,0.99999));}`;
// ---------- engine ----------
function Studio(canvas,opts){
  const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
  if(!gl) throw new Error('WebGL not available');
  const deriv=gl.getExtension('OES_standard_derivatives'), aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
  const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,v));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;};
  const P=prog(VS,deriv?FS:FS.replace('#extension GL_OES_standard_derivatives : enable',''));
  const PS=prog(SVS,SFS), PD=prog(DVS,DFS);
  const loc=(p,names)=>{const o={};names.forEach(n=>o[n]=gl.getUniformLocation(p,n));return o;};
  const U=loc(P,['uVP','uL0','uL1','uEye','uL0Dir','uL0C','uL1Dir','uL1C','uAmb','uExp','uWin','uTex','uSh0','uSh1','uColor','uHasTex','uInvSize','uRot','uRough','uSpec','uBump','uMetal','uEmis','uSh0On','uTexScale','uSh0R','uSh1R','uNoise','uDepth','uRes','uInvVP','uAOr','uAOi','uFocal','uSeed']);
  const US=loc(PS,['uVP']), UD=loc(PD,['uVP','uEye']);
  const A={P:gl.getAttribLocation(P,'aP'),N:gl.getAttribLocation(P,'aN'),T:gl.getAttribLocation(P,'aT'),SP:gl.getAttribLocation(PS,'aP'),DP:gl.getAttribLocation(PD,'aP')};
  const SH=2048;
  function shadowTarget(){ const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SH,SH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SH,SH);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); return {t,f}; }
  const sh=[shadowTarget(),shadowTarget()];
  let dtg=null;
  function makeTarget(w,h){ const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); return {t,f,r,w,h}; }
  function freeTarget(x){ gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); gl.deleteRenderbuffer(x.r); }
  function depthTarget(w,h){ if(!dtg||dtg.w!==w||dtg.h!==h){ if(dtg) freeTarget(dtg); dtg=makeTarget(w,h); } return dtg; }


  const E={gl,canvas,mesh:null,groups:{},slots:{},dirty:true,onload:null,
    light:{sun:norm([0.80,0.55,0.42]),sunC:[3.4,3.1,2.7],fill:norm([0.08,1,0.05]),fillC:[0.9,0.9,0.95],amb:0.55,exp:1.0,sunOn:true,win:[0.8,0.6]},
    cam:{target:[9,1.1,2.5],yaw:-2.2,pitch:0.1,dist:5,fov:0.9},
    ao:{radius:0.45,intensity:1.0}};
  E.request=()=>{E.dirty=true; if(E.onchange) E.onchange();};

  // ----- scene upload -----
  E.setMesh=function(m){
    E.mesh=m;
    for(const k in E.groups){ gl.deleteBuffer(E.groups[k].vbo); } E.groups={};
    for(const k in m.g){ const a=new Float32Array(m.g[k]); const vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vbo); gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW); E.groups[k]={vbo,count:a.length/7}; }
    E.bounds=m.bounds; E.request();
  };

  // ----- materials -----
  const texCache={};
  function getTex(mat,cb){
    if(texCache[mat.id]) return texCache[mat.id].t;
    const rec=texCache[mat.id]={t:null}; const im=new Image();
    im.onload=()=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
      if(aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      rec.t=t; E.request(); if(cb) cb(); };
    im.src=mat.tex; return null;
  }
  // slot material: {color:'#rrggbb'|[r,g,b] linear, mat:<library entry>|null, rough, spec, bump, metal, emis, rot, scale, noise}
  E.setSlot=function(name,def){ const s=E.slots[name]||(E.slots[name]={});
    Object.assign(s,{rough:0.5,spec:0,bump:0,metal:0,emis:0,rot:0,scale:1,noise:0,mat:null},def);
    if(s.mat){ s.color=hex(s.mat.color); s.rough=def.rough!=null?def.rough:s.mat.rough; s.spec=def.spec!=null?def.spec:s.mat.spec; s.bump=def.bump!=null?def.bump:s.mat.bump; }
    else if(typeof s.color==='string') s.color=hex(s.color);
    s.rot=(def.want&&s.mat&&s.mat.grain&&s.mat.grain!=='n')?(s.mat.grain===def.want?0:1):(def.rot||0);   // turn the texture so its grain follows the wanted direction (v = vertical/second axis, u = first axis)
    if(s.mat&&s.mat.tex) getTex(s.mat);
    E.request(); };

  // ----- drawing -----
  function bindGeom(g,attrs){ gl.bindBuffer(gl.ARRAY_BUFFER,g.vbo); const st=28;
    gl.enableVertexAttribArray(attrs.P); gl.vertexAttribPointer(attrs.P,3,gl.FLOAT,false,st,0);
    if(attrs.N>=0){ gl.enableVertexAttribArray(attrs.N); gl.vertexAttribPointer(attrs.N,3,gl.FLOAT,false,st,12); }
    if(attrs.T>=0){ gl.enableVertexAttribArray(attrs.T); gl.vertexAttribPointer(attrs.T,1,gl.FLOAT,false,st,24); } }
  function lightMatrix(dir,upHint){
    const B=E.bounds, c=[(B[0]+B[3])/2,(B[1]+B[4])/2,(B[2]+B[5])/2], r=Math.hypot(B[3]-B[0],B[4]-B[1],B[5]-B[2])/2;
    const eye=[c[0]+dir[0]*r*2,c[1]+dir[1]*r*2,c[2]+dir[2]*r*2]; const V=lookAt(eye,c,upHint);
    let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
    for(let i=0;i<8;i++){ const p=[i&1?B[3]:B[0],i&2?B[4]:B[1],i&4?B[5]:B[2]];
      const q=[V[0]*p[0]+V[4]*p[1]+V[8]*p[2]+V[12],V[1]*p[0]+V[5]*p[1]+V[9]*p[2]+V[13],V[2]*p[0]+V[6]*p[1]+V[10]*p[2]+V[14]];
      for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],q[k]);mx[k]=Math.max(mx[k],q[k]);} }
    return mul(ortho(mn[0],mx[0],mn[1],mx[1],-mx[2]-0.5,-mn[2]+0.5),V);
  }
  function shadowPass(i,M){
    gl.bindFramebuffer(gl.FRAMEBUFFER,sh[i].f); gl.viewport(0,0,SH,SH); gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PS); gl.uniformMatrix4fv(US.uVP,false,M); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disableVertexAttribArray(A.N); gl.disableVertexAttribArray(A.T);
    for(const k in E.groups){ const g=E.groups[k], s=E.slots[k]; if(s&&(s.noShadow||(i===1&&s.noShadow1))) continue; bindGeom(g,{P:A.SP,N:-1,T:-1}); gl.drawArrays(gl.TRIANGLES,0,g.count); }
    gl.disableVertexAttribArray(A.N); gl.disableVertexAttribArray(A.T);
  }
  E.cameraEye=function(){ const c=E.cam; return [c.target[0]+c.dist*Math.cos(c.pitch)*Math.sin(c.yaw),c.target[1]+c.dist*Math.sin(c.pitch),c.target[2]+c.dist*Math.cos(c.pitch)*Math.cos(c.yaw)]; };
  E.viewProj=function(aspect){ const c=E.cam; const e=E.cameraEye(); return mul(persp(c.fov,aspect,0.05,60),lookAt(e,c.target,[0,1,0])); };
  // render the scene into the given framebuffer (null = canvas) at w x h.
  // o: {vp, sunDir, fillDir, focal}  (all optional; used by the tiled still export)
  E.draw=function(w,h,fbo,o){
    if(!E.mesh) return; o=o||{}; const L=E.light;
    const sunDir=o.sunDir||L.sun, fillDir=o.fillDir||L.fill;
    const M0=lightMatrix(sunDir,[0,1,0]), M1=lightMatrix(fillDir,[0,0,1]);
    const vp=o.vp||E.viewProj(w/h), eye=E.cameraEye();
    if(L.sunOn) shadowPass(0,M0); shadowPass(1,M1);
    // linear depth pre-pass (for SSAO)
    const dt=depthTarget(w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,dt.f); gl.viewport(0,0,w,h); gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PD); gl.uniformMatrix4fv(UD.uVP,false,vp); gl.uniform3fv(UD.uEye,eye); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.disableVertexAttribArray(A.N); gl.disableVertexAttribArray(A.T);
    for(const k in E.groups){ const g=E.groups[k]; bindGeom(g,{P:A.DP,N:-1,T:-1}); gl.drawArrays(gl.TRIANGLES,0,g.count); }
    gl.disableVertexAttribArray(A.N); gl.disableVertexAttribArray(A.T);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo||null); gl.viewport(0,0,w,h);
    gl.clearColor(0.9,0.9,0.9,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(P);
    gl.uniformMatrix4fv(U.uVP,false,vp); gl.uniformMatrix4fv(U.uL0,false,M0); gl.uniformMatrix4fv(U.uL1,false,M1);
    gl.uniform3fv(U.uEye,eye);
    gl.uniform3fv(U.uL0Dir,sunDir); gl.uniform3fv(U.uL0C,L.sunOn?L.sunC:[0,0,0]); gl.uniform3fv(U.uL1Dir,fillDir); gl.uniform3fv(U.uL1C,L.fillC);
    gl.uniform1f(U.uAmb,L.amb); gl.uniform1f(U.uExp,L.exp); gl.uniform2fv(U.uWin,norm([L.win[0],L.win[1],0]).slice(0,2)); gl.uniform1f(U.uSh0On,L.sunOn?1:0);
    gl.uniform1f(U.uSh0R,E.shadowSoft||3.0); gl.uniform1f(U.uSh1R,8.0);
    gl.uniform2f(U.uRes,w,h); gl.uniformMatrix4fv(U.uInvVP,false,inv(vp)); gl.uniform1f(U.uAOr,E.ao.radius); gl.uniform1f(U.uAOi,E.ao.intensity);
    gl.uniform1f(U.uFocal,o.focal||h/(2*Math.tan(E.cam.fov/2))); gl.uniform1f(U.uSeed,o.seed||0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,sh[0].t); gl.uniform1i(U.uSh0,1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,sh[1].t); gl.uniform1i(U.uSh1,2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,dt.t); gl.uniform1i(U.uDepth,3);
    gl.uniform1i(U.uTex,0);
    for(const k in E.groups){ const g=E.groups[k], s=E.slots[k]||{color:[0.5,0.5,0.5],rough:0.5,spec:0,bump:0,metal:0,emis:0,rot:0,scale:1,noise:0};
      const t=s.mat&&s.mat.tex?(texCache[s.mat.id]&&texCache[s.mat.id].t):null;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,t||null);
      gl.uniform3fv(U.uColor,s.color); gl.uniform1f(U.uHasTex,t?1:0);
      if(t){ gl.uniform2f(U.uInvSize,1/s.mat.size[0],1/s.mat.size[1]); }
      gl.uniform1f(U.uRot,s.rot); gl.uniform1f(U.uRough,s.rough); gl.uniform1f(U.uSpec,s.spec); gl.uniform1f(U.uBump,deriv?s.bump:0);
      gl.uniform1f(U.uMetal,s.metal); gl.uniform1f(U.uEmis,s.emis); gl.uniform1f(U.uTexScale,s.scale); gl.uniform1f(U.uNoise,s.noise);
      bindGeom(g,A); gl.drawArrays(gl.TRIANGLES,0,g.count); }
    E.dirty=false;
  };
  E.render=function(){ const dpr=Math.min(window.devicePixelRatio||1,2); const w=Math.round(canvas.clientWidth*dpr), h=Math.round(canvas.clientHeight*dpr);
    if(canvas.width!==w||canvas.height!==h){ canvas.width=w; canvas.height=h; }
    E.draw(canvas.width,canvas.height,null); };

  // ----- high-resolution still: tiled, jittered accumulation (AA + soft sun shadows + dome-light AO) -----
  const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
  const perp=d=>{ const a=Math.abs(d[1])<0.9?[0,1,0]:[1,0,0]; const t1=norm(cross3(d,a)); return [t1,cross3(d,t1)]; };
  function tileVP(m,dx,dy,cx,cy,sx,sy){ const o=m.slice();
    for(let c=0;c<4;c++){ const w=m[c*4+3]; o[c*4]=sx*(m[c*4]+dx*w-cx*w); o[c*4+1]=sy*(m[c*4+1]+dy*w-cy*w); }
    return o; }
  // opt: {tile, sunRadius, fillRadius, cancel:{stop}}  -> Promise<HTMLCanvasElement> (null if cancelled)
  E.still=async function(W,H,passes,onProgress,opt){
    opt=opt||{}; const TILE=opt.tile||1024, PAD=48, TX=Math.min(TILE,W), TY=Math.min(TILE,H), TW=TX+2*PAD, TH=TY+2*PAD, L=E.light;
    const base=E.viewProj(W/H), focal=H/(2*Math.tan(E.cam.fov/2));
    const acc=new Float32Array(W*H*3), tiles=[];
    for(let y=0;y<H;y+=TY) for(let x=0;x<W;x+=TX) tiles.push({x,y,w:Math.min(TX,W-x),h:Math.min(TY,H-y)});
    const tgt=makeTarget(TW,TH), buf=new Uint8Array(TW*TH*4), ps=perp(L.sun), pf=perp(L.fill);
    const savedAO=E.ao.intensity; E.busy=true;
    try{
      for(let p=0;p<passes;p++){
        if(opt.cancel&&opt.cancel.stop) return null;
        const jx=p?halton(p,2)-0.5:0, jy=p?halton(p,3)-0.5:0;
        const sr=(opt.sunRadius!=null?opt.sunRadius:0.03)*Math.sqrt(halton(p+1,5)), sa=halton(p+1,7)*6.2831853;
        const fr=(opt.fillRadius!=null?opt.fillRadius:0.6)*Math.sqrt(halton(p+1,11)), fa=halton(p+1,13)*6.2831853;
        const sunDir=norm(L.sun.map((v,i)=>v+sr*(Math.cos(sa)*ps[0][i]+Math.sin(sa)*ps[1][i])));
        const fillDir=norm(L.fill.map((v,i)=>v+fr*(Math.cos(fa)*pf[0][i]+Math.sin(fa)*pf[1][i])));
        for(const t of tiles){
          if(opt.cancel&&opt.cancel.stop) return null;
          const nx0=2*(t.x-PAD)/W-1, nx1=2*(t.x+TX+PAD)/W-1, ny0=1-2*(t.y-PAD)/H, ny1=1-2*(t.y+TY+PAD)/H;
          const vp=tileVP(base,2*jx/W,-2*jy/H,(nx0+nx1)/2,(ny0+ny1)/2,2/(nx1-nx0),2/(ny0-ny1));
          E.draw(TW,TH,tgt.f,{vp,sunDir,fillDir,focal,seed:p*0.381966});
          gl.bindFramebuffer(gl.FRAMEBUFFER,tgt.f); gl.readPixels(0,0,TW,TH,gl.RGBA,gl.UNSIGNED_BYTE,buf);
          for(let j=0;j<t.h;j++){ const row=TH-1-(PAD+j); let s=(row*TW+PAD)*4, d=((t.y+j)*W+t.x)*3;
            for(let i=0;i<t.w;i++,s+=4,d+=3){ acc[d]+=buf[s]; acc[d+1]+=buf[s+1]; acc[d+2]+=buf[s+2]; } }
        }
        if(onProgress) onProgress((p+1)/passes);
        await new Promise(r=>setTimeout(r,0));
      }
    } finally { E.busy=false; freeTarget(tgt); gl.bindFramebuffer(gl.FRAMEBUFFER,null); E.ao.intensity=savedAO; E.dirty=true; }
    const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const ctx=cv.getContext('2d'), im=ctx.createImageData(W,H), k=1/passes;
    for(let i=0,d=0,s=0;i<W*H;i++,d+=4,s+=3){ im.data[d]=acc[s]*k+0.5; im.data[d+1]=acc[s+1]*k+0.5; im.data[d+2]=acc[s+2]*k+0.5; im.data[d+3]=255; }
    ctx.putImageData(im,0,0); return cv;
  };

  // ----- camera control + picking -----
  E.pickAt=function(px,py){ const r=canvas.getBoundingClientRect(); const nx=(px-r.left)/r.width*2-1, ny=-((py-r.top)/r.height*2-1);
    const c=E.cam,e=E.cameraEye(),asp=r.width/r.height,th=Math.tan(c.fov/2);
    const f=norm([c.target[0]-e[0],c.target[1]-e[1],c.target[2]-e[2]]); const rt=norm([-f[2],0,f[0]]); const up=[rt[1]*f[2]-rt[2]*f[1],rt[2]*f[0]-rt[0]*f[2],rt[0]*f[1]-rt[1]*f[0]];
    const d=norm([f[0]+rt[0]*nx*th*asp+up[0]*ny*th,f[1]+rt[1]*nx*th*asp+up[1]*ny*th,f[2]+rt[2]*nx*th*asp+up[2]*ny*th]);
    let best=null,bt=1e9; for(const p of E.mesh.pick){ const b=p.b; let t0=0,t1=1e9;
      for(let i=0;i<3;i++){ const o=e[i],dd=d[i]; if(Math.abs(dd)<1e-9){ if(o<b[i]||o>b[i+3]){t1=-1;break;} continue; } let a=(b[i]-o)/dd,bb=(b[i+3]-o)/dd; if(a>bb)[a,bb]=[bb,a]; t0=Math.max(t0,a); t1=Math.min(t1,bb); }
      if(t1>=t0&&t0<bt){bt=t0;best=p.id;} }
    return best; };
  const ptr=new Map(); let pinch=null, moved=0;
  const pan=(dx,dy)=>{ const c=E.cam,s=c.dist*0.0014; c.target[0]-=Math.cos(c.yaw)*dx*s; c.target[2]+=Math.sin(c.yaw)*dx*s; c.target[1]=Math.max(0.1,Math.min(2.6,c.target[1]+dy*s)); };
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{ canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,btn:e.button,shift:e.shiftKey,t:performance.now()}); moved=0;
    if(ptr.size===2){ const [a,b]=[...ptr.values()]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y),dist:E.cam.dist}; } });
  canvas.addEventListener('pointermove',e=>{ const p=ptr.get(e.pointerId); if(!p) return; const dx=e.clientX-p.x,dy=e.clientY-p.y; p.x=e.clientX;p.y=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
    const c=E.cam;
    if(ptr.size>=2&&pinch){ const [a,b]=[...ptr.values()]; c.dist=Math.max(0.8,Math.min(14,pinch.dist*pinch.d/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)))); }
    else if(p.btn===2||p.shift) pan(dx,dy); else { c.yaw-=dx*0.005; c.pitch=Math.max(-0.5,Math.min(1.2,c.pitch+dy*0.004)); }
    E.request(); });
  const end=e=>{ const p=ptr.get(e.pointerId); ptr.delete(e.pointerId); if(ptr.size<2) pinch=null;
    if(p&&moved<6&&performance.now()-p.t<400&&E.onpick) E.onpick(E.pickAt(e.clientX,e.clientY)); };
  canvas.addEventListener('pointerup',end); canvas.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);pinch=null;});
  canvas.addEventListener('wheel',e=>{ e.preventDefault(); E.cam.dist=Math.max(0.8,Math.min(14,E.cam.dist*Math.exp(e.deltaY*0.001))); E.request(); },{passive:false});
  E.setView=function(v){ Object.assign(E.cam,{target:v.target.slice(),yaw:v.yaw,pitch:v.pitch,dist:v.dist,fov:v.fov||0.9}); E.request(); };
  E.loop=function(){ if(E.dirty&&!window.__paused&&!E.busy) E.render(); requestAnimationFrame(E.loop); };
  window.addEventListener('resize',E.request);
  return E;
}
window.Studio=Studio; window.StudioMesh=Mesh; window.StudioHex=hex;
})();
