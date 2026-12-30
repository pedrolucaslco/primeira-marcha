// Bairro em grade: ruas, calçadas, casas, ladeira ao norte e pátio de treino.
import * as THREE from 'three';
import { Geo, texturizar } from './geo.js';
import { materialMundo } from './superficie.js';
import { comRuido, criarCeu, relogio, fbm3, ruido3 } from './ruido.js';

import { LX, LZ, RETA, meiaReta, naReta } from './rede.js';
export { LX, LZ };
export const MEIA = 4.5;
const X0 = LX[0], X1 = LX[2], Z0 = LZ[0], Z1 = LZ[3], CAL = 2.5;
export const PATIO = { x0: 7, x1: 113, z0: 7, z1: 113, porta: [55, 65] };
export const INICIO = { x: 92, z: 60, ang: Math.PI / 2 };

// Ladeira: sobe 13 m entre z = -150 e z = -300 (cerca de 13% no meio).
export function altura(x, z) {
  const t = Math.min(1, Math.max(0, (-150 - z) / 150));
  return 13 * t * t * (3 - 2 * t);
}
const noPatio = (x, z) => x > PATIO.x0 && x < PATIO.x1 && z > PATIO.z0 && z < PATIO.z1;
const naPorta = (x, z) => x >= MEIA - 0.2 && x <= PATIO.x0 + 0.2 && z > PATIO.porta[0] && z < PATIO.porta[1];
export function piso(x, z) {
  if (noPatio(x, z) || naPorta(x, z)) return 'patio';
  if (z > Z0 - MEIA && z < Z1 + MEIA && LX.some(l => Math.abs(x - l) < MEIA)) return 'rua';
  if (x > X0 - MEIA && x < X1 + MEIA && LZ.some(l => Math.abs(z - l) < MEIA)) return 'rua';
  if (naReta(x, z)) return 'rua';
  return 'calcada';
}

let semente = 7;
const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const um = a => a[Math.floor(rnd() * a.length)];
const COR = { asfalto: 0x565b61, patio: 0x6b7076, calcada: 0xc4beb2, grama: 0x7fa65a, meio: 0xddd8cc, branco: 0xf4f4ef, amarelo: 0xf5c02c };
const PAREDES = [0xf3e3c3, 0xe9b89a, 0xbfd8d2, 0xf6f1e7, 0xf0cf73, 0xd98e73, 0xa9c4dc, 0xe7d3dd];

const TELHAS = [0xb5573a, 0xa34c34, 0xc06a45], FOLHAS = [0x4f8a3f, 0x5f9a48, 0x3f7a42, 0x74a34e], MORROS = [0x86a894, 0x93b2a2, 0x7c9f8d];
texturizar(1, COR.asfalto, COR.patio); texturizar(2, COR.calcada, COR.meio); texturizar(3, COR.grama, 0x8bae66); texturizar(4, ...TELHAS); texturizar(5, ...PAREDES, 0xb7b2a8, 0xd9d4c9); texturizar(6, ...FOLHAS); texturizar(10, ...MORROS); texturizar(18, 0x4d6473); texturizar(19, 0xf1eee0); texturizar(11, 0x7b5a3e, 0xa9a59b);
export const NIVEIS = ['Low poly', 'Baixo', 'Médio', 'Alto', 'High poly'];

// Constrói o cenário fixo num dado nível de detalhe (0 a 4). O traçado e as colisões são iguais em todos.
function construir(nivel, mat) {
  semente = 7; const postes = [], cena = new THREE.Group(), pedacos = new Map(), solidos = [], pertos = new Map(), longes = new Map();
  let sd = 99; const rd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // sorteio só dos enfeites
  const chave = (x, z) => Math.floor((x + 200) / 50) + ',' + Math.floor((z + 420) / 50), de = M => (x, z) => { const k = chave(x, z); if (!M.has(k)) M.set(k, new Geo()); return M.get(k); }, Gp = de(pertos), Gl = de(longes);
  const G = (x, z) => { const k = Math.floor((x + 200) / 100) + ',' + Math.floor((z + 420) / 100); if (!pedacos.has(k)) pedacos.set(k, new Geo()); return pedacos.get(k); };
  // Retângulo no chão, dividido em faixas para acompanhar a ladeira e o recorte por área.
  const faixa = (x0, x1, z0, z1, y, hex) => {
    const cx = []; for (let x = x0; x < x1 - 0.01; x = Math.min(x1, x + 100)) cx.push(x); cx.push(x1);
    for (let z = z0; z < z1 - 0.001;) {
      const passo = z < -149 && z > -302 ? 6 : 50, e = Math.min(z1, z + passo), a = altura(0, z) + y, b = altura(0, e) + y;
      for (let i = 0; i < cx.length - 1; i++) G((cx[i] + cx[i + 1]) / 2, (z + e) / 2).quad([cx[i], b, e], [cx[i + 1], b, e], [cx[i + 1], a, z], [cx[i], a, z], hex);
      z = e;
    }
  };
  const guiaX = (x, z0, z1, dir) => { // meio-fio ao longo de z
    for (let z = z0; z < z1 - 0.001;) {
      const e = Math.min(z1, z + (z < -149 && z > -302 ? 6 : 50)), a = altura(0, z), b = altura(0, e), g = G(x, (z + e) / 2);
      if (dir > 0) g.quad([x, b, e], [x, a, z], [x, a + 0.15, z], [x, b + 0.15, e], COR.meio);
      else g.quad([x, a, z], [x, b, e], [x, b + 0.15, e], [x, a + 0.15, z], COR.meio);
      z = e;
    }
  };
  const guiaZ = (z, x0, x1, dir) => { const y = altura(0, z), g = G((x0 + x1) / 2, z), p = [[x0, y, z], [x1, y, z], [x1, y + 0.15, z], [x0, y + 0.15, z]]; g.quad(...(dir > 0 ? p : [p[1], p[0], p[3], p[2]]), COR.meio); };

  // Chão distante
  const longe = new Geo(), morros = new Geo();
  for (let z = -900; z < 1900;) { const e = z < -149 && z > -303 ? z + 6 : z === -900 ? -300 - 0 : z < -150 ? Math.min(-150, z + 6) : 1900; longe.quad([-900, altura(0, e) - 0.4, e], [900, altura(0, e) - 0.4, e], [900, altura(0, z) - 0.4, z], [-900, altura(0, z) - 0.4, z], 0x8bae66); z = e; }
  const cone = new THREE.ConeGeometry(1, 1, [6, 9, 18, 34, 52][nivel], [1, 2, 6, 12, 18][nivel]);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 560 + rnd() * 160; let mx = Math.cos(a) * r; const mz = -100 + Math.sin(a) * r; if (mz > 100 && Math.abs(mx) < 380) mx = (mx < 0 ? -1 : 1) * (380 + r * 0.1); morros.solido(cone, mx, 20, mz, 110 + rnd() * 90, 60 + rnd() * 70, 110 + rnd() * 90, um(MORROS), nivel > 1, nivel ? (x, y, z) => y < -0.45 ? 1 : 1 + 0.42 * fbm3(x * 2.3 + i * 9, y * 2.3, z * 2.3, 2 + nivel) : null); }
  for (let i = 0; i < 18; i++) { const f = i > 13, lado = i % 2 ? 1 : -1, d = f ? 0.4 : 1; morros.solido(cone, f ? (i - 15.5) * 190 : lado * (360 + rd() * 130), 20, f ? 1700 + rd() * 80 : 480 + i * 80 + rd() * 40, 110 + rd() * 80, 55 + rd() * 65, 110 + rd() * 80, MORROS[i % 3], nivel > 1, nivel ? (x, y, z) => y < -0.45 ? 1 : 1 + d * 0.42 * fbm3(x * 2.3 + i * 5, y * 2.3, z * 2.3, 2 + nivel) : null); }
  const fundo = [longe.malha(mat), morros.malha(mat)]; cena.add(...fundo);

  // Asfalto
  for (const x of LX) faixa(x - MEIA, x + MEIA, Z0 - MEIA, Z1 + MEIA, 0, COR.asfalto);
  for (const z of LZ) { faixa(X0 + MEIA, -MEIA, z - MEIA, z + MEIA, 0, COR.asfalto); faixa(MEIA, X1 - MEIA, z - MEIA, z + MEIA, 0, COR.asfalto); }

  // Sinalização horizontal: amarelo separa sentidos opostos, branco marca bordas, retenção e faixas.
  const Y = 0.025;
  const trechosZ = LZ.slice(0, -1).map((z, i) => [z, LZ[i + 1]]), trechosX = LX.slice(0, -1).map((x, i) => [x, LX[i + 1]]);
  for (const x of LX) for (const [a, b] of trechosZ) {
    for (let z = a + 12; z < b - 12; z += 7) faixa(x - 0.07, x + 0.07, z, z + 3, Y, COR.amarelo);
    for (const s of [-1, 1]) faixa(x + s * 4.1 - 0.05, x + s * 4.1 + 0.05, a + 9, b - 9, Y, COR.branco);
    for (let k = -3.8; k < 3.9; k += 0.9) { faixa(x + k, x + k + 0.45, a + 5.2, a + 8, Y, COR.branco); faixa(x + k, x + k + 0.45, b - 8, b - 5.2, Y, COR.branco); }
    faixa(x + 0.1, x + 4.1, a + 9, a + 9.4, Y, COR.branco); faixa(x - 4.1, x - 0.1, b - 9.4, b - 9, Y, COR.branco);
  }
  // Quem segue para o norte (−z) usa o lado +x, então retém no fim norte do trecho (perto de a).
  for (const z of LZ) for (const [a, b] of trechosX) {
    for (let x = a + 12; x < b - 12; x += 7) faixa(x, x + 3, z - 0.07, z + 0.07, Y, COR.amarelo);
    for (const s of [-1, 1]) faixa(a + 9, b - 9, z + s * 4.1 - 0.05, z + s * 4.1 + 0.05, Y, COR.branco);
    for (let k = -3.8; k < 3.9; k += 0.9) { faixa(a + 5.2, a + 8, z + k, z + k + 0.45, Y, COR.branco); faixa(b - 8, b - 5.2, z + k, z + k + 0.45, Y, COR.branco); }
    faixa(a + 9, a + 9.4, z - 4.1, z - 0.1, Y, COR.branco); faixa(b - 9.4, b - 9, z + 0.1, z + 4.1, Y, COR.branco);
  }

  // Quarteirões
  const quadras = [];
  for (const [xa, xb] of trechosX) for (const [za, zb] of trechosZ) {
    const x0 = xa + MEIA, x1 = xb - MEIA, z0 = za + MEIA, z1 = zb - MEIA;
    const treino = xa === 0 && za === 0;
    if (treino) {
      const [p0, p1] = PATIO.porta;
      faixa(x0, x1, z0, z0 + CAL, 0.15, COR.calcada); faixa(x0, x1, z1 - CAL, z1, 0.15, COR.calcada);
      faixa(x1 - CAL, x1, z0 + CAL, z1 - CAL, 0.15, COR.calcada);
      faixa(x0, x0 + CAL, z0 + CAL, p0, 0.15, COR.calcada); faixa(x0, x0 + CAL, p1, z1 - CAL, 0.15, COR.calcada);
      faixa(x0, x0 + CAL, p0, p1, 0, COR.patio); faixa(x0 + CAL, x1 - CAL, z0 + CAL, z1 - CAL, 0, COR.patio);
      guiaX(x0, z0, p0, -1); guiaX(x0, p1, z1, -1); guiaX(x0 + CAL, z0 + CAL, p0, 1); guiaX(x0 + CAL, p1, z1 - CAL, 1);
      guiaX(x1 - CAL, z0 + CAL, z1 - CAL, -1); guiaZ(z0 + CAL, x0 + CAL, x1 - CAL, 1); guiaZ(z1 - CAL, x0 + CAL, x1 - CAL, -1);
    } else {
      guiaX(x0, z0, z1, -1);
      faixa(x0, x1, z0, z0 + CAL, 0.15, COR.calcada); faixa(x0, x1, z1 - CAL, z1, 0.15, COR.calcada);
      faixa(x0, x0 + CAL, z0 + CAL, z1 - CAL, 0.15, COR.calcada); faixa(x1 - CAL, x1, z0 + CAL, z1 - CAL, 0.15, COR.calcada);
      faixa(x0 + CAL, x1 - CAL, z0 + CAL, z1 - CAL, 0.15, COR.grama);
      quadras.push([x0, x1, z0, z1]);
    }
    guiaX(x1, z0, z1, 1); guiaZ(z0, x0, x1, -1); guiaZ(z1, x0, x1, 1);
  }
  // Entorno do bairro
  const E0 = X0 - MEIA, E1 = X1 + MEIA, F0 = Z0 - MEIA, F1 = Z1 + MEIA;
  faixa(E0 - CAL, E0, F0, F1, 0.15, COR.calcada); faixa(E1, E1 + CAL, F0, F1, 0.15, COR.calcada);
  faixa(E0 - CAL, E1 + CAL, F0 - CAL, F0, 0.15, COR.calcada); faixa(E0 - CAL, -MEIA, F1, F1 + CAL, 0.15, COR.calcada); faixa(MEIA, E1 + CAL, F1, F1 + CAL, 0.15, COR.calcada);
  faixa(E0 - 70, E0 - CAL, F0 - 70, F1 + 70, 0.14, COR.grama); faixa(E1 + CAL, E1 + 70, F0 - 70, F1 + 70, 0.14, COR.grama);
  faixa(E0 - CAL, E1 + CAL, F0 - 70, F0 - CAL, 0.14, COR.grama); faixa(E0 - CAL, -8.5, F1 + CAL, F1 + 70, 0.14, COR.grama); faixa(8.5, E1 + CAL, F1 + CAL, F1 + 70, 0.14, COR.grama);
  reta();
  guiaX(E0, F0, F1, 1); guiaX(E1, F0, F1, -1); guiaZ(F0, E0, E1, 1); guiaZ(F1, E0, -MEIA, -1); guiaZ(F1, MEIA, E1, -1);

  // Reta de treino: pista larga, acostamento de grama, linhas e retorno.
  function reta() {
    const fim = RETA.z1, V = RETA.volta, tira = (x0, x1, z0, z1, y, hex) => { for (let z = z0; z < z1 - 0.01; z += 50) faixa(x0, x1, z, Math.min(z1, z + 50), y, hex); };
    for (let z = F1; z < 195; z += 5) { const a = meiaReta(z), b = meiaReta(z + 5), e = z + 5, g = G(0, z); g.quad([-b, 0, e], [b, 0, e], [a, 0, z], [-a, 0, z], COR.asfalto); for (const s of [-1, 1]) { const q = [[s * a, 0, z], [s * b, 0, e], [s * 8.6, 0.13, e], [s * 8.6, 0.13, z]]; if (z >= F1 + CAL - 0.1) g.quad(...(s < 0 ? [q[1], q[0], q[3], q[2]] : q), COR.grama); g.quad([s * a - 0.42 * s - 0.06, Y, z], [s * b - 0.42 * s - 0.06, Y, e], [s * b - 0.42 * s + 0.06, Y, e], [s * a - 0.42 * s + 0.06, Y, z], COR.branco); } }
    for (const s of [-1, 1]) guiaX(s * MEIA, F1, F1 + CAL, -s);
    tira(-7.5, 7.5, 194.5, fim, 0, COR.asfalto); for (const s of [-1, 1]) { const a = s < 0 ? -90 : 7.5, b = s < 0 ? -7.5 : 90; tira(a, b, 194.5, fim, -0.02, COR.grama); tira(s < 0 ? -90 : 22, s < 0 ? -22 : 90, fim, fim + 60, -0.02, COR.grama); }
    faixa(-22, 22, V.z + 20.6, fim + 60, -0.02, COR.grama);
    // retorno
    const g = G(0, V.z), N = 40; for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, P = (t, r, y) => [Math.cos(t) * r, y, V.z + Math.sin(t) * r]; g.quad(P(a, V.r, 0.004), P(a, V.ilha, 0.004), P(b, V.ilha, 0.004), P(b, V.r, 0.004), COR.asfalto); g.tri([0, 0.16, V.z], P(b, V.ilha, 0.16), P(a, V.ilha, 0.16), COR.grama); g.quad(P(a, V.ilha, 0), P(a, V.ilha, 0.16), P(b, V.ilha, 0.16), P(b, V.ilha, 0), COR.meio); g.quad(P(a, V.r + 9, -0.02), P(a, V.r, -0.01), P(b, V.r, -0.01), P(b, V.r + 9, -0.02), COR.grama); if (Math.abs(Math.cos(a)) > 0.1 && !(Math.sin(a) < -0.6)) g.quad(P(a, V.r - 0.35, Y), P(a, V.r - 0.48, Y), P(b, V.r - 0.48, Y), P(b, V.r - 0.35, Y), COR.branco); }
    // amarela dupla no eixo, tracejada entre as faixas, bordas e marcas a cada 100 m
    for (const s of [-1, 1]) { tira(s * 0.14 - 0.06, s * 0.14 + 0.06, 134, fim - 6, Y, COR.amarelo); tira(s * 7.1 - 0.07, s * 7.1 + 0.07, 195, fim - 2, Y, COR.branco); for (let z = 200; z < fim - 15; z += 12) faixa(s * 3.75 - 0.06, s * 3.75 + 0.06, z, z + 4, Y, COR.branco); for (let z = 300; z < fim; z += 100) faixa(s < 0 ? -7.4 : 6.6, s < 0 ? -6.6 : 7.4, z, z + 0.5, Y, COR.amarelo); }
    faixa(0.1, 4.1, F1 + 4.7, F1 + 5.1, Y, COR.branco);
  }
  // Casas. (nx,nz) aponta da casa para a rua.
  const cil = new THREE.CylinderGeometry(1, 1, 1, [5, 8, 12, 16, 24][nivel]);
  // Esquadrias, calhas, telhas em relevo, caixa d'água e ar-condicionado conforme o nível.
  const enfeitar = (x, y, z, w, d, h, larg, andares, nx, nz, cor) => {
    const g = Gp(x, z), fx = x + nx * (w / 2 + 0.08), fz = z + nz * (d / 2 + 0.08), tx = nz ? 1 : 0, tz = nx ? 1 : 0, B = 0xf7f4ec, face = (o, yy, l, a, c, e = 0.1, s = 0) => g.box(fx + tx * o + nx * s, y + yy, fz + tz * o + nz * s, tx ? l : e, a, tz ? l : e, c);
    for (let k = 0; k < andares; k++) for (const o of k ? [-0.27, 0.27] : [-0.27]) {
      const c = o * larg, b = k * 3.1 + 1.1; face(c, b - 0.12, 2, 0.1, B, 0.26); face(c, b + 1.2, 1.86, 0.09, B, 0.14); for (const s of [-1, 1]) face(c + s * 0.89, b, 0.09, 1.2, B, 0.14);
      if (nivel > 1) { face(c, b, 0.05, 1.2, B); face(c, b + 0.58, 1.7, 0.04, B); }
      if (nivel > 2) { for (const s of [-1, 1]) { face(c + s * 1.17, b - 0.02, 0.42, 1.26, 0x6b8f7a, 0.07); for (let i = 0; i < (nivel > 3 ? 11 : 6); i++) face(c + s * 1.17, b + 0.06 + i * (nivel > 3 ? 0.108 : 0.2), 0.36, 0.035, 0x86a892, 0.07, 0.035); } if (rd() < 0.4 && k) { face(c, b - 0.75, 0.8, 0.5, 0xe4e6e4, 0.34, 0.1); face(c + 0.12, b - 0.7, 0.4, 0.4, 0x7d868c, 0.03, 0.29); } }
    }
    if (nivel > 1 && andares < 3) {
      const W = w + 0.8, D = d + 0.8, t = y + h; for (const s of [-1, 1]) { g.box(x, t - 0.1, z + s * D / 2, W, 0.13, 0.1, 0xe6e0d2); g.viga([x - W / 2, t, z + s * D / 2], [x - W / 2, t + 1.72, z], 0.09, 0.15, 0xe6e0d2); g.viga([x + W / 2, t, z + s * D / 2], [x + W / 2, t + 1.72, z], 0.09, 0.15, 0xe6e0d2); }
      g.viga([x - W / 2, t + 1.74, z], [x + W / 2, t + 1.74, z], 0.26, 0.12, 0x9a4a32);
      if (nivel > 2) { const e = nivel > 3 ? 0.3 : 0.55; for (let u = -W / 2 + e / 2; u < W / 2; u += e) for (const s of [-1, 1]) g.viga([x + u, t + 0.03, z + s * D / 2], [x + u, t + 1.73, z], e * 0.4, 0.07, TELHAS[Math.floor(rd() * 3)]); }
    }
    if (andares === 3 && nivel > 1) { g.solido(cil, x + w * 0.3, y + h + 0.55, z + d * 0.28, 0.75, 1.1, 0.75, 0x3d78b5, true); g.solido(cil, x + w * 0.3, y + h + 1.16, z + d * 0.28, 0.8, 0.14, 0.8, 0x2f659c, true); for (const s of [-1, 1]) { g.box(x, y + h, z + s * (d / 2 - 0.08), w, 0.5, 0.14, cor); g.box(x + s * (w / 2 - 0.08), y + h, z, 0.14, 0.5, d, cor); } }
    if (nivel > 2) { g.box(x - tx * larg * 0.46 + nx * (w / 2 + 0.2), y + 0.9, z - tz * larg * 0.46 + nz * (d / 2 + 0.2), 0.3, 0.42, 0.3, 0x9aa3a8); g.viga([x + w * 0.2, y + h + 0.4, z], [x + w * 0.2, y + h + 3, z], 0.04, 0.04, 0x777d82); for (let i = 0; i < 4; i++) g.viga([x + w * 0.2 - 0.5 + i * 0.08, y + h + 2.3 + i * 0.18, z], [x + w * 0.2 + 0.5 - i * 0.08, y + h + 2.3 + i * 0.18, z], 0.025, 0.025, 0x777d82); }
  };
  const casa = (x, z, nx, nz) => {
    const y = altura(x, z), larg = 8 + rnd() * 3.5, prof = 8 + rnd() * 2, r = rnd(), andares = r < 0.62 ? 1 : r < 0.9 ? 2 : 3;
    const h = andares * 3.1, w = nx ? prof : larg, d = nx ? larg : prof, g = G(x, z), p = um(PAREDES), escuro = 0x4d6473;
    const base = altura(x, Math.min(195, z + d / 2)) - 0.3;
    g.box(x, Math.min(base, y), z, w, h + y - Math.min(base, y), d, p, 0xb7b2a8);
    if (nivel) enfeitar(x, y, z, w, d, h, larg, andares, nx, nz, p);
    if (andares < 3) g.telhado(x, y + h, z, w + 0.8, 1.7, d + 0.8, um(TELHAS), p);
    else g.box(x, y + h, z, w * 0.4, 1.6, d * 0.4, 0xd9d4c9);
    const fx = x + nx * (w / 2), fz = z + nz * (d / 2), tx = nz ? 1 : 0, tz = nx ? 1 : 0;
    const face = (o, yy, l, a, c) => g.box(fx + tx * o, y + yy, fz + tz * o, tx ? l : 0.12, a, tz ? l : 0.12, c);
    for (let k = 0; k < andares; k++) { face(-larg * 0.27, k * 3.1 + 1.1, 1.7, 1.2, escuro); if (k) face(larg * 0.27, k * 3.1 + 1.1, 1.7, 1.2, escuro); }
    if (andares === 3 || rnd() < 0.18) { face(larg * 0.2, 0.15, 3.4, 2.4, 0x8d9aa3); face(0, 2.7, larg * 0.9, 0.7, um([0x1f6f9e, 0xc23b2e, 0xe0a21b, 0x3f7d55])); }
    else face(larg * 0.25, 0.15, 1.1, 2.1, um([0x7a4a2c, 0x5b3a26, 0x35586b]));
    solidos.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
    // muro baixo na frente
    if (andares < 3 && rnd() < 0.7) {
      const mx = fx + nx * 2.4, mz = fz + nz * 2.4;
      for (const s of [-1, 1]) { const o = s * larg * 0.33, l = larg * 0.34; g.box(mx + tx * o, y - 0.6, mz + tz * o, tx ? l : 0.18, 1.7, tz ? l : 0.18, p); solidos.push([mx + tx * o - (tx ? l : 0.18) / 2, mx + tx * o + (tx ? l : 0.18) / 2, mz + tz * o - (tz ? l : 0.18) / 2, mz + tz * o + (tz ? l : 0.18) / 2]); }
    }
  };
  const bola = new THREE.IcosahedronGeometry(1, nivel ? 1 : 0), tronco = new THREE.CylinderGeometry(0.7, 1, 1, [4, 5, 8, 12, 18][nivel]), copa = nivel > 1 ? new THREE.SphereGeometry(1, [0, 0, 11, 16, 22][nivel], [0, 0, 8, 12, 16][nivel]) : null, tl = nivel > 1;
  const arvore = (x, z, s = 1) => {
    const y = altura(x, z) + 0.1, g = G(x, z), c = um(FOLHAS);
    g.solido(tronco, x, y + 1.2 * s, z, 0.17, 2.4 * s, 0.17, 0x7b5a3e, tl);
    // De longe, a copa simples; de perto, copa com relevo de ruído, galhos e folhas soltas.
    const l = nivel > 1 ? Gl(x, z) : g; l.solido(bola, x, y + 3.4 * s, z, 1.7 * s, 1.5 * s, 1.7 * s, c); if (nivel) l.solido(bola, x + 0.8 * s, y + 2.8 * s, z + 0.5 * s, 1.1 * s, s, 1.1 * s, c);
    if (nivel > 1) {
      const P = Gp(x, z), sem = rd() * 90, cl = [[0, 3.4, 0, 1.6, 1.4], [0.85, 2.85, 0.5, 1.1, 0.95], [-0.8, 2.9, -0.45, 1.1, 0.95], [-0.25, 2.8, 0.95, 0.95, 0.8], [0.35, 4.2, -0.4, 0.95, 0.8]].slice(0, nivel + 1);
      cl.forEach(([a, b, e, R, H], i) => P.solido(copa, x + a * s, y + b * s, z + e * s, R * s, H * s, R * s, i % 2 ? c : FOLHAS[(FOLHAS.indexOf(c) + (i > 2 ? 1 : 0)) % 4], true, (X, Y, Z) => 1 + 0.34 * fbm3(X * 1.9 + sem + i * 7, Y * 1.9, Z * 1.9, nivel)));
      if (nivel > 2) { for (const [a, b, e] of cl.slice(1)) P.viga([x, y + 1.7 * s, z], [x + a * s, y + b * s, z + e * s], 0.09, 0.09, 0x7b5a3e); for (let i = 0; i < (nivel > 3 ? 260 : 90); i++) { const [a, b, e, R, H] = cl[i % cl.length], u = rd() * 6.283, v = Math.acos(rd() * 1.7 - 0.85), k = 0.94 + rd() * 0.13, X = x + (a + Math.sin(v) * Math.cos(u) * R * k) * s, Y = y + (b + Math.cos(v) * H * k) * s, Z = z + (e + Math.sin(v) * Math.sin(u) * R * k) * s, t = 0.07 + rd() * 0.06, w = rd() * 6.283, A = [X, Y, Z], B = [X + Math.cos(w) * t, Y + t * 0.5, Z + Math.sin(w) * t], C = [X - Math.sin(w) * t, Y - t * 0.4, Z + Math.cos(w) * t], fc = FOLHAS[i % 4]; P.tri(A, B, C, fc); P.tri(A, C, B, fc); } }
    }
    solidos.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
  };
  const poste = (x, z, dx, dz) => {
    const y = altura(x, z), g = G(x, z); g.solido(tronco, x, y + 3.8, z, 0.14, 7.6, 0.14, 0xa9a59b, tl); if (tl) { const P = Gp(x, z); for (const o of [-0.7, 0, 0.7]) { P.solido(cil, x + (dz ? 0 : o), y + 7.2, z + (dz ? o : 0), 0.05, 0.2, 0.05, 0x6f4a34, true); } if (nivel > 2 && rd() < 0.35) { P.solido(cil, x - dx * 0.35, y + 5.5, z - dz * 0.35, 0.26, 0.9, 0.26, 0x8a9297, true); } }
    g.box(x, y + 7, z, dz ? 0.12 : 1.8, 0.12, dz ? 1.8 : 0.12, 0x8d8a82); g.viga([x, y + 6.2, z], [x + dx * 1.8, y + 6.7, z + dz * 1.8], 0.08, 0.08, 0x8d8a82); g.box(x + dx * 1.9, y + 6.6, z + dz * 1.9, 0.4, 0.12, 0.4, 0xf1eee0); { const lx = x + dx * 1.9, lz = z + dz * 1.9; postes.push({ x: lx, z: lz, y: altura(lx, lz), rampa: -Math.atan((altura(lx, lz + 1) - altura(lx, lz - 1)) / 2) }); }
    solidos.push([x - 0.15, x + 0.15, z - 0.15, z + 0.15]);
  };
  const fio = (a, b) => { const g = G((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), ya = altura(...a) + 7.1, yb = altura(...b) + 7.1, n = [2, 3, 5, 9, 14][nivel], P = i => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, ya + (yb - ya) * u - 2.4 * u * (1 - u), a[1] + (b[1] - a[1]) * u]; }; for (let i = 0; i < n; i++) g.viga(P(i), P(i + 1), 0.03, 0.03, 0x33363a); };

  for (const [x0, x1, z0, z1] of quadras) {
    for (let z = z0 + 17; z < z1 - 12; z += 14) { casa(x0 + 12, z, -1, 0); casa(x1 - 12, z, 1, 0); }
    for (let x = x0 + 27; x < x1 - 22; x += 14) { casa(x, z0 + 12, 0, -1); casa(x, z1 - 12, 0, 1); }
    for (let i = 0; i < 9; i++) arvore(x0 + 28 + rnd() * (x1 - x0 - 56), z0 + 28 + rnd() * (z1 - z0 - 56), 0.9 + rnd() * 0.7);
    for (let z = z0 + 24; z < z1 - 14; z += 28) arvore(x0 + 0.9, z, 0.75);
    for (let x = x0 + 24; x < x1 - 14; x += 28) arvore(x, z1 - 0.9, 0.75);
  }
  for (let z = F0 + 14; z < F1 - 6; z += 15) { casa(E0 - 12, z, 1, 0); casa(E1 + 12, z, -1, 0); }
  for (let x = E0 + 14; x < E1 - 6; x += 15) { casa(x, F0 - 12, 0, 1); if (Math.abs(x) > 20) casa(x, F1 + 12, 0, -1); }
  for (let i = 0; i < 40; i++) { const s = rnd() < 0.5 ? -1 : 1; arvore(s * (150 + rnd() * 40), F0 + rnd() * (F1 - F0), 1.1 + rnd() * 0.8); }
  for (const lx of LX) { let ant; for (let z = Z0 + 14; z < Z1 - 8; z += 32) { const x = lx + MEIA + 0.6; if (LZ.some(l => Math.abs(z - l) < 13)) continue; if (piso(x + 0.5, z) === 'patio') { ant = null; continue; } poste(x, z, -1, 0); if (ant) fio(ant, [x, z]); ant = [x, z]; } }
  for (const lz of LZ) { let ant; for (const x of [-100, -72, -44, -16, 20, 48, 76, 104]) { const z = lz - MEIA - 0.6; poste(x, z, 0, 1); if (ant && !(ant[0] < 0 && x > 0)) fio(ant, [x, z]); ant = [x, z]; } }

  if (nivel > 1) { // tufos de grama e tampas de bueiro
    const areas = [...quadras.map(q => [q[0] + CAL, q[1] - CAL, q[2] + CAL, q[3] - CAL]), [E0 - 22, E0 - CAL, F0, F1], [E1 + CAL, E1 + 22, F0, F1]], dens = [0, 0, 0.045, 0.16, 0.42][nivel], VD = [0x6f9a4c, 0x86ad5c, 0x5d8a44];
    for (const [a, b, c, d] of areas) { const casas = solidos.filter(q => q[1] > a && q[0] < b && q[3] > c && q[2] < d && q[1] - q[0] > 2); for (let i = Math.floor((b - a) * (d - c) * dens); i--;) { const x = a + rd() * (b - a), z = c + rd() * (d - c); if (Math.min(x - a, b - x, z - c, d - z) > 24 && rd() < 0.7 || ruido3(x * 0.16, 0, z * 0.16) < -0.25 || casas.some(q => x > q[0] - 0.2 && x < q[1] + 0.2 && z > q[2] - 0.2 && z < q[3] + 0.2)) continue; const P = Gp(x, z), y = altura(x, z) + 0.13; for (let k = 0; k < 3; k++) { const u = rd() * 6.283, h = 0.12 + rd() * 0.2, w = 0.03 + rd() * 0.03, cx = Math.cos(u), cz = Math.sin(u), A = [x - cx * w, y, z - cz * w], B = [x + cx * w, y, z + cz * w], T = [x + cz * h * 0.4, y + h, z - cx * h * 0.4], f = VD[k]; P.triN(A, B, T, [0, 1, 0], [0, 1, 0], [0, 1, 0], f); P.triN(B, A, T, [0, 1, 0], [0, 1, 0], [0, 1, 0], f); } } }
    for (const lx of LX) for (const z of [-90, -40, 40, 85]) Gp(lx - 1.9, z).solido(cil, lx - 1.9, 0.005, z, 0.34, 0.02, 0.34, 0x3c4146, false);
  }
  // árvores e postes ao longo da reta, fora da área de escape
  for (let z = 215; z < RETA.z1 - 20; z += 26) for (const s of [-1, 1]) { if (rd() < 0.75) arvore(s * (17 + rd() * 14), z + rd() * 12, 1 + rd() * 0.8); }
  { let ant; for (let z = 212; z < RETA.z1; z += 42) { poste(12, z, -1, 0); if (ant) fio(ant, [12, z]); ant = [12, z]; } }
  // Pátio: grades, vaga de baliza e cones
  const g = G(60, 60);
  for (const [a, b, c, d] of [[7.2, 7.2, 113, 7.2], [7.2, 112.8, 113, 112.8], [112.8, 7.2, 112.8, 113], [7.2, 7.2, 7.2, 55], [7.2, 65, 7.2, 113]]) {
    const n = Math.round(Math.hypot(c - a, d - b) / 4);
    for (let i = 0; i <= n; i++) g.box(a + (c - a) * i / n, 0, b + (d - b) * i / n, 0.1, 1.4, 0.1, 0xe9e6dc);
    for (const y of [0.6, 1.3]) g.viga([a, y, b], [c, y, d], 0.05, 0.08, 0xe9e6dc);
    solidos.push([Math.min(a, c) - 0.1, Math.max(a, c) + 0.1, Math.min(b, d) - 0.1, Math.max(b, d) + 0.1]);
  }
  for (const z of [56.6, 63.4]) faixa(20, 100, z - 0.06, z + 0.06, Y, COR.amarelo);
  for (let x = 24; x < 96; x += 9) for (const s of [-1, 1]) { g.quad([x, Y, 60 + s * 0.6 + 0.1], [x + 1.4, Y, 60 + 0.08], [x + 1.4, Y, 60 - 0.08], [x, Y, 60 + s * 0.6 - 0.1], COR.branco); g.quad([x, Y, 60 + s * 0.6 - 0.1], [x + 1.4, Y, 60 - 0.08], [x + 1.4, Y, 60 + 0.08], [x, Y, 60 + s * 0.6 + 0.1], COR.branco); }
  for (const [a, b, c, d] of [[50, 95, 56.5, 95.12], [50, 97.6, 56.5, 97.72], [50, 95, 50.12, 97.7], [56.4, 95, 56.52, 97.7]]) faixa(a, c, b, d, Y, COR.branco);
  // Pedaços do cenário: base de 100 m e, dentro dela, os detalhes de 50 m
  const blocos = new Map(); let total = longe.tris + morros.tris;
  for (const [k, p] of pedacos) { const base = p.malha(mat); cena.add(base); total += p.tris; base.geometry.computeBoundingBox(); const b = base.geometry.boundingBox; blocos.set(k, { base, caixa: [b.min.x, b.max.x, b.min.z, b.max.z], filhos: [] }); }
  for (const k of new Set([...pertos.keys(), ...longes.keys()])) { const [i, j] = k.split(',').map(Number), pai = blocos.get((i >> 1) + ',' + (j >> 1)), m = pertos.get(k)?.malha(mat), l = longes.get(k)?.malha(mat); for (const q of [m, l]) if (q) cena.add(q); total += pertos.get(k)?.tris || 0; pai?.filhos.push({ caixa: [i * 50 - 200, i * 50 - 150, j * 50 - 420, j * 50 - 370], m, l }); }
  return { grupo: cena, postes, solidos, blocos, fundo, total: Math.round(total) };
}
const distancia = (c, x, z) => Math.hypot(Math.max(c[0] - x, 0, x - c[1]), Math.max(c[2] - z, 0, z - c[3]));
// O bairro inteiro existe em dois níveis: o escolhido, usado perto do carro, e o low poly, usado de longe.
function montar(nivel, mat) {
  const p = construir(nivel, mat); if (!nivel) return p; const s = construir(0, mat); s.fundo.forEach(m => { s.grupo.remove(m); m.geometry.dispose(); });
  for (const [k, b] of s.blocos) { const q = p.blocos.get(k); if (q) { q.simples = b.base; p.grupo.add(b.base); } } return p;
}
export function criarMundo(cena, nivel) {
  let mat = comRuido(new THREE.MeshLambertMaterial({ vertexColors: true })), fisico = null; const simples = mat, ceu = criarCeu(cena); let atual = montar(nivel, mat), alcance = 220; cena.add(atual.grupo); const solidos = atual.solidos;
  const cones = [];
  const gc = new Geo(); gc.box(0, 0, 0, 0.38, 0.04, 0.38, 0xd9531e); gc.solido(new THREE.CylinderGeometry(0.03, 0.14, 0.62, 8), 0, 0.34, 0, 1, 1, 1, 0xf0642a); gc.solido(new THREE.CylinderGeometry(0.082, 0.107, 0.14, 8), 0, 0.38, 0, 1.04, 1, 1.04, 0xffffff);
  const mc = gc.malha(mat);
  for (const [x, z] of [[30, 25], [42, 25], [54, 25], [66, 25], [78, 25], [90, 25], [50, 95], [50, 97.7], [56.5, 95], [56.5, 97.7]]) { const m = mc.clone(); m.position.set(x, 0, z); cena.add(m); cones.push({ m, x, z, caido: false }); }
  const erguerCones = () => cones.forEach(c => { c.m.position.set(c.x, 0, c.z); c.m.rotation.set(0, 0, 0); c.caido = false; });
  // Cone atingido voa, quica e rola.
  const moverCones = dt => cones.forEach(c => { if (!c.caido || c.calmo) return; const p = c.m.position, v = Math.hypot(c.vx, c.vz); c.vy -= 9.8 * dt; p.x += c.vx * dt; p.z += c.vz * dt; p.y += c.vy * dt; if (p.y < 0.15) { p.y = 0.15; c.vy = c.vy < -0.8 ? c.vy * -0.35 : 0; const k = Math.max(0, 1 - 7.5 * dt / (v || 1)); c.vx *= k; c.vz *= k; } c.gira += (1.571 - c.gira) * Math.min(1, dt * 6) + v * dt * 0.2; c.m.rotation.set(0, Math.atan2(-c.vx || c.ex, -c.vz || c.ez), 0); c.m.rotateX(-c.gira); if (v < 0.05 && c.vy === 0) c.calmo = true; else if (v > 0.2) { c.ex = -c.vx; c.ez = -c.vz; } });

  cena.fog = new THREE.Fog(0xcbe4ea, 110, 220);
  const hemi = new THREE.HemisphereLight(0xe8f5ff, 0x9a9078, 2.1); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff0d0, 2.0); sol.position.set(60, 90, 40); cena.add(sol);
  // Colisão: três círculos ao longo do carro contra caixas alinhadas.
  const bate = (x, z, r) => solidos.some(s => { const dx = x - Math.min(s[1], Math.max(s[0], x)), dz = z - Math.min(s[3], Math.max(s[2], z)); return dx * dx + dz * dz < r * r; });
  return { ceu, sol, hemi, postes: atual.postes, solidos, cones, erguerCones, moverCones, bate, get total() { return atual.total; },
    detalhe(n) { cena.remove(atual.grupo); atual.grupo.traverse(o => o.geometry?.dispose()); atual = montar(n, mat); cena.add(atual.grupo); },
    // Troca entre o material simples e o físico (normais, rugosidade, relevo e água)
    material(pbr) { const n = pbr ? fisico ||= materialMundo() : simples; if (n === mat) return n; const a = mat; mat = n; cena.traverse(o => { if (o.material === a) o.material = n; }); return n; },
    // Alcance: só o que está dentro deste raio é desenhado; a neblina esconde a borda.
    alcance(R) { alcance = R; cena.fog.near = R * 0.5; cena.fog.far = R; ceu.scale.setScalar(R / 320); },
    quadro(x, z, t) {
      relogio.value = t; ceu.position.set(x, 0, z); atual.fundo[1].visible = alcance > 420;
      for (const b of atual.blocos.values()) {
        const r = distancia(b.caixa, x, z), vis = r < alcance, det = vis && (!b.simples || r < 55); b.base.visible = det; if (b.simples) b.simples.visible = vis && !det;
        for (const f of b.filhos) { const d = det ? distancia(f.caixa, x, z) : 1e9, p = d < 42; if (f.m) f.m.visible = p; if (f.l) f.l.visible = det && (!p || !f.m); }
      }
    } };
}
