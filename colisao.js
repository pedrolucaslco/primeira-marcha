// Colisão entre caixas giradas, com impulso, atrito e rotação. Corpo: { x, z, ang, vx, vz, w, hl, hw, im, ii }
// (hl/hw = meia medida no comprimento e na largura; im/ii = inverso da massa e da inércia; 0 = parede).
const eixos = b => { const s = Math.sin(b.ang), c = Math.cos(b.ang); return [[-s, -c], [c, -s]]; };
const cantos = b => { const [f, r] = eixos(b); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + f[0] * b.hl * i + r[0] * b.hw * j, b.z + f[1] * b.hl * i + r[1] * b.hw * j]); };
const dentro = (p, b, folga) => { const [f, r] = eixos(b), dx = p[0] - b.x, dz = p[1] - b.z; return Math.abs(dx * f[0] + dz * f[1]) <= b.hl + folga && Math.abs(dx * r[0] + dz * r[1]) <= b.hw + folga; };
export const parede = s => ({ x: (s[0] + s[1]) / 2, z: (s[2] + s[3]) / 2, ang: 0, vx: 0, vz: 0, w: 0, hl: (s[3] - s[2]) / 2, hw: (s[1] - s[0]) / 2, im: 0, ii: 0 });
export const ponto = (b, px, pz) => [b.vx + b.w * (pz - b.z), b.vz - b.w * (px - b.x)];
// Sobreposição entre a e b: normal de b para a, profundidade e ponto de contato.
export function toca(a, b) {
  if (Math.hypot(a.x - b.x, a.z - b.z) > Math.hypot(a.hl, a.hw) + Math.hypot(b.hl, b.hw)) return null;
  const A = cantos(a), B = cantos(b); let prof = 1e9, n = null;
  for (const e of [...eixos(a), ...eixos(b)]) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const d = p[0] * e[0] + p[1] * e[1]; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const p of B) { const d = p[0] * e[0] + p[1] * e[1]; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    const o = Math.min(a1 - b0, b1 - a0); if (o <= 0) return null; if (o < prof) { prof = o; const s = a1 - b0 < b1 - a0 ? -1 : 1; n = [e[0] * s, e[1] * s]; }
  }
  const pts = [...A.filter(p => dentro(p, b, 0.02)), ...B.filter(p => dentro(p, a, 0.02))]; let px = 0, pz = 0;
  if (pts.length) { for (const p of pts) { px += p[0] / pts.length; pz += p[1] / pts.length; } } else { px = (a.x + b.x) / 2; pz = (a.z + b.z) / 2; }
  return { nx: n[0], nz: n[1], prof, px, pz };
}
// Aplica o impulso e separa os corpos. Devolve a mudança de velocidade no contato (m/s), ou 0 se já se afastavam.
export function resolver(a, b, c) {
  const soma = a.im + b.im || 1, k = Math.max(0, c.prof - 0.005) / soma; a.x += c.nx * k * a.im; a.z += c.nz * k * a.im; b.x -= c.nx * k * b.im; b.z -= c.nz * k * b.im;
  const va = ponto(a, c.px, c.pz), vb = ponto(b, c.px, c.pz), rx = va[0] - vb[0], rz = va[1] - vb[1], vn = rx * c.nx + rz * c.nz; if (vn >= 0) return 0;
  const inv = (nx, nz) => { let s = soma; for (const q of [a, b]) { const t = (c.pz - q.z) * nx - (c.px - q.x) * nz; s += t * t * q.ii; } return s; };
  const aplica = (jx, jz) => { for (const [q, s] of [[a, 1], [b, -1]]) { q.vx += jx * s * q.im; q.vz += jz * s * q.im; q.w += ((c.pz - q.z) * jx - (c.px - q.x) * jz) * s * q.ii; } };
  // Lataria absorve energia: quanto mais forte a batida, menos ela quica.
  const e = Math.max(0.06, 0.28 - 0.025 * -vn), j = -(1 + e) * vn / inv(c.nx, c.nz); aplica(c.nx * j, c.nz * j);
  const tx = -c.nz, tz = c.nx, vt = rx * tx + rz * tz, jt = Math.max(-0.45 * j, Math.min(0.45 * j, -vt / inv(tx, tz))); aplica(tx * jt, tz * jt);
  return -vn;
}
