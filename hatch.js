// O seu carro: um hatch compacto de desenho próprio, high poly, em cinza escuro. Medidas gerais de um popular 1.0:
// 4,00 m de comprimento, 1,72 m de largura, 1,50 m de altura e 2,52 m entre os eixos.
// A lataria é uma superfície contínua feita de fatias horizontais; vidros, faróis e frisos são colados sobre ela.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { TINTA, VIDRO, CROMO, FRISO, FAROL, PLAST, BORR } from './alta.js';
export const EIXO = 1.26, RODA = 0.3, RX = 0.745;
// altura, frente, traseira, meia largura, quadratura do contorno, centro
const FATIAS = [[0.2, -1.84, 1.84, 0.74, 6, 0.2], [0.27, -1.93, 1.93, 0.8, 6, 0.2], [0.4, -1.985, 1.975, 0.845, 5.6, 0.2], [0.56, -1.98, 1.975, 0.858, 5.2, 0.2], [0.7, -1.945, 1.95, 0.861, 5, 0.2], [0.8, -1.86, 1.93, 0.857, 5, 0.2], [0.88, -1.66, 1.91, 0.85, 5, 0.2], [0.95, -1.28, 1.89, 0.834, 4.8, 0.2], [1, -0.99, 1.865, 0.8, 4.6, 0.25], [1.1, -0.81, 1.81, 0.757, 4.4, 0.35], [1.22, -0.59, 1.735, 0.705, 4.2, 0.45], [1.34, -0.35, 1.64, 0.65, 4, 0.52], [1.42, -0.13, 1.55, 0.6, 3.8, 0.58], [1.465, 0.12, 1.42, 0.52, 3.4, 0.64], [1.49, 0.4, 1.12, 0.34, 3, 0.7], [1.5, 0.69, 0.73, 0.01, 2.6, 0.71]];
const N = FATIAS.length - 1, cl = (v, a, b) => Math.min(b, Math.max(a, v));
const fatia = s => { const x = cl(s, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)), f = x - i, q = k => FATIAS[cl(k, 0, N)], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, k) => { const m = (c[k] - a[k]) / 2, n = (d[k] - b[k]) / 2, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * b[k] + (f3 - 2 * f2 + f) * m + (3 * f2 - 2 * f3) * c[k] + (f3 - f2) * n; }); };
const naAltura = y => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; fatia(m)[0] < y ? a = m : b = m; } return fatia(a); };
const ladoX = (z, y) => { const [, f, t, W, n, c] = naAltura(y), r = Math.min(1, Math.abs(z - c) / (z < c ? c - f : t - c)); return W * (1 - r ** n) ** (1 / n); };
const pontaZ = (x, y, tras) => { const [, f, t, W, n, c] = naAltura(y), r = (1 - Math.min(1, Math.abs(x) / W) ** n) ** (1 / n); return tras ? c + (t - c) * r : c - (c - f) * r; };
// Malha de uma função (u, v) → ponto, com normais suaves apontando para fora
function grade(g, nu, nv, F, cor, tira) {
  const P = [], M = [], e = 0.002; for (let i = 0; i <= nu; i++) { P.push([]); M.push([]); for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = F(u, v), a = F(Math.max(0, u - e), v), b = F(Math.min(1, u + e), v), c = F(u, Math.max(0, v - e)), d = F(u, Math.min(1, v + e)), s = b.map((k, q) => k - a[q]), t = d.map((k, q) => k - c[q]); let n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]; const l = Math.hypot(...n) || 1, o = n[0] * p[0] + n[1] * (p[1] - 0.62) + n[2] * (p[2] - cl(p[2], -1.1, 1.1)) < 0 ? -1 : 1; P[i].push(p); M[i].push(l < 1e-9 ? [0, 1, 0] : n.map(k => k / l * o)); } }
  const T = (a, b, c, na, nb, nc, h) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], d = (uy * vz - uz * vy) * na[0] + (uz * vx - ux * vz) * na[1] + (ux * vy - uy * vx) * na[2]; d < 0 ? g.triN(a, c, b, na, nc, nb, h) : g.triN(a, b, c, na, nb, nc, h); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], m = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4); if (tira?.(...m)) continue; const h = typeof cor === 'function' ? cor(...m) : cor; T(a, b, c, M[i][j], M[i + 1][j], M[i + 1][j + 1], h); T(a, c, d, M[i][j], M[i + 1][j + 1], M[i][j + 1], h); }
}
const misc2 = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a + (b - a) * t;
export function hatch(q = 1) {
  const g = new Geo(q > 0.6 ? 3 : 1), k = n => Math.max(2, Math.round(n * q)), S = [-1, 1];
  // remendo na lateral, delimitado embaixo e em cima, nos dois lados do carro
  const lateral = (zb0, zb1, zt0, zt1, y0, y1, o, c, nu = 16, nv = 10) => { for (const s of S) grade(g, k(nu), k(nv), (u, v) => { const y = mix(y0, y1, v), z = mix(mix(zb0, zt0, v), mix(zb1, zt1, v), u); return [s * (ladoX(z, y) + o), y, z]; }, c); };
  const ponta = (tras, xb0, xb1, xt0, xt1, y0, y1, o, c, nu = 20, nv = 8) => grade(g, k(nu), k(nv), (u, v) => { const y = mix(y0, y1, v), x = mix(mix(xb0, xt0, v), mix(xb1, xt1, v), u); return [x, y, pontaZ(x, y, tras) + (tras ? o : -o)]; }, c);
  const par = (tras, a, b, c, d, ...r) => { ponta(tras, a, b, c, d, ...r); ponta(tras, -b, -a, -d, -c, ...r); };
  // carroceria
  const roda = (x, y, z) => Math.abs(x) > 0.42 && S.some(s => Math.hypot(y - 0.31, z - s * EIXO) < 0.365);
  grade(g, k(200), k(110), (u, v) => { const [y, f, t, W, n, c] = fatia(v), a = u * 6.283185, C = Math.cos(a), D = Math.sin(a), r = (Math.abs(C) ** n + Math.abs(D) ** n) ** (-1 / n); return [W * r * C, y, c + (D < 0 ? c - f : t - c) * r * D]; }, (x, y) => y < 0.365 ? FRISO : TINTA, roda);
  g.box(0, 0.2, 0, 1.3, 0.13, 3.5, FRISO);
  for (const s of S) for (const e of S) { // caixas e molduras das rodas
    g.solido(new THREE.CylinderGeometry(0.385, 0.385, 0.4, k(40), 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, -1), s * 0.63, 0.31, e * EIXO, 1, 1, 1, 0x0c0d0e); for (const sx of [-0.17, 0.17]) g.solido(new THREE.CircleGeometry(0.385, k(40), 0, Math.PI).rotateY(s * Math.PI / 2), s * 0.6 - s * 0.17, 0.31, e * EIXO, 1, 1, 1, 0x0c0d0e);
    grade(g, k(48), k(6), (u, v) => { const a = mix(-0.2, Math.PI + 0.2, u), r = mix(0.342, 0.425, v), z = e * EIXO + Math.cos(a) * r, y = Math.max(0.235, 0.31 + Math.sin(a) * r); return [s * (ladoX(z, y) + 0.016 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2)) + 0.002), y, z]; }, FRISO);
  }
  // soleira, friso lateral e vinco das portas
  lateral(-0.86, 0.86, -0.86, 0.86, 0.24, 0.375, 0.012, FRISO, 40, 6); lateral(-0.8, 0.8, -0.8, 0.8, 0.44, 0.475, 0.012, PLAST, 40, 3);
  const linha = (pts, o = 0.0025, l = 0.0045, c = FRISO) => { for (const s of S) for (let i = 0; i < pts.length - 1; i++) { const [za, ya] = pts[i], [zb, yb] = pts[i + 1], n = k(12), L = Math.hypot(zb - za, yb - ya), dz = -(yb - ya) / L * l, dy = (zb - za) / L * l; grade(g, n, 1, (u, v) => { const w = v * 2 - 1, z = mix(za, zb, u) + dz * w, y = mix(ya, yb, u) + dy * w; return [s * (ladoX(z, y) + o), y, z]; }, c); } };
  linha([[-0.72, 0.4], [-0.76, 0.7], [-0.7, 0.96]]); linha([[0.33, 0.38], [0.34, 0.97]]); linha([[0.86, 0.5], [1.12, 0.72], [1.2, 0.97]]); linha([[-0.72, 0.4], [0.86, 0.4]]);
  // vidros laterais, sobre uma moldura preta que junta as colunas
  lateral(-0.72, 1.62, -0.14, 1.36, 0.985, 1.4, 0.002, FRISO, 70, 20);
  lateral(-0.6, 0.29, -0.13, 0.29, 1.0, 1.375, 0.005, VIDRO, 30, 14); lateral(0.37, 1.14, 0.37, 1.08, 1.0, 1.375, 0.005, VIDRO, 30, 14); lateral(1.22, 1.5, 1.16, 1.27, 1.0, 1.34, 0.005, VIDRO, 12, 12);
  lateral(-0.7, 1.6, -0.7, 1.6, 0.978, 0.988, 0.007, CROMO, 70, 2);
  // para-brisa e vigia
  ponta(false, -0.71, 0.71, -0.55, 0.55, 1.0, 1.412, 0.002, FRISO, 50, 24); ponta(false, -0.67, 0.67, -0.52, 0.52, 1.012, 1.4, 0.005, VIDRO, 50, 24);
  ponta(true, -0.64, 0.64, -0.52, 0.52, 1.03, 1.4, 0.002, FRISO, 40, 20); ponta(true, -0.6, 0.6, -0.49, 0.49, 1.05, 1.36, 0.005, VIDRO, 40, 20);
  // capô: recorte e dois vincos
  for (const s of S) grade(g, k(30), 1, (u, v) => { const y = mix(0.845, 0.985, u), x = s * (mix(0.6, 0.7, u) + (v - 0.5) * 0.008); return [x, y + 0.002, pontaZ(x, y, false) - 0.002]; }, FRISO); ponta(false, -0.6, 0.6, -0.6, 0.6, 0.839, 0.845, 0.0025, FRISO, 40, 1);
  for (const s of S) grade(g, k(34), k(4), (u, v) => { const y = mix(0.865, 0.98, u), x = s * (mix(0.3, 0.42, u) + (v - 0.5) * 0.07); return [x, y + 0.009 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) ** 0.4, pontaZ(x, y, false) - 0.001]; }, TINTA);
  // frente: régua fina de luz, dois blocos de LED em pé nos cantos e tomada de ar baixa em colmeia
  ponta(false, -0.6, 0.6, -0.6, 0.6, 0.735, 0.765, 0.004, FRISO, 50, 3); ponta(false, -0.58, 0.58, -0.58, 0.58, 0.746, 0.754, 0.008, FAROL, 50, 1);
  par(false, 0.6, 0.77, 0.6, 0.75, 0.54, 0.78, 0.004, FRISO, 14, 14); for (let i = 0; i < 3; i++) par(false, 0.625, 0.745, 0.622, 0.738, 0.56 + i * 0.07, 0.615 + i * 0.07, 0.009, FAROL, 10, 5);
  ponta(false, -0.5, 0.5, -0.56, 0.56, 0.35, 0.52, 0.005, FRISO, 40, 10); for (let i = 0; i < 5; i++) { const y = 0.372 + i * 0.03, w = 0.485 + i * 0.012; ponta(false, -w, w, -w, w, y, y + 0.007, 0.011, PLAST, 40, 1); } for (let i = -8; i <= 8; i++) ponta(false, i * 0.057, i * 0.057 + 0.007, i * 0.06, i * 0.06 + 0.007, 0.365, 0.505, 0.009, PLAST, 1, 6);
  ponta(false, -0.42, 0.42, -0.46, 0.46, 0.26, 0.325, 0.012, 0xaeb4b8, 40, 5); par(false, 0.6, 0.7, 0.6, 0.7, 0.4, 0.455, 0.008, FAROL, 8, 4);
  g.box(0, 0.575, -2.005, 0.4, 0.13, 0.012, 0xe9e9e4); g.box(0, 0.68, -2.012, 0.4, 0.024, 0.006, 0x2c5f94);
  // traseira: colunas de luz ao lado da vigia, régua vermelha e para-choque escuro
  par(true, 0.655, 0.735, 0.6, 0.665, 0.8, 1.18, 0.006, 0x8a1d18, 10, 24); par(true, 0.6, 0.79, 0.64, 0.775, 0.72, 0.8, 0.006, 0x8a1d18, 14, 6); ponta(true, -0.6, 0.6, -0.6, 0.6, 0.775, 0.788, 0.006, 0x8a1d18, 40, 1); ponta(true, -0.66, 0.66, -0.68, 0.68, 0.24, 0.5, 0.008, FRISO, 44, 12); ponta(true, -0.36, 0.36, -0.4, 0.4, 0.25, 0.315, 0.016, 0xaeb4b8, 30, 4);
  for (const s of S) grade(g, k(20), 1, (u, v) => { const y = mix(0.52, 1.0, u), x = s * (0.63 + (v - 0.5) * 0.008); return [x, y, pontaZ(x, y, true) + 0.003]; }, FRISO); g.box(0, 0.6, 1.982, 0.4, 0.13, 0.012, 0xe9e9e4); g.box(0, 0.706, 1.989, 0.4, 0.024, 0.006, 0x2c5f94); g.box(0, 0.75, 1.96, 0.3, 0.02, 0.03, PLAST);
  g.viga([-0.02, 1.07, 1.845], [-0.4, 1.09, 1.83], 0.014, 0.014, FRISO);
  // aerofólio, barras do teto e antena
  grade(g, k(40), k(14), (u, v) => { const x = (u - 0.5) * 1.1, w = v * 6.2832; return [x, 1.425 + Math.sin(w) * 0.016 - Math.abs(x) ** 3 * 0.12, 1.55 + Math.cos(w) * 0.1 - x * x * 0.12]; }, TINTA);
  for (const s of S) { const c = new THREE.CatmullRomCurve3([[0.0, 1.415], [0.1, 1.468], [0.5, 1.5], [1.0, 1.49], [1.3, 1.455], [1.4, 1.41]].map(([z, y]) => new THREE.Vector3(s * 0.555, y, z))); g.solido(new THREE.TubeGeometry(c, k(50), 0.013, k(10)), 0, 0, 0, 1, 1, 1, FRISO, true); }
  g.viga([0, 1.48, 1.2], [0, 1.66, 1.4], 0.009, 0.009, FRISO);
  // retrovisores, maçanetas, limpadores e escapamento
  for (const s of S) {
    const cunha = (o, cor, corta) => grade(g, k(34), k(20), (u, v) => { const a = u * 6.28318, b = (v - 0.5) * Math.PI, C = Math.cos(b), pw = (q, e) => Math.sign(q) * Math.abs(q) ** e, x = pw(Math.cos(a), 0.62) * C ** 0.55, y = pw(Math.sin(a), 0.7) * C ** 0.55, z = Math.sin(b), f = 0.5 - 0.5 * z; return [s * (0.93 + (x * 0.108 + 0.02 * x * x) * (1 - 0.3 * f) - f * 0.018), 1.035 + (y * (0.062 + x * 0.012)) * (1 - 0.35 * f) + x * 0.012, -0.5 + z * 0.062 + x * 0.018]; }, cor, corta); cunha(0, TINTA, (x, y) => y < 1.004); cunha(0, FRISO, (x, y) => y >= 1.004);
    grade(g, k(20), k(8), (u, v) => [s * misc2(0.84, 1.03, u), 1.0 + v * 0.078 + u * 0.012 * v, -0.4365 + u * 0.03], CROMO); for (const q of [0, 1]) g.viga([s * 0.775, 0.978 + q * 0.03, -0.51], [s * 0.86, 1.008 + q * 0.022, -0.5], 0.02, 0.012, FRISO);
    for (const z of [0.2, 1.0]) { const x = ladoX(z, 0.87); g.box(s * (x + 0.02), 0.855, z, 0.018, 0.026, 0.17, TINTA); g.box(s * (x + 0.004), 0.845, z, 0.01, 0.045, 0.11, FRISO); }
  }
  for (const [a, b] of [[-0.5, 0.02], [-0.02, 0.52]]) { const P = (x, y) => [x, y, pontaZ(x, y, false) - 0.018]; g.viga(P(a, 1.015), P(b, 1.05), 0.012, 0.012, FRISO); }
  g.solido(new THREE.CylinderGeometry(0.028, 0.028, 0.14, k(20)).rotateX(Math.PI / 2), 0.48, 0.235, 1.93, 1, 1, 1, CROMO, true);
  return g;
}
// Roda de liga de dez raios em pares, com pneu de ombro arredondado. Centro na origem; `s` é o lado de fora.
export function rodaHatch(s, q = 1) {
  const g = new Geo(1), r = RODA, L = 0.19, seg = Math.max(16, Math.round(56 * q)), V = (a, b) => new THREE.Vector2(a, b), pn = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; pn.push(V(r - 0.055 + Math.sin(t) ** 0.4 * 0.055, -Math.cos(t) * L / 2)); }
  const lat = (p, c) => g.solido(new THREE.LatheGeometry(p, seg), 0, 0, 0, 1, 1, 1, c, true, null, true); lat([V(0.19, -0.085), ...pn, V(0.19, 0.085)], BORR); for (const y of [-0.045, 0, 0.045]) g.solido(new THREE.TorusGeometry(r - 0.0035, 0.0035, 6, seg).rotateX(Math.PI / 2), 0, y, 0, 1, 1, 1, 0x050606, true, null, true);
  lat([V(0.197, 0.09), V(0.205, 0.086), V(0.198, 0.07), V(0.186, -0.05), V(0.05, -0.055)].map(v => V(v.x, v.y * s)), 0x565d62); lat([V(0.186, 0.088), V(0.2, 0.093), V(0.206, 0.084)].map(v => V(v.x, v.y * s)), CROMO);
  g.solido(new THREE.CylinderGeometry(0.125, 0.125, 0.018, 36), -s * 0.01, 0, 0, 1, 1, 1, 0x3a4045, true, null, true);
  for (let i = 0; i < 5; i++) for (const d of [-0.16, 0.16]) { const a = i * 1.25664 + d, b = i * 1.25664 + d * 0.5; g.viga([s * 0.07, Math.cos(b) * 0.03, Math.sin(b) * 0.03], [s * 0.082, Math.cos(a) * 0.19, Math.sin(a) * 0.19], 0.02, 0.026, CROMO); }
  g.solido(new THREE.CylinderGeometry(0.042, 0.048, 0.03, 30), s * 0.075, 0, 0, 1, 1, 1, CROMO, true, null, true); g.solido(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 24), s * 0.092, 0, 0, 1, 1, 1, FRISO, true, null, true); for (let i = 0; i < 5; i++) { const a = i * 1.25664 + 0.628; g.solido(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 8), s * 0.088, Math.cos(a) * 0.034, Math.sin(a) * 0.034, 1, 1, 1, 0x3a4045, true, null, true); }
  return g;
}
