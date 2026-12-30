// Imprevistos: de tempos em tempos, alguém perto de você faz uma besteira. Todos dão para evitar com reação rápida
// e distância. Aqui também se mede quanto tempo você levou para frear ou desviar.
import { DIR, dirDe, mod4, sinal, chegada } from './rede.js';
const ENT = 9.8, hip = Math.hypot, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const TIPOS = {
  freada: ['Freada brusca à frente', 'Deixe uns 2 segundos do carro da frente. Assim sobra espaço para parar.'],
  corta: ['Fechada', 'Olhe os retrovisores sempre. Quem vem rápido por trás costuma entrar na sua frente.'],
  fura: ['Furaram a sua preferência', 'Mesmo com a preferência, tire o pé e cubra o freio ao chegar no cruzamento.'],
  contramao: ['Carro na contramão', 'Freie e encoste à direita. Nunca desvie para a faixa contrária.'],
  pedestre: ['Pedestre fora da faixa', 'Vigie a calçada, não só a pista. Quem está parado na beira pode atravessar.'],
};
const INTERVALO = [1e9, 22, 7];
export class Perigos {
  constructor(T) { this.T = T; this.nivel = 0; this.at = null; this.zerar(); this.aoFim = () => {}; }
  zerar() { if (this.at) this.soltarAtor(); this.at = null; this.espera = 9; this.ultimo = ''; }
  largar(c) { if (!c.perigo) return; c.perigo = null; c.latA = 0; if (this.at?.ator === c) this.at.solto = true; }
  soltarAtor() { const { ator: o } = this.at; if (o.g) this.largar(o); else if (o.st === 'espreita') { o.st = 'volta'; o.alvo = this.T.abrigo(o); } }
  // Trecho de rua em que o jogador está e quanto já percorreu dele
  via() {
    const J = this.T.jog, a = chegada(J.x, J.z, J.ang); if (!a) return null; const m = a.n.viz[mod4(a.k + 2)]; if (!m) return null;
    const total = hip(a.n.x - m.x, a.n.z - m.z), L = total - 2 * ENT, s = total - a.D - ENT; return s < 0 || a.D < ENT ? null : { m, n: a.n, k: a.k, D: a.D, L, s };
  }
  naVia(m, k) { return this.T.v.filter(c => c.modo === 'via' && c.n === m && c.k === k && !c.livre); }
  passo(dt) {
    const J = this.T.jog; if (this.at) return this.seguir(this.at, dt); if (!this.nivel || J.fora) return;
    if (J.v > 3) this.espera -= dt; if (this.espera > 0 || J.v < 6) return;
    // Sorteia um tipo por vez, sem repetir até passar por todos, e espera até 6 s de direção pela ocasião certa
    if (!this.saco?.length) this.saco = Object.keys(TIPOS).sort(() => Math.random() - 0.5); if ((this.tenta = (this.tenta || 0) + dt) > 6) { this.saco.push(this.saco.shift()); this.tenta = 0; }
    this.espera = 0.1; const V = this.via(); if (!V) return; const t = this.saco[0], r = this[t](V, J); if (!r) return;
    this.saco.shift(); this.tenta = 0; this.at = { tipo: t, t: 0, t0: null, reag: null, min: 99, fase: 0, ...r }; this.espera = INTERVALO[this.nivel] * (0.7 + Math.random() * 0.8);
  }
  // Um veículo distante, fora da vista, que possa ser trazido para a cena
  longe(tipo) { const J = this.T.jog; let r = 95, m = null; for (const c of this.T.v) if (!c.livre && !c.perigo && c.modo === 'via' && (!tipo || c.tipo === tipo)) { const d = hip(c.x - J.x, c.z - J.z); if (d > r) { r = d; m = c; } } return m; }
  trazer(c, n, k, s, v) { const T = this.T; Object.assign(c, { modo: 'via', n, k, s, v, parou: false, tp: 0, dentro: false, presa: 0, ignora: 0 }); T.consertar(c); T.escolher(c); T.pos(c); }

  // ---- os imprevistos ----
  freada(V, J) {
    const c = this.naVia(V.m, V.k).filter(c => c.s > V.s).sort((a, b) => a.s - b.s)[0]; if (!c || c.perigo || c.v < 6) return null;
    const g = c.s - V.s - 2 - c.meia; if (g < 4 || g > 34 || V.L - c.s < c.v * c.v / 14 + 12) return null; c.perigo = { freia: 7.4 }; return { ator: c, ja: true };
  }
  corta(V, J) {
    if (V.L - V.s < 32 + J.v * 3) return null; const fila = this.naVia(V.m, V.k); if (fila.some(c => c.s > V.s && c.s < V.s + 26)) return null;
    let c = fila.filter(c => c.s < V.s - 5 && c.s > V.s - 40 && !c.perigo).sort((a, b) => b.s - a.s)[0];
    if (!c) { const s = V.s - 24; if (s < 1 || fila.some(o => Math.abs(o.s - s) < 9)) return null; c = this.longe('moto') || this.longe(); if (!c) return null; this.trazer(c, V.m, V.k, s, J.v + 3); }
    const moto = c.tipo === 'moto'; if (!moto) { const vem = this.naVia(V.n, mod4(V.k + 2)).some(o => V.L - o.s > V.s - 30 && V.L - o.s < V.s + 40 + J.v * 6); if (vem) return null; }
    c.perigo = { v: J.v + 8.5, cego: true, rl: 3.4 }; c.latA = moto ? -2.1 : -3; return { ator: c };
  }
  fura(V, J) {
    if (J.v < 7) return null; const { n, k } = V, r = n.regra[k];
    for (const q of Math.random() < 0.5 ? [1, 3] : [3, 1]) { // 3: vem da direita; 1: vem da esquerda
      const kk = mod4(k + q), p = n.viz[mod4(kk + 2)], rc = n.regra[kk]; if (!p || !rc || rc === 'livre') continue; const dir = q === 3, ta = (V.D + (dir ? 2.1 : -2.1)) / J.v; if (ta < 2.1 || ta > 4.4) continue;
      if (r === 'luz' ? sinal(n, k % 2, this.T.t)[0] !== 'verde' || sinal(n, k % 2, this.T.t + ta)[0] !== 'verde' : r !== 'livre') continue;
      const reto = !!n.viz[kk]; if (!reto && !dir) continue; const L = hip(n.x - p.x, n.z - p.z) - 2 * ENT, fila = this.naVia(p, kk), t = ta + (Math.random() * 0.4 - 0.5), dc = c => L + ENT - c.s + (dir ? -2.1 : 2.1), mx = reto ? 14.5 : 7.5;
      let c = fila.sort((a, b) => b.s - a.s)[0], v = c ? dc(c) / t : 0;
      if (!c || c.perigo || v < 6 || v > mx || dc(c) < 16) { v = reto ? 11 : 7; const s = L + ENT + (dir ? -2.1 : 2.1) - v * t; if (v * t < 24 || s < 1 || fila.some(o => o.s > s - 9)) continue; c = this.longe(); if (!c) continue; this.trazer(c, p, kk, s, v); }
      c.v = v; c.prox = reto ? kk : k; c.perigo = { fura: true, cego: true, v }; return { ator: c, lim: ta + 3, no: n };
    }
    return null;
  }
  contramao(V, J) {
    const vem = this.naVia(V.n, mod4(V.k + 2)).map(c => [V.L - c.s - V.s, c]).filter(q => q[0] > 4).sort((a, b) => a[0] - b[0])[0]; if (!vem) return null; const [g, c] = vem; if (c.perigo || c.tipo === 'moto') return null;
    const vc = Math.max(c.v, 10), ttc = (g - 4) / (J.v + vc); if (ttc < 2.7 || ttc > 5 || V.L - V.s < J.v * 3.2 || c.s < 2 || this.naVia(V.m, V.k).some(o => o.s > V.s && o.s < V.s + g + 12)) return null;
    c.perigo = { cego: true, v: vc, rl: 3.3 }; c.latA = -3.3; return { ator: c, volta: 1.2 + Math.random() * 0.45 };
  }
  pedestre(V, J) {
    const T = this.T, s = V.s + Math.max(44, J.v * 4); if (s > V.L - 10 || this.naVia(V.m, V.k).some(o => o.s > V.s && o.s < s + 4)) return null; let p = null, R = 60;
    for (const q of T.p) if (q.anda && (q.st === 'passeia' || q.st === 'parado')) { const r = hip(q.x - J.x, q.z - J.z); if (r > R) { R = r; p = q; } } if (!p) return null;
    const d = DIR[V.k], e = dirDe(d), lado = Math.random() < 0.6 ? 1 : -1, x = V.m.x + d[0] * (ENT + s) + e[0] * 5.7 * lado, z = V.m.z + d[1] * (ENT + s) + e[1] * 5.7 * lado;
    if (T.solidos.some(q => x > q[0] - 0.35 && x < q[1] + 0.35 && z > q[2] - 0.35 && z < q[3] + 0.35)) return null;
    Object.assign(p, { x, z, dx: -e[0] * lado, dz: -e[1] * lado, st: 'espreita', corre: lado > 0 ? 2.5 : 3.3, anda2: 11.4, susto: undefined }); return { ator: p, lado, d, lim: 14 };
  }

  // Há vaga na faixa ao lado deste veículo?
  cabe(c) { return !this.T.v.some(o => o !== c && o.modo === c.modo && o.n === c.n && o.k === c.k && Math.abs(o.s - c.s) < o.meia + c.meia + 1.2); }

  seguir(A, dt) {
    const T = this.T, J = T.jog, o = A.ator; A.t += dt; const f = [-Math.sin(J.ang), -Math.cos(J.ang)], dx = o.x - J.x, dz = o.z - J.z, ao = dx * f[0] + dz * f[1]; let fim = !!A.solto, viu = false;
    if (A.tipo === 'freada') { viu = true; if (o.v < 0.1) A.fase += dt; fim ||= A.fase > 1.3 || A.t > 7; }
    else if (A.tipo === 'corta') {
      const H = o.perigo; if (H) {
        if (!A.fase) { H.v = J.v + 8.5; if (ao > (o.tipo === 'moto' ? 5 : 6.4) && this.cabe(o)) { A.fase = 1; o.latA = 0; H.v = Math.max(3, J.v); } else if (A.fase === 0 && (A.t > 6.5 || o.modo !== 'via' || J.v < 2)) A.fase = -1; }
        else if (A.fase < 0) { H.v = ao > -0.5 && J.v < 3 ? J.v + 5 : Math.max(1.5, J.v - 4); if (Math.abs(ao) > 6.5 && this.cabe(o)) fim = true; } // desistiu: só volta à faixa longe de você
        else { viu = true; H.v = Math.max(2.5, Math.min(o.v, J.v)); if (Math.abs(o.lat) < 1.2) { A.fase += dt; H.freia = A.fase < 1.9 ? 4.6 : 0; if (A.fase > 2.4) fim = true; } }
      }
    } else if (A.tipo === 'fura') { const D = Math.max(Math.abs(o.x - A.no.x), Math.abs(o.z - A.no.z)); viu = D < ENT + o.v * o.v / 11 && D < 24 || A.t0 !== null; if (D < 6) A.fase = 1; fim ||= A.t > A.lim || (A.fase && D > 11); }
    else if (A.tipo === 'contramao') { const H = o.perigo; if (H) { viu = Math.abs(o.lat) > 0.9 || A.t0 !== null; const ttc = (ao - 4) / Math.max(1, J.v + o.v); if (!A.fase && (ttc < A.volta || A.t > 6)) { A.fase = 0.01; o.latA = 0; H.freia = 3; } if (A.fase) { A.fase += dt; if (A.fase > 0.9) H.freia = 0; H.v = 8; } fim ||= A.fase && (ao < -4 || (Math.abs(o.lat) < 0.2 && A.fase > 2.5)); } }
    else { const v = Math.max(0, J.v), falta = ao - 2.2, solta = v * 1.05 + v * v / 12.4 + 1.5 + (A.lado < 0 ? v * 0.8 : 0);
      if (o.st === 'espreita') { if (ao < 3 || A.t > A.lim || J.v < 3) fim = true; else if (falta < solta) { const livre = !T.v.some(c => { const g = [-Math.sin(c.ang), -Math.cos(c.ang)], a = (o.x - c.x) * g[0] + (o.z - c.z) * g[1]; return a > -3 && a < 7 + c.v * c.v / 10 && Math.abs((o.x - c.x) * -g[1] + (o.z - c.z) * g[0]) < 9 && Math.abs(g[0] * A.d[0] + g[1] * A.d[1]) > 0.7; }); if (livre && falta > v * 0.8) { o.st = 'atravessa'; viu = true; } else if (falta < v * 0.8) fim = true; } }
      else { viu = true; if (o.st !== 'atravessa') fim = true; } }
    // reação: primeiro toque no freio ou desvio depois que o perigo aparece
    if (viu && A.t0 === null) { A.t0 = A.t; A.f0 = J.freio || 0; A.v0 = J.volante || 0; A.vel = J.v; if (A.f0 > 0.12) A.reag = 0; }
    if (A.t0 !== null) {
      if (A.reag === null && ((J.freio || 0) > A.f0 + 0.1 || Math.abs((J.volante || 0) - A.v0) > 0.07)) { A.reag = A.t - A.t0; A.como = (J.freio || 0) > A.f0 + 0.1 ? 'freio' : 'desvio'; }
      const m = o.g ? o.meia - (o.raio - 0.05) : 0, g = [-Math.sin(o.ang || 0), -Math.cos(o.ang || 0)]; for (const u of [-1.15, 0, 1.15]) for (const w of m ? [-m, 0, m] : [0]) A.min = Math.min(A.min, hip(J.x + f[0] * u - o.x - g[0] * w, J.z + f[1] * u - o.z - g[1] * w) - 0.86 - (o.g ? o.raio - 0.05 : 0.25));
    }
    if (fim || A.t > 16) this.encerrar();
  }
  // Você encostou neste veículo ou pedestre: era o imprevisto em curso?
  tocou(o) { if (!this.at || this.at.ator !== o || this.at.t0 === null) return false; this.at.bateu = true; this.encerrar(); return true; }
  encerrar() { const A = this.at; if (!A) return; this.soltarAtor(); this.at = null; if (A.t0 === null || (!A.bateu && A.min > 14 && A.reag === null)) return; this.aoFim({ tipo: A.tipo, reag: A.reag, como: A.como, bateu: !!A.bateu, min: Math.max(0, A.min), vel: A.vel }); }
}
