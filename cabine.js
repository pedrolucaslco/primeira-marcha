// Interior do carro em coordenadas locais (frente = −z). É desenhado numa segunda passada, sobre o mundo.
import * as THREE from 'three';
import { Geo, texturizar } from './geo.js';
import { comRuido } from './ruido.js';
import { criarBracos } from './bracos.js';
import { interiorAlto, volanteAlto, hastes, materialAlto, TINTA } from './alta.js';
export const OLHO = [-0.34, 1.17, 0.1];
const POS_ALAVANCA = { '-1': [1, 1], 0: [0, 0], 1: [-1, -1], 2: [-1, 1], 3: [0, -1], 4: [0, 1], 5: [1, -1] };

const P = 0x33393f, E = 0x23282d, F = 0xb9b3a7, L = TINTA, T = 0x5b6670;
texturizar(7, P, E, 0x3b4249, 0x1c2024, 0x30363c); texturizar(8, 0x474f57, 0x515a63, T, 0x1b1f23); texturizar(9, F, 0xcfc9bd);
// Parte fixa do interior, refeita a cada nível de detalhe
function interior(nivel, mat) {
  const g = new Geo(nivel > 1 ? nivel - 1 : 0);
  // painel
  g.quad([-0.76, 0.93, -0.52], [0.76, 0.93, -0.52], [0.76, 0.95, -1.06], [-0.76, 0.95, -1.06], P);
  g.quad([-0.76, 0.72, -0.44], [0.76, 0.72, -0.44], [0.76, 0.93, -0.52], [-0.76, 0.93, -0.52], 0x3b4249);
  g.quad([-0.76, 0.4, -0.55], [0.76, 0.4, -0.55], [0.76, 0.72, -0.44], [-0.76, 0.72, -0.44], E);
  g.box(-0.34, 0.985, -0.5, 0.42, 0.025, 0.16, E); for (const s of [-0.21, 0.21]) g.box(-0.34 + s, 0.82, -0.5, 0.02, 0.18, 0.15, E);
  g.box(0.06, 0.78, -0.475, 0.24, 0.12, 0.03, 0x11161a); g.box(0.06, 0.8, -0.458, 0.2, 0.08, 0.004, 0x2f5f78);
  for (const x of [-0.03, 0.06, 0.15]) g.box(x, 0.715, -0.44, 0.05, 0.05, 0.03, 0x15191d);
  for (const x of [-0.66, 0.3, 0.64]) g.box(x, 0.83, -0.478, 0.13, 0.07, 0.02, 0x15191d);
  g.quad([0.28, 0.79, -0.455], [0.7, 0.79, -0.455], [0.7, 0.77, -0.45], [0.28, 0.77, -0.45], 0x6d7780);
  // capô e assoalho
  g.quad([-0.8, 0.93, -1.08], [0.8, 0.93, -1.08], [0.72, 0.86, -1.9], [-0.72, 0.86, -1.9], L);
  for (const s of [-1, 1]) g.quad([s * 0.42, 0.936, -1.08], [s * 0.46, 0.936, -1.08], [s * 0.38, 0.868, -1.9], [s * 0.34, 0.868, -1.9], 0x2f353a);
  g.quad([-0.76, 0.3, 1.6], [0.76, 0.3, 1.6], [0.76, 0.3, -0.7], [-0.76, 0.3, -0.7], 0x1b1f23);
  for (const s of [-1, 1]) {
    // portas
    g.quad([s * 0.74, 0.3, -1.05], [s * 0.74, 0.3, 1.5], [s * 0.74, 0.9, 1.5], [s * 0.74, 0.92, -1.05], T);
    g.box(s * 0.77, 0.895, 0.22, 0.09, 0.035, 2.55, E); g.box(s * 0.7, 0.66, 0.0, 0.07, 0.05, 0.55, E);
    g.quad([s * 0.81, 0.3, -1.05], [s * 0.81, 0.3, 1.5], [s * 0.81, 0.9, 1.5], [s * 0.81, 0.92, -1.05], L);
    // colunas
    g.viga([s * 0.75, 0.92, -1.06], [s * 0.6, 1.43, -0.3], 0.055, 0.045, F); g.viga([s * 0.61, 1.42, -0.32], [s * 0.6, 1.42, 1.15], 0.06, 0.05, F);
    g.viga([s * 0.75, 0.9, 0.42], [s * 0.61, 1.42, 0.4], 0.09, 0.05, F); g.viga([s * 0.74, 0.9, 1.45], [s * 0.6, 1.42, 1.12], 0.2, 0.05, F);
    // retrovisor: carcaça e braço
    g.viga([s * 0.78, 0.94, -0.86], [s * 0.86, 0.97, -0.9], 0.05, 0.04, E);
    // bancos
    g.box(s * 0.36, 0.42, 0.2, 0.46, 0.14, 0.5, 0x474f57); if (s > 0) { g.box(0.36, 0.5, 0.5, 0.44, 0.52, 0.12, 0x515a63); g.box(0.36, 1.03, 0.52, 0.22, 0.15, 0.08, 0x515a63); }
    g.box(s * 0.36, 0.42, 1.0, 0.6, 0.14, 0.4, 0x474f57); g.box(s * 0.36, 0.5, 1.22, 0.62, 0.42, 0.1, 0x515a63);
    g.box(s * 0.32, 1.395, -0.24, 0.4, 0.02, 0.17, 0xcfc9bd);
  }
  g.box(0, 0.86, 1.42, 1.44, 0.04, 0.34, E); g.viga([-0.6, 1.42, 1.13], [0.6, 1.42, 1.13], 0.06, 0.06, F); g.viga([-0.61, 1.435, -0.31], [0.61, 1.435, -0.31], 0.06, 0.05, F);
  g.quad([-0.62, 1.45, 1.15], [0.62, 1.45, 1.15], [0.62, 1.45, -0.32], [-0.62, 1.45, -0.32], 0xcfc9bd);
  g.box(0.01, 0.3, -0.05, 0.22, 0.24, 0.95, E);
  g.viga([0.01, 1.43, -0.4], [0.01, 1.38, -0.5], 0.03, 0.03, E);
  if (nivel > 1) {
    const cil = new THREE.CylinderGeometry(1, 1, 1, 10 + nivel * 7), n = [0, 0, 4, 6, 8][nivel]; // difusores, botões, puxadores e limpadores
    for (const x of [-0.66, 0.3, 0.64]) for (let i = 0; i < n; i++) g.box(x, 0.838 + i * 0.056 / n, -0.468, 0.115, 0.005, 0.02, 0x59636b);
    for (const x of [-0.03, 0.06, 0.15]) { g.viga([x, 0.74, -0.43], [x, 0.74, -0.405], 0.036, 0.036, 0x767f86); g.box(x - 0.002, 0.752, -0.404, 0.004, 0.012, 0.004, 0xf4f4ef); }
    for (const s of [-1, 1]) { g.box(s * 0.7, 0.8, -0.32, 0.03, 0.025, 0.13, 0xaab0b5); g.box(s * 0.715, 0.38, -0.35, 0.03, 0.2, 0.3, E); if (nivel > 2) { for (let i = 0; i < (nivel - 1) * 4; i++) g.box(s * 0.699, 0.42 + i * 0.13 / (nivel - 1) / 4 * 1.3, -0.35, 0.006, 0.004, 0.22, 0x0f1214); for (let i = 0; i < 3; i++) g.box(s * 0.695, 0.715, -0.12 + i * 0.05, 0.03, 0.012, 0.03, 0x15191d); } }
    g.viga([-0.62, 0.965, -1.02], [-0.05, 0.985, -1.0], 0.008, 0.006, 0x101316); g.viga([0.0, 0.965, -1.02], [0.52, 0.985, -1.0], 0.008, 0.006, 0x101316);
    g.solido(cil, 0.01, 0.545, -0.2, 0.07, 0.03, 0.09, 0x15191d, true); g.solido(cil, 0.01, 0.55, 0.1, 0.04, 0.05, 0.04, 0x15191d, true);
    if (nivel > 2) { g.viga([-0.76, 0.935, -0.525], [0.76, 0.935, -0.525], 0.006, 0.004, 0x8c969d); for (let i = 0; i < nivel * 6; i++) g.box(0.36, 0.52 + i * 0.48 / (nivel * 6), 0.435, 0.3, 0.004, 0.006, 0x3c444b); for (const x of [-0.06, 0.18]) for (let i = 0; i < 4; i++) g.box(x, 0.795 + i * 0.024, -0.456, 0.022, 0.014, 0.01, 0x596268); }
  }
  return g.malha(mat);
}
export function criarCabine(nivel) {
  const cena = new THREE.Scene(), mat = comRuido(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); let fixo = interior(nivel, mat), hp = false, nv = nivel, amasso = 0; cena.add(fixo); const matA = materialAlto({ side: THREE.DoubleSide, envMapIntensity: 0.32 });

  // volante
  const eixo = new THREE.Group(), roda = new THREE.Group(); eixo.position.set(-0.34, 0.845, -0.3); eixo.rotation.x = -0.42;
  const pr = new THREE.MeshLambertMaterial({ color: 0x1c2024 }), pr2 = new THREE.MeshLambertMaterial({ color: 0x30363c });
  const aro = n => new THREE.TorusGeometry(0.178, 0.0145, [4, 6, 10, 14, 20][n], [12, 22, 40, 64, 110][n]), volante = new THREE.Mesh(aro(nivel), pr); roda.add(volante);
  const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.04, 20), pr2); cubo.rotation.x = Math.PI / 2; roda.add(cubo);
  for (const a of [0, Math.PI, -Math.PI / 2]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.034, 0.016), pr2); r.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0); r.rotation.z = a; roda.add(r); }
  const marca = new THREE.Mesh(new THREE.TorusGeometry(0.0158, 0.0011, 8, 32).rotateY(Math.PI / 2).scale(2.2, 1, 1), new THREE.MeshLambertMaterial({ color: 0xb08a52 })); marca.position.set(0, 0.178, 0); roda.add(marca);
  eixo.add(roda); cena.add(eixo);

  // versão high poly do volante e das hastes
  const vAlto = volanteAlto().malha(matA), [hE, hD] = hastes(matA); vAlto.visible = hE.visible = hD.visible = false; roda.add(vAlto); hE.position.set(-0.05, 0.005, -0.045); hD.position.set(0.05, 0.005, -0.045); eixo.add(hE, hD); const simples = roda.children.filter(o => o !== vAlto && o !== marca);
  const bolaA = new THREE.Mesh(new THREE.SphereGeometry(0.027, 40, 28), new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.25, envMapIntensity: 0.6 }));
  // rachaduras do para-brisa, que aparecem numa pancada forte
  const racha = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf2f7fa, transparent: true, opacity: 0.6 })); cena.add(racha);
  const rachar = f => { const P = [], n = Math.round(6 + f * 1.2), cx = (Math.random() - 0.5) * 0.9 + 0.15, cv = 0.35 + Math.random() * 0.3, no = (x, v) => [x, 0.96 + v * 0.44, -1.02 + v * 0.7], R = 0.1 + Math.min(0.32, f * 0.025); for (let i = 0; i < n; i++) { let a = i / n * 6.283 + Math.random() * 0.4, x = cx, v = cv; for (let k = 0; k < 6; k++) { const l = R / 6 * (0.6 + Math.random()), X = x + Math.cos(a) * l, V = Math.min(0.97, Math.max(0.02, v + Math.sin(a) * l * 1.5)); if (Math.abs(X) > 0.66 - V * 0.1) break; P.push(...no(x, v), ...no(X, V)); if (k === 2 && Math.random() < 0.7) { const b = a + 1.5; P.push(...no(X, V), ...no(X + Math.cos(b) * l * 1.3, Math.min(0.97, Math.max(0.02, V + Math.sin(b) * l * 1.9)))); } x = X; v = V; a += (Math.random() - 0.5) * 0.7; } } racha.geometry.dispose(); racha.geometry = new THREE.BufferGeometry(); racha.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); racha.visible = P.length > 0; };
  racha.visible = false;
  const montar = () => { cena.remove(fixo); fixo.geometry.dispose(); fixo = hp ? interiorAlto(matA, amasso) : interior(nv, mat); cena.add(fixo); };

  // alavanca e freio de mão
  const alav = new THREE.Group(); alav.position.set(0.01, 0.54, -0.2);
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.2, 8), new THREE.MeshLambertMaterial({ color: 0xaab0b5 })); haste.position.y = 0.1;
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), pr); bola.position.y = 0.21; bolaA.position.y = 0.21; bolaA.visible = false; alav.add(haste, bola, bolaA); cena.add(alav);
  const mao = new THREE.Group(); mao.position.set(0.01, 0.55, 0.3); const pm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.26), pr2); pm.position.z = -0.13; mao.add(pm); cena.add(mao);
  const bracos = criarBracos(cena, matA, eixo, alav, mao);

  // painel de instrumentos
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 256; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const inst = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.152), new THREE.MeshBasicMaterial({ map: tex })); inst.position.set(-0.34, 0.905, -0.44); inst.rotation.x = -0.38; cena.add(inst);
  const arco = (cx, cy, r, a, b, larg, cor) => { c.strokeStyle = cor; c.lineWidth = larg; c.beginPath(); c.arc(cx, cy, r, a, b); c.stroke(); };
  const circ = (x, y, on, cor, f) => { c.fillStyle = on ? cor : '#1a2026'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = on ? '#fff' : '#4a545d'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); f(x, y); c.stroke(); };
  const desenhar = (k, pisca, farol) => {
    const A0 = 0.75 * Math.PI, A = v => A0 + 1.5 * Math.PI * Math.min(1, Math.max(0, v)); c.fillStyle = '#0a0d10'; c.fillRect(0, 0, 640, 256); c.textAlign = 'center'; c.textBaseline = 'middle';
    // esquerda: velocidade; direita: giro
    arco(150, 134, 100, A(0), A(1), 5, '#2b333a'); arco(150, 134, 100, A(0), A(Math.abs(k.kmh) / 180), 9, '#e8edf0'); c.font = '600 17px Overpass, sans-serif'; c.fillStyle = '#8f9aa3'; for (let v = 0; v <= 180; v += 20) { const a = A(v / 180); c.fillText(v, 150 + Math.cos(a) * 80, 134 + Math.sin(a) * 80); }
    c.fillStyle = '#fff'; c.font = '800 66px Overpass, sans-serif'; c.fillText(Math.round(Math.abs(k.kmh)), 150, 136); c.font = '600 17px Overpass, sans-serif'; c.fillStyle = '#8f9aa3'; c.fillText('km/h', 150, 178);
    const al = k.rpm > 6000; arco(490, 134, 100, A(0), A(6000 / 7000), 5, '#2b333a'); arco(490, 134, 100, A(6000 / 7000), A(1), 7, '#b3261e'); arco(490, 134, 100, A(0), A(k.rpm / 7000), 9, al ? '#ff4b3a' : '#e08a2e'); for (let v = 0; v <= 7; v++) { const a = A(v / 7); c.fillStyle = v > 5 ? '#ff6b5c' : '#8f9aa3'; c.fillText(v, 490 + Math.cos(a) * 80, 134 + Math.sin(a) * 80); }
    c.fillStyle = '#fff'; c.font = '800 74px Overpass, sans-serif'; c.fillText(k.rotulo, 490, 138); c.font = '600 15px Overpass, sans-serif'; c.fillStyle = '#8f9aa3'; c.fillText('x1000 rpm', 490, 182);
    const seta = (x, d, on) => { c.fillStyle = on ? '#3bea6b' : '#1f262c'; c.beginPath(); c.moveTo(x + d * 20, 40); c.lineTo(x, 20); c.lineTo(x, 32); c.lineTo(x - d * 16, 32); c.lineTo(x - d * 16, 48); c.lineTo(x, 48); c.lineTo(x, 60); c.fill(); }; seta(290, -1, pisca < 0); seta(350, 1, pisca > 0);
    circ(284, 110, k.freioMao, '#b3261e', (x, y) => { c.arc(x, y, 7, 0, 7); c.moveTo(x, y - 3.5); c.lineTo(x, y + 0.5); c.moveTo(x, y + 3.6); c.lineTo(x, y + 3.7); }); circ(320, 110, !k.cinto, '#b3261e', (x, y) => { c.arc(x, y - 5, 2.6, 0, 7); c.moveTo(x - 6, y + 8); c.lineTo(x - 5, y + 1); c.lineTo(x + 5, y + 1); c.lineTo(x + 6, y + 8); c.moveTo(x + 6, y - 5); c.lineTo(x - 5, y + 7); }); circ(356, 110, !k.ligado, '#b57912', (x, y) => { c.rect(x - 7, y - 4, 14, 9); c.moveTo(x - 4, y - 7); c.lineTo(x - 4, y - 5); c.moveTo(x + 4, y - 7); c.lineTo(x + 4, y - 5); });
    circ(320, 152, farol, '#1e7a45', (x, y) => { c.arc(x + 1, y, 6, -1.571, 1.571); c.closePath(); for (const q of [-4, 0, 4]) { c.moveTo(x - 3, y + q); c.lineTo(x - 9, y + q + 2); } });
    c.font = '700 22px Overpass, sans-serif'; c.fillStyle = '#c7d0d6'; c.fillText(desenhar.hora || '', 320, 204); tex.needsUpdate = true;
  };

  const cascoM = new THREE.MeshStandardMaterial({ color: TINTA, roughness: 0.28, metalness: 0.25, envMapIntensity: 0.6 });
  // espelhos: cada um mostra uma câmera traseira invertida na horizontal
  const redondos = [], piscas = [], lente = 1;
  const espelho = (x, y, z, w, h, larg, alt, pos, giro, fov) => {
    const rt = new THREE.WebGLRenderTarget(larg, alt), geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const m = new THREE.Group(); m.position.set(x, y, z); m.lookAt(...OLHO);
    const vid = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt.texture })); vid.position.z = 0.012;
    const casco = new THREE.Mesh(new THREE.BoxGeometry(w + 0.022, h + 0.022, 0.02), pr); m.add(casco, vid); cena.add(m);
    // lente em trapézio de cantos macios: mais alta por fora nos retrovisores laterais
    const lado = Math.sign(Math.abs(x) > 0.5 ? x : 0), cont = (W, H, r) => { const a = W / 2, b = H / 2, P = lado ? [[-a, -b * 0.62], [-a * 0.8, b * 0.78], [a * 0.62, b], [a, b * 0.5], [a * 0.72, -b], [-a * 0.7, -b * 0.94]].map(([X, Y]) => [X * lado * lente, Y]) : [[-a * 0.9, -b], [-a, b * 0.35], [-a * 0.82, b], [a * 0.82, b], [a, b * 0.35], [a * 0.9, -b]], s = new THREE.Shape(), n = P.length; if (lado * lente < 0) P.reverse(); else if (!lado) P.reverse();
      P.forEach((p, i) => { const q = P[(i + n - 1) % n], o = P[(i + 1) % n], d1 = Math.hypot(p[0] - q[0], p[1] - q[1]), d2 = Math.hypot(o[0] - p[0], o[1] - p[1]), A = [p[0] + (q[0] - p[0]) * Math.min(0.45, r / d1), p[1] + (q[1] - p[1]) * Math.min(0.45, r / d1)], B = [p[0] + (o[0] - p[0]) * Math.min(0.45, r / d2), p[1] + (o[1] - p[1]) * Math.min(0.45, r / d2)]; i ? s.lineTo(...A) : s.moveTo(...A); s.quadraticCurveTo(...p, ...B); }); s.closePath(); return s; }, R = h * 0.3;
    const gv = new THREE.ShapeGeometry(cont(w, h, R), 14), pv = gv.attributes.position, tu = gv.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setXY(i, 0.5 - pv.getX(i) / w, 0.5 + pv.getY(i) / h);
    const gc = new THREE.ExtrudeGeometry(cont(w + 0.006, h + 0.006, R), { depth: 0.012, bevelEnabled: true, bevelThickness: lado ? 0.03 : 0.014, bevelSize: lado ? 0.012 : 0.005, bevelSegments: 8, curveSegments: 16 }); gc.translate(0, 0, lado ? -0.036 : -0.019); vid.userData = [geo, gv]; casco.userData = [casco.geometry, gc]; redondos.push(vid, casco); if (lado) { casco.material = cascoM; const p = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.007, 0.006), new THREE.MeshBasicMaterial({ color: 0xffa51f })); p.position.set(lado * w * 0.12, -h * 0.5 - 0.004, 0.004); m.add(p); p.visible = false; piscas.push([lado, p]); }
    const cam = new THREE.PerspectiveCamera(fov, w / h, 0.2, 500); cam.position.set(...pos); cam.rotation.set(-0.03, Math.PI + giro, 0, 'YXZ'); cam.layers.enable(1);
    return { rt, cam };
  };
  const espelhos = [
    espelho(0.02, 1.335, -0.52, 0.27, 0.078, 512, 152, [0, 1.25, 1.75], 0, 15),
    espelho(-0.94, 1.0, -0.88, 0.225, 0.135, 352, 212, [-0.98, 1.0, -0.8], -0.2, 27),
    espelho(0.94, 1.0, -0.88, 0.225, 0.135, 352, 212, [0.98, 1.0, -0.8], 0.2, 27)];
  espelhos[0].cam.layers.disable(1);

  const hm = new THREE.HemisphereLight(0xeef6ff, 0x6a6258, 2.3); cena.add(hm); const lP = new THREE.PointLight(0xffd29a, 0, 9, 1.4), lQ = new THREE.PointLight(0x9cc8ff, 0.1, 1.6, 1.3); lQ.position.set(-0.3, 1.0, -0.33); cena.add(lP, lQ); const s = new THREE.DirectionalLight(0xfff0d8, 1.3); s.position.set(-0.6, 2, 0.8); cena.add(s);
  const pos = [0, 0];
  // limpadores do para-brisa: só aparecem e trabalham com chuva, no mesmo ritmo das gotas
  const palhetas = [-0.56, 0.06].map(x => { const g = new THREE.Group(), mt = new THREE.MeshLambertMaterial({ color: 0x14171a }), h = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.01), mt), b = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.006, 0.018), mt); h.position.x = 0.25; b.position.set(0.32, 0, -0.012); g.add(h, b); g.position.set(x, 0.9 + 0.02 * 0.57, -1.02 + 0.02 * 0.821); g.visible = false; cena.add(g); return g; }), eX = new THREE.Vector3(), eY = new THREE.Vector3(0, 0.5, 0.72).normalize(), eN = new THREE.Vector3(1, 0, 0).cross(eY), eB = new THREE.Vector3(), mL = new THREE.Matrix4();
  // tela central: o mapa do jogo, desenhado aos poucos
  const cT = document.createElement('canvas'); cT.width = 448; cT.height = 248; const tT = new THREE.CanvasTexture(cT); tT.colorSpace = THREE.SRGBColorSpace; const telaC = new THREE.Mesh(new THREE.PlaneGeometry(0.246, 0.134), new THREE.MeshBasicMaterial({ map: tT })); telaC.position.set(0.11, 0.8705, -0.4435); telaC.rotation.x = -0.22; cena.add(telaC);
  return { cena, espelhos, desenhar, telaC: cT, telaPronta() { tT.needsUpdate = true; }, mats: [matA, bolaA.material, cascoM],
    limpar(t, chuva) { const a = 0.05 + (1 - Math.cos(t / 1.7 * 6.28319)); for (const g of palhetas) { g.visible = chuva > 0.05; if (g.visible) { eX.set(-Math.cos(a), 0, 0).addScaledVector(eY, Math.sin(a)).normalize(); eB.crossVectors(eN, eX); g.quaternion.setFromRotationMatrix(mL.makeBasis(eX, eB, eN)); } } },
    // luz do poste (x à direita, z para trás), que varre a cabine
    passarLuz(x, z, k) { lP.intensity += (k * 7 - lP.intensity) * 0.35; lP.position.set(Math.max(-3, Math.min(3, x)), 2.6, z); },
    luz(d, g, n, k) { hm.intensity = 0.05 + 0.3 * k + (0.55 + 1.3 * k) * d; hm.color.set(0x5a74a8).lerp(new THREE.Color(0xeef6ff), d); lQ.intensity = 0.03 + 0.06 * n; s.intensity = 0.03 + 1.9 * d; s.color.set(0xffb27a).lerp(new THREE.Color(0xfff0d8), d); inst.material.color.setScalar(1 - n * 0.25); telaC.material.color.setScalar(1 - n * 0.4); },
    reflexo(t) { matA.envMap = bolaA.material.envMap = cascoM.envMap = t; cascoM.needsUpdate = true; matA.needsUpdate = bolaA.material.needsUpdate = true; }, alta(l) { if (hp === l) return; hp = l; montar(); vAlto.visible = hE.visible = hD.visible = bolaA.visible = l; bola.visible = !l; for (const o of redondos) o.geometry = o.userData[+l]; for (const o of simples) o.visible = !l; },
    amassar(dv, frente) { if (frente && dv > 3 && hp) { amasso = Math.min(1, amasso + dv * 0.07); montar(); } if (dv > 5) rachar(dv); }, consertar() { racha.visible = false; if (amasso) { amasso = 0; montar(); } }, seta(s) { for (const [l, p] of piscas) p.visible = !!s && (s === 2 || s === l); hE.rotation.z += ((s === -1 ? 0.17 : s === 1 ? -0.17 : 0) - hE.rotation.z) * 0.3; },
    detalhe(n) { nv = n; if (!hp) montar(); volante.geometry.dispose(); volante.geometry = aro(n); }, atualizar(k, dt) {
    roda.rotation.z = -k.volante * 7.85;
    const [a, b] = k.auto ? [0, { P: -1, R: -0.4, N: 0.2, D: 0.8 }[k.sel]] : POS_ALAVANCA[k.marcha], f = Math.min(1, dt * 14); pos[0] += (a - pos[0]) * f; pos[1] += (b - pos[1]) * f; alav.rotation.set(pos[1] * 0.28, 0, -pos[0] * 0.25);
    mao.rotation.x += ((k.freioMao ? 0.5 : 0.05) - mao.rotation.x) * f; bracos.atualizar(k, dt);
  } };
}

// Lataria simples: só os retrovisores enxergam.
export function criarLataria() {
  const g = new Geo(), L = TINTA; g.box(0, 0.3, 0.05, 1.62, 0.62, 3.7, L); g.box(0, 0.9, 0.5, 1.3, 0.55, 1.7, 0x2c3a44, L);
  const m = g.malha(new THREE.MeshLambertMaterial({ vertexColors: true })); m.layers.set(1); return m;
}
