// Oclusão de ambiente (SSAO): escurece cantos, frestas e o encontro entre objetos.
// Mundo e cabine são desenhados em alvos próprios; um cálculo só, em meia resolução, atende os dois.
import * as THREE from 'three';
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const quadro = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
export function criarOclusao(render) {
  const alvo = () => { const t = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType }); t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); return t; };
  const M = alvo(), C = alvo(), op = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, O1 = new THREE.WebGLRenderTarget(4, 4, op), O2 = new THREE.WebGLRenderTarget(4, 4, op);
  const comum = { dM: { value: M.depthTexture }, dC: { value: C.depthTexture }, pM: { value: new THREE.Vector4() }, pC: { value: new THREE.Vector4() } };
  const LE = `uniform sampler2D dM,dC;uniform vec4 pM,pC;varying vec2 u;
float lin(float d,vec4 p){return p.x*p.y/(p.y-d*(p.y-p.x));}`;
  const ao = quadro(`${LE}uniform vec2 px;
vec3 P(vec2 q,bool c){float z=c?lin(texture2D(dC,q).x,pC):lin(texture2D(dM,q).x,pM);vec4 p=c?pC:pM;return vec3((q*2.-1.)*p.zw*z,-z);}
void main(){bool c=texture2D(dC,u).x<.99999;float d=c?0.:texture2D(dM,u).x;if(d>.99999){gl_FragColor=vec4(1.);return;}
 vec3 p=P(u,c);float R=c?.1:mix(.9,2.6,smoothstep(6.,40.,-p.z));if(!c&&-p.z>95.){gl_FragColor=vec4(1.);return;}
 vec3 l=p-P(u-vec2(px.x,0.),c),r=P(u+vec2(px.x,0.),c)-p,b=p-P(u-vec2(0.,px.y),c),t=P(u+vec2(0.,px.y),c)-p;
 vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
 vec4 pr=c?pC:pM;float raio=clamp(R/(-p.z*pr.w*2.),px.y*2.5,.16);vec2 k=mod(gl_FragCoord.xy,4.);float g=(k.x+k.y*4.+mod(k.x*7.+k.y*3.,5.))*2.399;
 float s=0.;const int N=14;for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),a=float(i)*2.399+g;vec2 o=vec2(cos(a)*pr.w/pr.z,sin(a))*raio*f;vec2 q=u+o;if(!c&&texture2D(dC,q).x<.99999)continue;vec3 v=P(q,c)-p;float e=dot(v,v),h=dot(v,n)/sqrt(e+1e-6);s+=max(0.,h-(c?.07:.12))*smoothstep(R*R*1.6,R*R*.1,e);}
 float o=clamp(1.-s*(c?4.4:5.2)/float(N),0.,1.);if(!c)o=mix(o,1.,smoothstep(55.,95.,-p.z));gl_FragColor=vec4(o,o,o,1.);}`, { ...comum, px: { value: new THREE.Vector2() } });
  const borra = quadro(`${LE}uniform sampler2D a;uniform vec2 px;
float Z(vec2 q){float d=texture2D(dC,q).x;return d<.99999?-lin(d,pC):lin(texture2D(dM,q).x,pM);}
void main(){float z=Z(u),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(i,j)+.5)*px;float k=exp(-abs(Z(q)-z)/(.012+abs(z)*.03));s+=texture2D(a,q).x*k;w+=k;}gl_FragColor=vec4(vec3(w>.001?s/w:texture2D(a,u).x),1.);}`, { ...comum, a: { value: O1.texture }, px: { value: new THREE.Vector2() } });
  const junta = quadro(`uniform sampler2D m,c,o;varying vec2 u;void main(){vec4 a=texture2D(m,u),b=texture2D(c,u);float s=texture2D(o,u).x;vec3 k=mix(a.rgb,b.rgb,clamp(b.a,0.,1.));k*=mix(vec3(.16,.17,.22),vec3(1.),s);gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}`, { m: { value: M.texture }, c: { value: C.texture }, o: { value: O2.texture } });
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ao), cena = new THREE.Scene(), cam = new THREE.Camera(), nada = new THREE.Scene(); tela.frustumCulled = false; cena.add(tela);
  const passar = (mat, onde) => { tela.material = mat; render.setRenderTarget(onde); render.render(cena, cam); }, par = (v, c) => { const t = Math.tan(c.fov * Math.PI / 360); v.set(c.near, c.far, t * c.aspect, t); }, cor = new THREE.Color();
  const cenas = (cenaM, camM, cenaC, camC) => { par(comum.pM.value, camM); par(comum.pC.value, camC); render.setRenderTarget(M); render.clear(); render.render(cenaM, camM); render.setRenderTarget(C); render.clear(); render.render(cenaC || nada, camC); }, calcular = () => { passar(ao, O1); passar(borra, O2); };
  return { M, C, O2, comum, passar, cenas, calcular,
    medir(w, h) { w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); M.setSize(w, h); C.setSize(w, h); const a = w >> 1 || 1, b = h >> 1 || 1; O1.setSize(a, b); O2.setSize(a, b); ao.uniforms.px.value.set(1 / a, 1 / b); borra.uniforms.px.value.set(1 / a, 1 / b); },
    desenhar(cenaM, camM, cenaC, camC) {
      render.getClearColor(cor); const al = render.getClearAlpha(); render.setClearColor(0, 0);
      cenas(cenaM, camM, cenaC, camC); calcular(); passar(junta, null); render.setClearColor(cor, al);
    } };
}
// Sombra de contato: mancha macia no chão sob carros e pessoas.
const matS = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { f: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float f;varying vec2 u;void main(){vec2 d=max(abs(u)-vec2(.5,.62),0.)/vec2(.5,.38);gl_FragColor=vec4(.02,.025,.04,.8*f*pow(max(0.,1.-length(d)),1.4));}' });
const geoS = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function sombra(larg, comp) { const m = new THREE.Mesh(geoS, matS); m.scale.set(larg, 1, comp); m.position.y = 0.035; m.renderOrder = 1; m.name = 'sombra'; return m; }
export const ligarSombras = (v, k = 1) => { matS.visible = v; matS.uniforms.f.value = k; };
