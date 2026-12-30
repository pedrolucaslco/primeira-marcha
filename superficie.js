// Materiais físicos do bairro: mapas de normais e de rugosidade gerados aqui, relevo (bump) procedural, asfalto molhado,
// poças com reflexo planar e refração do fundo.
import * as THREE from 'three';
import { comRuido, relogio } from './ruido.js';
export const agua = { uM: { value: 0 }, uCh: { value: 0 }, uPl: { value: 0 }, uH: { value: 0 }, uRef: { value: null }, uRM: { value: new THREE.Matrix4() } };
const N = 256;
// Seis superfícies que se repetem sem emenda: asfalto, concreto, grama, reboco, telha e folha. RG = normal, B = altura, A = rugosidade.
function mapas() {
  const dados = new Uint8Array(N * N * 4 * 6), H = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1597334677); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, m = (a, b) => ((a % b) + b) % b;
  const ruido = (u, v, f, s) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (k, l) => H(m(i + k, f), m(j + l, f), s); return (h(0, 0) * (1 - p) + h(1, 0) * p) * (1 - q) + (h(0, 1) * (1 - p) + h(1, 1) * p) * q; };
  const fbm = (u, v, f, s, o = 4) => { let r = 0, a = 0.5; for (let i = 0; i < o; i++) { r += a * ruido(u, v, f, s + i); f *= 2; a *= 0.5; } return r; };
  const pedra = (u, v, f, s) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y); let d = 9, id = 0; for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) { const a = m(i + k, f), b = m(j + l, f), dx = i + k + H(a, b, s) - x, dy = j + l + H(a, b, s + 1) - y, r = dx * dx + dy * dy; if (r < d) { d = r; id = H(a, b, s + 2); } } return [Math.sqrt(d), id]; };
  const F = [
    (u, v) => { const [d, id] = pedra(u, v, 44, 1), t = Math.max(0, 1 - d * 1.25); return [t ** 0.6 * (0.55 + 0.45 * id) + 0.25 * fbm(u, v, 8, 5, 3), 0.98 - 0.3 * t * id]; },
    (u, v) => { const [d, id] = pedra(u, v, 26, 11); return [0.55 * fbm(u, v, 16, 12) + 0.35 * ruido(u, v, 128, 14) - (id > 0.82 ? Math.max(0, 0.4 - d) * 1.4 : 0) + 0.3, 0.86 + 0.14 * fbm(u, v, 8, 15)]; },
    (u, v) => [0.5 * ruido(u + 0.05 * ruido(u, v, 6, 20), v, 64, 21) + 0.3 * ruido(u, v, 128, 22) + 0.35 * fbm(u, v, 8, 23, 3), 0.95],
    (u, v) => { const [d] = pedra(u, v, 34, 31); return [0.45 * Math.max(0, 1 - d) ** 0.7 + 0.5 * fbm(u, v, 8, 32, 5), 0.9 + 0.1 * ruido(u, v, 32, 33)]; },
    (u, v) => [0.4 * fbm(u, v, 24, 41) + 0.35 * ruido(u, v, 128, 42), 0.72 + 0.25 * fbm(u, v, 8, 43)],
    (u, v) => { const [d, id] = pedra(u, v, 15, 51); return [Math.max(0, 1 - d * 1.1) ** 0.5 * (0.5 + 0.5 * id), 0.6 + 0.3 * id]; }];
  const forca = [2.6, 2, 3, 2.4, 1.6, 3.4];
  F.forEach((f, c) => { const h = new Float32Array(N * N), r = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = f(x / N, y / N); h[y * N + x] = q[0]; r[y * N + x] = q[1]; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => h[m(b, N) * N + m(a, N)], k = forca[c], nx = (g(x - 1, y) - g(x + 1, y)) * k, ny = (g(x, y - 1) - g(x, y + 1)) * k, l = Math.hypot(nx, ny, 1), i = (c * N * N + y * N + x) * 4; dados[i] = (nx / l * 0.5 + 0.5) * 255; dados[i + 1] = (ny / l * 0.5 + 0.5) * 255; dados[i + 2] = Math.min(1, Math.max(0, h[y * N + x])) * 255; dados[i + 3] = Math.min(1, r[y * N + x]) * 255; } });
  const t = new THREE.DataArrayTexture(dados, N, N, 6); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const PARS = `
uniform highp sampler2DArray tS;uniform sampler2D uRef;uniform mat4 uRM;uniform float uPl,uH,uM,uCh,uTe;
float gP=0.,gPl=0.,gCam=-1.;vec2 gO=vec2(0.);vec4 gS=vec4(.5,.5,.5,1.);vec3 gT=vec3(1.,0.,0.),gB=vec3(0.,0.,1.);
// anéis das gotas e ondulação leve do vento
vec2 ondas(vec2 g){vec2 n=vec2(vn(g*5.+uTe*.7)-.5,vn(g*5.+31.-uTe*.6)-.5)*.12;if(uCh>.01)for(int k=0;k<3;k++){vec2 q=g*(3.1+float(k)*1.7)+float(k)*7.3,i=floor(q);float h=h21(i+float(k)*3.),t=fract(uTe*1.3+h);if(h21(i+floor(uTe*1.3+h)*.37)>uCh)continue;vec2 d=fract(q)-.5-(vec2(h21(i+5.),h21(i+11.))-.5)*.4;float r=length(d)+1e-4,x=(r-t*.42)*34.;n+=d/r*sin(x)*exp(-x*x*.09)*(1.-t)*.55;}return n;}
void preparar(){float t=floor(vT+.5);vec3 n=abs(normalize(cross(dFdx(vP),dFdy(vP))));vec2 g=vP.xz,p=n.x>n.z?vP.zy:vP.xy;bool chao=n.y>.7;
 float e=0.;if(t==1.){gCam=0.;e=1.1;}else if(t==2.){gCam=1.;e=.8;}else if(t==3.){gCam=2.;e=.7;}else if(t==4.){gCam=4.;e=1.3;}else if(t==5.){gCam=3.;e=.62;}else if(t==6.){gCam=5.;e=1.1;}else if(t==11.){gCam=3.;e=1.6;}
 if(!chao){gT=n.x>n.z?vec3(0.,0.,1.):vec3(1.,0.,0.);gB=vec3(0.,1.,0.);}
 gPl=smoothstep(.985,.999,n.y)*step(.5,t)*step(t,2.5);
 if(uM>.01&&gPl>.01){float m=fbm(g*.17+3.)+.16*fbm(g*.9);gP=smoothstep(.66-.13*uM,.71-.13*uM,m)*gPl*(t<1.5?1.:.55);if(gP>.01){gO=ondas(g);vec3 V=normalize(cameraPosition-vP);gOff=vec3(1.,0.,1.)*vec3(-V.x,0.,-V.z)*.03*gP/max(.25,V.y)+vec3(gO.x,0.,gO.y)*.09*gP;}}
 if(gCam>=0.)gS=texture(tS,vec3((chao?g:p)*e+gOff.xz*e,gCam));}
float relevo(){float t=floor(vT+.5);vec2 g=vP.xz;
 if(t==2.){vec2 f=abs(fract(g/1.5)-.5);return -.014*smoothstep(.48,.496,max(f.x,f.y))*some(3.,length(fwidth(g)));}
 if(t==4.){vec3 n=abs(normalize(cross(dFdx(vP),dFdy(vP))));float l=n.x>n.z?vP.z:vP.x;return (.03*cos(l*21.)+.03*(1.-fract(vP.y*4.2)))*some(8.,length(fwidth(vP)));}
 if(t==1.){float r=abs(fbm(g*.55+vn(g*2.)*.25)-.47);return -.008*smoothstep(.02,.002,r)*smoothstep(.5,.62,vn(g*.09+40.))*some(5.,length(fwidth(g)));}
 if(t==3.)return .035*vn(g*8.)*some(8.,length(fwidth(g)));if(t==6.)return .07*(vn(vP.xy*6.)+vn(vP.zy*6.+9.)+vn(vP.xz*6.+5.))*some(6.,length(fwidth(vP)));return 0.;}
vec3 relevar(vec3 N,float h){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*s);return normalize(abs(d)*N-g+N*1e-9);}`;
export function materialMundo() {
  const mat = comRuido(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.4 })), base = mat.onBeforeCompile, U = { ...agua, tS: { value: mapas() }, uTe: relogio };
  mat.onBeforeCompile = s => {
    base(s); Object.assign(s.uniforms, U); const F = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('trecho de shader ausente: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    F('vec3 textura(vec3 c){', PARS + '\nvec3 textura(vec3 c){'); F('#include <color_fragment>', '#include <color_fragment>\npreparar();');
    F('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{float t=floor(vT+.5);if(gCam>=0.){roughnessFactor=gS.a*(t==4.?.92:t==6.?.8:1.);diffuseColor.rgb*=.86+.28*gS.b;}if(t==18.)roughnessFactor=.09;else if(t==19.)roughnessFactor=.4;
 float m=uM*(t<2.5&&t>.5?1.:.5);diffuseColor.rgb*=1.-.42*m*step(.5,t);roughnessFactor=mix(roughnessFactor,roughnessFactor*.5,m);roughnessFactor=mix(roughnessFactor,.05,gP);diffuseColor.rgb*=1.-.25*gP;}`);
    F('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float h=relevo();normal=relevar(normal,h*(1.-gP));if(gCam>=0.){vec2 k=(gS.xy*2.-1.)*(1.-gP)*.85*(1.-.35*uM);normal=normalize(normal+(viewMatrix*vec4(gT*k.x+gB*k.y,0.)).xyz);}if(gP>.01)normal=normalize(mix(normal,(viewMatrix*vec4(normalize(vec3(-gO.x*.5,1.,-gO.y*.5)),0.)).xyz,gP));}`);
    F('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uPl>.01&&uM>.01&&gPl>.01){vec3 V=normalize(cameraPosition-vP);float F=.03+.97*pow(1.-clamp(V.y,0.,1.),5.),k=gPl*smoothstep(.3,.06,abs(vP.y-uH))*uPl;vec4 q=uRM*vec4(vP,1.);vec2 r=q.xy/q.w+gO*.03*gP+(gS.xy-.5)*.05*(1.-gP);
 vec3 a=texture2D(uRef,r).rgb,b=a;if(gP<.98){float d=.012+.02*gS.b;for(int i=1;i<5;i++)b+=texture2D(uRef,r+vec2((gS.x-.5)*.02,-d*float(i))).rgb+texture2D(uRef,r+vec2((gS.y-.5)*.02,d*float(i))).rgb;b/=9.;}
 float w=F*k*mix(.42*uM,.95,gP);totalEmissiveRadiance+=min(mix(b,a,gP),vec3(4.))*w;diffuseColor.rgb*=1.-w*.8;}`);
  };
  mat.customProgramCacheKey = () => 'mundoPBR1'; return mat;
}
