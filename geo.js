// Montador de malhas: tudo vira poucas malhas com cor e tipo de textura por vértice.
import * as THREE from 'three';
const cor = new THREE.Color(), cores = new Map();
const linear = hex => { let v = cores.get(hex); if (!v) { cor.set(hex); v = [cor.r, cor.g, cor.b].map(c => Math.round(c * 65535)); cores.set(hex, v); } return v; };
// Cor → textura procedural (ver ruido.js). Cores fora da lista ficam lisas.
const TIPO = new Map(); export const texturizar = (tipo, ...hex) => hex.forEach(h => TIPO.set(h, tipo));
const cubos = {}, V = THREE.Vector3;
export class Geo {
  constructor(arred = 0) { this.q = 0; this.cap = 0; this.arred = arred; this.crescer(300); }
  crescer(n) { const c = Math.max(n, this.cap * 2), nv = (A, k, v) => { const a = new A(c * k); if (v) a.set(v); return a; }; this.p = nv(Float32Array, 3, this.p); this.n = nv(Int16Array, 3, this.n); this.c = nv(Uint16Array, 3, this.c); this.t = nv(Uint8Array, 1, this.t); this.cap = c; }
  v(a, n, k, t) { const i = this.q++, j = i * 3; this.p[j] = a[0]; this.p[j + 1] = a[1]; this.p[j + 2] = a[2]; this.n[j] = n[0] * 32767; this.n[j + 1] = n[1] * 32767; this.n[j + 2] = n[2] * 32767; this.c[j] = k[0]; this.c[j + 1] = k[1]; this.c[j + 2] = k[2]; this.t[i] = t; }
  triN(a, b, c, na, nb, nc, hex) { if (this.q + 3 > this.cap) this.crescer(this.q + 3); const k = linear(hex), t = TIPO.get(hex) || 0; this.v(a, na, k, t); this.v(b, nb, k, t); this.v(c, nc, k, t); }
  tri(a, b, c, hex) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1, n = [x / l, y / l, z / l]; this.triN(a, b, c, n, n, n, hex);
  }
  quad(a, b, c, d, hex) { this.tri(a, b, c, hex); this.tri(a, c, d, hex); }
  // Caixa: x,z no centro; y na base. Com `arred`, as quinas são arredondadas.
  box(x, y, z, w, h, d, hex, topo = hex) {
    const s = this.arred; if (s && Math.min(w, h, d) > 0.012) {
      const m = 2 * s + 1, g = cubos[m] ||= new THREE.BoxGeometry(1, 1, 1, m, m, m).toNonIndexed().attributes.position, r = Math.min(Math.min(w, h, d) * 0.32, 0.07), bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, P = [], N = [];
      for (let i = 0; i < g.count; i++) { const X = g.getX(i), Y = g.getY(i), Z = g.getZ(i), l = Math.hypot(X, Y, Z), n = [X / l, Y / l, Z / l]; N.push(n); P.push([x + Math.sign(X) * bx + n[0] * r, y + h / 2 + Math.sign(Y) * by + n[1] * r, z + Math.sign(Z) * bz + n[2] * r]); }
      for (let i = 0; i < P.length; i += 3) this.triN(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2], N[i][1] > 0.7 ? topo : hex); return;
    }
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
    this.quad([a, y, f], [b, y, f], [b, t, f], [a, t, f], hex); this.quad([b, y, e], [a, y, e], [a, t, e], [b, t, e], hex);
    this.quad([b, y, f], [b, y, e], [b, t, e], [b, t, f], hex); this.quad([a, y, e], [a, y, f], [a, t, f], [a, t, e], hex);
    this.quad([a, t, f], [b, t, f], [b, t, e], [a, t, e], topo); this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], hex);
  }
  telhado(x, y, z, w, h, d, hex, parede) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
    this.quad([a, y, f], [b, y, f], [b, t, z], [a, t, z], hex); this.quad([b, y, e], [a, y, e], [a, t, z], [b, t, z], hex);
    this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], 0xe9e2d4);
    this.tri([b, y, f], [b, y, e], [b, t, z], parede); this.tri([a, y, e], [a, y, f], [a, t, z], parede);
  }
  viga(a, b, w, h, hex) {
    const A = new V(...a), B = new V(...b), d = B.clone().sub(A).normalize();
    const s = new V().crossVectors(d, Math.abs(d.y) > 0.95 ? new V(1, 0, 0) : new V(0, 1, 0)).normalize().multiplyScalar(w / 2), u = new V().crossVectors(s, d).normalize().multiplyScalar(h / 2);
    const P = (o, i, j) => o.clone().addScaledVector(s, i).addScaledVector(u, j).toArray(), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const m = k[i], n = k[(i + 1) % 4]; this.quad(P(A, ...m), P(A, ...n), P(B, ...n), P(B, ...m), hex); }
    this.quad(...k.map(m => P(B, ...m)), hex); this.quad(...k.slice().reverse().map(m => P(A, ...m)), hex);
  }
  // Sólido do Three.js. `liso` usa normais suaves; `deforma(x,y,z)` devolve um fator de escala (ruído).
  solido(g, x, y, z, sx, sy, sz, hex, liso = false, deforma = null, eixoX = false) {
    let h = g; if (deforma) { h = g.clone(); const p = h.attributes.position; for (let i = 0; i < p.count; i++) { const k = deforma(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } if (liso) h.computeVertexNormals(); }
    const p = h.attributes.position, m = h.attributes.normal, ix = h.index, q = ix ? ix.count : p.count;
    const P = i => { const X = p.getX(i) * sx, Y = p.getY(i) * sy, Z = p.getZ(i) * sz; return eixoX ? [x + Y, y - X, z + Z] : [x + X, y + Y, z + Z]; }, N = i => { const X = m.getX(i) / sx, Y = m.getY(i) / sy, Z = m.getZ(i) / sz, l = Math.hypot(X, Y, Z) || 1; return eixoX ? [Y / l, -X / l, Z / l] : [X / l, Y / l, Z / l]; };
    for (let i = 0; i < q; i += 3) { const [a, b, c] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2]; if (liso) this.triN(P(a), P(b), P(c), N(a), N(b), N(c), hex); else this.tri(P(a), P(b), P(c), hex); }
  }
  // Carroceria: seções arredondadas [z, meia largura, base, topo] ligadas ao longo do carro.
  loft(est, m, passos, pinta) {
    const S = [], cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
    for (let i = 0; i < est.length - 1; i++) for (let k = 0; k < passos; k++) { const e = j => est[clamp(j, 0, est.length - 1)]; S.push([0, 1, 2, 3].map(q => q ? cat(e(i - 1)[q], e(i)[q], e(i + 1)[q], e(i + 2)[q], k / passos) : e(i)[0] + (e(i + 1)[0] - e(i)[0]) * k / passos)); } S.push(est.at(-1));
    const sup = v => Math.sign(v) * Math.sqrt(Math.abs(v)), P = S.map(([z, w, a, b]) => Array.from({ length: m }, (_, j) => { const t = (j + 0.5) / m * 6.28319; return [sup(Math.cos(t)) * w, (a + b) / 2 + sup(Math.sin(t)) * (b - a) / 2, z]; }));
    const N = P.map((l, i) => l.map((_, j) => { const a = P[Math.max(0, i - 1)][j], b = P[Math.min(P.length - 1, i + 1)][j], c = l[(j + m - 1) % m], d = l[(j + 1) % m], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], q = Math.hypot(...n) || 1; return n.map(k => k / q); }));
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, a = P[i][j], b = P[i][k], c = P[i + 1][k], d = P[i + 1][j], h = pinta((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2); this.triN(a, b, c, N[i][j], N[i][k], N[i + 1][k], h); this.triN(a, c, d, N[i][j], N[i + 1][k], N[i + 1][j], h); }
    for (const [i, s] of [[0, 1], [P.length - 1, -1]]) { const o = [0, (S[i][2] + S[i][3]) / 2, S[i][0]]; for (let j = 0; j < m; j++) { const a = P[i][j], b = P[i][(j + 1) % m]; s > 0 ? this.tri(o, b, a, pinta(...o)) : this.tri(o, a, b, pinta(...o)); } }
  }
  get tris() { return this.q / 3; }
  malha(mat) {
    const g = new THREE.BufferGeometry(), n = this.q * 3; g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, n), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, n), 3, true)); g.setAttribute('tipo', new THREE.BufferAttribute(this.t.slice(0, this.q), 1)); return new THREE.Mesh(g, mat);
  }
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
