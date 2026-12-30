import { rgb } from './util';
const VS = `#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const HEAD = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform float t,asp,k;uniform vec3 a,b,g;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;w*=.5;}return s;}
`;
const FS: Record<string, string> = {
  asap: `void main(){vec2 p=vec2(u.x*asp,u.y)*2.2;float q=fb(p+vec2(t*.05,-t*.09));float r=fb(p+vec2(q*1.8,q*1.4)+vec2(-t*.03,-t*.12));float d=smoothstep(.28,.95,r);vec3 c=g+mix(a,b,q)*d*(.75+k*.35);c+=b*pow(r,5.)*.8;o=vec4(c,1);}`,
  sutra: `void main(){vec2 p=vec2(u.x*asp,u.y);vec3 c=g;for(int i=0;i<4;i++){float f=float(i);float y=.5+.23*sin(p.x*(1.2+f*.35)+t*(.22+f*.05)+f*1.7)+.12*sin(p.x*2.7-t*.17+f*2.3)+(f-1.5)*.1;float d=u.y-y;float w=smoothstep(.34,.0,d)*step(0.,d)+smoothstep(.012,.0,abs(d))*.6;c+=mix(a,b,fract(f*.37+p.x*.25))*w*(.24+.1*k);}o=vec4(c,1);}`,
  aurora: `void main(){vec2 p=vec2(u.x*asp,u.y);vec3 c=mix(g*1.2,g*.6,u.y);for(int i=0;i<3;i++){float f=float(i);float x=p.x+.28*fb(vec2(p.y*1.4+f*3.,t*.07+f))+f*.4;float s=fb(vec2(x*2.6+f*7.,t*.06));float v=pow(s,2.4)*smoothstep(.05,.5,u.y)*smoothstep(1.05,.45,u.y);c+=mix(a,b,clamp(u.y*1.2-.1+f*.2,0.,1.))*v*(1.5+k*.7);}o=vec4(c,1);}`,
  kabut: `void main(){vec2 p=vec2(u.x*asp,u.y)*1.8;float q=fb(p+vec2(t*.08,-t*.05));float r=fb(p*1.3+q*1.6-vec2(t*.06,0));float d=smoothstep(.35,1.,r)*(1.-u.y*.55);o=vec4(mix(a,b,q)*d,d)*k;}`,
  kolam: `void main(){vec2 p=vec2(u.x*asp,u.y)*3.2;float s=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(1.+f*.35)+vec2(t*.13*(f+1.),-t*.1);q+=.6*vec2(sin(q.y*1.7+t*.7+f),cos(q.x*1.9-t*.5+f));float c=abs(sin(q.x*1.3+sin(q.y*1.8)))*abs(cos(q.y*1.2+cos(q.x*1.6)));s+=pow(1.-c,7.);}o=vec4(mix(g,a,u.y*.6+.2)+b*s*(.34+.1*k),1);}`,
  krom: `void main(){vec2 p=vec2(u.x*asp,u.y)*1.7;float q=fb(p+vec2(t*.04,t*.02));float r=fb(p+q*2.2+vec2(-t*.03,t*.05));float v=.5+.5*sin(r*22.+q*7.);float w=pow(v,3.);o=vec4(mix(g,mix(a,b,q),w*.85)+vec3(pow(v,24.)*.75),1);}`,
};
export class GLBg {
  private static one: GLBg | null = null; static shared() { return (GLBg.one ||= new GLBg()); }
  private cv: OffscreenCanvas; private gl: WebGL2RenderingContext | null; private pr = new Map<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }>(); ok: boolean;
  constructor() { this.cv = new OffscreenCanvas(480, 480); this.gl = this.cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); this.ok = !!this.gl; if (this.gl) { const g = this.gl; const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); } }
  private prog(k: string) { let e = this.pr.get(k); if (e) return e; const g = this.gl!; const mk = (ty: number, s: string) => { const h = g.createShader(ty)!; g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.warn(k, g.getShaderInfoLog(h)); return h; }; const p = g.createProgram()!; g.attachShader(p, mk(g.VERTEX_SHADER, VS)); g.attachShader(p, mk(g.FRAGMENT_SHADER, HEAD + FS[k])); g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); const u: Record<string, WebGLUniformLocation | null> = {}; for (const n of ['t', 'asp', 'k', 'a', 'b', 'g']) u[n] = g.getUniformLocation(p, n); e = { p, u }; this.pr.set(k, e); return e; }
  /** Digambar kecil lalu dibesarkan: halus di mata, ringan untuk kartu grafis bawaan. */
  draw(k: string, w: number, h: number, t: number, a: string, b: string, bg: string, amt = 0): OffscreenCanvas | null {
    const g = this.gl; if (!g) return null; const s = 420 / Math.max(w, h), W = Math.round(w * s), H = Math.round(h * s); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } g.viewport(0, 0, W, H); const { p, u } = this.prog(k); g.useProgram(p); const c = (x: string) => rgb(x).map((v) => v / 255) as [number, number, number]; g.uniform1f(u.t, t); g.uniform1f(u.asp, w / h); g.uniform1f(u.k, amt); g.uniform3f(u.a, ...c(a)); g.uniform3f(u.b, ...c(b)); g.uniform3f(u.g, ...c(bg)); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); return this.cv;
  }
}
