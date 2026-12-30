// Braços do motorista: mãos no volante, que soltam e pegam de novo nas curvas longas. A direita vai à alavanca e ao freio de mão.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { fuso } from './pessoa.js';
const PELE = 0xb98160, MANGA = 0x474f57, PUNHO = 0x515a63, V = THREE.Vector3, BR = 0.3, AN = 0.275, R = 0.178, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
// Mão fechada em volta de um tubo no eixo X. Y = para fora do aro, Z = para o motorista; `p` diz para que lado de X fica o polegar.
function mao(p) {
  const g = new Geo(1), esf = new THREE.SphereGeometry(1, 28, 20), bola = (x, y, z, a, b, c, h = PELE, rx = 0) => g.solido(rx ? esf.clone().scale(a, b, c).rotateX(rx) : esf, p * x, y, z, ...(rx ? [1, 1, 1] : [a, b, c]), h, true);
  const tubo = (P, r) => { const c = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new V(p * x, y, z))), n = 22, m = 12, fr = c.computeFrenetFrames(n), A = []; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = r * (1 - 0.22 * (i / n) ** 2) * (1 + 0.07 * Math.cos(i / n * 9.4)); A.push(Array.from({ length: m }, (_, j) => { const t = j / m * 6.28319, N = new V().addScaledVector(fr.normals[i], Math.cos(t)).addScaledVector(fr.binormals[i], Math.sin(t)); return [o.clone().addScaledVector(N, k).toArray(), N.toArray()]; })); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = A[i][j], b = A[i][(j + 1) % m], d = A[i + 1][(j + 1) % m], e = A[i + 1][j]; g.triN(a[0], b[0], d[0], a[1], b[1], d[1], PELE); g.triN(a[0], d[0], e[0], a[1], d[1], e[1], PELE); } const f = P.at(-1); bola(...f, r * 0.79, r * 0.79, r * 0.79); };
  // palma, base do polegar e punho
  bola(-0.004, 0.034, 0.013, 0.043, 0.0165, 0.034, PELE, 0.5); bola(-0.016, 0.037, 0.03, 0.031, 0.019, 0.027, PELE, 0.6); bola(0.02, 0.026, 0.026, 0.02, 0.013, 0.021, PELE, 0.5);
  for (let i = 0; i < 4; i++) { const x = 0.029 - i * 0.0195, l = [0.94, 1.05, 1, 0.86][i], r = [0.0088, 0.0092, 0.0088, 0.0078][i]; tubo([[x * 0.9, 0.036, 0.004], [x, 0.031, -0.016], [x, 0.012, -0.0275 * l], [x * 0.98, -0.012, -0.026 * l], [x * 0.95, -0.0265 * l, -0.008], [x * 0.93, -0.0245 * l, 0.0085]], r); bola(x, 0.034, -0.0075, 0.0095, 0.0095, 0.0095); }
  tubo([[0.012, 0.032, 0.03], [0.034, 0.024, 0.029], [0.05, 0.009, 0.0265], [0.06, -0.004, 0.0215]], 0.0098); return g;
}
export function criarBracos(cena, mat, eixo, alav, freio) {
  const lados = [-1, 1].map(s => {
    const m = mao(s < 0 ? 1 : -1).malha(mat), a = new Geo(1), b = new Geo(1);
    fuso(a, [[0.03, 0, 0, 0.004, 0.004], [0.02, 0, 0, 0.045, 0.047], [-0.03, 0, 0, 0.054, 0.056], [-0.12, 0, 0, 0.05, 0.053], [-0.22, 0, 0, 0.045, 0.048], [-0.3, 0, 0, 0.044, 0.047], [-0.325, 0, 0, 0.006, 0.006]], 36, 5, MANGA, 0.03);
    fuso(b, [[0.03, 0, 0, 0.005, 0.005], [0.018, 0, 0, 0.041, 0.043], [-0.04, 0, 0, 0.047, 0.05], [-0.12, 0, 0, 0.043, 0.045], [-0.19, 0, 0, 0.036, 0.035], [-0.225, 0, 0, 0.0345, 0.032]], 36, 6, MANGA, 0.034); fuso(b, [[-0.212, 0, 0, 0.03, 0.028], [-0.213, 0, 0, 0.0365, 0.034], [-0.238, 0, 0, 0.0355, 0.0325], [-0.241, 0, 0, 0.026, 0.023]], 30, 5, PUNHO); fuso(b, [[-0.2, 0, 0, 0.025, 0.021], [-0.25, 0, 0, 0.0245, 0.0195], [-0.29, 0, 0, 0.026, 0.0185], [-0.305, 0, 0, 0.012, 0.01]], 26, 5, PELE);
    if (s < 0) { const t = new THREE.TorusGeometry(0.028, 0.0075, 12, 40).rotateX(Math.PI / 2).scale(1, 1.4, 0.84); b.solido(t, 0, -0.252, 0, 1, 1, 1, 0x1b1f23, true); b.solido(new THREE.CylinderGeometry(0.0175, 0.0175, 0.008, 36).rotateX(Math.PI / 2), 0, -0.252, 0.0265, 1, 1, 1, 0xaeb4b8, true); b.solido(new THREE.CylinderGeometry(0.0145, 0.0145, 0.009, 36).rotateX(Math.PI / 2), 0, -0.252, 0.027, 1, 1, 1, 0x111417, true); }
    const o = { s, m, ombro: new V(-0.34 + s * 0.2, 0.93, 0.26), sup: a.malha(mat), inf: b.malha(mat), base: s < 0 ? Math.PI * 0.94 : Math.PI * 0.06, pega: null, troca: 0, p: new V(), q: new THREE.Quaternion(), novo: true }; for (const x of [m, o.sup, o.inf]) { x.frustumCulled = false; cena.add(x); } return o; });
  const M = new THREE.Matrix4(), X = new V(), Y = new V(), Z = new V(), P = new V(), Q = new THREE.Quaternion(), W = new V(), E = new V(), D = new V(), H = new V(); let tLev = 0, tMao = 0, mar = null, fm = null;
  // osso entre dois pontos: o eixo Y da malha aponta de B para A; `lado` fixa o giro em torno dele
  const osso = (m, A, B, lado) => { Y.subVectors(A, B).normalize(); X.copy(lado).addScaledVector(Y, -lado.dot(Y)).normalize(); Z.crossVectors(X, Y); m.position.copy(A); m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
  return { grupo: lados.flatMap(o => [o.m, o.sup, o.inf]), atualizar(k, dt) {
    const w = -k.volante * 7.85, sinal = k.auto ? k.sel : k.marcha; if (mar !== null && sinal !== mar) tLev = 0.45; mar = sinal; if (!k.auto && k.embreagem > 0.45 && Math.abs(k.v) > 2) tLev = Math.max(tLev, 0.16); if (fm !== null && fm !== k.freioMao) tMao = 0.7; fm = k.freioMao; tLev -= dt; tMao -= dt; eixo.updateWorldMatrix(true, false);
    for (const o of lados) {
      const onde = o.s > 0 ? tMao > 0 ? 'freio' : tLev > 0 ? 'alavanca' : 'volante' : 'volante'; let solto = 0;
      if (o.pega === null) o.pega = o.base - w; let a = o.pega + w; const des = volta(a - o.base);
      if (o.troca <= 0 && Math.abs(w) < 0.12 && Math.abs(des) > 0.22 && lados.every(l => l.troca <= 0)) { o.troca = 1; o.de = a; o.ate = o.base; }
      if (o.troca <= 0 && Math.abs(des) > (o.s < 0 ? 1.15 : 0.95) && lados.every(l => l.troca <= 0)) { o.troca = 1; o.de = a; o.ate = o.base - Math.sign(des) * 0.55; }
      if (o.troca > 0) { o.troca -= dt / 0.2; const t = 1 - Math.max(0, o.troca), e = t * t * (3 - 2 * t); a = o.de + volta(o.ate - o.de) * e; solto = Math.sin(Math.PI * e); if (o.troca <= 0) o.pega = o.ate - w; } if (onde !== 'volante') { o.pega = o.base - w; a = o.base; }
      if (onde === 'volante') { let c = Math.cos(a), s = Math.sin(a), y = s * R; const yr = Math.sin(a - w) * R; if (yr < -0.142) { const f = 0.142 / -yr; c *= f; s *= f; } P.set(c * R + c * solto * 0.012, s * R + s * solto * 0.012, solto * 0.045); Y.set(Math.cos(a), Math.sin(a), 0); X.set(-Math.sin(a), Math.cos(a), 0).multiplyScalar(o.s < 0 ? -1 : -1); Z.set(0, 0, 1); M.makeBasis(X.crossVectors(Y, Z), Y, Z).premultiply(eixo.matrixWorld); Q.setFromRotationMatrix(M); P.applyMatrix4(eixo.matrixWorld); }
      else if (onde === 'alavanca') { alav.updateWorldMatrix(true, false); P.set(0, 0.206, 0).applyMatrix4(alav.matrixWorld); Y.set(0.12, 0.93, 0.35).normalize(); Z.set(0.1, -0.35, 0.93).addScaledVector(Y, 0).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
      else { freio.updateWorldMatrix(true, false); P.set(0, 0.002, -0.2).applyMatrix4(freio.matrixWorld); Y.set(0.2, 0.97, 0.1).normalize(); X.set(0, 0, 1); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
      // no aro a mão fica firme; entre um lugar e outro ela viaja
      if (o.novo) { o.p.copy(P); o.q.copy(Q); o.via = 0; o.onde = onde; o.novo = false; } if (o.onde !== onde) { o.onde = onde; o.via = 1; o.p0 = o.p.clone(); o.q0 = o.q.clone(); }
      if (o.via > 0) { o.via = Math.max(0, o.via - dt / 0.17); const t = 1 - o.via, e = t * t * (3 - 2 * t); o.p.lerpVectors(o.p0, P, e); o.p.y += Math.sin(Math.PI * e) * 0.03; o.p.z += Math.sin(Math.PI * e) * 0.03; o.q.slerpQuaternions(o.q0, Q, e); } else { o.p.copy(P); o.q.copy(Q); }
      o.m.position.copy(o.p); o.m.quaternion.copy(o.q);
      // cotovelo: dois ossos, dobrando para baixo e para fora
      W.set(o.s < 0 ? -0.02 : 0.02, 0.046, 0.05).applyQuaternion(o.q).add(o.p); D.subVectors(W, o.ombro); const L = Math.min(D.length(), BR + AN - 0.004); D.normalize(); if (L < W.distanceTo(o.ombro) - 1e-4) o.ombroR = o.ombro.clone().copy(W).addScaledVector(D, -L); else o.ombroR = o.ombro; const c = (BR * BR + L * L - AN * AN) / (2 * L), h = Math.sqrt(Math.max(0, BR * BR - c * c)); H.set(o.s * 0.55, -1, 0.1); H.addScaledVector(D, -H.dot(D)).normalize(); E.copy(o.ombroR).addScaledVector(D, c).addScaledVector(H, h);
      osso(o.sup, o.ombroR, E, X.set(1, 0, 0)); H.set(1, 0, 0).applyQuaternion(o.q); osso(o.inf, E, W, H.clone().multiplyScalar(o.s < 0 ? 1 : 1)); const est = E.distanceTo(W) / AN; o.inf.scale.set(1, est, 1);
    }
  } };
}
