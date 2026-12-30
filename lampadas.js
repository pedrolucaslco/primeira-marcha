// Lentes dos faróis, lanternas e setas: cada uma é recortada sobre a própria lataria, para a luz sair exatamente de onde a lâmpada está.
import * as THREE from 'three';
// região: [x0, x1, y0, y1, opções]. e = elipse, u = só no centro, t = [x0, x1] no topo, o = folga
const R = {
  eu: { farol: [0, 1, 2].map(i => [0.625, 0.745, 0.561 + i * 0.07, 0.614 + i * 0.07]), fio: [[-0.58, 0.58, 0.746, 0.754, { u: 1, n: 40 }]], lant: [[0.605, 0.70, 0.725, 0.797], [0.655, 0.733, 0.8, 1.175, { t: [0.602, 0.663] }], [-0.6, 0.6, 0.776, 0.787, { u: 1, n: 40 }]], alto: [[-0.16, 0.16, 1.366, 1.384, { u: 1 }]], re: [[0.39, 0.5, 0.43, 0.47]], setaF: [[0.625, 0.745, 0.561, 0.6, { o: 0.02 }], [0.95, 1.025, 1.035, 1.052]], setaT: [[0.705, 0.785, 0.727, 0.795]] },
  carro: { farol: [[0.385, 0.715, 0.522, 0.648, { e: 1 }]], lant: [[0.46, 0.655, 0.56, 0.715]], setaF: [[0.655, 0.715, 0.55, 0.62, { o: 0.02 }]], setaT: [[0.662, 0.735, 0.565, 0.71]] },
  pick: { farol: [[0.385, 0.715, 0.615, 0.745, { e: 1 }]], lant: [[0.57, 0.705, 0.52, 0.735]], setaF: [[0.655, 0.715, 0.645, 0.715, { o: 0.02 }]], setaT: [[0.57, 0.705, 0.742, 0.81]] },
  moto: { farol: [[-0.085, 0.085, 0.795, 0.945, { u: 1, e: 1 }]], lant: [[-0.09, 0.09, 0.668, 0.752, { u: 1 }]], setaF: [[0.2, 0.26, 0.828, 0.872]], setaT: [[0.2, 0.26, 0.668, 0.712]] } };
// malhas simples têm o farol quadrado, em outra altura
const caixa = (y0, y1, a) => ({ farol: [[0.425, 0.695, y0 + 0.012, y1 - 0.012]], setaF: [[0.64, 0.7, y0 + 0.02, y1 - 0.02, { o: 0.02 }]], ...a });
const regioes = (tipo, nv) => tipo === 'eu' || tipo === 'moto' || nv === 'alto' ? R[tipo] : { ...R[tipo], ...(nv > 1 ? caixa(0.52, 0.65) : caixa(0.56, 0.71)) };
function colar(p, tri, lista, d, lado) {
  const P = [], C = []; for (const [x0, x1, y0, y1, { e, u, t = [x0, x1], n = 8, o = 0.007 } = {}] of lista) for (const s of u ? [1] : lado ? [lado] : [-1, 1]) {
    const nu = e ? 24 : n, nv = e ? 5 : 8, pt = (i, j) => { const a = i / nu, b = j / nv; if (e) { const w = a * 6.28319; return [s * ((x0 + x1) / 2 + Math.cos(w) * b * (x1 - x0) / 2), (y0 + y1) / 2 + Math.sin(w) * b * (y1 - y0) / 2]; } const A = x0 + (t[0] - x0) * b, B = x1 + (t[1] - x1) * b; return [s * (A + (B - A) * a), y0 + (y1 - y0) * b]; };
    const X = s > 0 ? [Math.min(x0, t[0]), Math.max(x1, t[1])] : [-Math.max(x1, t[1]), -Math.min(x0, t[0])], perto = tri.filter(k => { const a = p[k], b = p[k + 3], c = p[k + 6], g = p[k + 1], h = p[k + 4], i = p[k + 7]; return Math.max(a, b, c) >= X[0] && Math.min(a, b, c) <= X[1] && Math.max(g, h, i) >= y0 && Math.min(g, h, i) <= y1; });
    const alt = (x, y) => { let m = -9; for (const k of perto) { const ax = p[k], ay = p[k + 1], bx = p[k + 3] - ax, by = p[k + 4] - ay, cx = p[k + 6] - ax, cy = p[k + 7] - ay, D = bx * cy - by * cx; if (Math.abs(D) < 1e-10) continue; const v = ((x - ax) * cy - (y - ay) * cx) / D, w = (bx * (y - ay) - by * (x - ax)) / D; if (v < -1e-4 || w < -1e-4 || v + w > 1.0002) continue; m = Math.max(m, (p[k + 2] + v * (p[k + 5] - p[k + 2]) + w * (p[k + 8] - p[k + 2])) * d); } return m < -8 ? null : [x, y, (m + o) * d]; };
    const Q = []; for (let i = 0; i <= nu; i++) { Q.push([]); for (let j = 0; j <= nv; j++) Q[i].push(alt(...pt(i, j))); } const c = [0, 0, 0, 0];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [Q[i][j], Q[i + 1][j], Q[i + 1][j + 1], Q[i][j + 1]]; if (q.some(a => !a)) continue; const z = q.map(a => a[2]); if (Math.max(...z) - Math.min(...z) > 0.12) continue; for (const k of [0, 1, 2, 0, 2, 3]) P.push(...q[k]); for (const a of q) { c[0] += a[0]; c[1] += a[1]; c[2] += a[2]; c[3]++; } }
    if (c[3]) C.push([c[0] / c[3], c[1] / c[3], c[2] / c[3]]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.centros = C; return g;
}
const juntar = (a, b) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3)); a.dispose(); b.dispose(); return g; };
const prontas = {};
// `chave` guarda o resultado para os veículos iguais; sem ela (lataria amassada) o recorte é refeito.
export function lampadas(tipo, nv, geo, chave) {
  if (chave && prontas[chave]) return prontas[chave]; const p = geo.attributes.position.array, F = [], T = [], r = regioes(tipo, nv), N = geo.attributes.position.count * 3, lim = tipo === 'moto' ? 0.4 : 1.1;
  for (let k = 0; k < N; k += 9) { const z = (p[k + 2] + p[k + 5] + p[k + 8]) / 3; if (z < -lim || (tipo === 'eu' && z < -0.42 && Math.abs(p[k]) > 0.88)) F.push(k); else if (z > lim) T.push(k); }
  const L = { farol: colar(p, F, r.farol, -1), lant: colar(p, T, r.lant, 1), setas: [-1, 1].map(s => juntar(colar(p, F, r.setaF, -1, s), colar(p, T, r.setaT, 1, s))) };
  if (r.fio) { L.fio = colar(p, F, r.fio, -1); L.alto = colar(p, T, r.alto, 1); L.re = colar(p, T, r.re, 1); }
  const media = (C, s) => { const q = C.filter(c => tipo === 'moto' || c[0] * s > 0.1); return q.length ? [0, 1, 2].map(i => q.reduce((a, c) => a + c[i], 0) / q.length) : null; }, S = tipo === 'moto' ? [1] : [-1, 1];
  L.frente = S.map(s => media(L.farol.centros, s)).filter(Boolean); L.tras = S.map(s => media(L.lant.centros, s)).filter(Boolean); if (chave) prontas[chave] = L; else L.solta = true; return L;
}
export const soltarLampadas = L => { if (L?.solta) for (const g of [L.farol, L.lant, L.fio, L.alto, L.re, L.halo, ...L.setas]) g?.dispose(); };
export const matFarol = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.84).multiplyScalar(2.4), side: THREE.DoubleSide });
// Geometria vazia, até a primeira lente ser encaixada
export const vazia = () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3));
