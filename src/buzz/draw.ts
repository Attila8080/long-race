// Draws the room and everything flying about in it, with WebGL. The light on the room was worked out beforehand (bake.ts), so there is little left to do for each dot,
// and a television's small chip can keep up. The same code draws the pilot's view on a phone and the coverage on the TV.
import { PATS, type Move, type V3 } from './model';
import { pose, turn, type Turn } from './solid';

export interface Cam { p: V3; /** which way it looks, and how far it leans */ yaw: number; pitch: number; roll: number; /** the narrower side of the picture takes in this much, in radians */ fov: number }
export interface Flyer { p: V3; yaw: number; pitch: number; roll: number; c: V3; /** 0 to 1: how hard the turbo is burning */ burn: number; shield: boolean; snow: boolean }
export interface Hoop { p: V3; yaw: number; pitch: number; r: number; /** 0 done, 1 later, 2 the one after next, 3 next */ look: number }
export interface Scene { t: number; flyers: Flyer[]; hoops: Hoop[]; gifts: V3[]; balls: V3[]; puffs: { p: V3; r: number; c: V3; a: number }[]; /** blobs of shadow: where, and how big */ under: { p: V3; r: number; a: number }[]; trails: { path: V3[]; c: V3 }[] }
interface Run { pat: number; v: number; nv: number; i: number; ni: number; vb?: WebGLBuffer; ib?: WebGLBuffer }
interface Head { scale: number; big: number; pieces: { move: string; pivot: V3; runs: Run[] }[]; lamps: number; nl: number; eyes: { p: V3; r: number; yaw: number; head: number; iris: number; lid: number }[] }

let file: Promise<ArrayBuffer> | null = null;
/** the room, fetched once a page */
export function fetchRoom(): Promise<ArrayBuffer> { return file || (file = fetch('room.bin').then(r => { if (!r.ok) throw new Error('no room'); return r.arrayBuffer(); }).catch(e => { file = null; throw e; })); }

const P = (n: string) => `${PATS.indexOf(n as any)}`;
const ROOM_V = `attribute vec3 p;attribute vec2 uv;attribute vec4 n;attribute vec4 c;uniform mat4 vp;uniform mat3 mm;uniform vec3 mo;uniform vec3 pv;uniform float sc;uniform float big;uniform vec3 eye;
varying vec3 W;varying vec3 N;varying vec4 C;varying vec2 U;varying float G;varying float D;
void main(){vec3 q=mm*(p*sc-pv)+mo;W=q;N=mm*(n.xyz/127.);C=vec4(c.rgb*c.rgb*big,c.a);U=uv/4000.;G=n.w/127.;D=distance(q,eye);gl_Position=vp*vec4(q,1.);}`;
const TONE = `vec3 tone(vec3 c){c=1.-exp(-c*1.75);return pow(c,vec3(.4545));}`;
const ROOM_F = `precision highp float;varying vec3 W;varying vec3 N;varying vec4 C;varying vec2 U;varying float G;varying float D;uniform vec3 eye;uniform int pat;uniform float t;uniform vec3 iris;
float h1(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float ln(float x,float w){return smoothstep(w,0.,abs(x));}
${TONE}
void main(){vec3 c=C.rgb,V=normalize(eye-W),n=normalize(N);if(dot(n,V)<0.)n=-n;float g=G,al=1.;float near=smoothstep(3.2,.6,D);
if(pat==${P('stripes')}){float s=abs(fract(U.y/.062)-.5);c*=mix(.045,1.,smoothstep(.13,.17,s));}
else if(pat==${P('nordic')}){vec2 q=U/.075;vec2 i=floor(q),f=abs(fract(q)-.5);float star=step(f.x+f.y,.34)*step(.05,abs(f.x-f.y))+step(max(f.x,f.y),.42)*step(min(f.x,f.y),.045);float band=step(.86,fract(U.y/.075*.5));float z=step(.5,fract((U.x+abs(fract(U.y/.03)-.5)*.02)/.02));c=mix(c,c*vec3(.06,.07,.11),max(clamp(star,0.,1.),band*z));}
else if(pat==${P('robins')}){vec3 L=c,red=L*vec3(.66,.017,.032);float y=U.y-.885+sin(U.x*70.)*.004;vec3 b=mix(red,L,smoothstep(-.004,.004,y));float row=step(.985,U.y);vec2 e=vec2((fract(U.x/.082+.5+row*.5)-.5)*.082,U.y-.945-row*.075);vec3 br=L*vec3(.12,.06,.035),bare=b;float hd=smoothstep(.0165,.0145,length(e-vec2(.006,.013))),bd=smoothstep(.0235,.0215,length(e*vec2(.9,1.12)+vec2(.002,.006)));vec2 tl=e+vec2(.026,.004);float tail=step(abs(tl.y-tl.x*-.35),.0045)*step(abs(tl.x),.013);b=mix(b,br,max(max(hd,bd),tail));b=mix(b,red*1.35,smoothstep(.0145,.0125,length(e-vec2(.009,-.002))));b=mix(b,L*vec3(1.,.55,.08),step(.02,e.x)*step(e.x,.032)*step(abs(e.y-.014),(.032-e.x)*.4));b=mix(b,vec3(.01),smoothstep(.0032,.002,length(e-vec2(.011,.017))));b=mix(b,br,step(abs(abs(e.x)-.005),.0013)*step(-.036,e.y)*step(e.y,-.022));b=mix(bare,b,step(abs(U.x+row*.041),.123));c=b*(1.+.09*sin(U.x*520.)*near);}
else if(pat==${P('quilt')}){float s=abs(fract(U.y/.052)-.5)*2.;c*=.45+.75*sqrt(1.-s*s*.92);g*=.6+.4*(1.-s);}
else if(pat==${P('knit')}){float k=sin(U.x*520.+sin(U.y*620.)*1.6),q=ln(fract(U.x/.055)-.5,.12);c*=1.+(k*.09)*near-q*.13+.05*sin(U.y*160.+q*6.);}
else if(pat==${P('fleck')}){c*=.55+1.3*step(.62,h1(floor(U/.005)));}
else if(pat==${P('flowers')}){vec2 q=U/.07;vec2 i=floor(q);vec2 f=fract(q)-.5-(vec2(h1(i),h1(i+7.))-.5)*.35;float a=atan(f.y,f.x);c*=1.+2.2*smoothstep(.02,-.02,length(f)-.16-.09*cos(a*5.));}
else if(pat==${P('planks')}){float w=.19;float i=floor(W.x/w);float z=W.z/1.3+h1(vec2(i,3.))*7.;float j=floor(z);float v=h1(vec2(i,j));float gr=ns(vec2(W.x*70.,W.z*4.+v*40.))*.6+ns(vec2(W.x*190.,W.z*9.+v*9.))*.4;c*=(.80+.24*v)*(.86+.26*gr);float e=min(fract(W.x/w),1.-fract(W.x/w))*w;float e2=min(fract(z),1.-fract(z))*1.3;c*=mix(.62,1.,smoothstep(.0,.0035,min(e,e2)));}
else if(pat==${P('cloth')}){float s=h1(floor(U/.0035)+floor(eye.xz*18.));c*=.93+.14*ns(U*260.);c+=step(.988,s)*near*vec3(.5,.52,.6);}
else if(pat==${P('runner')}){vec2 q=U;float a=q.y*9.+sin(q.y*23.)*.6;float st=ln(q.x-sin(a)*.085,.0035)+ln(q.x+sin(a+1.4)*.11,.003);vec2 b=vec2(q.x,q.y)/.052;vec2 f=fract(b)-.5;float bead=smoothstep(.16,.1,length(f))*step(.62,h1(floor(b)));c*=.8+.35*ns(vec2(q.x*160.,q.y*22.));vec3 au=vec3(1.05,.62,.17)*(.35+c.r*2.6);c=mix(c,au,clamp(st+bead,0.,1.));g=mix(g,.95,clamp(st+bead,0.,1.));}
else if(pat==${P('hair')}){float k=ns(vec2(U.x*210.,U.y*9.))*.6+ns(vec2(U.x*520.,U.y*16.))*.4;c*=.62+.72*k;float sh=pow(max(0.,1.-abs(dot(n,normalize(V+vec3(0.,1.,0.)))-.86)*5.),2.);c+=C.rgb*sh*.5;}
else if(pat==${P('oak')}){float k=ns(vec2(U.x*7.,U.y*90.)+ns(U*9.)*3.);c*=.82+.34*k;}
else if(pat==${P('concrete')}){c*=.72+.5*(ns(U*9.)*.6+ns(U*31.)*.4);}
else if(pat==${P('leather')}){c*=.93+.12*ns(U*230.)*near;}
else if(pat==${P('dots')}){vec2 f=fract(U/.042+vec2(0.,.0))-.5;c*=mix(1.,.16,smoothstep(.27,.23,length(f+vec2(.0,.06*sin(floor(U.x/.042)*3.)))));}
else if(pat==${P('floral')}){vec2 q=U/.09;vec2 i=floor(q);vec2 f=fract(q)-.5-(vec2(h1(i),h1(i+3.))-.5)*.4;float a=atan(f.y,f.x);c=mix(c,c*vec3(.75,.12,.12),smoothstep(.02,-.02,length(f)-.2-.08*cos(a*6.)));}
else if(pat==${P('chilli')}){vec2 q=U;float s=0.;for(int i=0;i<6;i++){float k=float(i);vec2 o=q-vec2(.18-k*.075,.16-k*.055);float a=.5+k*.16;o=vec2(o.x*cos(a)+o.y*sin(a),-o.x*sin(a)+o.y*cos(a));o.y+=o.x*o.x*1.6;float w=.034*(1.-smoothstep(-.17,.2,o.x)*.9);s=max(s,smoothstep(.003,-.003,abs(o.y)-w)*step(abs(o.x),.2)*(.65+.5*smoothstep(-w,w,o.y)));}c=mix(c,vec3(.75,.035,.02),s);c+=step(.992,h1(floor(U/.006)))*.4;}
else if(pat==${P('screen')}){vec2 q=U;float y=q.y;c=mix(vec3(.02,.07,.32),vec3(.10,.34,.95),smoothstep(-.4,.4,y));c+=step(.993,h1(floor(q/.012)))*(.5+.5*sin(t*2.+q.x*40.));vec2 r=vec2(abs(q.x),y);float b=0.;for(int i=0;i<4;i++){float k=float(i);b=max(b,step(abs(y-.2+k*.1),.034)*step(-.5,q.x)*step(q.x,-.5+.95*(1.-k*.17)*(.93+.07*sin(t*.7+k))));}c=mix(c,vec3(1.,.72,.2),b*.9);c*=1.15;}
else if(pat==${P('night')}){vec3 r=reflect(-V,n);float f=pow(1.-max(0.,dot(n,V)),3.);vec2 q=W.zy;float tw=0.;vec2 s=(W.zy+r.zy*.5)/.16;vec2 i=floor(s);float k=h1(i);tw=smoothstep(.10,.0,length(fract(s)-.5))*step(.7,k);c=mix(vec3(.004,.007,.018),vec3(.010,.018,.045),smoothstep(0.,2.4,q.y));c+=vec3(.55,.65,.9)*tw*.35+f*vec3(.16,.15,.14);vec2 s2=vec2(W.z*3.+sin(t*.4+W.y*3.)*.2,W.y*3.+t*.35);c+=smoothstep(.07,.02,length(fract(s2)-.5))*step(.55,h1(floor(s2)))*.18;}
else if(pat==${P('glass')}){float f=pow(1.-abs(dot(n,V)),2.5);c=vec3(.75,.85,.95)*(.25+f);al=.10+f*.55;g=1.;}
if(iris.x>=0.){float b=U.x;vec3 w=vec3(.95,.94,.92);c=mix(iris*(.7+.8*smoothstep(.3,.6,b)),w,smoothstep(.60,.64,b));c=mix(vec3(.004),c,smoothstep(.27,.31,b));c*=.75;}
if(g>0.02){vec3 r=reflect(-V,n);float f=pow(1.-max(0.,dot(n,V)),4.);float s=0.;vec2 d=abs(fract((W.xz+r.xz*(2.5-W.y)/max(r.y,.08))/vec2(1.4,2.)-.5)-.5);if(r.y>.08)s=smoothstep(.13,.02,length(d*vec2(1.4,2.)));float sky=smoothstep(-.2,.9,r.y);vec3 m=mix(vec3(1.),C.rgb*2.2+.15,step(.85,g)*step(.12,C.r-C.b));float l=dot(C.rgb,vec3(.33))+.12;c=c*(1.-g*.18)+m*g*(s*1.2*min(1.,l*3.)+(.05+f*.5)*sky*min(1.,l*2.5));if(pat==${P('glass')})al=min(1.,al+s*.8);}
c=mix(c,vec3(.34,.27,.24),smoothstep(3.,14.,D)*.38);gl_FragColor=vec4(tone(c),al);}`;
const OBJ_V = `attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 vp;uniform mat3 mm;uniform vec3 mo;uniform float sc;varying vec3 N;varying vec3 W;varying vec4 C;void main(){vec3 q=mm*p*sc+mo;W=q;N=mm*n;C=c;gl_Position=vp*vec4(q,1.);}`;
/** c.a: 0 painted in the owner's colour, 1 in its own. glow over 1 is see-through light */
const OBJ_F = `precision highp float;varying vec3 N;varying vec3 W;varying vec4 C;uniform vec3 tint;uniform vec3 eye;uniform float glow;uniform float alpha;${TONE}
void main(){vec3 n=normalize(N),V=normalize(eye-W);if(dot(n,V)<0.)n=-n;vec3 a=mix(tint,C.rgb,C.a);float l=.30+.35*(n.y*.5+.5)+.55*max(0.,dot(n,normalize(vec3(.3,1.,.2))));float s=pow(max(0.,dot(reflect(-V,n),normalize(vec3(.2,1.,.3)))),24.);float f=pow(1.-max(0.,dot(n,V)),3.);vec3 c=a*l+s*.3+f*(.05+tint*.4);c=mix(c,a*(1.1+f),glow);gl_FragColor=vec4(tone(c),alpha);}`;
const DOT_V = `attribute vec4 p;attribute vec4 c;uniform mat4 vp;uniform float px;uniform float t;varying vec4 C;void main(){gl_Position=vp*vec4(p.xyz,1.);float s=floor(c.a);float w=fract(c.a)*40.;float tw=s>9.?1.:.62+.38*sin(t*(1.2+fract(w)*1.8)+w);C=vec4(c.rgb,s>9.?fract(c.a):tw);gl_PointSize=clamp(p.w*px/gl_Position.w,2.,220.);}`;
const DOT_F = `precision mediump float;varying vec4 C;uniform float soft;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float k=soft>.5?(1.-d)*(1.-d):(1.-d)*(1.-d)*.55+smoothstep(.28,.12,d);gl_FragColor=vec4(pow(C.rgb,vec3(.4545))*(soft>.5?1.:k*C.a),soft>.5?k*C.a:0.);}`;

type Mesh = { b: WebGLBuffer; n: number };
/** triangles made here: x y z, normal, colour, and whether it takes its owner's colour */
class Maker {
  d: number[] = [];
  tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, k: V3, own = 0) { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) this.d.push(...p, ...n, ...k, own ? 0 : 1); }
  spin(prof: [number, number][], at: V3, seg: number, k: V3, own = 0, round = true) { // round the y axis
    for (let i = 1; i < prof.length; i++) for (let j = 0; j < seg; j++) { const P = (q: [number, number], a: number): V3 => [at[0] + Math.cos(a) * q[0], at[1] + q[1], at[2] + Math.sin(a) * q[0]], [r0, y0] = prof[i - 1], [r1, y1] = prof[i], l = Math.hypot(r1 - r0, y1 - y0) || 1, A = (j / seg) * 6.28318, B = ((j + 1) / seg) * 6.28318, N = (a: number, q: [number, number]): V3 => { if (round) { const m = Math.hypot(q[0], q[1]) || 1; return [Math.cos(a) * q[0] / m, q[1] / m, Math.sin(a) * q[0] / m]; } return [Math.cos(a) * (y1 - y0) / l, (r0 - r1) / l, Math.sin(a) * (y1 - y0) / l]; };
      this.tri(P(prof[i - 1], A), P(prof[i], A), P(prof[i], B), N(A, prof[i - 1]), N(A, prof[i]), N(B, prof[i]), k, own); this.tri(P(prof[i - 1], A), P(prof[i], B), P(prof[i - 1], B), N(A, prof[i - 1]), N(B, prof[i]), N(B, prof[i - 1]), k, own); }
  }
  box(at: V3, s: V3, k: V3, own = 0, yaw = 0) { const c = Math.cos(yaw), q = Math.sin(yaw), T = (v: V3): V3 => [v[0] * c + v[2] * q, v[1], -v[0] * q + v[2] * c]; for (let x = 0; x < 3; x++) for (const g of [-1, 1]) { const u = (x + 1) % 3, w = (x + 2) % 3, n: V3 = [0, 0, 0]; n[x] = g; const P = (a: number, b: number): V3 => { const v: V3 = [0, 0, 0]; v[x] = g * s[x]; v[u] = a * s[u]; v[w] = b * s[w]; const r = T(v); return [r[0] + at[0], r[1] + at[1], r[2] + at[2]]; }, N = T(n); this.tri(P(-1, -1), P(1, -1), P(1, 1), N, N, N, k, own); this.tri(P(-1, -1), P(1, 1), P(-1, 1), N, N, N, k, own); } }
  /** a ring in the x-y plane */
  hoop(R: number, r: number, k: V3, own = 0, seg = 40) { for (let i = 0; i < seg; i++) for (let j = 0; j < 8; j++) { const P = (a: number, b: number): [V3, V3] => { const n: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; return [[Math.cos(a) * R + n[0] * r, Math.sin(a) * R + n[1] * r, n[2] * r], n]; }, a = (i / seg) * 6.28318, a2 = ((i + 1) / seg) * 6.28318, b = (j / 8) * 6.28318, b2 = ((j + 1) / 8) * 6.28318, A = P(a, b), B = P(a2, b), C = P(a2, b2), D = P(a, b2); this.tri(A[0], B[0], C[0], A[1], B[1], C[1], k, own); this.tri(A[0], C[0], D[0], A[1], C[1], D[1], k, own); } }
}
const ballOf = (r: number, n = 8, sq = 1): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r * sq] as [number, number]; });
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const cols = (m: Turn) => [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]];
const lin = (c: number): V3 => [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => Math.pow(x / 255, 2.2)) as V3;

export class World {
  gl: WebGLRenderingContext | null = null; ready = false; failed = false; private head: Head | null = null; private data: ArrayBuffer | null = null;
  private room!: any; private obj!: any; private dot!: any; private lamps!: WebGLBuffer; private live!: WebGLBuffer; private strip!: WebGLBuffer; private m: Record<string, Mesh> = {}; private vp = new Float32Array(16);
  /** plain: leave out the little lights' glow and other luxuries */
  constructor(public cv: HTMLCanvasElement, public plain = false) {
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ready = false; }); cv.addEventListener('webglcontextrestored', () => this.init());
    fetchRoom().then(b => { this.data = b; this.init(); }).catch(() => { this.failed = true; });
  }
  private prog(v: string, f: string, attrs: string[]) {
    const g = this.gl!, p = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as [number, string][]) { const h = g.createShader(k)!; g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h) || 'shader'); g.attachShader(p, h); }
    attrs.forEach((a, i) => g.bindAttribLocation(p, i, a)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p) || 'link');
    const u: any = { p }, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i)!; u[a.name] = g.getUniformLocation(p, a.name); } return u;
  }
  private buf(d: ArrayBufferView, kind = 34962) { const g = this.gl!, b = g.createBuffer()!; g.bindBuffer(kind, b); g.bufferData(kind, d, g.STATIC_DRAW); return b; }
  private init() {
    try {
      const o = { antialias: true, alpha: false, powerPreference: 'high-performance' as const }; this.gl = this.gl || (this.cv.getContext('webgl', o) as WebGLRenderingContext | null) || (this.cv.getContext('experimental-webgl', o) as WebGLRenderingContext | null); const g = this.gl; if (!g) { this.failed = true; return; } const b = this.data!;
      if (!this.head) this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, new DataView(b).getUint32(0, true)))); const base = 4 + new DataView(b).getUint32(0, true), H = this.head!;
      this.room = this.prog(ROOM_V, ROOM_F, ['p', 'uv', 'n', 'c']); this.obj = this.prog(OBJ_V, OBJ_F, ['p', 'n', 'c']); this.dot = this.prog(DOT_V, DOT_F, ['p', 'c']);
      for (const p of H.pieces) for (const r of p.runs) { r.vb = this.buf(new Uint8Array(b, base + r.v, r.nv * 20)); r.ib = this.buf(new Uint16Array(b, base + r.i, r.ni), 34963); }
      const L = new Float32Array(b, base + H.lamps, H.nl * 8), d = new Float32Array(H.nl * 8); for (let i = 0; i < H.nl; i++) { const q = i * 8; d.set([L[q], L[q + 1], L[q + 2], L[q + 6] * 0.075, L[q + 3], L[q + 4], L[q + 5], L[q + 7]], q); } this.lamps = this.buf(d); this.live = g.createBuffer()!; this.strip = g.createBuffer()!;
      this.models(); g.enable(g.DEPTH_TEST); this.ready = true;
    } catch (e) { console.error(e); this.failed = true; }
  }
  private models() {
    const mk = (n: string, f: (m: Maker) => void) => { const m = new Maker(); f(m); this.m[n] = { b: this.buf(new Float32Array(m.d)), n: m.d.length / 10 }; }, dark: V3 = [0.012, 0.013, 0.02], W: V3 = [0.9, 0.9, 0.9], X: V3 = [1, 1, 1];
    mk('drone', m => { m.spin(ballOf(0.021, 8, 0.62).map(([r, y]) => [r, y + 0.004]), [0, 0, 0], 16, X, 1); m.box([0, 0.002, -0.004], [0.012, 0.009, 0.026], X, 1); m.spin(ballOf(0.009, 6), [0, 0.0, 0.023], 10, dark); m.spin(ballOf(0.0045, 5), [0, 0.001, 0.031], 8, [0.2, 0.6, 1]); for (const x of [-1, 1]) for (const z of [-1, 1]) { m.box([x * 0.02, 0.004, z * 0.02], [0.021, 0.0028, 0.0042], dark, 0, (x * z * -Math.PI) / 4); m.spin([[0.0225, -0.004], [0.0245, -0.004], [0.0245, 0.004], [0.0225, 0.004], [0.0225, -0.004]], [x * 0.034, 0.008, z * 0.034], 18, X, 1, false); m.spin([[0.004, -0.004], [0.004, 0.006], [0, 0.006]], [x * 0.034, 0.006, z * 0.034], 8, W, 0, false); } m.box([0, -0.008, -0.012], [0.004, 0.003, 0.012], dark); m.spin(ballOf(0.004, 5), [0.008, 0.004, -0.03], 8, [1, 0.03, 0.02]); m.spin(ballOf(0.004, 5), [-0.008, 0.004, -0.03], 8, [1, 0.03, 0.02]); });
    mk('blades', m => { for (const x of [-1, 1]) for (const z of [-1, 1]) m.spin([[0.004, 0.012], [0.0215, 0.012]], [x * 0.034, 0, z * 0.034], 16, W, 0, false); });
    mk('hoop', m => m.hoop(1, 0.055, X, 1)); mk('bubble', m => m.spin(ballOf(0.075, 10), [0, 0, 0], 18, [0.35, 0.8, 1])); mk('ball', m => m.spin(ballOf(0.025, 8), [0, 0, 0], 12, [0.85, 0.92, 1]));
    mk('gift', m => { const R: V3 = [0.65, 0.02, 0.03], Y: V3 = [1, 0.6, 0.12]; m.box([0, 0, 0], [0.032, 0.026, 0.032], R); m.box([0, 0, 0], [0.007, 0.0275, 0.0335], Y); m.box([0, 0, 0], [0.0335, 0.0275, 0.007], Y); m.box([0.011, 0.032, 0], [0.012, 0.0045, 0.006], Y, 0, 0.6); m.box([-0.011, 0.032, 0], [0.012, 0.0045, 0.006], Y, 0, -0.6); });
    mk('jet', m => m.spin([[0, -0.09], [0.004, -0.06], [0.009, -0.02], [0.0075, 0]], [0, 0, 0], 10, [1, 0.45, 0.1]));
  }
  /** where a spot in the room falls on the picture, in shares of its width and height; w under 0 is behind */
  on(p: V3): { x: number; y: number; w: number } { const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return { x: ((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * 0.5 + 0.5, y: 0.5 - ((m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * 0.5, w }; }
  private look(c: Cam, a: number) {
    const m = turn(c.yaw, c.pitch, c.roll), f = [m[0][2], m[1][2], m[2][2]], u = [m[0][1], m[1][1], m[2][1]], r = [-m[0][0], -m[1][0], -m[2][0]], k = (this.k = 1 / Math.tan(c.fov / 2)), sx = a > 1 ? k / a : k, sy = a > 1 ? k : k * a, n = 0.02, z = 16, A = -(z + n) / (z - n), B = (-2 * z * n) / (z - n), d = (v: number[]) => -(v[0] * c.p[0] + v[1] * c.p[1] + v[2] * c.p[2]);
    this.vp.set([sx * r[0], sy * u[0], -A * f[0], f[0], sx * r[1], sy * u[1], -A * f[1], f[1], sx * r[2], sy * u[2], -A * f[2], f[2], sx * d(r), sy * d(u), -A * d(f) + B, d(f)]);
  }
  private thing(n: string, at: V3, m: number[], s: number, tint: V3, glow = 0, alpha = 1) { const g = this.gl!, o = this.obj, q = this.m[n]; g.bindBuffer(34962, q.b); g.vertexAttribPointer(0, 3, 5126, false, 40, 0); g.vertexAttribPointer(1, 3, 5126, false, 40, 12); g.vertexAttribPointer(2, 4, 5126, false, 40, 24); g.uniformMatrix3fv(o.mm, false, m); g.uniform3fv(o.mo, at); g.uniform1f(o.sc, s); g.uniform3fv(o.tint, tint); g.uniform1f(o.glow, glow); g.uniform1f(o.alpha, alpha); g.drawArrays(4, 0, q.n); }
  private arrays(n: number) { const g = this.gl!; for (let i = 0; i < 4; i++) if (i < n) g.enableVertexAttribArray(i); else g.disableVertexAttribArray(i); }
  /** gaze: what the giants are looking at */
  draw(c: Cam, s: Scene, gaze: V3 | null) {
    const g = this.gl; if (!g || !this.ready || !this.head) return; const w = this.cv.width, h = this.cv.height, H = this.head, t = s.t; g.viewport(0, 0, w, h); g.clearColor(0.08, 0.07, 0.09, 1); g.clear(16640); this.look(c, w / h);
    const R = this.room; g.useProgram(R.p); this.arrays(4); g.uniformMatrix4fv(R.vp, false, this.vp); g.uniform3fv(R.eye, c.p); g.uniform1f(R.t, t % 1000); g.uniform1f(R.big, H.big); g.uniform3f(R.iris, -1, 0, 0); g.disable(g.BLEND);
    const run = (r: Run) => { g.bindBuffer(34962, r.vb!); g.bindBuffer(34963, r.ib!); g.vertexAttribPointer(0, 3, 5122, false, 20, 0); g.vertexAttribPointer(1, 2, 5122, false, 20, 6); g.vertexAttribPointer(2, 4, 5120, false, 20, 12); g.vertexAttribPointer(3, 4, 5121, true, 20, 16); g.uniform1i(R.pat, r.pat); g.drawElements(4, r.ni, 5123, 0); };
    const glass = PATS.indexOf('glass'), later: Run[] = []; g.uniform1f(R.sc, 1 / H.scale);
    for (const p of H.pieces) { if (p.move === 'eye' || p.move === 'lid') continue; g.uniformMatrix3fv(R.mm, false, p.move ? cols(pose(p.move as Move, t)) : I3); g.uniform3fv(R.mo, p.pivot); g.uniform3fv(R.pv, p.pivot); for (const r of p.runs) if (r.pat === glass) later.push(r); else run(r); }
    const eye = H.pieces.filter(p => p.move === 'eye')[0], lid = H.pieces.filter(p => p.move === 'lid')[0]; g.uniform3f(R.pv, 0, 0, 0);
    for (const e of H.eyes) {
      const hd = H.pieces.filter(p => p.move === 'head' + e.head)[0], m = pose(hd.move as Move, t), v = hd.pivot, q = [e.p[0] - v[0], e.p[1] - v[1], e.p[2] - v[2]], at = [0, 1, 2].map(i => v[i] + m[i][0] * q[0] + m[i][1] * q[1] + m[i][2] * q[2]) as V3; if (Math.hypot(at[0] - c.p[0], at[1] - c.p[1], at[2] - c.p[2]) > 5) continue;
      // the eyes follow what is flying past, as far as eyes can turn
      const hy = Math.atan2(m[0][0] * Math.sin(e.yaw) + m[0][2] * Math.cos(e.yaw), m[2][0] * Math.sin(e.yaw) + m[2][2] * Math.cos(e.yaw)); let y = Math.sin(t * 0.4 + e.head * 2) * 0.25, x = 0.12; if (gaze) { const d = [gaze[0] - at[0], gaze[1] - at[1], gaze[2] - at[2]]; y = Math.atan2(d[0], d[2]) - hy; y = Math.atan2(Math.sin(y), Math.cos(y)); if (Math.abs(y) > 1.9) y *= 0.3; x = -Math.atan2(d[1], Math.hypot(d[0], d[2])); } y = Math.max(-0.55, Math.min(0.55, y)); x = Math.max(-0.4, Math.min(0.45, x));
      const wink = Math.max(0, 1 - Math.abs(((t + e.head * 1.7) % 4.3) - 0.12) / 0.1), ic = lin(e.iris), lc = lin(e.lid); g.uniform3fv(R.mo, at); g.uniform1f(R.sc, e.r / 20000); g.uniformMatrix3fv(R.mm, false, cols(turn(hy + y, x, 0))); g.uniform3fv(R.iris, ic); eye.runs.forEach(run);
      g.uniform3f(R.iris, -1, 0, 0); g.uniform1f(R.big, H.big * 0.62); g.uniformMatrix3fv(R.mm, false, cols(turn(hy, -0.95 + x * 0.5 + wink * 1.35, 0))); this.tintLid(lid, run, lc); g.uniform1f(R.big, H.big);
    }
    // everything that flies
    const O = this.obj; g.useProgram(O.p); this.arrays(3); g.uniformMatrix4fv(O.vp, false, this.vp); g.uniform3fv(O.eye, c.p);
    for (const f of s.flyers) { const m = cols(turn(f.yaw, f.pitch, f.roll)); this.thing('drone', f.p, m, 1, f.snow ? [0.8, 0.88, 1] : f.c); }
    for (const p of s.gifts) this.thing('gift', [p[0], p[1] + Math.sin(t * 2 + p[0] * 9) * 0.012, p[2]], cols(turn(t * 1.4 + p[2], 0.2, 0)), 1.1, [1, 1, 1], 0.25); for (const p of s.balls) this.thing('ball', p, I3, 1, [1, 1, 1], 0.4);
    for (const q of s.hoops) { const L = [[0.12, 0.35, 0.16], [0.14, 0.3, 0.62], [0.45, 0.62, 0.95], [1, 0.55, 0.06]][q.look] as V3; if (q.look) this.thing('hoop', q.p, cols(turn(q.yaw, q.pitch, 0)), q.r * (q.look === 3 ? 1 + Math.sin(t * 6) * 0.03 : 1), L, q.look === 3 ? 1 : 0.6); }
    g.enable(g.BLEND); g.depthMask(false);
    // see-through things, then light
    g.blendFunc(770, 771); g.useProgram(R.p); this.arrays(4); g.uniform1f(R.sc, 1 / H.scale); g.uniformMatrix3fv(R.mm, false, I3); g.uniform3f(R.mo, 0, 0, 0); later.forEach(run);
    g.useProgram(O.p); this.arrays(3); for (const f of s.flyers) { const m = cols(turn(f.yaw, f.pitch, f.roll)); this.thing('blades', f.p, m, 1, f.c, 0.6, 0.2); if (f.shield) this.thing('bubble', f.p, I3, 1, [1, 1, 1], 0.7, 0.26); }
    if (s.under.length) this.dots(s.under.map(u => [...u.p, u.r * 2, 0, 0, 0, 10 + Math.min(0.99, u.a)]), 1);
    g.blendFunc(1, 1); g.useProgram(O.p); this.arrays(3); for (const f of s.flyers) if (f.burn > 0.02) for (const x of [-0.034, 0.034]) { const m = turn(f.yaw, f.pitch, f.roll), k = f.burn * (0.85 + 0.3 * Math.random()), T = [m[0][0], m[1][0], m[2][0], m[0][2] * k, m[1][2] * k, m[2][2] * k, -m[0][1], -m[1][1], -m[2][1]], o = [0, 1, 2].map(i => f.p[i] + m[i][0] * x + m[i][1] * 0.006 - m[i][2] * 0.05) as V3; this.thing('jet', o, T, 1, [1, 0.5, 0.1], 1, 1); }
    this.trails(s, c.p);
    const D = this.dot; g.useProgram(D.p); this.arrays(2); g.uniformMatrix4fv(D.vp, false, this.vp); g.uniform1f(D.px, this.dotSize()); g.uniform1f(D.t, t % 1000); g.uniform1f(D.soft, 0); g.bindBuffer(34962, this.lamps); g.vertexAttribPointer(0, 4, 5126, false, 32, 0); g.vertexAttribPointer(1, 4, 5126, false, 32, 16); g.drawArrays(0, 0, H.nl);
    if (s.puffs.length) this.dots(s.puffs.map(p => [...p.p, p.r * 2, ...p.c, 10 + Math.max(0, Math.min(0.99, p.a))]), 0);
    g.depthMask(true); g.disable(g.BLEND);
  }
  private tintLid(p: Head['pieces'][0], run: (r: Run) => void, c: V3) { const g = this.gl!; for (const r of p.runs) { if (!(r as any).tinted) (r as any).tinted = {}; const T = (r as any).tinted, k = c.join(); if (!T[k]) { const base = 4 + new DataView(this.data!).getUint32(0, true), d = new Uint8Array(this.data!.slice(base + r.v, base + r.v + r.nv * 20)); for (let i = 0; i < r.nv; i++) for (let j = 0; j < 3; j++) d[i * 20 + 16 + j] = Math.sqrt(c[j] / this.head!.big) * 255; T[k] = { ...r, vb: this.buf(d) }; } run(T[k]); } }
  private dots(l: number[][], soft: number) { const g = this.gl!, D = this.dot; g.useProgram(D.p); this.arrays(2); g.uniformMatrix4fv(D.vp, false, this.vp); g.uniform1f(D.px, this.dotSize()); g.uniform1f(D.soft, soft); g.bindBuffer(34962, this.live); g.bufferData(34962, new Float32Array(([] as number[]).concat(...l)), g.DYNAMIC_DRAW); g.vertexAttribPointer(0, 4, 5126, false, 32, 0); g.vertexAttribPointer(1, 4, 5126, false, 32, 16); g.drawArrays(0, 0, l.length); }
  private k = 1;
  /** how many dots across something a metre wide is, a metre away */
  private dotSize() { return (Math.min(this.cv.width, this.cv.height) * this.k) / 2; }
  private trails(s: Scene, e: V3) {
    const g = this.gl!, O = this.obj; g.uniformMatrix3fv(O.mm, false, I3); g.uniform3f(O.mo, 0, 0, 0); g.uniform1f(O.sc, 1); g.uniform1f(O.glow, 1); g.uniform1f(O.alpha, 1);
    for (const l of s.trails) { const d: number[] = [], n = l.path.length; if (n < 2) continue; for (let i = 0; i < n; i++) { const a = l.path[Math.max(0, i - 1)], b = l.path[Math.min(n - 1, i + 1)], p = l.path[i], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - p[0], e[1] - p[1], e[2] - p[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = Math.hypot(...x) || 1, f = i / (n - 1), r = 0.007 * f; for (const sg of [-1, 1]) d.push(p[0] + (x[0] / q) * r * sg, p[1] + (x[1] / q) * r * sg, p[2] + (x[2] / q) * r * sg, 0, 1, 0, l.c[0] * f * 0.13, l.c[1] * f * 0.13, l.c[2] * f * 0.13, 1); }
      g.bindBuffer(34962, this.strip); g.bufferData(34962, new Float32Array(d), g.DYNAMIC_DRAW); g.vertexAttribPointer(0, 3, 5126, false, 40, 0); g.vertexAttribPointer(1, 3, 5126, false, 40, 12); g.vertexAttribPointer(2, 4, 5126, false, 40, 24); g.drawArrays(5, 0, d.length / 10); }
  }
}
