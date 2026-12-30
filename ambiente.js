// Hora do dia: sol, lua, céu, postes, janelas e faróis. No ciclo, um dia inteiro passa em 5 minutos.
import * as THREE from 'three';
import { noite } from './ruido.js';
export const HORAS = { dia: ['Dia', 15.5], tarde: ['Entardecer', 17.55], noite: ['Noite', 22], ciclo: ['Dia de 5 minutos', null] }, CICLO_DIA = 300;
const misto = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sua = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, C = h => new THREE.Color(h);
// Luzes "pintadas": clarão das lâmpadas e mancha de luz no chão. Somam cor e não pesam como luz de verdade.
const uA = { value: 0 }, uR = { value: 200 }, uP = { value: 0 };
const matLuz = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uA, uR, uP },
  vertexShader: `attribute float tipo,tam;varying vec2 u;varying float t,d,vis;void main(){u=uv*2.-1.;t=tipo;vis=1.;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
p=modelViewMatrix*p;d=-p.z;if(tam>0.){float L=length(p.xyz);vec3 n=normalize((modelViewMatrix*vec4(0.,0.,t<.5?-1.:1.,0.)).xyz);vis=smoothstep(.02,.5,dot(n,-p.xyz/L));p.xyz*=1.-min(.5,.1/L);p.xy+=u*tam;}gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform float uA,uR,uP;varying vec2 u;varying float t,d,vis;void main(){vec3 c;float r=length(u),a;
 if(t<.5){a=pow(max(0.,1.-r),2.6)*.75+exp(-r*r*55.)*.45;c=vec3(1.,.96,.86);}
 else if(t<1.5){float v=u.y*.5+.5;a=pow(max(0.,1.-v),1.7)*smoothstep(0.,.07,v)*(exp(-pow((abs(u.x)-.3)*2.6,2.))+.25*exp(-u.x*u.x*2.))*smoothstep(1.,.7,abs(u.x))*mix(.36,.2,uP);c=vec3(1.,.95,.84);}
 else if(t<2.5){a=pow(max(0.,1.-r),2.4)*.75;c=vec3(1.,.09,.05);}
 else{a=pow(max(0.,1.-r),1.5)*.24*mix(1.,smoothstep(22.,56.,d),uP);c=vec3(1.,.8,.52);}
 gl_FragColor=vec4(c*a*vis*uA*smoothstep(uR,uR*.55,d),1.);}` });
const montar = L => { const p = [], u = [], k = [], w = []; for (const [t, q, s = 0] of L) for (const i of [0, 1, 2, 0, 2, 3]) { w.push(s); p.push(...(s ? q : q[i])); u.push([0, 1, 1, 0][i], [0, 0, 1, 1][i]); k.push(t); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('tipo', new THREE.Float32BufferAttribute(k, 1)); g.setAttribute('tam', new THREE.Float32BufferAttribute(w, 1)); return g; };
const feixe = (a, b, L, z) => [1, [[-a, 0.06, z], [a, 0.06, z], [b, 0.06, z - L], [-b, 0.06, z - L]]];
// O clarão nasce no centro de cada lente (ver lampadas.js) e fica sempre de frente para quem olha.
export const halo = (L, tipo) => L.halo ||= montar([...L.frente.map(c => [0, c, 0.42]), ...L.tras.map(c => [2, c, 0.32]), tipo === 'moto' ? feixe(0.7, 3.6, 18, -0.9) : feixe(1.5, 5.2, 24, -1.9)]);
export const farois = () => { const m = new THREE.Mesh(montar([]), matLuz); m.renderOrder = 3; m.visible = false; m.frustumCulled = false; return m; };

export class Ambiente {
  constructor(cena, mundo, carroG, cab, nPostes) {
    Object.assign(this, { cena, mundo, cab, clima: 'seco', nuvem: 0, molhado: 0, chuva: 0, dir: new THREE.Vector3(0.5, 0.75, 0.33).normalize(), dia: 1, poente: 0, luz: 0.25, modo: 'dia', h: 14, n: 0, farol: false, mats: [] }); const { sol, hemi, ceu } = mundo; Object.assign(this, { sol, hemi, ceu });
    this.grupo = new THREE.Group(); this.grupo.visible = false; cena.add(this.grupo); this.pts = Array.from({ length: nPostes }, () => { const l = new THREE.PointLight(0xffd29a, 0, 30, 1.5); l.userData.k = 0; this.grupo.add(l); return l; });
    this.spot = new THREE.SpotLight(0xfff1d6, 0, 85, 0.56, 0.7, 1.1); this.spot.position.set(0, 0.665, -2.02); this.spot.target.position.set(0, 0.02, -20); this.spot.shadow.mapSize.set(1024, 1024); this.spot.shadow.camera.near = 0.6; this.spot.shadow.bias = -0.002; this.spot.shadow.normalBias = 0.03; this.spot.shadow.radius = 0.5;
    this.itens = [0xff2a16, 0xffffff, 0xff2a16, 0xffb45a].map(c => { const l = new THREE.PointLight(c, 0, 16, 1.6); this.grupo.add(l); return l; }); this.focos = Array.from({ length: nPostes > 2 ? 2 : 0 }, () => { const l = new THREE.SpotLight(0xfff1d6, 0, 42, 0.5, 0.8, 1.1); this.grupo.add(l, l.target); return l; }); this.dianteira = new THREE.Group(); this.dianteira.visible = false; this.dianteira.add(this.spot, this.spot.target); carroG.add(this.dianteira);
    this.feixe = farois(); carroG.add(this.feixe); this.postes(mundo.postes);
  }
  postes(L) {
    this.L = L; const m = new THREE.InstancedMesh(montar([[3, [[-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]]]]), matLuz, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); m.frustumCulled = false; m.renderOrder = 2;
    L.forEach((p, i) => { e.set(p.rampa, 0, 0); q.setFromEuler(e); M.compose(new THREE.Vector3(p.x, p.y + 0.07, p.z), q, new THREE.Vector3(10, 1, 10)); m.setMatrixAt(i, M); }); this.manchas = m;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.12, '#ffe6bd'); g.addColorStop(0.3, '#5c4a2c'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(p => [p.x, p.y + 6.5, p.z]), 3)); this.halos = new THREE.Points(b, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 3.4, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); this.halos.frustumCulled = false; this.grupo.add(m, this.halos);
  }
  mudar(m) { this.modo = HORAS[m] ? m : 'dia'; this.h = HORAS[this.modo][1] ?? 9; const on = this.modo !== 'dia'; this.grupo.visible = this.dianteira.visible = on; this.aplicar(); }
  // Tempo: a chuva chega e vai embora aos poucos; a pista demora mais para secar
  mudarClima(c, ja) { this.clima = c; if (ja) { this.nuvem = c === 'chuva' ? 1 : c === 'molhado' ? 0.25 : 0; this.molhado = c === 'seco' ? 0 : c === 'chuva' ? 1 : 0.8; this.chuva = c === 'chuva' ? 1 : 0; this.aplicar(); } }
  get relogio() { const m = Math.floor(this.h * 60 / 10) * 10; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  passo(dt, x, z, ang, alcance) {
    uR.value = alcance; if (this.modo === 'ciclo') { this.h = (this.h + dt * 24 / CICLO_DIA) % 24; this.aplicar(); }
    const ir = (k, v, t) => { const a = this[k]; this[k] += clamp(v - a, -dt / t, dt / t); return this[k] !== a; }, c = this.clima, m1 = ir('nuvem', c === 'chuva' ? 1 : c === 'molhado' ? 0.25 : 0, 8), m2 = ir('chuva', c === 'chuva' && this.nuvem > 0.6 ? 1 : 0, 5); ir('molhado', c === 'seco' ? 0 : c === 'chuva' ? 1 : 0.8, 14); if (m1 || m2) this.aplicar();
    const on = this.n > 0.35 || this.nuvem > 0.9 && this.dia < 0.8 ? 1 : 0; this.aceso = (this.aceso ?? on) + clamp(on - (this.aceso ?? on), -dt * 1.2, dt * 1.2); const a = this.aceso; uA.value = Math.max(a, this.farol ? 0.25 : 0); this.manchas.visible = this.halos.visible = a > 0.01; this.halos.material.color.setScalar(a);
    this.feixe.visible = this.farol; this.spot.intensity = this.farol ? 120 * (0.12 + 0.88 * this.n) : 0; uP.value = this.grupo.visible && this.pts.length > 2 ? 1 : 0;
    if (!this.grupo.visible) return; // as luzes de verdade ficam nos postes mais próximos, um pouco à frente do carro
    const px = x - Math.sin(ang) * 14, pz = z - Math.cos(ang) * 14, perto = a > 0.01 ? this.L.map(p => [Math.hypot(p.x - px, p.z - pz), p]).filter(q => q[0] < 62).sort((p, q) => p[0] - q[0]).slice(0, this.pts.length) : [];
    for (const l of this.pts) if (l.userData.p && !perto.some(q => q[1] === l.userData.p)) { l.userData.k -= dt * 3; if (l.userData.k <= 0) l.userData.p = null; } else if (l.userData.p) l.userData.k = Math.min(1, l.userData.k + dt * 3);
    for (const q of perto) if (!this.pts.some(l => l.userData.p === q[1])) { const l = this.pts.find(l => !l.userData.p); if (l) { l.userData.p = q[1]; l.userData.k = 0; l.position.set(q[1].x, q[1].y + 6.2, q[1].z); } }
    for (const l of this.pts) l.intensity = l.userData.p ? 44 * a * Math.max(0, l.userData.k) : 0;
  }
  // Luzes que saem dos objetos à volta: freio do jogador e do carro da frente, semáforo, faíscas e faróis dos outros
  objetos(dt, k, veic, semaforo, clarao, chao) {
    if (!this.grupo.visible) return; const fx = -Math.sin(k.ang), fz = -Math.cos(k.ang), [mt, sm, fr, fa] = this.itens, ir = (l, v) => { l.intensity += (v - l.intensity) * Math.min(1, dt * 14); }, a = Math.max(this.aceso, this.farol ? 0.4 : 0);
    mt.position.set(k.x - fx * 1.15, chao(k.x, k.z) + 0.75, k.z - fz * 1.15); ir(mt, a * (k.freio > 0.06 ? 5 : this.farol ? 1.1 : 0));
    if (semaforo) { sm.position.set(semaforo.x, chao(semaforo.x, semaforo.z) + 4.4, semaforo.z); sm.color.set(semaforo.cor); } ir(sm, semaforo ? 9 * a : 0);
    const perto = veic.filter(c => !c.livre).map(c => [Math.hypot(c.x - k.x, c.z - k.z), c]).filter(q => q[0] < 48).sort((p, q) => p[0] - q[0]), freia = perto.find(([r, c]) => (c.a < -0.5 || Math.abs(c.v) < 0.1) && (c.x - k.x) * fx + (c.z - k.z) * fz > 0)?.[1]; if (freia) fr.position.set(freia.x + Math.sin(freia.ang) * 2.4, chao(freia.x, freia.z) + 0.75, freia.z + Math.cos(freia.ang) * 2.4); ir(fr, freia ? 4 * a : 0);
    if (clarao) { fa.position.set(clarao.x, clarao.y, clarao.z); fa.intensity = 22; } else fa.intensity *= Math.exp(-dt * 9);
    this.focos.forEach((s, i) => { const c = perto[i]?.[1]; if (c) { const dx = -Math.sin(c.ang), dz = -Math.cos(c.ang), y = chao(c.x, c.z); s.position.set(c.x + dx * 2.1, y + (c.tipo === 'moto' ? 0.87 : 0.6), c.z + dz * (c.meia + 0.06)); s.target.position.set(c.x + dx * 18, y + 0.1, c.z + dz * 18); s.target.updateMatrixWorld(); } ir(s, c ? 55 * this.aceso : 0); });
    // dentro do carro, a luz de cada poste varre a cabine quando você passa por baixo
    let m = null, r = 16; for (const p of this.L) { const d = Math.hypot(p.x - k.x - fx * 1.2, p.z - k.z - fz * 1.2); if (d < r) { r = d; m = p; } } if (m) { const dx = m.x - k.x - fx * 1.2, dz = m.z - k.z - fz * 1.2; this.cab.passarLuz(dx * -fz + dz * fx, -(dx * fx + dz * fz), this.aceso * (1 - r / 16)); } else this.cab.passarLuz(0, 0, 0);
  }
  aplicar() {
    const k = this.luz, s = (this.h - 6) / 12 * Math.PI, el = Math.sin(s), d = sua(-0.08, 0.38, el), g = Math.exp(-(((el - 0.08) / 0.17) ** 2)), n = this.n = 1 - sua(-0.06, 0.22, el), co = this.nuvem; noite.value = sua(0.3, 0.6, n);
    const h = C(0x04070d).lerp(C(0xb4d3e0), d).lerp(C(0xe98a4e), g * 0.74), z = C(0x010309).lerp(C(0x4f97cb), d).lerp(C(0x35427c), g * 0.62), U = this.ceu.material.uniforms; U.h.value.copy(h); U.z.value.copy(z); U.uN.value = n; U.uCo.value = co; this.dia = d; this.poente = g; h.lerp(C(0x7d8891).multiplyScalar(0.03 + 0.9 * d), co * 0.8); this.cena.fog.color.copy(h);
    // o sol nasce a leste, passa pelo norte e se põe a oeste; a lua faz o mesmo caminho à noite
    const l = ((this.h + 6) % 24) / 12 * Math.PI, eL = Math.sin(l), vS = U.sol.value.set(Math.cos(s) * 0.6, el * 0.58, -0.74).normalize(), vL = U.lua.value.set(Math.cos(l) * 0.62, eL * 0.29 + 0.02, -0.76).normalize(), lua = el < -0.02, forte = this.comSombra ? 1 : 0.72;
    this.dir.copy(lua ? vL : vS); if (this.dir.y < 0.06) { this.dir.y = 0.06; this.dir.normalize(); } this.sol.position.copy(this.dir).multiplyScalar(100);
    if (lua) { this.sol.color.set(0x8ea9e6); this.sol.intensity = (0.17 + 0.3 * k) * sua(-0.02, -0.2, el); } else { this.sol.color.copy(C(0xff8a3c).lerp(C(0xffecc8), sua(0.05, 0.55, el))); this.sol.intensity = (3.7 * sua(-0.02, 0.32, el) + 0.7 * g) * forte; } this.sol.intensity *= 1 - 0.9 * co;
    this.hemi.color.copy(C(0x2c4068).lerp(C(0xcfe4f5), d).lerp(C(0xc98f7c), g * 0.4)); this.hemi.groundColor.copy(C(0x0c1018).lerp(C(0x6f675a), d)); this.hemi.intensity = misto(0.012 + 0.34 * k, 0.42 + 1.5 * k, d) * (1 + (this.comSombra ? 0.25 : 0.9) * co * d);
    const e = this.envVivo ? misto(0.16 + 0.3 * k, 0.3 + 0.75 * k, d) : 0.1 + 0.9 * d; for (const m of this.mats) { m.userData.env ??= m.envMapIntensity; m.envMapIntensity = m.userData.env * e; } if (this.matMundo) this.matMundo.envMapIntensity = 0.4 * e; this.cab.luz(d, g, n, k); this.placas?.(0.16 + 0.68 * d);
  }
}
