// Trânsito: carros, motos e pedestres que seguem as regras e reagem ao jogador.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { carroAlto, materialAlto } from './alta.js';
import { sombra } from './oclusao.js';
import { farois, halo } from './ambiente.js';
import { lampadas, soltarLampadas, matFarol, vazia } from './lampadas.js';
import { NOS, DIR, dirDe, mod4, sinal, avenida, RETEM, FAIXA, PISTA } from './rede.js';
import { Perigos } from './perigos.js';
import { pecas, JUNTAS as JT } from './pessoa.js';
import { toca, resolver, parede, ponto as velNo } from './colisao.js';
import { LX, LZ } from './rede.js';
const ENT = 9.8, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hip = Math.hypot;

// Percurso dentro do cruzamento: k = chegada, s = saída. Curva pré-calculada, percorrida por distância.
const curvas = {};
function curva(k, s) {
  const id = k * 4 + s; if (curvas[id]) return curvas[id];
  const d = DIR[k], e = dirDe(d), f = DIR[s], g = dirDe(f), P = (u, a, b, w) => [a[0] * u + b[0] * w, a[1] * u + b[1] * w];
  const A = P(-ENT, d, e, PISTA), F = P(ENT, f, g, PISTA), pts = [];
  if (k === s) pts.push(A, F); else {
    const E = P(-6.6, d, e, PISTA), X = P(6.6, f, g, PISTA), C = [(e[0] + g[0]) * PISTA, (e[1] + g[1]) * PISTA]; pts.push(A);
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; pts.push([a * E[0] + b * C[0] + c * X[0], a * E[1] + b * C[1] + c * X[1]]); } pts.push(F);
  }
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hip(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return curvas[id] = { pts, L, total: L.at(-1) };
}
// Os trajetos (k1→s1, a partir da distância u) e (k2→s2) chegam a se tocar?
const amostra = (q, u) => { const r = []; for (let s = u; s <= q.total; s += 1) { let i = 1; while (i < q.L.length - 1 && q.L[i] < s) i++; const w = (s - q.L[i - 1]) / (q.L[i] - q.L[i - 1]), a = q.pts[i - 1], b = q.pts[i]; r.push([a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]); } return r; };
const cruzam = (k1, s1, u, k2, s2) => { const A = amostra(curva(k1, s1), Math.max(0, u)), B = amostra(curva(k2, s2), 0); return A.some(a => B.some(b => hip(a[0] - b[0], a[1] - b[1]) < 2.3)); };
const falta = c => curva(c.k, c.prox).total - c.s;
const giro = (k, s) => mod4(s - k); // 0 reto, 1 direita, 3 esquerda
const compVia = (n, k) => hip(n.viz[k].x - n.x, n.viz[k].z - n.z) - 2 * ENT;

const mato = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const matCarro = mato(), matAlto = materialAlto({ envMapIntensity: 0.75 });
export const matsCarros = [matAlto];
export const reflexoCarros = t => { matAlto.envMap = t; matAlto.needsUpdate = true; };
export function modelo(tipo, cor, nv = 1) {
  const g = new Geo(nv > 1 ? nv - 1 : 0), V = 0x2b3a44, P = 0x181b1e, sg = [0, 10, 18, 28, 44][nv], disco = nv ? new THREE.CylinderGeometry(1, 1, 1, sg) : null, cil = (x, y, z, r, l, c) => g.solido(disco, x, y, z, r, l, r, c, nv > 1, null, true);
  const roda = (x, z, r = 0.3) => { if (!nv) return g.box(x, 0.02, z, 0.2, r * 2, r * 2, P); cil(x, r + 0.01, z, r, 0.2, P); cil(x, r + 0.01, z, r * 0.62, 0.215, 0xaeb4b8); if (nv > 2) for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.viga([x + Math.sign(x) * 0.112, r + 0.01, z], [x + Math.sign(x) * 0.112, r + 0.01 + Math.cos(a) * r * 0.58, z + Math.sin(a) * r * 0.58], 0.05, 0.02, 0x5d6569); } };
  if (tipo === 'moto') {
    if (nv) for (const z of [-0.62, 0.62]) { cil(0, 0.31, z, 0.3, 0.1, P); cil(0, 0.31, z, 0.2, 0.11, 0x9aa1a5); } else { g.box(0, 0.05, -0.62, 0.1, 0.56, 0.56, P); g.box(0, 0.05, 0.62, 0.12, 0.56, 0.56, P); } g.box(0, 0.42, 0, 0.26, 0.34, 1.0, cor); g.box(0, 0.95, -0.48, 0.66, 0.05, 0.05, P);
    g.box(0, 0.74, 0.18, 0.4, 0.62, 0.3, 0x3c5a78); g.box(-0.24, 1.0, -0.12, 0.1, 0.1, 0.55, 0x3c5a78); g.box(0.24, 1.0, -0.12, 0.1, 0.1, 0.55, 0x3c5a78); g.box(0, 1.38, 0.12, 0.27, 0.28, 0.3, 0xe8e6df); g.box(0, 0.8, 0.62, 0.42, 0.4, 0.36, 0xd1452f);
    // farol, garfo, lanterna e hastes das setas
    g.box(0, 0.78, -0.62, 0.2, 0.18, 0.16, P); for (const s of [-1, 1]) { g.viga([s * 0.08, 0.32, -0.62], [s * 0.08, 0.95, -0.5], 0.04, 0.04, 0x9aa1a5); g.box(s * 0.23, 0.82, -0.6, 0.07, 0.06, 0.06, P); g.box(s * 0.23, 0.66, 0.76, 0.07, 0.06, 0.06, P); } g.box(0, 0.84, -0.59, 0.42, 0.02, 0.02, P); g.box(0, 0.68, 0.75, 0.42, 0.02, 0.02, P); g.box(0, 0.66, 0.62, 0.16, 0.05, 0.34, P); g.box(0, 0.655, 0.79, 0.2, 0.11, 0.06, P);
  } else {
    for (const x of [-0.74, 0.74]) for (const z of [-1.2, 1.2]) roda(x, z);
    if (nv > 1) { // carroceria em curvas, com vidros, colunas e caixas de roda
      const m = [0, 0, 16, 24, 36][nv], ps = [0, 0, 2, 4, 6][nv], pk = tipo === 'pick';
      for (const x of [-0.79, 0.79]) for (const z of [-1.2, 1.2]) cil(x, 0.33, z, 0.36, 0.06, 0x101214);
      g.loft(pk ? [[-1.95, 0.66, 0.36, 0.72], [-1.8, 0.76, 0.3, 0.84], [-1.2, 0.8, 0.27, 0.92], [0.5, 0.81, 0.27, 0.93], [1.7, 0.81, 0.27, 0.93], [1.95, 0.77, 0.34, 0.9]] : [[-1.95, 0.6, 0.36, 0.62], [-1.8, 0.73, 0.3, 0.72], [-1.3, 0.8, 0.27, 0.8], [-0.75, 0.81, 0.27, 0.87], [0.4, 0.81, 0.27, 0.89], [1.4, 0.81, 0.27, 0.9], [1.8, 0.77, 0.3, 0.86], [1.95, 0.68, 0.4, 0.74]], m, ps, (x, y, z) => y < 0.33 ? P : cor);
      g.loft(pk ? [[-0.95, 0.68, 0.8, 0.92], [-0.35, 0.63, 0.8, 1.42], [0.0, 0.62, 0.8, 1.5], [0.4, 0.62, 0.8, 1.48], [0.6, 0.63, 0.8, 0.95]] : [[-1.0, 0.68, 0.78, 0.86], [-0.3, 0.63, 0.78, 1.36], [0.2, 0.61, 0.78, 1.46], [1.0, 0.61, 0.78, 1.44], [1.5, 0.62, 0.78, 1.22], [1.8, 0.64, 0.78, 0.86]], m, ps + 1, (x, y, z) => y > 1.36 || (Math.abs(x) > 0.5 && y > 0.9 && (Math.abs(z - 0.38) < 0.06 || Math.abs(z - 1.3) < 0.09)) ? cor : V);
      for (const s of [-1, 1]) { g.box(s * 0.88, 0.9, -0.62, 0.17, 0.12, 0.09, cor); g.box(s * 0.56, 0.52, -1.9, 0.3, 0.13, 0.1, 0xfff6d8); if (nv > 2) for (const z of [-0.1, 0.72]) g.box(s * 0.815, 0.76, z, 0.03, 0.035, 0.15, nv > 3 ? 0xc9ced1 : P); }
      g.box(0, 0.5, 1.93, 0.42, 0.13, 0.03, 0xe9e9e4); g.box(0, 0.4, -1.93, 0.62, 0.12, 0.05, P); if (pk) g.box(0, 0.925, 1.28, 1.3, 0.02, 1.1, P);
      if (nv > 2) { for (let i = 0; i < 3; i++) g.box(0, 0.42 + i * 0.03, -1.965, 0.56, 0.01, 0.02, 0x8d9498); g.viga([-0.3, 0.92, -0.98], [0.1, 0.94, -0.93], 0.02, 0.02, P); g.viga([0.4, 1.44, 0.7], [0.42, 1.66, 0.85], 0.012, 0.012, P); g.solido(disco, 0.45, 0.31, 1.95, 0.035, 0.035, 0.1, 0x777d80); }
      return g.malha(matCarro);
    }
    g.box(0, 0.28, 0, 1.62, 0.56, 3.9, cor);
    const pick = tipo === 'pick', z0 = pick ? -0.75 : -0.85, z1 = pick ? 0.55 : 1.75, a = 0.68, b = 0.58, y0 = 0.84, y1 = 1.42, t0 = z0 + 0.55, t1 = z1 - 0.3;
    g.quad([-a, y0, z0], [-b, y1, t0], [b, y1, t0], [a, y0, z0], V); g.quad([a, y0, z1], [b, y1, t1], [-b, y1, t1], [-a, y0, z1], V);
    g.quad([a, y0, z1], [a, y0, z0], [b, y1, t0], [b, y1, t1], V); g.quad([-a, y0, z0], [-a, y0, z1], [-b, y1, t1], [-b, y1, t0], V); g.quad([-b, y1, t1], [b, y1, t1], [b, y1, t0], [-b, y1, t0], cor);
    if (pick) { g.box(-0.76, 0.84, 1.25, 0.08, 0.22, 1.4, cor); g.box(0.76, 0.84, 1.25, 0.08, 0.22, 1.4, cor); }
    for (const x of [-0.58, 0.58]) g.box(x, 0.56, -1.95, 0.32, 0.15, 0.05, 0xfff6d8); g.box(0, 0.42, 1.96, 0.42, 0.13, 0.02, 0xe9e9e4); g.box(0, 0.3, -1.95, 1.5, 0.12, 0.08, P);
  }
  return g.malha(matCarro);
}
// Malha de longe, dividida entre os veículos de mesmo tipo e cor
const guardadas = {}, simples = (tipo, cor) => guardadas[tipo + cor] ||= modelo(tipo, cor, 0).geometry;
const CORES = [0xf1f0ec, 0xb9bfc3, 0x3d444a, 0x23272b, 0x2c5f94, 0x9c2a25, 0xd6d2c4, 0x5b6e5a];
const matGente = mato(), misto = (a, b, t) => a + (b - a) * t, feitos = {}, blocos = {};
const gente = (V, q) => { const id = V + '/' + q; if (feitos[id]) return feitos[id]; const M = pecas(V, q); for (const n in M) M[n] = M[n].malha(matGente).geometry; return feitos[id] = M; };
const caixas = V => blocos[V] ||= (() => { const b = new Geo(), pele = [0x8d5a3b, 0xc68a5e, 0xe0ac82, 0x5f3b27][V % 4], cal = [0x2f3b4a, 0x4d4a45, 0x38506b][V % 3]; b.box(0, 0.86, 0, 0.36, 0.56, 0.2, [0xd1452f, 0x2f6fa8, 0xe4b12e, 0x4c8a57, 0xf0eee6, 0x7b4f8c][V % 6]); b.box(0, 1.46, 0, 0.15, 0.2, 0.18, pele); b.box(0, 1.66, 0.01, 0.17, 0.09, 0.2, 0x2a201b); for (const s of [-1, 1]) { b.box(s * 0.085, 0, 0, 0.13, 0.86, 0.16, cal); b.box(s * 0.215, 0.84, 0, 0.075, 0.54, 0.1, pele); } return b.malha(matGente).geometry; })();
const matFreio = new THREE.MeshBasicMaterial({ color: 0xff2a1c }), matLant = new THREE.MeshBasicMaterial({ color: 0x7c1a14 }), matSeta = new THREE.MeshBasicMaterial({ color: 0xffa51f }); for (const m of [matFreio, matLant, matSeta]) m.side = THREE.DoubleSide;

export class Transito {
  constructor(cena, altura) {
    this.cena = cena; this.altura = altura; this.v = []; this.p = []; this.t = 0; this.jog = { jogador: true, x: 0, z: 0, ang: 0, v: 0, raio: 0.9, meia: 2 };
    this.batida = () => {}; this.solidos = []; this.buzina = () => {}; this.fechada = () => {}; this.acum = 0; this.nivel = 1; this.alcance = 260; this.perigos = new Perigos(this);
    for (let i = 0; i < 20; i++) this.criarPedestre(i);
  }
  ajustar(n) {
    while (this.v.length > n) { const c = this.v.pop(); this.perigos.largar(c); this.cena.remove(c.g); }
    while (this.v.length < n) {
      const i = this.v.length, tipo = i % 4 === 3 ? 'moto' : i % 7 === 5 ? 'pick' : 'carro', moto = tipo === 'moto', g = new THREE.Group(); const cor = CORES[(i * 5 + 2) % CORES.length]; g.add(modelo(tipo, cor, this.nivel)); const som = sombra(moto ? 0.9 : 2.5, moto ? 2.5 : 4.9), longe = new THREE.Mesh(simples(tipo, cor), matCarro); longe.visible = false; const luz = farois(tipo); g.add(som, longe, luz);
      const lente = m => { const q = new THREE.Mesh(vazia(), m); q.visible = false; g.add(q); return q; }, freio = [lente(matLant)], setas = [[lente(matSeta)], [lente(matSeta)]], farol = lente(matFarol);
      const c = { id: i, tipo, cor, g, freio, setas, farol, sombra: som, longe, luz, meia: moto ? 1 : 1.95, raio: moto ? 0.5 : 0.9, vmax: 9.2 + (i * 37 % 10) / 10 * 2.2, semSeta: i % 6 === 4, lat: 0, latA: 0, x: 0, z: 0, ang: 0, v: 0, a: 0 };
      this.v.push(c); this.cena.add(g); this.colocar(c, true);
    }
  }
  // Põe o veículo numa via, longe dos outros e, durante o jogo, fora da vista de quem dirige.
  colocar(c, inicio) {
    const J = this.jog, fx = -Math.sin(J.ang), fz = -Math.cos(J.ang);
    for (let i = 0; i < 60; i++) {
      const n = NOS[Math.floor(Math.random() * NOS.length)], k = Math.floor(Math.random() * 4); if (!n.viz[k]) continue;
      const s = 4 + Math.random() * (compVia(n, k) - 24), d = DIR[k], e = dirDe(d), x = n.x + d[0] * (ENT + s) + e[0] * PISTA, z = n.z + d[1] * (ENT + s) + e[1] * PISTA, r = hip(x - J.x, z - J.z);
      if (r < (inicio ? 28 : 55) || (!inicio && r > 175) || (!inicio && r < 150 && ((x - J.x) * fx + (z - J.z) * fz) / r > 0.45)) continue;
      if (this.v.some(o => o !== c && hip(o.x - x, o.z - z) < 12)) continue;
      Object.assign(c, { modo: 'via', n, k, s, v: avenida(n, k) ? 10 : 7, parou: false, tp: 0, dentro: false, presa: 0, ignora: 0 }); this.consertar(c); this.escolher(c); this.pos(c); return true;
    }
    if (inicio) { c.n = NOS[c.id % 12]; c.k = c.n.viz.findIndex(Boolean); Object.assign(c, { modo: 'via', s: 5 + c.id * 8, v: 0, parou: false, tp: 0, presa: 0, ignora: 0 }); this.escolher(c); this.pos(c); }
  }
  escolher(c) { const m = c.n.viz[c.k], op = [0, 1, 2, 3].filter(q => m.viz[q] && q !== mod4(c.k + 2)); const peso = op.map(q => [6, 3, 1, 1.3][giro(c.k, q)]); let u = Math.random() * peso.reduce((a, b) => a + b, 0); c.prox = op[op.length - 1]; for (let i = 0; i < op.length; i++) if ((u -= peso[i]) < 0) { c.prox = op[i]; break; } }
  // Posição e direção a uma distância s à frente no caminho do veículo.
  ponto(c, s, lat = c.lat) { const q = this.trilho(c, s); return lat ? [q[0] - q[2][1] * lat, q[1] + q[2][0] * lat, q[2]] : q; }
  trilho(c, s) {
    let modo = c.modo, n = c.n, k = c.k, p = c.prox;
    if (modo === 'via') { const L = compVia(n, k); if (s <= L) { const d = DIR[k], e = dirDe(d); return [n.x + d[0] * (ENT + s) + e[0] * PISTA, n.z + d[1] * (ENT + s) + e[1] * PISTA, d]; } s -= L; n = n.viz[k]; }
    const q = curva(k, p); if (s >= q.total) { s -= q.total; const d = DIR[p], e = dirDe(d); return [n.x + d[0] * (ENT + s) + e[0] * PISTA, n.z + d[1] * (ENT + s) + e[1] * PISTA, d]; }
    let i = 1; while (q.L[i] < s) i++; const u = (s - q.L[i - 1]) / (q.L[i] - q.L[i - 1]), a = q.pts[i - 1], b = q.pts[i], l = q.L[i] - q.L[i - 1];
    return [n.x + a[0] + (b[0] - a[0]) * u, n.z + a[1] + (b[1] - a[1]) * u, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]];
  }
  pos(c) { const [x, z] = this.ponto(c, c.s), f = this.ponto(c, c.s + 1.2), b = c.s > 1.2 ? this.ponto(c, c.s - 1.2) : null; c.x = x; c.z = z; c.ang = b ? Math.atan2(b[0] - f[0], b[1] - f[1]) : Math.atan2(-f[2][0], -f[2][1]); if (c.vlat) c.ang -= Math.atan2(c.vlat, Math.max(4, c.v)); }
  todos() { return this.comJog === false ? this.v : [...this.v, this.jog]; }

  // ---- batidas ----
  consertar(c) { this.perigos.largar(c); Object.assign(c, { lat: 0, latA: 0, vlat: 0, livre: false, desv: null, tomba: 0, arf: 0, varf: 0, rol: 0, vrol: 0, dano: 0 }); const g = c.g?.children[0]?.geometry; if (c.amassado && g) { g.attributes.position.array.set(c.amassado); g.attributes.position.needsUpdate = true; } c.amassado = null; c.golpe = null; if (c.alto) { c.g.remove(c.alto); c.alto.geometry.dispose(); c.alto = null; } c.lod = -1; }
  corpo(c) {
    const m = c.tipo === 'moto' ? 190 : c.tipo === 'pick' ? 1500 : 1080; if (c.livre) return Object.assign(c.b, { x: c.x, z: c.z, ang: c.ang });
    return c.b = { x: c.x, z: c.z, ang: c.ang, vx: -Math.sin(c.ang) * c.v, vz: -Math.cos(c.ang) * c.v, w: 0, hl: c.meia, hw: c.tipo === 'moto' ? 0.34 : 0.82, im: 1 / m, ii: 1 / (m * (c.tipo === 'moto' ? 0.5 : 1.38)) };
  }
  // O veículo atingido sai do trilho e vira um corpo solto, com o motorista freando.
  soltar(c, dv, px, pz, nx, nz) {
    if (!c.livre) { c.livre = true; c.fora = 0; c.parado = 0; c.dentro = false; c.desv = null; c.volta = false; c.lat = c.latA = c.vlat = 0; this.perigos.largar(c); } c.espera = Math.max(c.volta ? 0 : c.espera || 0, 0.8 + dv * 0.9); c.volta = false; c.parado = 0;
    if (c.tipo === 'moto' && dv > 2) c.tomba = 1.35 * (Math.sign((px - c.x) * Math.cos(c.ang) - (pz - c.z) * Math.sin(c.ang)) || 1);
    if (dv > 2.2) this.amassar(c, dv, px, pz, nx, nz); c.vrol = (c.vrol || 0) + Math.min(1.2, dv * 0.1) * (nx * Math.cos(c.ang) - nz * Math.sin(c.ang)); c.varf = (c.varf || 0) + Math.min(0.9, dv * 0.07) * (nx * Math.sin(c.ang) + nz * Math.cos(c.ang));
  }
  // Afunda a lataria perto do ponto de contato.
  amassar(c, dv, px, pz, nx, nz) {
    const g0 = c.g.children[0].geometry; c.amassado ||= g0.attributes.position.array.slice(); const s = Math.sin(c.ang), k = Math.cos(c.ang), loc = (x, z) => [x * k - z * s, x * s + z * k], [lx, lz] = loc(px - c.x, pz - c.z), [ix, iz] = loc(nx, nz), R = 0.55 + Math.min(0.75, dv * 0.07), f = Math.min(0.34, dv * 0.03);
    c.golpe = [lx, lz, ix, iz, R, f]; this.afundar(g0, ...c.golpe); if (c.alto) this.afundar(c.alto.geometry, ...c.golpe); c.dano = Math.max(c.dano || 0, dv); if (c.lod >= 0) this.acender(c);
  }
  afundar(geo, lx, lz, ix, iz, R, f) {
    const at = geo.attributes.position, a = at.array;
    for (let i = 0; i < a.length; i += 3) { const dx = a[i] - lx, dz = a[i + 2] - lz, d = hip(dx, dz) / R; if (d >= 1) continue; const q = f * (1 - d) ** 1.5 * (0.7 + 0.5 * Math.abs(Math.sin(a[i] * 19 + a[i + 1] * 31 + a[i + 2] * 23))); a[i] += ix * q; a[i + 2] += iz * q; a[i + 1] -= q * 0.18; }
    at.needsUpdate = true;
  }
  // Contato entre dois corpos quaisquer; quem estiver no trilho só sai dele se o toque for para valer.
  bater(a, b, ba, bb) { const q = toca(ba, bb); if (!q) return 0; const dv = resolver(ba, bb, q); for (const [c, B, s] of [[a, ba, 1], [b, bb, -1]]) if (c && (dv > 0.25 || c.livre)) { if (dv > 0.25) this.soltar(c, dv, q.px, q.pz, q.nx * s, q.nz * s); c.x = B.x; c.z = B.z; c.ang = B.ang; } return dv && { dv, ...q }; }
  corpoLivre(c, dt) {
    const b = this.corpo(c), f = [-Math.sin(b.ang), -Math.cos(b.ang)], s = [Math.cos(b.ang), -Math.sin(b.ang)]; c.fora += dt;
    if (!c.volta) { // pneus travados: seguram mais de lado que para a frente
      let vf = b.vx * f[0] + b.vz * f[1], vs = b.vx * s[0] + b.vz * s[1]; const q = Math.max(0.5, hip(vf, vs)), mu = c.tomba ? 5 : 7.4; vf -= clamp(vf, -mu * dt * Math.abs(vf) / q, mu * dt * Math.abs(vf) / q); vs -= clamp(vs, -8.6 * dt * Math.max(0.3, Math.abs(vs) / q), 8.6 * dt * Math.max(0.3, Math.abs(vs) / q)); if (hip(vf, vs) < 0.06) vf = vs = 0;
      b.vx = f[0] * vf + s[0] * vs; b.vz = f[1] * vf + s[1] * vs; b.w -= clamp(b.w, -5.5 * dt, 5.5 * dt); c.v = vf; c.a = -3;
      if (hip(vf, vs) < 0.1 && Math.abs(b.w) < 0.05) { if ((c.parado += dt) > c.espera && c.dano < 9) { c.volta = true; c.tenta = 0; c.re = 0; c.tomba = 0; } } else c.parado = 0;
    } else this.voltarAoTrilho(c, b, dt);
    b.x += b.vx * dt; b.z += b.vz * dt; b.ang += b.w * dt; c.x = b.x; c.z = b.z; c.ang = b.ang;
    for (const p of this.solidos) if (Math.abs((p[0] + p[1]) / 2 - b.x) < (p[1] - p[0]) / 2 + 2.3 && Math.abs((p[2] + p[3]) / 2 - b.z) < (p[3] - p[2]) / 2 + 2.3) { const w = parede(p), q = toca(b, w); if (q) { const dv = resolver(b, w, q); if (dv > 1.5) { this.soltar(c, dv, q.px, q.pz, q.nx, q.nz); this.batida(c, dv); } c.x = b.x; c.z = b.z; } }
    for (const o of this.v) if (o !== c && Math.abs(o.x - c.x) < 5 && Math.abs(o.z - c.z) < 5) { const q = this.bater(c, o, this.corpo(c), this.corpo(o)); if (q && q.dv > 1) this.batida(c, q.dv); }
  }
  // Depois da batida, o motorista manobra devagar até reencontrar sua faixa.
  voltarAoTrilho(c, b, dt) {
    if (c.modo === 'via') { const L = compVia(c.n, c.k), d = DIR[c.k]; c.s = clamp((c.x - c.n.x) * d[0] + (c.z - c.n.z) * d[1] - ENT, 1, L - 1); } else { let m = 1e9, S = c.s; for (let s = 0; s < curva(c.k, c.prox).total; s += 0.7) { const q = this.ponto(c, s), e = hip(q[0] - c.x, q[1] - c.z); if (e < m) { m = e; S = s; } } c.s = S; }
    const p = this.ponto(c, c.s), alvo = this.ponto(c, c.s + 5), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), erro = dif(Math.atan2(c.x - alvo[0], c.z - alvo[1]), c.ang), reto = dif(Math.atan2(-p[2][0], -p[2][1]), c.ang), lat = hip(p[0] - c.x, p[1] - c.z);
    if (lat < 0.45 && Math.abs(reto) < 0.16) { c.livre = false; c.desv = { x: c.x - p[0], z: c.z - p[1], a: -reto }; c.v = Math.max(0, c.v); c.presa = 0; return; }
    let livreF = true; const f = [-Math.sin(c.ang), -Math.cos(c.ang)], R = c.re > 0 ? -1 : 1, X = c.x + f[0] * R * (c.meia + 1.3), Z = c.z + f[1] * R * (c.meia + 1.3);
    for (const o of this.todos()) if (o !== c) { const g = [-Math.sin(o.ang), -Math.cos(o.ang)]; for (const u of [-1.2, 0, 1.2]) if (hip(o.x + g[0] * u - X, o.z + g[1] * u - Z) < 1.75) livreF = false; } for (const p of this.p) if (hip(p.x - X, p.z - Z) < 1.6) livreF = false; if (this.solidos.some(s => X > s[0] - 0.7 && X < s[1] + 0.7 && Z > s[2] - 0.7 && Z < s[3] + 0.7)) livreF = false;
    if (c.re > 0) c.re -= dt; else if (!livreF || Math.abs(erro) > 1.9) { if ((c.tenta += dt) > 1.6) { c.re = 1.7; c.tenta = 0; } }
    const alvoV = !livreF ? 0 : R * (Math.abs(erro) > 1.9 && R > 0 ? 0 : 2.6); c.v += clamp(alvoV - c.v, -4 * dt, 2 * dt); c.a = alvoV ? 0 : -1; const giro = c.v / 2.4 * Math.tan(clamp(erro * 1.6 * R, -0.58, 0.58)); b.vx = f[0] * c.v; b.vz = f[1] * c.v; b.w = Math.abs(c.v) > 0.05 ? giro : 0;
  }
  // Veículo que não conseguiu voltar é retirado quando ninguém está olhando.
  guincho() {
    const J = this.jog, fx = -Math.sin(J.ang), fz = -Math.cos(J.ang);
    for (const c of this.v) if (c.livre) { const dx = c.x - J.x, dz = c.z - J.z, r = hip(dx, dz) || 1, atras = (dx * fx + dz * fz) / r < 0.2; if ((c.fora > 16 && ((atras && r > 22) || r > 80)) || (c.fora > 50 && r > 14)) this.colocar(c, false); }
  }
  // Há alguém com preferência vindo ou já dentro do cruzamento? (k = minha chegada, g = giro)
  conflito(eu, n, k, g, folga = 4) {
    const d = DIR[k], e = dirDe(d), regra = n.regra[k];
    for (const o of this.todos()) {
      if (o === eu) continue; const rx = o.x - n.x, rz = o.z - n.z; if (Math.abs(rx) > 55 && Math.abs(rz) > 55) continue;
      const ox = -Math.sin(o.ang), oz = -Math.cos(o.ang), al = -(rx * ox + rz * oz), lat = Math.abs(rx * oz - rz * ox), mesmo = ox * d[0] + oz * d[1], daEsq = ox * e[0] + oz * e[1] > 0.8, daDir = ox * e[0] + oz * e[1] < -0.8;
      const go = o.jogador ? null : giro(o.k, o.prox);
      if (!o.jogador && !eu.jogador) { // outro carro já comprometido com o cruzamento
        const cz = o.modo === 'cruz' && o.n === n; if (cz || (o.modo === 'via' && o.dentro && o.n.viz[o.k] === n)) { if (o.k !== k && cruzam(o.k, o.prox, cz ? o.s - 2.5 : 0, k, eu.prox)) return o; continue; }
      } else if (Math.max(Math.abs(rx), Math.abs(rz)) < 7.6 && al > -4.5) {
        if (mesmo > 0.9 || (mesmo < -0.9 && g !== 3 && (o.jogador || go !== 3)) || (daDir && g === 1)) continue; return o;
      }
      if (al < 7.6 || al > 11 + Math.abs(o.v) * folga || lat > 4.6) continue;
      const largada = mesmo < -0.8 && g === 3 && regra === 'luz' && !o.jogador && al < 14 && (eu.presa || 0) < 14; if (Math.abs(o.v) < 0.8 && !largada) continue;
      const ko = [0, 1, 2, 3].find(q => DIR[q][0] * ox + DIR[q][1] * oz > 0.8); if (ko === undefined) continue; const ro = n.regra[ko];
      if (mesmo < -0.8) { if (g === 3 && ro === regra && go !== 3) return o; if (regra !== 'livre' && ro === 'livre') return o; }
      else if ((regra === 'pare' || regra === 'pref') && ro === 'livre') { if (daEsq || (daDir && g !== 1)) return o; }
    }
    return null;
  }
  pedestreNa(n, k) { return this.p.some(p => p.n === n && p.k === k && (p.st === 'cruza' || (p.st === 'quer' && !n.luz))); }
  podeEntrar(c, m, falta, dt) {
    const r = m.regra[c.k], g = giro(c.k, c.prox);
    let vira = false; if (r === 'luz') { const [s, q] = sinal(m, c.k % 2, this.t); if (s === 'vermelho') return false; vira = s === 'amarelo' && g === 3 && c.presa > 18 && q < 2; if (s === 'amarelo' && !vira && (c.v < 3 || falta > c.v * c.v / 8)) return false; } // quem espera há muito para virar à esquerda aproveita o amarelo
    if (r === 'pare') { if (!c.parou) { if (c.v < 0.15 && falta < 1.3) { c.parou = true; c.tp = 0; } return false; } c.tp += dt; if (c.tp < 0.9) return false; }
    if (this.pedestreNa(m, mod4(c.k + 2))) return false;
    if (falta > 9) return true;
    if (saturada(this, c, m)) return false;
    if (saidasDe(m) < 3) return true;
    return !this.conflito(c, m, c.k, g, vira ? 1.3 : Math.max(2.6, 4.4 - Math.max(0, c.presa) * 0.12));
  }
  passo(dt, jog) {
    Object.assign(this.jog, jog); this.acum = Math.min(this.acum + dt, 0.1); const P = 1 / 40;
    while (this.acum >= P) { this.acum -= P; this.t += P; for (const c of this.v) c.livre ? this.corpoLivre(c, P) : this.dirigir(c, P); for (const p of this.p) this.andar(p, P); this.perigos.passo(P); }
    if ((this.rec = (this.rec || 0) + dt) > 0.6) { this.rec = 0; this.guincho(); let pior = null, R = 185; for (const c of this.v) { const r = hip(c.x - this.jog.x, c.z - this.jog.z); if (r > R) { R = r; pior = c; } } if (pior) this.colocar(pior, false); }
  }
  dirigir(c, dt) {
    const H = c.perigo; let lim = c.vmax * (avenida(c.n, c.modo === 'cruz' && giro(c.k, c.prox) ? c.prox : c.k) ? 1.45 : 1), vao = 1e3, vl = 0, por = null; const g = giro(c.k, c.prox); if (H) lim = H.v ?? lim;
    const L = c.modo === 'via' ? compVia(c.n, c.k) : 0;
    if (c.modo === 'via') {
      const m = c.n.viz[c.k], falta = L + ENT - RETEM - c.meia - 0.3 - c.s;
      if (falta < 60 && g && !H?.fura) lim = Math.min(lim, Math.sqrt(4.6 ** 2 + 3.2 * Math.max(0, falta)));
      if (c.dentro && c.v < 0.1 && falta > -1 && m.regra[c.k] === 'luz' && sinal(m, c.k % 2, this.t)[0] === 'vermelho') c.dentro = false;
      if (!c.dentro && falta < c.v * c.v / 4 + 7) {
        if (falta < -0.6 && c.v > 1 && m.regra[c.k] !== 'pare') c.dentro = true;
        else if (!H?.fura && !this.podeEntrar(c, m, falta, dt)) { vao = Math.max(0.01, falta + 0.35); por = 'regra'; }
        else if (falta < c.v * c.v / 9 + 0.9) c.dentro = true;
      }
    } else if (g) lim = H?.fura ? 7.5 : g === 1 ? 4.3 : 5;
    // Corredor à frente: qualquer veículo ou pedestre no caminho
    const alc = c.meia + 5 + c.v * 2.4, perto = [];
    for (const o of this.todos()) if (o !== c && !(c.ignora > 0 && !o.jogador) && !(H?.cego && o.jogador) && !(c.modo === 'via' && o.modo === 'via' && o.n === c.n && o.k === c.k && !o.livre && o.s < c.s) && !(c.presa > 3 && c.modo === 'cruz' && o.modo === 'cruz' && !o.livre && o.n === c.n && o.prox === c.prox && falta(o) > falta(c)) && Math.abs(o.x - c.x) < alc + 4 && Math.abs(o.z - c.z) < alc + 4) { const fx = -Math.sin(o.ang), fz = -Math.cos(o.ang), m = o.meia - 0.6; for (const u of [-m, 0, m]) perto.push([o.x + fx * u, o.z + fz * u, o.raio + c.raio + 0.12, o]); }
    for (const p of this.p) if (p.naRua && Math.abs(p.x - c.x) < alc && Math.abs(p.z - c.z) < alc) perto.push([p.x, p.z, c.raio + 1.5, p]);
    if (perto.length) fora: for (let s = c.meia; s < alc; s += 0.9) { const q = this.ponto(c, c.s + s, s < 8 && c.vlat ? c.lat + c.vlat * s / Math.max(4, c.v) : c.latA); for (const o of perto) if (hip(o[0] - q[0], o[1] - q[1]) < o[2]) { const f = Math.max(0.01, s - c.meia - 0.4); if (f < vao) { vao = f; por = o[3]; vl = por.ang === undefined ? 0 : Math.max(0, por.v * (-Math.sin(por.ang) * q[2][0] - Math.cos(por.ang) * q[2][1])); } break fora; } }
    // Duas correntes que se juntam na mesma saída: quem está mais atrás segue o da frente.
    if (c.modo === 'cruz') for (const o of this.v) if (o !== c && o.modo === 'cruz' && o.n === c.n && o.prox === c.prox) { const dr = (curva(c.k, c.prox).total - c.s) - (curva(o.k, o.prox).total - o.s); if (dr > 0 || (dr === 0 && c.id > o.id)) { const f = Math.max(0.01, dr - c.meia - o.meia); if (f < vao) { vao = f; vl = o.v; por = o; } } }
    c.ignora -= dt; const A = H?.v ? 4 : 1.7, B = 2.8, s0 = por === 'regra' ? 0.3 : 1.5, sx = s0 + (por === 'regra' ? 0 : c.v * 0.9) + Math.max(0, c.v * (c.v - vl) / (2 * Math.sqrt(A * B)));
    c.a = clamp(A * (1 - (c.v / lim) ** 4 - (sx / vao) ** 2), -8.5, A); if (vao < s0 && c.v < 0.6) c.a = Math.min(c.a, -c.v / dt); if (H?.freia) c.a = Math.min(c.a, -H.freia);
    c.v = Math.max(0, c.v + c.a * dt); if (c.v < 0.05 && c.a < 0.05) c.v = 0;
    if (por?.jogador && !H && c.a < -5 && c.v > 3 && Math.cos(por.ang - c.ang) < 0.85) this.fechada(c);
    if (c.v < 0.2 && por) { c.presa += dt; if (por.jogador && c.presa > 3.5 && this.jog.v < 0.3 && Math.cos(por.ang - c.ang) > 0.7) { const J = por, n = this.jogLivre?.(); if (n) { c.presa = -5; this.buzina(c, J); } } if (c.presa > 5 && typeof por === 'object' && !por.jogador && por.ang !== undefined && c.modo === 'cruz' && por.modo === 'cruz' && por.prox !== c.prox && por.v < 0.2) { c.ignora = 1.6; c.presa = 0; } } else if (c.v > 1) c.presa = 0;
    if (c.lat !== c.latA) { const r = (H?.rl || 2) * dt, d = clamp(c.latA - c.lat, -r, r); c.lat += d; c.vlat = d / dt; } else c.vlat = 0;
    c.s += c.v * dt;
    if (c.modo === 'via' && c.s >= L) { c.s -= L; c.n = c.n.viz[c.k]; c.modo = 'cruz'; c.dentro = false; c.parou = false; }
    else if (c.modo === 'cruz') { const T = curva(c.k, c.prox).total; if (c.s >= T) { c.s -= T; c.k = c.prox; c.modo = 'via'; this.escolher(c); } }
    this.pos(c); if (c.desv) { const e = c.desv; c.x += e.x; c.z += e.z; c.ang += e.a; const k = 1 - Math.min(1, dt * 1.6); e.x *= k; e.z *= k; e.a *= k; if (hip(e.x, e.z) < 0.01) c.desv = null; }
    c.sinaliza = !c.semSeta && saidasDe(c.modo === 'via' ? c.n.viz[c.k] : c.n) > 2 && (c.modo === 'cruz' || L - c.s < 38) ? (g === 1 ? 1 : g === 3 ? -1 : 0) : 0;
  }

  // Malha high poly: feita por veículo e usada só de perto.
  alta(liga) { this.hp = liga; for (const c of this.v) if (!liga && c.alto) { c.g.remove(c.alto); c.alto.geometry.dispose(); c.alto = null; c.lod = -1; } }
  // Perto: malha detalhada. Média distância: a do nível escolhido. Longe: poucas dezenas de triângulos. Fora do alcance: nada.
  escolherMalha(c, r) {
    c.g.visible = r < this.alcance; if (!c.g.visible) return false; const a = c.g.children[0];
    if (this.hp && c.tipo !== 'moto' && !c.alto && r < 40 && !this.feito) { this.feito = true; c.alto = carroAlto(c.tipo, c.cor).malha(matAlto); c.g.add(c.alto); if (c.dano > 2.2 && c.golpe) this.afundar(c.alto.geometry, ...c.golpe); }
    else if (c.alto && r > 75) { c.g.remove(c.alto); c.alto.geometry.dispose(); c.alto = null; }
    const nivel = c.alto && r < (c.lod === 0 ? 46 : 40) ? 0 : !this.nivel || r < (c.lod === 1 ? 76 : 68) || c.amassado ? 1 : 2; if (nivel === c.lod) return true; c.lod = nivel;
    a.visible = nivel === 1; if (c.alto) c.alto.visible = nivel === 0; if (c.longe) c.longe.visible = nivel === 2; c.sombra.visible = nivel < 2; this.acender(c); return true;
  }
  // Encaixa as lentes na malha que está à mostra; se ela está amassada, refaz o recorte.
  acender(c) {
    const k = c.lod, nv = k === 0 ? 'alto' : k === 1 ? this.nivel : 0, geo = (k === 0 ? c.alto : k === 1 ? c.g.children[0] : c.longe).geometry; soltarLampadas(c.L); const L = c.L = lampadas(c.tipo, nv, geo, c.golpe && k < 2 ? null : c.tipo + nv);
    c.freio[0].geometry = L.lant; c.farol.geometry = L.farol; c.luz.geometry = halo(L, c.tipo); c.setas.forEach((s, i) => { s[0].geometry = L.setas[i]; });
  }
  detalhe(n) {
    this.nivel = n; for (const c of this.v) { const a = c.g.children[0]; a.geometry.dispose(); c.g.remove(a); const m = modelo(c.tipo, c.cor, n); c.g.add(m); c.g.children.unshift(c.g.children.pop()); c.amassado = null; c.lod = -1; }
    for (const id in feitos) if (!id.endsWith('/0.3') && !id.endsWith('/' + [0, 0, 0.7, 0.85, 1][n])) { for (const g of Object.values(feitos[id])) g.dispose(); delete feitos[id]; }
    this.p.forEach((p, i) => this.vestir(p, i));
  }
  criarPedestre(i) {
    const p = { m: new THREE.Group(), vel: 1.15 + (i * 7 % 5) * 0.08, st: 'fora', x: 0, z: 0, u: 0, t: 0 }; p.anda = i >= 10; p.fase = p.id = i; this.vestir(p, i); this.p.push(p); this.cena.add(p.m); this.sortearFaixa(p);
  }
  // Cada pedestre é um boneco articulado. A menos de 15 m, malha fina; até 40 m, média; além disso, caixas.
  vestir(p, i) {
    const m = p.m, nv = this.nivel, V = i % 12; m.clear(); m.add(sombra(0.75, 0.75)); const no = (g, x, y, z, pai = m) => { const o = g ? new THREE.Mesh(g, matGente) : new THREE.Group(); o.position.set(x, y, z); pai.add(o); return o; };
    p.longeP = undefined; p.J = null; p.simples = no(caixas(V), 0, 0, 0); if (!nv) { p.corpo = []; p.simples = null; return; }
    const G = gente(V, 0.3), c = no(G.corpo, 0, 0, 0), cab = no(G.cabeca, 0, JT.PESC, 0.004), J = { cab, coxa: [], canela: [], braco: [], ante: [], partes: { corpo: c, cabeca: cab } };
    [-1, 1].forEach((s, k) => { const t = k ? 'D' : 'E'; J.coxa[k] = no(G['coxa' + t], s * 0.083, JT.QUADRIL, 0); J.canela[k] = no(G['canela' + t], 0, JT.JOELHO - JT.QUADRIL, 0, J.coxa[k]); J.braco[k] = no(G['braco' + t], s * JT.LADO(V), JT.OMBRO, 0.004); J.ante[k] = no(G['ante' + t], s * 0.012, JT.COTOVELO - JT.OMBRO, 0, J.braco[k]); for (const n of ['coxa', 'canela', 'braco', 'ante']) J.partes[n + t] = J[n][k]; }); p.fina = false;
    cab.scale.setScalar(1.06); p.J = J; p.corpo = [c, cab, ...J.coxa, ...J.braco]; const alt = [1, 0.95, 1.04, 0.97, 1.02, 0.94, 1.03, 0.98, 0.99, 0.96, 1.05, 0.93][V]; m.scale.setScalar(alt);
  }
  // No menu e na pausa, adianta as malhas finas, para não montá-las com o jogo andando.
  adiantar() { const q = [0, 0, 0.7, 0.85, 1][this.nivel]; if (q) for (let V = 0; V < 12; V++) if (!feitos[V + '/' + q]) { gente(V, q); return; } }
  // A malha fina é montada na primeira vez que alguém daquela variação chega perto, uma por quadro para não travar.
  refinar(p, i, r) {
    const f = this.nivel > 1 && r < (p.fina ? 17 : 15); if (f === p.fina) return; const V = i % 12, q = [0, 0, 0.7, 0.85, 1][this.nivel]; if (f && !feitos[V + '/' + q]) { if (this.montou) return; this.montou = true; }
    const G = gente(V, f ? q : 0.3); for (const n in G) p.J.partes[n].geometry = G[n]; p.fina = f;
  }
  // Passada: quadril e joelho em contratempo, braços opostos às pernas, e a cabeça procura os carros antes de atravessar.
  posar(p, tempo) {
    const J = p.J, corre = p.st === 'foge' || p.st === 'atravessa', anda = Math.min(1, p.ritmo / 0.5) || 0; p.mexe = (p.mexe ?? 0) + (anda - (p.mexe ?? 0)) * 0.15; const k = p.mexe, A = (corre ? 0.78 : 0.4) * k, f = p.fase, cai = p.tomba ? Math.min(1, p.tomba) : 0;
    [0, 1].forEach(q => { const s = q ? -1 : 1, on = Math.sin(f) * s, vai = Math.max(0, Math.cos(f) * s); J.coxa[q].rotation.x = cai ? misto(on * A, q ? -0.1 : 0.45, cai) : on * A + (corre ? 0.18 : 0.04) * k; J.canela[q].rotation.x = cai ? misto(0, q ? -0.2 : -0.8, cai) : -(0.05 + (vai * (corre ? 1.5 : 0.85) + Math.max(0, -on) * 0.14) * k); J.braco[q].rotation.set(cai ? misto(0, 0.9, cai) : -on * A * 0.95 + 0.03, 0, (q ? 1 : -1) * (0.07 + cai * 0.9)); J.ante[q].rotation.x = cai ? 0.5 : (corre ? 1.35 : 0.2 + Math.max(0, -on) * 0.25 * k) + 0.1; });
    const olha = p.st === 'quer' || p.st === 'espreita' || (p.st === 'espera' && p.t < 3) ? Math.sin(tempo * 1.5 + p.vel * 40) * 0.95 : p.st === 'cruza' ? Math.sin(tempo * 0.9 + p.vel * 40) * 0.5 : Math.sin(tempo * 0.35 + p.vel * 40) * 0.25; J.cab.rotation.set(cai ? -0.2 : Math.sin(f * 2) * 0.015 * k, olha * (1 - cai), 0);
  }
  sortearFaixa(p) {
    Object.assign(p, { y: 0, vy: 0, tomba: 0, naRua: false, vx: 0, vz: 0 }); if (p.anda) return this.sortearQuadra(p);
    const J = this.jog, fx = -Math.sin(J.ang), fz = -Math.cos(J.ang);
    for (let i = 0; i < 40; i++) {
      const n = NOS[Math.floor(Math.random() * 12)], k = Math.floor(Math.random() * 4); if (!n.viz[k] || saidasDe(n) < 3) continue; const r = hip(n.x - J.x, n.z - J.z);
      if (i < 34 && (r > 170 || r < 45 || (r < 90 && ((n.x - J.x) * fx + (n.z - J.z) * fz) / r > 0.6))) continue;
      if (this.p.filter(q => q !== p && q.n === n && q.k === k).length > 1) continue;
      Object.assign(p, { n, k, lado: Math.random() < 0.5 ? -1 : 1, st: 'espera', t: 2 + Math.random() * 9, u: 0, desl: (Math.random() - 0.5) * 1.6 }); this.posPed(p); return;
    }
  }
  // Quem passeia dá a volta no quarteirão pela calçada.
  sortearQuadra(p) {
    const J = this.jog, fx = -Math.sin(J.ang), fz = -Math.cos(J.ang);
    for (let t = 0; t < 40; t++) {
      const i = Math.floor(Math.random() * 2), j = Math.floor(Math.random() * 3), q = 6.35 + (Math.random() - 0.5) * 0.5; p.q = [LX[i] + q, LX[i + 1] - q, LZ[j] + q, LZ[j + 1] - q]; p.gira = Math.random() < 0.5 ? 1 : -1; p.u = Math.random() * this.voltaQ(p); this.posQuadra(p);
      const dx = p.x - J.x, dz = p.z - J.z, r = hip(dx, dz); if (t > 34 || (r > 25 && r < 150 && (r > 90 || (dx * fx + dz * fz) / r < 0.6))) break;
    } p.st = 'passeia'; p.t = 3 + Math.random() * 20;
  }
  voltaQ(p) { return 2 * (p.q[1] - p.q[0] + p.q[3] - p.q[2]); }
  posQuadra(p) { const [a, b, c, d] = p.q, W = b - a, H = d - c, T = this.voltaQ(p); let u = ((p.u % T) + T) % T; const l = u < W ? [a + u, c, 1, 0] : (u -= W) < H ? [b, c + u, 0, 1] : (u -= H) < W ? [b - u, d, -1, 0] : [a, d - (u - W), 0, -1]; p.x = l[0]; p.z = l[1]; p.dx = l[2] * p.gira; p.dz = l[3] * p.gira; }
  // Alguém vindo rápido demais para parar? Só reage a quem saiu da linha: você ou um carro desgovernado.
  perigo(p) {
    for (const o of [this.jog, ...this.v.filter(c => c.livre && !c.volta)]) {
      const vx = o.vx ?? o.b?.vx ?? 0, vz = o.vz ?? o.b?.vz ?? 0, v = hip(vx, vz); if (v < 2.5) continue; const dx = p.x - o.x, dz = p.z - o.z, f = (dx * vx + dz * vz) / v, l = (dx * -vz + dz * vx) / v; if (f < 0 || Math.abs(l) > 1.7) continue;
      const falta = f - 2; if (falta > v * 1.05) continue; const fr = Math.max(0.1, -(o.a || 0)); if (v * v / (2 * fr) < falta - 0.3) continue; return { l: l || 0.1, vx: vx / v, vz: vz / v };
    } return null;
  }
  // Encontrão: o pedestre é jogado, rola, levanta e volta para a calçada.
  derrubar(p, vx, vz) { const v = hip(vx, vz); p.st = 'caido'; p.t = 0; p.vx = vx * 0.95; p.vz = vz * 0.95; p.vy = Math.min(3, 0.6 + v * 0.17); p.y = 0.02; p.dx = -vx / (v || 1); p.dz = -vz / (v || 1); p.naRua = true; }
  abrigo(p) { // ponto de calçada mais perto
    let m = 1e9, r = [p.x, p.z]; const teste = (x, z) => { const d = hip(x - p.x, z - p.z); if (d < m) { m = d; r = [x, z]; } };
    for (const l of LX) if (Math.abs(p.x - l) < 6.3) for (const s of [-1, 1]) teste(l + s * 6.2, p.z); for (const l of LZ) if (Math.abs(p.z - l) < 6.3) for (const s of [-1, 1]) teste(p.x, l + s * 6.2); return m > 1e8 ? [p.x, p.z] : r;
  }
  posPed(p) { const a = DIR[p.k], e = dirDe(a), w = p.lado * (5.4 - p.u), f = FAIXA + p.desl; p.x = p.n.x + a[0] * f + e[0] * w; p.z = p.n.z + a[1] * f + e[1] * w; p.dx = -e[0] * p.lado; p.dz = -e[1] * p.lado; }
  andar(p, dt) {
    p.t -= dt; const x0 = p.x, z0 = p.z; this.mover(p, dt); const d = hip(p.x - x0, p.z - z0); p.ritmo = d / dt; p.fase += d < 1 ? d * 4.6 : 0;
    p.naRua = ['cruza', 'caido', 'levanta', 'foge', 'volta', 'atravessa'].includes(p.st) && (LX.some(l => Math.abs(p.x - l) < 4.7) || LZ.some(l => Math.abs(p.z - l) < 4.7));
    // atropelado por um carro desgovernado
    if (p.st !== 'caido' && p.st !== 'levanta') for (const c of this.v) if (c.livre && Math.abs(c.x - p.x) < 3 && Math.abs(c.z - p.z) < 3 && hip(c.b.vx, c.b.vz) > 1.2 && this.encosta(c.b, p)) { this.derrubar(p, ...velNo(c.b, p.x, p.z)); break; }
  }
  encosta(b, p, folga = 0.24) { const s = Math.sin(b.ang), c = Math.cos(b.ang), dx = p.x - b.x, dz = p.z - b.z; return Math.abs(-s * dx - c * dz) < b.hl + folga && Math.abs(c * dx - s * dz) < b.hw + folga; }
  mover(p, dt) {
    if (p.st === 'caido') {
      p.vy -= 9.8 * dt; p.y += p.vy * dt; const v = hip(p.vx, p.vz); if (p.y <= 0) { p.y = 0; if (p.vy < -1.4) p.vy *= -0.25; else p.vy = 0; const k = Math.max(0, 1 - 6.5 * dt / (v || 1)); p.vx *= k; p.vz *= k; }
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; if (this.solidos.some(s => nx > s[0] - 0.2 && nx < s[1] + 0.2 && nz > s[2] - 0.2 && nz < s[3] + 0.2)) { p.vx *= -0.2; p.vz *= -0.2; } else { p.x = nx; p.z = nz; }
      p.tomba = Math.min(1.5, p.tomba + dt * (3 + v * 0.5)); if (v < 0.1 && p.y === 0) { if ((p.chao = (p.chao || 0) + dt) > 2.6) { p.st = 'levanta'; p.chao = 0; } } else p.chao = 0; return;
    }
    if (p.st === 'levanta') { if ((p.tomba -= dt * 1.3) <= 0) { p.tomba = 0; p.st = 'volta'; p.alvo = this.abrigo(p); } return; }
    if (p.st === 'foge') { p.x += p.vx * dt; p.z += p.vz * dt; if ((p.dur -= dt) < 0) { p.st = 'volta'; p.alvo = this.abrigo(p); } return; }
    if (p.st === 'volta') { const dx = p.alvo[0] - p.x, dz = p.alvo[1] - p.z, r = hip(dx, dz); if (r < 0.15) { if (p.anda) { p.st = 'parado'; p.t = 4; } else { p.st = 'espera'; p.t = 9; p.casa = true; } return; } const v = Math.min(p.vel * 1.35 * dt, r); p.dx = dx / r; p.dz = dz / r; p.x += p.dx * v; p.z += p.dz * v; return; }
    if (p.st === 'parado') { if (p.t < 0 && hip(p.x - this.jog.x, p.z - this.jog.z) > 60) this.sortearFaixa(p); return; }
    if (p.st === 'espreita') return;
    if (p.st === 'atravessa') { p.x += p.dx * p.corre * dt; p.z += p.dz * p.corre * dt; if ((p.anda2 -= p.corre * dt) < 0) { p.st = 'volta'; p.alvo = this.abrigo(p); } return; }
    // Susto: leva um instante para reagir e então corre para o lado livre
    const q = this.perigo(p); if (q) { p.susto = (p.susto ?? (Math.random() < 0.15 ? 9 : 0.15 + Math.random() * 0.4)) - dt; if (p.susto < 0) { const s = Math.sign(q.l); p.st = 'foge'; p.dur = 0.5 + (1.9 - Math.abs(q.l)) / 4; p.vx = -q.vz * s * 4.1; p.vz = q.vx * s * 4.1; p.dx = -q.vz * s; p.dz = q.vx * s; p.susto = undefined; return; } } else p.susto = undefined;
    if (p.st === 'passeia') {
      if (hip(p.x - this.jog.x, p.z - this.jog.z) > 185) return this.sortearFaixa(p); if (p.pausa > 0) { p.pausa -= dt; return; } if (p.t < 0) { p.t = 12 + Math.random() * 25; p.pausa = 1 + Math.random() * 4; }
      const X = p.x + p.dx * 1.1, Z = p.z + p.dz * 1.1; if (this.todos().some(o => Math.abs(o.x - X) < 3 && Math.abs(o.z - Z) < 3 && this.encosta({ x: o.x, z: o.z, ang: o.ang, hl: o.meia + 0.3, hw: 1 }, { x: X, z: Z }))) return; p.u += p.vel * p.gira * dt; this.posQuadra(p); return;
    }
    if (p.casa) { const x = p.x, z = p.z; this.posPed(p); const dx = p.x - x, dz = p.z - z, r = hip(dx, dz); if (r > 0.1) { const v = Math.min(r, p.vel * dt); p.x = x + dx / r * v; p.z = z + dz / r * v; p.dx = dx / r; p.dz = dz / r; if (r > 3.5) p.lado = p.lado; return; } p.casa = false; }
    if (p.st === 'espera' && p.t < 0) { if (hip(p.n.x - this.jog.x, p.n.z - this.jog.z) > 185) return this.sortearFaixa(p); p.st = 'quer'; p.quer = 0; }
    if (p.st === 'quer') {
      p.quer += dt; const a = DIR[p.k]; let ok = true;
      if (p.n.luz) { const [s, q] = sinal(p.n, p.k % 2, this.t); ok = s === 'vermelho' && q > 0.6 && q < 5; }
      if (ok) for (const o of this.todos()) {
        if (o.jogador ? Math.abs(o.v) > 1 && Math.max(Math.abs(o.x - p.n.x), Math.abs(o.z - p.n.z)) < 11 : o.prox === p.k && ((o.modo === 'cruz' && o.n === p.n) || (o.modo === 'via' && o.dentro && o.n.viz[o.k] === p.n))) { ok = false; break; }
        const rx = p.n.x + a[0] * FAIXA - o.x, rz = p.n.z + a[1] * FAIXA - o.z, ox = -Math.sin(o.ang), oz = -Math.cos(o.ang), v = Math.abs(o.v), al = (rx * ox + rz * oz) * (o.v < 0 ? -1 : 1), lat = Math.abs(rx * oz - rz * ox);
        if ((hip(rx, rz) < 5.5 && Math.abs(rx * a[0] + rz * a[1]) < (v < 0.5 ? 2.7 : 4.5)) || (lat < 5 && al > 0 && v > 1 && al < 5 + v * 2.9)) { ok = false; break; }
      }
      if (ok) { p.st = 'cruza'; p.u = 0; }
    } else if (p.st === 'cruza') { p.u += p.vel * dt; if (p.u > 10.8) { p.lado *= -1; p.u = 0; p.st = 'espera'; p.t = 6 + Math.random() * 14; } }
    this.posPed(p);
  }

  desenhar(tempo) {
    const pisca = tempo * 1.4 % 1 < 0.5, dt = Math.min(0.05, Math.max(0, tempo - (this.td ?? tempo))); matLant.color.setHex(0xff2a1c).multiplyScalar(this.noite ? 0.75 : 0.22); this.td = tempo; this.feito = this.montou = false; const mola = (x, v, alvo, k, c) => { v += ((alvo - x) * k - v * c) * dt; return [x + v * dt, v]; };
    for (const c of this.v) {
      const rj = hip(c.x - this.jog.x, c.z - this.jog.z); if (!this.escolherMalha(c, rj)) { c.angA = undefined; continue; }
      const fx = -Math.sin(c.ang), fz = -Math.cos(c.ang), r = (this.altura(c.x + fx * 1.2, c.z + fz * 1.2) - this.altura(c.x - fx * 1.2, c.z - fz * 1.2)) / 2.4, y = this.altura(c.x, c.z) + (c.livre && !LX.some(l => Math.abs(c.x - l) < 4.5) && !LZ.some(l => Math.abs(c.z - l) < 4.5) ? 0.15 : 0);
      // suspensão: mergulha ao frear, inclina na curva e balança depois da batida
      const giro = c.angA === undefined || dt === 0 ? 0 : Math.atan2(Math.sin(c.ang - c.angA), Math.cos(c.ang - c.angA)) / dt; c.angA = c.ang; const lat = clamp(-giro * c.v, -7, 7), moto = c.tipo === 'moto';
      [c.arf, c.varf] = mola(c.arf || 0, c.varf || 0, clamp((c.a || 0) * 0.0065, -0.055, 0.04), 95, 9); [c.rol, c.vrol] = mola(c.rol || 0, c.vrol || 0, c.tomba ? c.tomba : moto ? -lat * 0.09 : lat * 0.008, c.tomba ? 30 : 80, 9);
      c.g.position.set(c.x, y + (c.tomba ? 0.12 : 0), c.z); c.g.rotation.set(Math.atan(r) + c.arf, c.ang, c.rol, 'YXZ'); const f = c.a < -0.5 || Math.abs(c.v) < 0.1; for (const l of c.freio) { l.material = f ? matFreio : matLant; l.visible = rj < 60 || (f && rj < 130); }
      c.luz.visible = c.farol.visible = this.noite && rj < 160;
      const alerta = c.livre || c.perigo?.alerta, ps = pisca && rj < 110; c.setas[0].forEach(q => { q.visible = ps && (alerta || c.sinaliza === -1); }); c.setas[1].forEach(q => { q.visible = ps && (alerta || c.sinaliza === 1); });
    }
    for (const p of this.p) {
      const rp = hip(p.x - this.jog.x, p.z - this.jog.z); p.m.visible = rp < Math.min(130, this.alcance); if (!p.m.visible) continue; if (p.simples) { const s = rp > (p.longeP ? 38 : 42); if (s !== p.longeP) { p.longeP = s; p.simples.visible = s; for (const o of p.corpo) o.visible = !s; } }
      const corre = p.st === 'foge' || p.st === 'atravessa', rua = LX.some(l => Math.abs(p.x - l) < 4.5) || LZ.some(l => Math.abs(p.z - l) < 4.5), s = p.ritmo > 0.1 ? Math.sin(p.fase) * (corre ? 0.95 : 0.5) : 0;
      p.m.position.set(p.x, this.altura(p.x, p.z) + (rua ? 0 : 0.15) + p.y + (p.tomba ? Math.sin(p.tomba) * 0.12 : Math.abs(s) * 0.03), p.z); const g = Math.atan2(-p.dx, -p.dz), a = p.m.rotation.y; p.m.rotation.set(p.tomba || (corre ? -0.18 : 0), a + Math.atan2(Math.sin(g - a), Math.cos(g - a)) * (p.tomba ? 1 : 0.2), 0, 'YXZ'); if (p.J && !p.longeP) { this.refinar(p, p.id, rp); this.posar(p, tempo); }
    }
  }
}
const saidasDe = n => n.viz.filter(Boolean).length;
// Não fecha o cruzamento: espera se a saída está ocupada por alguém parado.
function saturada(T, c, m) { const f = DIR[c.prox], g = dirDe(f), x = m.x + f[0] * (ENT + 2) + g[0] * PISTA, z = m.z + f[1] * (ENT + 2) + g[1] * PISTA; return T.todos().some(o => o !== c && Math.abs(o.v) < 1.5 && hip(o.x - x, o.z - z) < 3.4); }
