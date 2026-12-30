// O seu carro visto de fora e as câmeras externas: atrás do carro e de cima.
import * as THREE from 'three';
import { materialAlto } from './alta.js';
import { hatch, rodaHatch, EIXO, RODA, RX } from './hatch.js';
import { sombra } from './oclusao.js';
import { halo } from './ambiente.js';
import { lampadas, soltarLampadas, matFarol, vazia } from './lampadas.js';
export const CAMERAS = ['dentro', 'atras', 'cima'], NOMES_CAM = { dentro: 'Dentro do carro', atras: 'Atrás do carro', cima: 'De cima' };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
// O alfa 0,5 marca o carro na imagem, para o borrão de movimento não pegar nele
const marcar = m => { const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=.5;'); }; const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + 'meu'; return m; };
export function criarFora(afundar, aoEncaixar = () => {}) {
  const g = new THREE.Group(), casca = new THREE.Group(), mat = marcar(materialAlto({ envMapIntensity: 0.8 })); let malha = null, golpes = [], alto = null, rodas = [], giro = 0;
  g.add(casca, sombra(2.6, 5));
  const cru = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), lente = m => { const q = new THREE.Mesh(vazia(), marcar(m)); q.visible = false; casca.add(q); return q; };
  const forte = new THREE.Color(0xff2a1c).multiplyScalar(1.5), fraca = new THREE.Color(0xff2a1c).multiplyScalar(0.5), lant = lente(cru(0xff2a1c)), alto3 = lente(cru(forte)), re = lente(cru(0xfdfdf5)), setas = [0, 1].map(() => lente(cru(0xffa51f))), farol = lente(matFarol.clone()), fio = lente(matFarol.clone()); let L = null;
  // lentes recortadas sobre a lataria atual, amassada ou não
  const encaixar = () => { soltarLampadas(L); L = lampadas('eu', 0, malha.geometry, null); lant.geometry = L.lant; alto3.geometry = L.alto; re.geometry = L.re; farol.geometry = L.farol; fio.geometry = L.fio; setas.forEach((s, i) => { s.geometry = L.setas[i]; }); aoEncaixar(halo(L, 'eu')); };
  const camada = () => g.traverse(o => o.layers.set(2));
  const vestir = () => {
    for (const o of [malha, ...rodas]) if (o) { casca.remove(o); o.geometry.dispose(); } const q = alto ? 1 : 0.4; malha = hatch(q).malha(mat); casca.add(malha); for (const f of golpes) afundar(malha.geometry, ...f); encaixar();
    rodas = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([s, e]) => { const m = rodaHatch(s, q).malha(mat); m.position.set(s * RX, RODA, e * EIXO); m.rotation.order = 'YXZ'; casca.add(m); return m; }); camada(); };
  return { g, mat, reflexo(t) { mat.envMap = t; mat.needsUpdate = true; }, alta(l) { if (l !== alto) { alto = l; vestir(); } },
    amassar(q, k, dv) { const s = Math.sin(k.ang), c = Math.cos(k.ang), loc = (x, z) => [x * c - z * s, x * s + z * c], cx = k.x - s * 1.2, cz = k.z - c * 1.2; const v = [...loc(q.px - cx, q.pz - cz), ...loc(q.nx, q.nz), 0.55 + Math.min(0.75, dv * 0.07), Math.min(0.3, dv * 0.028)]; if (golpes.length < 8) { golpes.push(v); afundar(malha.geometry, ...v); encaixar(); } },
    consertar() { if (golpes.length) { golpes = []; vestir(); } },
    quadro(k, pisca, dt, aceso) { giro -= k.v / 0.286 * dt; rodas.forEach((m, i) => m.rotation.set(giro, i < 2 ? -k.volante * 0.55 : 0, 0)); const f = k.freio > 0.06; lant.visible = f || !!aceso; lant.material.color.copy(f ? forte : fraca); alto3.visible = f; farol.visible = fio.visible = !!aceso; re.visible = k.marcha === -1 && k.ligado; setas.forEach((q, i) => { q.visible = pisca === 2 || pisca === (i ? 1 : -1); }); } };
}
// Câmeras externas. As duas acompanham o rumo do carro com um pequeno atraso.
export function criarCameraFora(bate) {
  const cam = new THREE.PerspectiveCamera(55, 1, 0.4, 400); cam.layers.enable(2); const alvo = new THREE.Vector3(); let ang = null, d = 6, h = 26, giraM = null, tM = 0;
  return { cam, soltar() { ang = null; }, quadro(modo, x, y, z, k, olhar, dt) {
    const v = Math.max(0, k.v); if (ang === null) ang = k.ang; ang += volta(k.ang - ang) * Math.min(1, dt * (modo === 'cima' ? 3 : 4.2));
    // no menu, a câmera passeia devagar em volta do carro, e cada tela mostra um lado dele
    if (typeof modo === 'object') { tM += dt; const alvoG = modo.lado + Math.sin(tM * 0.16) * 0.22; giraM = giraM === null ? alvoG : giraM + volta(alvoG - giraM) * Math.min(1, dt * 2.2); const a = k.ang + giraM, fx = -Math.sin(a), fz = -Math.cos(a), emPe = cam.aspect < 1; let D = emPe ? 7.4 : 5.7; while (D > 3 && bate(x + fx * D, z + fz * D, 0.35)) D -= 0.3; d += (D - d) * Math.min(1, dt * 3); cam.position.set(x + fx * d, y + 1.25, z + fz * d); const o = emPe ? 0 : 0.27 * d * Math.min(1.25, cam.aspect / 1.78); alvo.set(x - fz * o, y + (emPe ? -1.1 : 0.75), z + fx * o); cam.lookAt(alvo); return; }
    if (modo === 'cima') { h += (clamp(23 + v * 0.95, 23, 42) - h) * Math.min(1, dt * 1.5); const a = ang + olhar * 0.25, fx = -Math.sin(a), fz = -Math.cos(a), ad = 3 + v * 0.55; alvo.set(x + fx * ad, y, z + fz * ad); cam.position.set(alvo.x - fx * h * 0.3, y + h, alvo.z - fz * h * 0.3); cam.lookAt(alvo); return; }
    const a = ang + olhar, fx = -Math.sin(a), fz = -Math.cos(a); let D = 5.9 + v * 0.05; while (D > 2.6 && bate(x - fx * D, z - fz * D, 0.35)) D -= 0.3; d += (D - d) * (D < d ? 1 : Math.min(1, dt * 3));
    cam.position.set(x - fx * d, y + 1.35 + d * 0.2, z - fz * d); alvo.set(x + fx * 4, y + 1.05, z + fz * 4); cam.lookAt(alvo);
  } };
}
