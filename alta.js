// Versões high poly do carro e da cabine, com materiais que refletem o céu.
import * as THREE from 'three';
import { Geo, texturizar } from './geo.js';
import { comRuido } from './ruido.js';
export const TINTAS = [0xf1f0ec, 0xb9bfc3, 0x3d444a, 0x23272b, 0x2c5f94, 0x9c2a25, 0xd6d2c4, 0x5b6e5a, 0xb8322a];
export const TINTA = 0x3d444a; // cinza escuro do seu carro
export const VIDRO = 0x1b2830, CROMO = 0xc4cacd, BORR = 0x15171a, FAROL = 0xfdf8e6, FRISO = 0x0c0e10, ESC = 0x2a2f34, COURO = 0x3c434a, COST = 0x8b959c, PLAST = 0x30363c, BRILHO = 0x0b0f12, CLARO = 0x565b60, AZUL = 0x3b5a6b, PETR = 0x2f4a59, ACO = 0x9aa4a9, AMBAR = 0xe08a2e;
texturizar(12, ...TINTAS); texturizar(13, VIDRO); texturizar(14, CROMO, 0xaeb4b8); texturizar(15, BORR, FRISO); texturizar(16, FAROL); texturizar(7, ESC, PLAST); texturizar(8, COURO, AZUL); texturizar(7, PETR); texturizar(9, CLARO); texturizar(17, BRILHO);
// Rugosidade e metal por tipo de superfície, numa malha só
export const materialAlto = (extra = {}) => comRuido(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, ...extra }), `
 float tp=floor(vT+.5);if(tp==12.){roughnessFactor=.24;metalnessFactor=.18;}else if(tp==13.){roughnessFactor=.05;metalnessFactor=.55;}else if(tp==14.){roughnessFactor=.18;metalnessFactor=.95;}else if(tp==16.){roughnessFactor=.08;metalnessFactor=.1;}else if(tp==17.){roughnessFactor=.12;}else if(tp==8.){roughnessFactor=.62;}else if(tp==7.){roughnessFactor=.58;}else if(tp==9.){roughnessFactor=.95;}`);
let gerador = null; // o mapa de ambiente sai do próprio céu do jogo, em HDR
export function reflexo(render, ceu, claro = 1) { const p = gerador ||= new THREE.PMREMGenerator(render), hd = ceu.material.uniforms.uHd.value, s = new THREE.Scene(), pos = ceu.position.clone(), pai = ceu.parent; ceu.position.set(0, 0, 0); s.add(ceu); const chao = new THREE.Mesh(new THREE.CircleGeometry(280, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6d7468).multiplyScalar(claro) })); chao.position.y = -6; s.add(chao); ceu.material.uniforms.uHd.value = 0; const esc = ceu.scale.x; ceu.scale.setScalar(1); const rt = p.fromScene(s, 0.02, 0.1, 1000), t = rt.texture; t.alvo = rt; ceu.scale.setScalar(esc); ceu.material.uniforms.uHd.value = hd; pai.add(ceu); ceu.position.copy(pos); chao.geometry.dispose(); chao.material.dispose(); return t; }

export const roda = (g, x, z, r = 0.31) => {
  const s = Math.sign(x) || 1, larg = 0.2, pneu = [], k = 9; for (let i = 0; i <= k; i++) { const t = i / k * Math.PI; pneu.push(new THREE.Vector2(r - 0.05 + Math.sin(t) ** 0.45 * 0.05, -Math.cos(t) * larg / 2)); }
  g.solido(new THREE.LatheGeometry([new THREE.Vector2(r * 0.62, -larg / 2 + 0.01), ...pneu, new THREE.Vector2(r * 0.62, larg / 2 - 0.01)], 44), x, r, z, 1, 1, 1, BORR, true, null, true);
  const disco = (o, ra, e, c) => g.solido(new THREE.CylinderGeometry(ra, ra, e, 36), x + s * o, r, z, 1, 1, 1, c, true, null, true); disco(0.045, r * 0.66, 0.05, 0x3a4045); g.solido(new THREE.TorusGeometry(r * 0.64, 0.011, 8, 44).rotateX(Math.PI / 2), x + s * 0.094, r, z, 1, 1, 1, CROMO, true, null, true);
  for (let i = 0; i < 10; i++) { const a = i * 0.6283 + (i % 2 ? 0.13 : -0.13), b = Math.floor(i / 2) * 1.2566 + 0.31; g.viga([x + s * 0.098, r + Math.cos(b) * r * 0.12, z + Math.sin(b) * r * 0.12], [x + s * 0.088, r + Math.cos(a) * r * 0.63, z + Math.sin(a) * r * 0.63], 0.026, 0.03, CROMO); } disco(0.09, r * 0.17, 0.03, CROMO);
};
export function carroAlto(tipo, cor, rodas = true) {
  const g = new Geo(2), pk = tipo === 'pick', m = 48;
  for (const x of [-0.75, 0.75]) for (const z of [-1.2, 1.2]) { g.solido(new THREE.CylinderGeometry(0.375, 0.375, 0.1, 40), Math.sign(x) * 0.775, 0.335, z, 1, 1, 1, FRISO, true, null, true); if (rodas) roda(g, x, z); }
  const perfil = pk ? [[-1.96, 0.62, 0.4, 0.66], [-1.9, 0.72, 0.33, 0.8], [-1.7, 0.79, 0.28, 0.87], [-1.2, 0.815, 0.27, 0.92], [-0.6, 0.805, 0.26, 0.94], [0.6, 0.805, 0.26, 0.95], [1.2, 0.815, 0.27, 0.95], [1.75, 0.8, 0.29, 0.94], [1.93, 0.75, 0.35, 0.9]]
    : [[-1.96, 0.54, 0.42, 0.58], [-1.91, 0.68, 0.34, 0.68], [-1.75, 0.765, 0.29, 0.745], [-1.4, 0.81, 0.27, 0.8], [-1.05, 0.818, 0.26, 0.845], [-0.6, 0.8, 0.25, 0.875], [0.3, 0.8, 0.25, 0.89], [0.95, 0.812, 0.26, 0.905], [1.35, 0.815, 0.27, 0.905], [1.72, 0.785, 0.3, 0.88], [1.9, 0.72, 0.36, 0.82], [1.96, 0.62, 0.42, 0.7]];
  g.loft(perfil, m, 5, (x, y, z) => y < 0.34 ? FRISO : cor);
  const teto = pk ? 1.42 : 1.375, col = pk ? [[-0.36, 0.06], [0.42, 0.09]] : [[0.36, 0.045], [1.22, 0.1]];
  g.loft(pk ? [[-1.0, 0.7, 0.82, 0.93], [-0.7, 0.68, 0.82, 1.17], [-0.36, 0.645, 0.82, 1.41], [0.0, 0.63, 0.82, 1.5], [0.35, 0.63, 0.82, 1.49], [0.52, 0.65, 0.82, 1.3], [0.62, 0.67, 0.82, 0.96]]
    : [[-1.05, 0.7, 0.8, 0.87], [-0.7, 0.675, 0.8, 1.12], [-0.34, 0.645, 0.8, 1.345], [0.1, 0.62, 0.8, 1.45], [0.7, 0.62, 0.8, 1.455], [1.15, 0.625, 0.8, 1.38], [1.5, 0.64, 0.8, 1.17], [1.8, 0.66, 0.8, 0.89]], m, 7, (x, y, z) => y > teto || (Math.abs(x) > 0.42 && y > 0.88 && col.some(([c, l]) => Math.abs(z - c) < l)) || (y > 0.9 && Math.abs(Math.abs(x) - (0.71 - (y - 0.9) * 0.15)) < 0.055 && (z < -0.42 || z > 1.32)) ? cor : VIDRO);
  // vincos das portas, maçanetas, retrovisores, faróis, grade e escapamento
  const larg = 0.806; for (const s of [-1, 1]) {
    for (const z of pk ? [-0.66, 0.46] : [-0.66, 0.36, 1.12]) g.box(s * larg, 0.38, z, 0.012, 0.5, 0.007, FRISO); g.box(s * larg, 0.375, pk ? -0.1 : 0.22, 0.012, 0.006, pk ? 1.1 : 1.76, FRISO); g.viga([s * 0.813, 0.62, -1.0], [s * 0.813, 0.65, 1.2], 0.014, 0.008, cor);
    for (const z of pk ? [0.3] : [0.2, 0.96]) g.box(s * 0.818, 0.76, z, 0.028, 0.03, 0.15, CROMO); g.viga([s * 0.7, 0.93, -0.66], [s * 0.86, 0.96, -0.68], 0.04, 0.03, PLAST);
    g.solido(new THREE.SphereGeometry(1, 20, 14), s * 0.9, 0.98, -0.68, 0.1, 0.075, 0.06, cor, true); g.box(s * 0.9, 0.93, -0.632, 0.15, 0.1, 0.008, CROMO);
    g.solido(new THREE.SphereGeometry(1, 26, 16), s * 0.55, pk ? 0.68 : 0.585, pk ? -1.88 : -1.85, 0.19, 0.075, 0.1, FAROL, true); g.solido(new THREE.SphereGeometry(1, 16, 12), s * 0.52, 0.4, -1.92, 0.05, 0.04, 0.03, FAROL, true);
  }
  g.box(0, 0.39, -1.945, 0.82, 0.13, 0.05, FRISO); for (let i = 0; i < 5; i++) g.box(0, 0.405 + i * 0.022, -1.972, 0.76, 0.006, 0.01, CROMO); g.solido(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24).rotateX(Math.PI / 2), 0, pk ? 0.7 : 0.6, pk ? -1.955 : -1.94, 1, 1, 1, CROMO, true);
  g.box(0, 0.53, 1.945, 0.42, 0.13, 0.02, 0xe9e9e4); g.box(0, 0.35, 1.93, 1.1, 0.1, 0.05, FRISO); g.solido(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 18).rotateX(Math.PI / 2), 0.46, 0.31, 1.94, 1, 1, 1, CROMO, true); if (pk) { g.box(0, 0.9, 1.26, 1.34, 0.055, 1.18, FRISO); }
  g.viga([-0.45, 0.89, -0.98], [0.05, 0.925, -0.93], 0.014, 0.012, FRISO); g.viga([0.02, 0.89, -0.98], [0.5, 0.925, -0.93], 0.014, 0.012, FRISO); g.viga([0.3, 1.45, 0.85], [0.31, 1.66, 1.02], 0.01, 0.01, FRISO); return g;
}

// ---- cabine ----
const cr = (P, t) => { const n = P.length - 1, x = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(x), f = x - i, q = k => P[Math.min(n, Math.max(0, k))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
// Superfície curva a partir de uma função (u,v) → ponto, com normais suaves
function pele(g, nu, nv, F, pinta) {
  const P = [], N = []; for (let i = 0; i <= nu; i++) { P.push([]); N.push([]); for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, e = 0.004; P[i].push(F(u, v)); const a = F(Math.max(0, u - e), v), b = F(Math.min(1, u + e), v), c = F(u, Math.max(0, v - e)), d = F(u, Math.min(1, v + e)), p = b.map((k, q) => k - a[q]), q = d.map((k, w) => k - c[w]), n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1; N[i].push(n.map(k => k / l)); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const h = typeof pinta === 'function' ? pinta((i + 0.5) / nu, (j + 0.5) / nv) : pinta; g.triN(P[i][j], P[i + 1][j], P[i + 1][j + 1], N[i][j], N[i + 1][j], N[i + 1][j + 1], h); g.triN(P[i][j], P[i + 1][j + 1], P[i][j + 1], N[i][j], N[i + 1][j + 1], N[i][j + 1], h); }
}
const tubo = (g, pts, r, hex, n = 28, m = 12, achata = 1) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); g.solido(new THREE.TubeGeometry(c, n, r, m, false), 0, 0, 0, 1, achata, 1, hex, true); };
const gauss = (x, c, l) => Math.exp(-(((x - c) / l) ** 2));
export function interiorAlto(mat, amasso = 0) {
  const g = new Geo(3), L = TINTA;
  // painel em curva contínua: base do para-brisa, topo, borda, frente e joelhos
  const corte = [[0.93, -1.09], [0.955, -0.95], [0.962, -0.78], [0.95, -0.62], [0.925, -0.535], [0.885, -0.492], [0.82, -0.476], [0.75, -0.484], [0.68, -0.515], [0.56, -0.575], [0.4, -0.62]];
  pele(g, 72, 56, (u, v) => { const x = (0.5 - u) * 1.54, [y, z] = cr(corte, v), b = gauss(x, -0.34, 0.2) ** 0.6, topo = gauss(v, 0.36, 0.13), lado = Math.abs(x) > 0.6 ? (Math.abs(x) - 0.6) ** 2 * 1.4 : 0; return [x, y + b * topo * 0.028 + gauss(x, 0.06, 0.2) * gauss(v, 0.4, 0.1) * 0.008, z + gauss(x, 0.06, 0.17) * gauss(v, 0.68, 0.2) * 0.028 + lado]; }, (u, v) => { const x = (0.5 - u) * 1.54; return v < 0.44 ? ESC : v < 0.456 ? AMBAR : v < 0.53 ? ESC : v < 0.7 ? x > 0.24 || x < -0.62 ? ACO : ESC : PETR; });
  // instrumentos: moldura fina e solta, com uma aba curta contra o sol
  const moldura = (x, y, z, w, h, inc, r = 0.022, e = 0.012) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const G = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 4, curveSegments: 12 }).rotateX(inc); g.solido(G, x, y, z, 1, 1, 1, BRILHO); };
  moldura(-0.34, 0.905, -0.4615, 0.39, 0.162, -0.38); pele(g, 40, 10, (u, v) => { const x = (0.5 - u) * 0.43; return [-0.34 + x, 0.985 + 0.008 * Math.cos(x * 7) - v * v * 0.012, -0.575 + v * 0.115]; }, ESC); pele(g, 40, 6, (u, v) => { const x = (0.5 - u) * 0.43; return [-0.34 + x, 0.973 + 0.008 * Math.cos(x * 7) - v * 0.012, -0.46 - v * 0.09]; }, PLAST);
  g.box(-0.34, 0.8, -0.5, 0.44, 0.03, 0.09, ESC);
  // difusores baixos e largos, com aletas e uma aba âmbar
  const grelha = (x, y, z, w, h) => { moldura(x, y, z - 0.016, w, h, -0.06, h * 0.42, 0.006); for (let i = 0; i < 4; i++) g.box(x, y - h * 0.34 + i * h * 0.21, z - 0.003, w * 0.9, 0.0035, 0.018, PLAST); g.box(x, y - 0.006, z + 0.006, 0.02, 0.012, 0.008, AMBAR); };
  grelha(-0.672, 0.86, -0.458, 0.13, 0.05); grelha(0.66, 0.83, -0.46, 0.15, 0.05); grelha(0.045, 0.735, -0.462, 0.115, 0.042); grelha(0.175, 0.735, -0.462, 0.115, 0.042);
  // tela central solta, com botão giratório, e régua de teclas do ar
  moldura(0.11, 0.868, -0.462, 0.262, 0.148, -0.22); g.solido(new THREE.CylinderGeometry(0.0115, 0.0125, 0.014, 30).rotateX(Math.PI / 2), 0.258, 0.81, -0.444, 1, 1, 1, CROMO, true);
  for (let i = 0; i < 7; i++) g.box(0.11 - 0.105 + i * 0.035, 0.678, -0.482, 0.03, 0.016, 0.016, i === 3 ? 0xa8221a : ESC); g.box(0.11, 0.668, -0.482, 0.245, 0.0025, 0.017, CROMO);
  for (const x of [0.03, 0.19]) { g.solido(new THREE.CylinderGeometry(0.017, 0.019, 0.02, 36).rotateX(Math.PI / 2), x, 0.638, -0.505, 1, 1, 1, ESC, true); g.solido(new THREE.TorusGeometry(0.0175, 0.0018, 8, 36), x, 0.638, -0.4945, 1, 1, 1, AMBAR, true); } g.box(0.11, 0.638, -0.515, 0.08, 0.02, 0.012, BRILHO);
  // porta-luvas embutido
  g.box(0.5, 0.648, -0.518, 0.4, 0.003, 0.02, FRISO); for (const s of [-1, 1]) g.box(0.5 + s * 0.2, 0.6, -0.545, 0.003, 0.1, 0.02, FRISO); g.box(0.5, 0.632, -0.522, 0.09, 0.012, 0.014, CROMO);
  // capô com vincos; amassa numa batida de frente
  pele(g, 48, 40, (u, v) => { const x = (0.5 - u) * (1.62 - v * v * 0.2), k = amasso * v * v, on = Math.sin(x * 9 + v * 5) * Math.cos(v * 14 + x * 3); return [x, 0.925 + 0.022 * Math.cos(x * 1.9) + 0.012 * gauss(Math.abs(x), 0.42, 0.05) - v * 0.045 - v ** 5 * 0.09 + k * (0.13 + on * 0.07), -1.08 - v * (0.86 - k * 0.3)]; }, L);
  pele(g, 30, 4, (u, v) => [(0.5 - u) * 1.56, 0.925 + v * 0.004, -1.115 + v * 0.05], FRISO); for (const s of [-0.4, 0.14]) { tubo(g, [[s, 0.958, -1.075], [s + 0.24, 0.972, -1.055], [s + 0.46, 0.972, -1.04]], 0.0042, FRISO); }
  for (const s of [-1, 1]) {
    // forro da porta em relevo, apoio, puxador, vidros elétricos e alto-falante
    const porta = [[0.3, 0.775], [0.42, 0.75], [0.55, 0.752], [0.62, 0.725], [0.665, 0.66], [0.69, 0.665], [0.715, 0.735], [0.8, 0.752], [0.88, 0.742], [0.912, 0.765], [0.905, 0.815]];
    pele(g, 60, 44, (u, v) => { const [y, x] = cr(porta, v), z = -0.62 + u * 2.15, a = gauss(z, 0.0, 0.42); return [s * (0.76 + (x - 0.76) * (0.35 + 0.65 * a)), y, s > 0 ? z : 0.91 - z]; }, (u, v) => v > 0.8 ? ESC : v > 0.62 ? AZUL : v > 0.585 ? ACO : v > 0.36 && v < 0.55 ? PETR : ESC);
    tubo(g, [[s * 0.722, 0.8, -0.38], [s * 0.7, 0.805, -0.33], [s * 0.7, 0.805, -0.24], [s * 0.722, 0.8, -0.2]], 0.0075, CROMO); for (let i = 0; i < (s < 0 ? 4 : 1); i++) g.box(s * (0.675 + (i % 2) * 0.034), 0.692, -0.13 + Math.floor(i / 2) * 0.05, 0.026, 0.012, 0.036, FRISO);
    g.solido(new THREE.TorusGeometry(0.078, 0.005, 8, 44).rotateY(Math.PI / 2), s * 0.742, 0.47, -0.42, 1, 1, 1, ESC, true); for (let r = 1; r < 5; r++) g.solido(new THREE.TorusGeometry(r * 0.016, 0.002, 6, 32).rotateY(Math.PI / 2), s * 0.744, 0.47, -0.42, 1, 1, 1, FRISO, true);
    // colunas e teto
    tubo(g, [[s * 0.765, 0.9, -1.09], [s * 0.7, 1.12, -0.78], [s * 0.635, 1.33, -0.46], [s * 0.605, 1.425, -0.28]], 0.0235, CLARO, 30, 16); tubo(g, [[s * 0.605, 1.425, -0.3], [s * 0.608, 1.44, 0.3], [s * 0.6, 1.425, 1.15]], 0.025, CLARO, 24, 14); tubo(g, [[s * 0.765, 0.88, 0.44], [s * 0.71, 1.15, 0.42], [s * 0.61, 1.43, 0.4]], 0.031, CLARO, 20, 14); tubo(g, [[s * 0.755, 0.88, 1.5], [s * 0.69, 1.18, 1.32], [s * 0.6, 1.425, 1.12]], 0.058, CLARO, 20, 14);
    tubo(g, [[s * 0.625, 1.385, 0.02], [s * 0.6, 1.36, 0.08], [s * 0.6, 1.36, 0.2], [s * 0.625, 1.385, 0.26]], 0.009, CLARO, 20, 10);
    g.box(s * 0.31, 1.394, -0.215, 0.42, 0.018, 0.16, 0x4a5056); for (const q of [0, 1]) tubo(g, [[s * 0.77, 0.935 + q * 0.045, -0.84], [s * 0.81, 0.955 + q * 0.03, -0.88], [s * 0.86, 0.965 + q * 0.03, -0.9]], 0.0085, q ? TINTA : FRISO, 14, 10); tubo(g, [[s * 0.79, 0.955, -1.0], [s * 0.79, 0.955, 1.4]], 0.007, FRISO, 6, 8);
    // bancos com abas laterais e costura
    const banco = (X, Z, w, h0, h, inc) => { const S = (t, k) => { const a = t * 6.28319; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * k, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7]; };
      pele(g, 44, 30, (u, v) => { const y = v * h, l = w * (0.92 + 0.1 * Math.sin(v * 3)) * (v > 0.88 ? Math.sqrt(Math.max(0.05, 1 - ((v - 0.88) / 0.12) ** 2)) : 1), [a, b] = S(1 - u, l), aba = b < 0 ? -(Math.abs(a / w) ** 4) * 0.05 : 0; return [X + a, h0 + y, Z + y * inc + b * 0.062 + aba]; }, (u, v) => { const f = u > 0.5; return f && Math.abs((v * 9) % 1 - 0.5) < 0.06 && Math.abs(((1 - u) * 6.283) % 3.1416 - 1.57) < 0.9 ? FRISO : f && Math.abs(Math.abs(((1 - u) * 6.283) % 3.1416 - 1.57) - 0.98) < 0.05 ? AMBAR : f && Math.abs(((1 - u) * 6.283) % 3.1416 - 1.57) < 0.95 ? COURO : AZUL; });
      g.box(X, h0 - 0.12, Z - 0.24, w * 2, 0.13, 0.52, AZUL); };
    if (s > 0) { banco(0.37, 0.44, 0.235, 0.52, 0.55, 0.16); g.solido(new THREE.SphereGeometry(1, 28, 20), 0.37, 1.16, 0.55, 0.13, 0.085, 0.05, AZUL, true); for (const q of [-0.05, 0.05]) tubo(g, [[0.37 + q, 1.04, 0.53], [0.37 + q, 1.12, 0.545]], 0.006, CROMO, 4, 8); }
    banco(s * 0.36, 1.2, 0.3, 0.52, 0.42, 0.14); g.solido(new THREE.SphereGeometry(1, 22, 16), s * 0.36, 1.0, 1.29, 0.11, 0.06, 0.045, AZUL, true);
    g.quad([s * 0.83, 0.3, -1.05], [s * 0.83, 0.3, 1.5], [s * 0.83, 0.9, 1.5], [s * 0.83, 0.92, -1.05], L);
  }
  pele(g, 24, 24, (u, v) => { const x = (u - 0.5) * 1.22; return [x, 1.462 - (x / 0.61) ** 2 * 0.028, -0.32 + v * 1.5]; }, CLARO); tubo(g, [[-0.6, 1.425, -0.3], [0, 1.452, -0.33], [0.6, 1.425, -0.3]], 0.024, CLARO, 24, 12); tubo(g, [[-0.6, 1.42, 1.14], [0, 1.445, 1.16], [0.6, 1.42, 1.14]], 0.03, CLARO, 24, 12); g.box(0, 1.41, -0.21, 0.13, 0.03, 0.1, 0x4a5056);
  g.box(0, 0.28, -0.78, 1.6, 0.2, 0.22, FRISO); g.box(0, 0.845, 1.42, 1.46, 0.04, 0.34, ESC); g.box(0, 0.32, 1.35, 1.5, 0.52, 0.05, COURO); g.box(0, 0.36, 1.06, 0.5, 0.1, 0.48, COURO); g.box(0, 0.42, 1.27, 0.34, 0.42, 0.1, COURO); g.quad([-0.8, 0.3, 1.6], [0.8, 0.3, 1.6], [0.8, 0.3, -0.75], [-0.8, 0.3, -0.75], 0x1b1f23);
  // console, coifa do câmbio, porta-copos e pedais
  pele(g, 30, 40, (u, v) => { const a = u * Math.PI, z = -0.56 + v * 1.0; return [0.01 - Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * 0.115, 0.3 + Math.sin(a) ** 0.35 * (0.24 + 0.05 * gauss(v, 0.75, 0.2) - 0.02 * v), z]; }, (u, v) => v > 0.62 ? AZUL : BRILHO); for (let i = 0; i < 6; i++) g.solido(new THREE.TorusGeometry(0.052 - i * 0.0072, 0.0085, 10, 32).rotateX(Math.PI / 2), 0.01, 0.548 + i * 0.012, -0.2, 1, 1, 1, COURO, true); g.solido(new THREE.TorusGeometry(0.062, 0.0032, 8, 40).rotateX(Math.PI / 2), 0.01, 0.546, -0.2, 1, 1, 1.25, AMBAR, true); for (const z of [-0.01, 0.09]) g.solido(new THREE.TorusGeometry(0.036, 0.004, 8, 32).rotateX(Math.PI / 2), 0.01, 0.553, z, 1, 1, 1, CROMO, true);
  tubo(g, [[0.02, 1.45, -0.36], [0.02, 1.41, -0.46], [0.02, 1.375, -0.52]], 0.0085, ESC, 10, 10); return g.malha(mat);
}
// Volante de base reta: aro de couro com empunhadura perfurada, dois raios largos, cubo fino e haste dupla embaixo
export function volanteAlto() {
  const g = new Geo(3), R = 0.178, perfil = a => { const y = Math.sin(a) * R; return [Math.cos(a) * R, y < -0.142 ? -0.142 - (y + 0.142) * -0.12 : y]; };
  pele(g, 150, 18, (u, v) => { const a = u * 6.28319, b = v * 6.28319, [x, y] = perfil(a), l = Math.hypot(x, y), k = 0.0152 * (1 + 0.16 * (gauss(Math.abs(Math.abs(Math.atan2(y, x)) - 0.42), 0, 0.24) + gauss(Math.abs(Math.abs(Math.atan2(y, x)) - 2.72), 0, 0.24))); return [x + x / l * Math.cos(b) * k, y + y / l * Math.cos(b) * k, Math.sin(b) * k]; }, u => { const a = Math.abs(Math.atan2(Math.sin(u * 6.28319), Math.cos(u * 6.28319))), s = Math.sin(u * 6.28319); return s < -0.62 ? AZUL : a < 0.62 || a > 2.52 ? PLAST : COURO; });
  for (const s of [-1, 1]) for (const a of [0.62, -0.67]) { const an = s > 0 ? a : Math.PI - a; g.solido(new THREE.TorusGeometry(0.0162, 0.0011, 6, 28).rotateX(Math.PI / 2).rotateZ(an), Math.cos(an) * R, Math.sin(an) * R, 0, 1, 1, 1, AMBAR, true); }
  const cubo = new THREE.Shape(); cubo.moveTo(-0.062, 0.034); cubo.quadraticCurveTo(0, 0.05, 0.062, 0.034); cubo.quadraticCurveTo(0.07, 0, 0.05, -0.036); cubo.quadraticCurveTo(0, -0.056, -0.05, -0.036); cubo.quadraticCurveTo(-0.07, 0, -0.062, 0.034); g.solido(new THREE.ExtrudeGeometry(cubo, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 6, curveSegments: 20 }), 0, 0, -0.004, 1, 1, 1, ESC);
  g.box(0, -0.004, 0.0255, 0.036, 0.0035, 0.002, CROMO); g.box(0, 0.004, 0.0255, 0.022, 0.0035, 0.002, CROMO);
  for (const s of [-1, 1]) { pele(g, 24, 14, (u, v) => { const a = v * 6.28319, x = 0.058 + u * 0.112, h = 0.023 - 0.007 * Math.sin(u * 3.14); return [s * x, 0.006 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * h * s, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * 0.009]; }, ESC); g.box(s * 0.108, 0.004 - 0.013, 0.0085, 0.052, 0.027, 0.004, BRILHO); for (let i = 0; i < 4; i++) g.box(s * (0.096 + (i % 2) * 0.024), -0.004 + (i >> 1) * 0.012, 0.0125, 0.019, 0.009, 0.0015, i === 1 ? ACO : PLAST);
    pele(g, 16, 12, (u, v) => { const a = v * 6.28319; return [s * (0.016 + u * 0.012) + Math.cos(a) * 0.0065 * s, -0.046 - u * 0.095, Math.sin(a) * 0.006]; }, ACO); }
  return g;
}
// Alavancas da seta e do limpador, atrás do volante
export function hastes(mat) { const f = s => { const g = new Geo(2); tubo(g, [[0, 0, 0], [s * 0.09, 0.012, 0.004], [s * 0.15, 0.02, 0.01]], 0.0075, ESC, 16, 12); g.solido(new THREE.CylinderGeometry(0.0105, 0.0095, 0.045, 20).rotateZ(Math.PI / 2 - s * 0.13), s * 0.152, 0.0205, 0.01, 1, 1, 1, PLAST, true); return g.malha(mat); }; return [f(-1), f(1)]; }
