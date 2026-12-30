// Som do jogo. Batida, partida, buzina, pneu, vidro, alavanca, cinto, vento e rua são gravações de domínio público (CC0),
// da Kenney, do OpenGameArt, do Freesound e do SFX Kit. O motor vem de um modelo físico de 3 cilindros, calculado antes
// e guardado em oito giros, com o pé embaixo (mc) e com o pé fora (ml). Aqui eles só são misturados.
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
// Laços: início, duração e, no motor, o giro em que foram gerados
const LACOS = { mc800: [0.12, 2.25, 800], ml800: [0.12, 2.25, 800], mc1150: [0.12, 2.19132, 1150], ml1150: [0.12, 2.19132, 1150], mc1600: [0.12, 2.17499, 1600], ml1600: [0.12, 2.17499, 1600], mc2200: [0.12, 2.18181, 2200], ml2200: [0.12, 2.18181, 2200], mc3000: [0.12, 2.2, 3000], ml3000: [0.12, 2.2, 3000], mc4000: [0.12, 2.19, 4000], ml4000: [0.12, 2.19, 4000], mc5100: [0.12, 2.21177, 5100], ml5100: [0.12, 2.21177, 5100], mc6300: [0.12, 2.20952, 6300], ml6300: [0.12, 2.20952, 6300], derrapa: [0.12, 2.00002], rua: [0.12, 13.3], rodagem: [0.12, 6], vento: [0.12, 4.6], buzina: [0.12, 2] };
const GIROS = [800, 1150, 1600, 2200, 3000, 4000, 5100, 6300], CURTOS = ['partida', 'batida1', 'batida2', 'lata0', 'lata2', 'lata3', 'vidro', 'baque', 'canta1', 'canta2', 'cambio1', 'cambio2', 'catraca', 'solta', 'fivela', 'rele1', 'rele2'];
// Reserva, se os arquivos do motor não carregarem
function lacoMotor(C, rpm, brilho) {
  const sr = C.sampleRate, f = rpm / 30, N = 4 * Math.round(f * 1.6 / 4), n = Math.round(N / f * sr), b = C.createBuffer(1, n, sr), d = b.getChannelData(0);
  const res = [[88, 0.02, 1], [176, 0.015, 0.8], [330, 0.01, 0.62], [610, 0.007, 0.42 * brilho], [1150, 0.004, 0.3 * brilho], [2100, 0.0025, 0.16 * brilho]], cil = [1, 0.84, 0.95, 0.78];
  for (let i = 0; i < N; i++) {
    const t0 = Math.round(i / f * sr + (Math.random() - 0.5) * 0.0012 * sr), a = cil[i % 4] * (0.94 + Math.random() * 0.12), m = Math.min(n, Math.round(0.075 * sr));
    for (let j = 0; j < m; j++) { const t = j / sr; let y = (Math.random() * 2 - 1) * 0.35 * brilho * Math.exp(-t / 0.004); for (const [w, q, g] of res) y += g * Math.sin(6.2832 * w * t) * Math.exp(-t / q); d[(((t0 + j) % n) + n) % n] += y * a; }
  }
  let s = 0, q = 0; for (const v of d) s += v; s /= n; for (let i = 0; i < n; i++) { d[i] -= s; q += d[i] * d[i]; } q = 0.22 / Math.sqrt(q / n); for (let i = 0; i < n; i++) d[i] *= q;
  return b;
}
export class Som {
  constructor() { this.vol = 0.8; this.voz = true; this.cinto = 0; this.carga = 0; this.b = {}; this.bruto = {}; if (typeof fetch === 'function') this.baixar(); }
  baixar() { for (const n of [...Object.keys(LACOS), ...CURTOS]) this.bruto[n] = fetch(`./sons/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null); }
  iniciar() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume?.().catch?.(() => {}); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    try { const C = new (window.AudioContext || window.webkitAudioContext)(); this.montar(C); C.resume?.().catch?.(() => {}); } catch { this.c = null; }
  }
  montar(C) {
    this.c = C; const G = this.G = (v, s) => { const g = C.createGain(); g.gain.value = v; if (s) g.connect(s); return g; }, F = this.F = (t, f, q, s, dB) => { const g = C.createBiquadFilter(); g.type = t; g.frequency.value = f; g.Q.value = q; if (dB !== undefined) g.gain.value = dB; g.connect(s); return g; };
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2; comp.connect(C.destination); const m = this.m = G(this.mudo ? 0 : this.vol, comp);
    const n = this.ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Cabine: ressonância curta de um espaço pequeno e forrado
    const ir = C.createBuffer(2, Math.round(C.sampleRate * 0.11), C.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let y = 0; for (let i = 0; i < a.length; i++) { const t = i / C.sampleRate; y += ((Math.random() * 2 - 1) - y) * 0.35; a[i] = y * Math.exp(-t / 0.018); } }
    const conv = C.createConvolver(); conv.buffer = ir; conv.connect(this.gConv = G(0.5, m));
    // Três caminhos: motor, o que vem de fora do carro e o que acontece dentro da cabine
    this.fMot = F('lowpass', 1500, 0.4, m); this.fMot.connect(conv); this.oco = F('peaking', 105, 1.1, this.fMot, 4); this.gm = G(0, this.oco);
    this.fRua = F('lowpass', 1500, 0.4, m); this.rua = G(1, this.fRua); this.e = G(1, m); this.e.connect(conv);
    this.vz = Array.from({ length: 6 }, () => { const p = C.createStereoPanner ? C.createStereoPanner() : null; if (p) p.connect(this.rua); const f = F('lowpass', 3000, 0.4, p || this.rua), s = G(0, f); return { p, f, s, gm: G(1, s), gr: G(0, s), c: null }; });
    const usar = (nome, buf) => { this.b[nome] = buf; this.ligarLaco(nome); };
    for (const [nome, p] of Object.entries(this.bruto)) p.then(ab => ab ? new Promise((ok, no) => { const r = C.decodeAudioData(ab.slice(0), ok, no); r?.catch?.(() => {}); }) : Promise.reject()).then(b => usar(nome, b)).catch(() => { if (/^m[cl](1600|3000)$/.test(nome)) { LACOS[nome] = [0, 1e9, LACOS[nome][2]]; usar(nome, lacoMotor(C, LACOS[nome][2], nome[1] === 'c' ? 1.2 : 0.6)); } });
  }
  fonte(nome, saida, taxa = 1) { const C = this.c, o = C.createBufferSource(), [i, d] = LACOS[nome], b = this.b[nome]; o.buffer = b; o.loop = true; if (i + d < b.duration) { o.loopStart = i; o.loopEnd = i + d; } o.playbackRate.value = taxa; o.connect(saida); o.start(0, i + Math.random() * Math.min(d, b.duration - i) * 0.9); return o; }
  // Cada laço entra em uso assim que chega
  ligarLaco(n) {
    if (!LACOS[n]) return; const M = this.mot ||= {};
    if (/^m[cl]\d/.test(n)) { const g = this.G(0, this.gm); M[n] = { g, o: this.fonte(n, g), r: LACOS[n][2] }; if (n === 'mc1600' || n === 'mc3000') for (const z of this.vz) this.motorDe(z); return; }
    if (n === 'derrapa') this.gc = this.G(0, this.rua), this.oc = this.fonte(n, this.gc); else if (n === 'rua') this.fonte(n, this.ga = this.G(0, this.rua)); else if (n === 'vento') this.fonte(n, this.gv = this.G(0, this.e)); else if (n === 'buzina') this.fonte(n, this.gb = this.G(0, this.rua));
    else if (n === 'rodagem') { this.gp = this.G(0, this.fp = this.F('lowpass', 900, 0.4, this.m)); this.op = this.fonte(n, this.gp); for (const z of this.vz) z.or = this.fonte(n, z.gr); }
  }
  motorDe(z) { const n = z.c?.tipo === 'moto' ? 'mc3000' : 'mc1600'; if (!this.b[n] || z.nome === n) return; z.o?.stop(); z.nome = n; z.base = LACOS[n][2]; z.o = this.fonte(n, z.gm); }
  // Gravação curta. Volume, velocidade, posição no estéreo, atraso e trecho são opcionais.
  tocar(n, vol = 1, taxa = 1, { pan = 0, em = 0, dur, saida = this.e, de = 0 } = {}) {
    const C = this.c, b = this.b[n]; if (!C || !b) return null; const o = C.createBufferSource(), g = this.G(vol), t = C.currentTime + em; o.buffer = b; o.playbackRate.value = taxa; o.connect(g); if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = lim(pan, -1, 1); g.connect(p); p.connect(saida); } else g.connect(saida);
    o.start(t, de); if (dur) { g.gain.setValueAtTime(vol, t + Math.max(0, dur - 0.06)); g.gain.linearRampToValueAtTime(0, t + dur); o.stop(t + dur + 0.02); } return { o, g };
  }
  mudar(mudo) { this.mudo = mudo; this.volume(this.vol); if (mudo) this.calar(); }
  volume(v) { this.vol = v; if (this.c) this.m.gain.setTargetAtTime(this.mudo ? 0 : v, this.c.currentTime, 0.03); }
  atualizar(k, buzina, ativo, trans, dt = 0.016, camera = 'dentro') {
    const C = this.c; if (!C) return; const t = C.currentTime, S = (p, v, q = 0.04) => p && p.setTargetAtTime(v, t, q), v = Math.abs(k.v), rpm = k.rpm, liga = ativo && rpm > 90 && k.partida <= 0, fora = camera !== 'dentro', cima = camera === 'cima';
    // de dentro, a lataria e os vidros abafam os agudos; de fora, tudo chega aberto
    S(this.fMot.frequency, fora ? 7500 : 1150 + this.carga * 900 + rpm * 0.16, 0.08); S(this.oco.gain, fora ? 0 : 4.5, 0.1); S(this.gConv.gain, fora ? 0 : 0.55, 0.1); S(this.fRua.frequency, fora ? 9000 : 1500, 0.1);
    this.carga = (this.carga || 0) + ((k.ligado ? k.acel : 0) - (this.carga || 0)) * Math.min(1, dt * 14);
    // motor: mistura os dois giros vizinhos, com e sem carga
    if (this.mot) { const ls = GIROS.filter(r => this.mot['mc' + r] && this.mot['ml' + r]), a = ls.filter(r => r <= rpm).at(-1) ?? ls[0], b = ls.find(r => r > rpm) ?? a, x = a === b ? 0 : Math.log(Math.max(rpm, a) / a) / Math.log(b / a), c = lim(0.12 + this.carga * 0.95, 0, 1);
      for (const n in this.mot) { const q = this.mot[n], w = q.r === a ? Math.cos(x * 1.571) : q.r === b ? Math.sin(x * 1.571) : 0; S(q.g.gain, w * (n[1] === 'c' ? Math.sqrt(c) : Math.sqrt(1 - c)), 0.03); if (w) S(q.o.playbackRate, lim(rpm / q.r, 0.2, 2.2), 0.022); } }
    S(this.gm.gain, liga ? (fora ? cima ? 0.8 : 1.25 : 1.15) * (0.8 + this.carga * 0.35) : 0, liga ? 0.05 : 0.09);
    // partida: gravação de um carro pegando, cortada quando o motor assume
    if (ativo && k.partida > 0 && !this.arr) this.arr = this.tocar('partida', fora ? 0.7 : 0.8, 1, { dur: 1.9 }) || { g: null }; else if (k.partida <= 0 && this.arr) { S(this.arr.g?.gain, 0, 0.16); this.arr = null; }
    // pneus no asfalto, vento e derrapagem
    S(this.gp?.gain, ativo ? lim((v / 26) ** 1.25, 0, 1) * (fora ? 0.3 : 0.62) : 0, 0.1); S(this.fp?.frequency, fora ? 5000 : 420 + v * 26, 0.1); S(this.op?.playbackRate, 0.72 + v * 0.016, 0.1); S(this.gv?.gain, ativo ? lim((v - 8) / 24, 0, 1) ** 1.6 * 1.3 : 0, 0.15);
    const canta = ativo && v > 3 ? Math.max(lim(((k.desliza || 0) - 1.4) / 3, 0, 1), k.freio > 0.88 && v > 7 ? 0.65 : 0, k.freioMao && v > 4 ? 0.8 : 0) : 0; S(this.gc?.gain, canta * (fora ? 0.5 : 0.8), canta ? 0.03 : 0.09); S(this.oc?.playbackRate, 0.86 + canta * 0.14 + v * 0.004, 0.1); if (canta > 0.5 && !this.cantou) this.tocar(Math.random() < 0.5 ? 'canta1' : 'canta2', canta * 0.45, 0.95 + Math.random() * 0.12, { saida: this.rua }); this.cantou = canta > 0.2;
    S(this.gb?.gain, ativo && buzina ? 0.85 : 0, 0.012);
    // trânsito em volta: os seis mais próximos, com posição, distância e efeito Doppler
    const fx = -Math.sin(k.ang), fz = -Math.cos(k.ang), perto = ativo && trans ? trans.v.map(c => [Math.hypot(c.x - k.x, c.z - k.z), c]).filter(q => q[0] < 65).sort((a, b) => a[0] - b[0]) : [], seis = perto.slice(0, 6); S(this.ga?.gain, ativo ? 0.1 + Math.min(1, perto.length / 14) * 0.3 : 0, 0.8);
    for (const z of this.vz) if (z.c && !seis.some(q => q[1] === z.c)) z.c = null;
    for (const q of seis) if (!this.vz.some(z => z.c === q[1])) { const z = this.vz.find(z => !z.c); if (z) { z.c = q[1]; this.motorDe(z); } }
    for (const z of this.vz) {
      const c = z.c; if (!c) { S(z.s.gain, 0, 0.12); continue; } const dx = c.x - k.x, dz = c.z - k.z, r = Math.hypot(dx, dz) || 1, R = Math.hypot(r, cima ? 22 : 0), moto = c.tipo === 'moto';
      if (z.p) S(z.p.pan, lim((dx * -fz + dz * fx) / r * 0.9, -1, 1), 0.06); const ap = ((-Math.sin(c.ang) * c.v - fx * k.v) * dx + (-Math.cos(c.ang) * c.v - fz * k.v) * dz) / r, dp = 1 - ap / 340, g = c.v < 0.4 ? moto ? 1700 : 850 : (moto ? 2900 : 1450) * (1 + (c.v % 4.6) * 0.14);
      if (z.o) S(z.o.playbackRate, g / z.base * dp, 0.16); if (z.or) S(z.or.playbackRate, (0.8 + c.v * 0.015) * dp, 0.1); S(z.gm.gain, (moto ? 1 : 0.55) + Math.max(0, c.a || 0) * 0.25, 0.2); S(z.gr.gain, lim(c.v / 13, 0, 1.2) * 0.9, 0.1); S(z.f.frequency, 6500 / (1 + r / 25), 0.1); S(z.s.gain, 1.15 / (1 + (R / 6.5) ** 1.7), 0.08);
    }
    if (ativo && k.ligado && !k.cinto && v > 1) { if ((this.cinto -= dt) < 0) { this.cinto = 0.9; this.sino(1250, 0.1, 0.4); } } else this.cinto = 0;
  }
  no(freq, tipo, vol, dur, quando = 0, saida = this.e) { const C = this.c, o = C.createOscillator(), g = C.createGain(), t = C.currentTime + quando; o.type = tipo; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(saida); o.start(t); o.stop(t + dur + 0.02); return o; }
  // Avisos do painel e do instrutor, como o sininho de um carro
  sino(f, vol, dur) { if (!this.c) return; this.no(f, 'sine', vol, dur); this.no(f * 2.76, 'sine', vol * 0.22, dur * 0.35); this.no(f * 0.5, 'sine', vol * 0.15, dur * 0.5); }
  toc(freq = 1400, vol = 0.12, dur = 0.05) { this.sino(freq, vol, Math.max(0.12, dur * 2.4)); }
  // Chuva: chiado largo, mais abafado dentro do carro
  chuva(k, fora) { const C = this.c; if (!C || (!this.gCh && k < 0.01)) return; if (!this.gCh) { const o = C.createBufferSource(); o.buffer = this.ruido; o.loop = true; this.gCh = this.G(0, this.fCh = this.F('lowpass', 2000, 0.3, this.F('highpass', 260, 0.4, this.m))); o.connect(this.gCh); o.start(); } this.gCh.gain.setTargetAtTime(k * (fora ? 0.1 : 0.13), C.currentTime, 0.3); this.fCh.frequency.setTargetAtTime(fora ? 6500 : 2100, C.currentTime, 0.2); }
  sorte(...v) { return v[Math.floor(Math.random() * v.length)]; }
  batida(vol = 0.5, dur = 0.25, freq = 700) { this.tocar('baque', vol * 1.5, lim(freq / 480, 0.55, 1.9) * (0.94 + Math.random() * 0.12)); }
  rele(liga) { this.tocar(liga ? 'rele1' : 'rele2', 0.42, liga ? 1 : 0.9); }
  alavanca() { this.tocar('cambio1', 0.5, 0.92 + Math.random() * 0.1); this.tocar('solta', 0.3, 0.7, { em: 0.09 }); }
  raspar() { if (!this.c) return; for (let i = 0; i < 9; i++) this.tocar(this.sorte('lata0', 'lata2', 'lata3'), 0.22 + Math.random() * 0.12, 1.5 + Math.random() * 0.5, { em: i * 0.036 }); this.tocar('catraca', 0.5, 2.4); }
  catraca(puxa) { if (puxa) this.tocar('catraca', 0.75, 1.15); else { this.tocar('solta', 0.7, 0.85); this.tocar('baque', 0.35, 0.9, { em: 0.09 }); } }
  fivela(poe) { this.tocar('fivela', 0.8, poe ? 0.85 : 1.15); if (poe) this.tocar('rele2', 0.5, 0.7, { em: 0.06 }); }
  morrer() { if (!this.b.mc800) return; const C = this.c, t = C.currentTime, g = this.G(1.1, this.oco), o = this.fonte('mc800', g, 0.75); o.playbackRate.linearRampToValueAtTime(0.18, t + 0.55); g.gain.setValueAtTime(1.1, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 0.6); o.stop(t + 0.65); this.tocar('baque', 0.5, 0.6, { em: 0.42 }); }
  bater(v) {
    if (v < 1.2) return void this.tocar(this.sorte('lata0', 'lata2', 'lata3'), 0.35 + v * 0.2, 0.7); const f = lim(0.35 + v * 0.075, 0, 1.1); this.tocar('baque', f * 1.2, 0.6); this.tocar(this.sorte('lata0', 'lata2', 'lata3'), f, 0.6 + Math.random() * 0.2);
    if (v > 2.2) this.tocar(v > 5 ? 'batida1' : 'batida2', f, 0.95 + Math.random() * 0.1); if (v > 6.5) this.tocar('vidro', f * 0.9, 0.9, { em: 0.05 });
  }
  buzinada(vol, pan = 0) { if (!this.b.buzina) return; const s = 0.9 + Math.random() * 0.2, C = this.c, p = C.createStereoPanner?.(); if (p) { p.pan.value = lim(pan, -1, 1); p.connect(this.rua); } for (const [q, d] of [[0, 0.16], [0.26, 0.5]]) { const g = this.G(0, p || this.rua), o = this.fonte('buzina', g, s), t = C.currentTime + q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 4, t + 0.015); g.gain.setValueAtTime(vol * 4, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.05); o.stop(t + d + 0.1); } }
  calar() { try { speechSynthesis.cancel(); } catch {} }
  falar(texto) { try { if (this.mudo || !this.voz || !window.speechSynthesis) return; speechSynthesis.cancel(); const f = new SpeechSynthesisUtterance(texto); f.lang = 'pt-BR'; f.rate = 1.1; f.volume = Math.min(1, this.vol + 0.2); speechSynthesis.speak(f); } catch {} }
}
