// Placas e semáforos em 3D.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { NOS, DIR, dirDe, sinal, LIMITE, LIMITE_AV, avenida, RETA } from './rede.js';
export function criarPlacas(cena, altura, solidos) {
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 256; const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
  const oct = (x, r, cor) => { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; c.lineTo(x + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill(); };
  oct(128, 124, '#fff'); oct(128, 113, '#c22f22'); c.fillStyle = '#fff'; c.font = '900 70px Overpass, Arial, sans-serif'; c.fillText('PARE', 128, 136);
  const tri = (r, cor) => { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; c.lineTo(384 + Math.cos(a) * r, 100 + Math.sin(a) * r); } c.fill(); }; tri(142, '#c22f22'); tri(88, '#fff');
  c.fillStyle = '#c22f22'; c.beginPath(); c.arc(640, 128, 124, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(640, 128, 98, 0, 7); c.fill(); c.fillStyle = '#15211d'; c.font = '900 104px Overpass, Arial, sans-serif'; c.fillText(LIMITE, 640, 130); c.font = '700 32px Overpass, Arial, sans-serif'; c.fillText('km/h', 640, 194);
  for (const [v80, num] of [[896, RETA.limite], [1152, LIMITE_AV]]) { c.fillStyle = '#c22f22'; c.beginPath(); c.arc(v80, 128, 124, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(v80, 128, 98, 0, 7); c.fill(); c.fillStyle = '#15211d'; c.font = '900 104px Overpass, Arial, sans-serif'; c.fillText(num, v80, 130); c.font = '700 32px Overpass, Arial, sans-serif'; c.fillText('km/h', v80, 194); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5 }), geos = [0, 1, 2, 3, 4].map(i => { const g = new THREE.PlaneGeometry(0.95, 0.95), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (i + u.getX(j)) / 5); return g; });
  const g = new Geo(), haste = (x, z, h) => { g.box(x, altura(x, z) - 0.1, z, 0.08, h, 0.08, 0x9aa0a4); solidos.push([x - 0.06, x + 0.06, z - 0.06, z + 0.06]); };
  const soltos = [], por = m => { cena.add(m); soltos.push(m); m.updateMatrix(); m.matrixAutoUpdate = false; }; let conta = 0;
  const placa = (tipo, x, z, k) => { const d = DIR[k], y = altura(x, z); haste(x, z, 2.9); const m = new THREE.Mesh(geos[tipo], mat); m.position.set(x - d[0] * 0.07, y + 2.45, z - d[1] * 0.07); m.rotation.y = Math.atan2(-d[0], -d[1]); por(m); const f = new THREE.Mesh(new THREE.CircleGeometry(0.42, tipo === 0 ? 8 : 12), new THREE.MeshLambertMaterial({ color: 0x8b9195 })); f.position.set(x - d[0] * 0.03, y + 2.45, z - d[1] * 0.03); f.rotation.y = Math.atan2(d[0], d[1]); if (tipo !== 1) por(f); };
  criarPlacas.brilho = k => { mat.color.setScalar(k); for (const m of soltos) if (m.material.map && m.material !== mat) m.material.color.setScalar(k); };
  const luzes = [], cor = { verde: 0x2ee66b, amarelo: 0xffc21f, vermelho: 0xff3b2b }, apagado = { verde: 0x12301d, amarelo: 0x33290d, vermelho: 0x37110d };
  const bola = new THREE.CircleGeometry(0.115, 14);
  const foco = (x, y, z, k, n) => {
    const d = DIR[k]; g.box(x, y, z, d[0] ? 0.2 : 0.36, 1.06, d[0] ? 0.36 : 0.2, 0x15191c); const L = { n, eixo: k % 2, m: {} };
    ['vermelho', 'amarelo', 'verde'].forEach((q, i) => { const m = new THREE.Mesh(bola, new THREE.MeshBasicMaterial({ color: apagado[q] })); m.position.set(x - d[0] * 0.11, y + 0.86 - i * 0.33, z - d[1] * 0.11); m.rotation.y = Math.atan2(-d[0], -d[1]); por(m); L.m[q] = m.material; }); luzes.push(L);
  };
  for (const n of NOS) n.regra.forEach((r, k) => {
    if (!r) return; const d = DIR[k], e = dirDe(d), P = (f, l) => [n.x + d[0] * f + e[0] * l, n.z + d[1] * f + e[1] * l];
    if (r === 'pare') placa(0, ...P(-9.8, 5.3), k); if (r === 'pref') placa(1, ...P(-9.8, 5.3), k);
    if (r === 'luz') {
      const [x, z] = P(9.4, 5.5), y = altura(x, z), [bx, bz] = P(9.4, 1.9); haste(x, z, 5.9); g.viga([x, y + 5.75, z], [bx, y + 5.75, bz], 0.1, 0.1, 0x9aa0a4); foco(bx, y + 4.75, bz, k, n);
      const [qx, qz] = P(-9.6, 5.3); haste(qx, qz, 3); foco(qx, altura(qx, qz) + 2.2, qz, k, n);
    }
    placa(avenida(n, k) ? 4 : 2, ...P(-55, 5.3), k);
  });
  // logo depois de cada cruzamento, para quem acabou de entrar na via
  for (const n of NOS) DIR.forEach((d, k) => { if (!n.viz[k]) return; const e = dirDe(d); placa(avenida(n, k) ? 4 : 2, n.x + d[0] * 24 + e[0] * 5.3, n.z + d[1] * 24 + e[1] * 5.3, k);
  });
  // Reta: limite de 80 na ida e na volta, 60 perto do bairro e placas de distância
  for (const z of [197, 560, 900]) placa(3, -9, z, 2); for (const z of [1190, 800, 420]) placa(3, 9, z, 0); placa(4, 9, 212, 0);
  const aviso = (txt, x, z, k) => { const q = document.createElement('canvas'); q.width = 512; q.height = 192; const d = q.getContext('2d'); d.fillStyle = '#fff'; d.fillRect(0, 0, 512, 192); d.fillStyle = '#00614a'; d.fillRect(10, 10, 492, 172); d.fillStyle = '#fff'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.font = '800 84px Overpass, Arial, sans-serif'; d.fillText(txt, 256, 102); const tx = new THREE.CanvasTexture(q); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const s = DIR[k][1]; for (const o of [-1, 1]) haste(x + o * 1.1, z, 3.4); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.27), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(x, 2.9, z - s * 0.08); m.rotation.y = s > 0 ? Math.PI : 0; por(m); g.box(x, 2.25, z, 3.45, 1.3, 0.05, 0x8b9195); };
  for (const d of [200, 400, 600, 800]) aviso(d + ' m', -10.8, 205 + d, 2); aviso('Retorno 200 m', -10.8, RETA.z1 - 200, 2); aviso('Bairro 300 m', 10.8, 424 + 20, 0);
  cena.add(g.malha(new THREE.MeshLambertMaterial({ vertexColors: true })));
  return (t, x = 0, z = 0, R = 1e4) => { if (conta++ % 12 === 0) for (const m of soltos) m.visible = Math.hypot(m.position.x - x, m.position.z - z) < Math.min(R, 170); for (const L of luzes) { const s = sinal(L.n, L.eixo, t)[0]; if (s !== L.s) { L.s = s; for (const q in L.m) L.m[q].color.set(q === s ? cor[q] : apagado[q]); } } };
}
