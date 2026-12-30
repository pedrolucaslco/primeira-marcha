// Ruído procedural: em JS para deformar malhas, em GLSL para dar textura aos materiais e ao céu.
import * as THREE from 'three';
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function ruido3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), m = (a, b, t) => a + (b - a) * t;
  const P = (i, j, k) => h3(X + i, Y + j, Z + k);
  return m(m(m(P(0, 0, 0), P(1, 0, 0), u), m(P(0, 1, 0), P(1, 1, 0), u), v), m(m(P(0, 0, 1), P(1, 0, 1), u), m(P(0, 1, 1), P(1, 1, 1), u), v), w) * 2 - 1;
}
export const fbm3 = (x, y, z, o = 3) => { let s = 0, a = 0.55, f = 1; for (let i = 0; i < o; i++) { s += a * ruido3(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };

export const forca = { value: 1 }, relogio = { value: 0 }, noite = { value: 0 };
const GLSL = `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;a*=.5;}return s;}`;
// Tipos: 1 asfalto, 2 calçada, 3 grama, 4 telhado, 5 parede, 6 folhagem, 7 plástico, 8 tecido, 9 forro, 10 morro, 11 tronco
export function comRuido(mat, superficie = '') {
  mat.onBeforeCompile = s => {
    s.uniforms.uF = forca; s.uniforms.uNo = noite;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tipo;varying float vT;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tipo;vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uF,uNo;varying float vT;varying vec3 vP;${GLSL}
vec3 gOff=vec3(0.),PP;
// some com o detalhe fino antes que ele vire cintilação ao longe
float some(float f,float w){return smoothstep(.9,.25,f*w);}
vec3 textura(vec3 c){
 vec3 n=abs(normalize(cross(dFdx(vP),dFdy(vP))));vec2 g=PP.xz;float lado=n.x>n.z?PP.z:PP.x;vec2 p=vec2(lado,PP.y);float t=floor(vT+.5);
 vec2 q=t<3.5||t==10.?g:p;float w=length(fwidth(q));vec3 o=c;
 if(t==1.){float m=fbm(g*.22);o*=.86+.3*m;o*=1.+(vn(g*34.)-.5)*.5*some(34.,w)+(vn(g*11.)-.5)*.16*some(11.,w);
  float r=abs(fbm(g*.55+vn(g*2.)*.25)-.47);o*=1.-.42*smoothstep(.011,.002,r)*smoothstep(.5,.62,vn(g*.09+40.))*some(5.,w);
  o*=1.-.14*smoothstep(.56,.72,fbm(g*.6+90.));}
 else if(t==2.){vec2 f=abs(fract(g/1.5)-.5);float l=smoothstep(.485,.497,max(f.x,f.y));o*=.9+.2*fbm(g*.8);o*=1.+(h21(floor(g/1.5))-.5)*.1;o*=1.-.3*l*some(3.,w);o*=1.+(vn(g*42.)-.5)*.2*some(42.,w);}
 else if(t==3.){float m=fbm(g*.11);o=mix(o*vec3(.78,.86,.7),o*vec3(1.16,1.08,.86),smoothstep(.3,.68,m));o*=1.+(vn(g*7.)-.5)*.3*some(7.,w)+(vn(g*vec2(46.,38.))-.5)*.5*some(46.,w);}
 else if(t==4.){float f=fract(vP.y*4.2),k=some(4.2*2.,length(fwidth(vP.yy)));float col=.5+.5*cos(lado*21.);col=n.x>n.z?col:.5+.5*cos(vP.x*21.);
  o*=.84+.32*fbm(g*.7);o*=1.-.34*smoothstep(.75,1.,f)*k;o*=1.-.26*(1.-col)*some(3.4,length(fwidth(g)));o*=.93+.14*h21(floor(vec2(vP.x*3.34,vP.y*4.2)));}
 else if(t==5.){o*=.93+.14*fbm(p*.45);o*=1.-.17*smoothstep(.5,.78,fbm(vec2(p.x*2.2,p.y*.28)+7.));o*=1.+(vn(p*38.)-.5)*.13*some(38.,w);}
 else if(t==6.){float z=length(fwidth(vP));
#define TRI(f) ((vn(vP.xy*f)+vn(vP.zy*f+9.)+vn(vP.xz*f+5.))/3.-.5)
  o*=1.+TRI(2.6)*.9+TRI(7.)*.8*some(7.,z)+TRI(19.)*.9*some(19.,z);o=mix(o,o*vec3(1.2,1.08,.7),smoothstep(.05,.2,TRI(.8)));}
 else if(t==7.){vec2 k=n.y>.6?g:p;float z=length(fwidth(k));o*=1.+(vn(k*420.)-.5)*.34*some(420.,z)+(vn(k*9.)-.5)*.1;}
 else if(t==8.){vec2 k=n.y>.6?g:p;float z=length(fwidth(k));o*=1.+.2*sin(k.x*900.)*sin(k.y*900.)*some(150.,z)+(vn(k*60.)-.5)*.2;}
 else if(t==9.){vec2 k=n.y>.6?g:p;o*=1.+(vn(k*260.)-.5)*.16*some(260.,length(fwidth(k)));}
 else if(t==10.){o*=.76+.5*fbm(g*.035);o*=1.+(vn(g*.35)-.5)*.2;}
 else if(t==11.){o*=.7+.6*vn(vec2(lado*22.,vP.y*2.6));}
 return mix(c,o,uF);}`).replace('#include <color_fragment>', '#include <color_fragment>\nPP=vP+gOff;if(vT>.5&&vT<11.5&&uF>.01)diffuseColor.rgb=textura(diffuseColor.rgb);').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uNo>.01){if(vT>17.5&&vT<18.5){float s=h21(floor(vec2(vP.x+vP.z*.7,vP.y)/vec2(2.6,3.1))+3.);totalEmissiveRadiance+=mix(vec3(1.,.72,.36),vec3(.75,.85,1.),step(.86,s))*step(.52,s)*(.55+.45*s)*uNo;}else if(vT>18.5)totalEmissiveRadiance+=vec3(1.,.85,.6)*uNo;}`);
    if (superficie) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + superficie);
  };
  mat.customProgramCacheKey = () => 'ruido3' + superficie.length; return mat;
}
export function criarCeu(cena) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uF: forca, uT: relogio, h: { value: new THREE.Color(0xcbe4ea) }, z: { value: new THREE.Color(0x6db2de) }, uN: { value: 0 }, uHd: { value: 0 }, uCo: { value: 0 }, sol: { value: new THREE.Vector3(0, 1, 0) }, lua: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uF,uT,uN,uHd,uCo;uniform vec3 h,z,sol,lua;varying vec3 d;${GLSL}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(h,z,1.-exp(-y*3.2));float ds=dot(v,sol),dia=1.-uN;
 c+=vec3(1.,.55,.25)*pow(max(ds,0.),7.)*.35*smoothstep(-.12,.05,sol.y)*smoothstep(.42,.08,sol.y);c+=vec3(1.,.9,.7)*(smoothstep(.99885,.9992,ds)*(1.6+22.*uHd)+pow(max(ds,0.),320.)*(.6+1.6*uHd)+pow(max(ds,0.),18.)*.16)*smoothstep(-.05,.02,sol.y)*(1.-uCo);
 if(uN>.05&&v.y>0.){float l=dot(v,lua);c+=vec3(.92,.95,1.)*uN*(smoothstep(.99898,.99915,l)*(.5+.42*smoothstep(.3,.62,fbm(v.xy*46.+3.)))*(1.+.12*uHd)+pow(max(l,0.),380.)*.3+pow(max(l,0.),30.)*.045)*(1.-uCo);vec2 k=v.xz/(v.y+.35)*58.;vec2 i=floor(k);float r=h21(i);vec2 o=fract(k)-.5-(vec2(h21(i+7.),h21(i+13.))-.5)*.7;c+=(1.-uCo)*vec3(.85,.92,1.)*step(.9,r)*smoothstep(.11,.0,length(o))*(r-.86)*7.*uN*uN*smoothstep(.02,.25,v.y);}
 if(uF>.01&&v.y>.01){vec2 u=v.xz/(v.y+.16)*.95+uT*vec2(.006,.002);float a=fbm(u*1.5),b=fbm(u*1.5+vec2(.12,-.1)),k=smoothstep(.47-.4*uCo,.74-.3*uCo,a+.12*vn(u*9.)-.06)*smoothstep(.015,.2,v.y);
 vec3 nu=mix(vec3(.72,.8,.88),vec3(1.),clamp(.62+(a-b)*4.,0.,1.));nu=mix(nu*mix(vec3(1.),h*1.25+.1,.6*smoothstep(.45,.1,sol.y)),z*.6+h*.75,uN);c=mix(c,nu,k*.92*uF*mix(1.,mix(.55,.95,uCo),uN));}
 c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.74,.79,.85),uCo*.75);if(uHd>.5)c*=1.+.35*smoothstep(.75,1.1,max(c.r,max(c.g,c.b)));
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), m); s.renderOrder = -10; s.frustumCulled = false; cena.add(s); return s;
}
