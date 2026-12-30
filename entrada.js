// Junta teclado, toque e controle num único conjunto de comandos.
import { limiteVolante, CONTATO, ACOPLADO } from './car.js';
import { DIRIGEM, ANALOGICOS, ehAcao, codigoTecla } from './comandos.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ir = (v, alvo, passo) => v < alvo ? Math.min(alvo, v + passo) : Math.max(alvo, v - passo);
const ehShift = c => c === 'ShiftLeft' || c === 'ShiftRight', ehH = c => /^Numpad[1-9]$/.test(c);
export class Entrada {
  constructor(acao, setups) {
    this.acao = acao; this.S = setups; this.mapeando = false; this.par = {}; this.meio = {}; this.usado = {}; this.eix = {}; this.rampa = {}; this.t = {}; this.antes = {}; this.tipo = matchMedia('(pointer:coarse)').matches ? 'toque' : 'teclado';
    this.volante = 0; this.acel = 0; this.freio = 0; this.embreagem = 0; this.olharX = 0; this.olharY = 0; this.buzina = false; this.sens = 1; this.pan = 0;
    this.toque = { acel: null, freio: null, embreagem: null, volante: false, vol: 0, buzina: false }; this.arraste = null; this.erroControle = false; this.aoTrocar = () => {};
    addEventListener('keydown', e => {
      const cod = codigoTecla(e);
      if (e.target.closest?.('input,select,dialog') && cod !== 'Escape') return;
      if (e.target.closest?.('button') && (cod === 'Space' || cod === 'Enter')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const cs = Object.entries(this.S.atual.tec).filter(([, l]) => l.includes(cod)).map(q => q[0]); if (cs.length || /^(Arrow|Space|Backspace|Numpad)/.test(cod)) e.preventDefault();
      // Teclado e controle valem juntos. `tipo` só decide qual dos dois as instruções mostram.
      if (!this.mapeando && !e.repeat && (this.tipo !== 'controle' || cs.some(c => DIRIGEM.includes(c)))) this.usar('teclado');
      if (ehShift(cod) || ehH(cod)) clearTimeout(this.tShift); this.t[cod] = true; if (e.repeat || this.mapeando) return; if (cod === 'Escape') this.acao('pausa'); else for (const c of cs) if (ehAcao(c)) this.acao(c);
    });
    // O Windows envia um "Shift solto" falso ao usar o numérico com Shift. Espera um instante antes de
    // acreditar: se vier tecla do H em seguida, a embreagem continua pisada até ela ser solta.
    const soltaShift = () => { clearTimeout(this.tShift); this.tShift = setTimeout(() => { this.t.ShiftLeft = this.t.ShiftRight = false; }, 60); };
    addEventListener('keyup', e => {
      const cod = codigoTecla(e);
      if (ehShift(cod)) { this.shiftSolto = true; if (!Object.keys(this.t).some(c => ehH(c) && this.t[c])) soltaShift(); return; }
      this.t[cod] = false; if (ehH(cod) && this.shiftSolto) soltaShift();
    });
    addEventListener('keydown', e => { if (ehShift(codigoTecla(e))) this.shiftSolto = false; }, true);
    addEventListener('blur', () => { this.t = {}; });
  }
  usar(t) { if (t !== this.tipo) { this.tipo = t; this.aoTrocar(t); } }
  pads() { try { return [...navigator.getGamepads()].filter(g => g && g.connected); } catch { this.erroControle = true; return []; } }
  controle(ps = this.pads()) { return ps.find(g => g.mapping === 'standard') || ps.find(g => g.axes.length >= 2) || ps[0] || null; }
  tecla(c) { return (this.S.atual.tec[c] || []).some(k => this.t[k]); }
  // Valor de um comando no controle: 0 a 1, ou −1 a 1 no volante. Cada comando pode vir de um aparelho diferente.
  valor(c, ps = this.pads()) {
    const m = this.S.atual.pad[c]; if (!m) return 0; const g = m.d ? ps.find(p => p.id === m.d) : this.controle(ps); if (!g) return 0;
    if ('b' in m) {
      const b = g.buttons[m.b], x = b ? b.value || +b.pressed : 0; if (!ANALOGICOS.includes(c)) return x;
      const k = g.id + ':' + m.b, p = this.par[k]; const y = p ? clamp((g.axes[p.i] - p.de) / (-2 * p.de), 0, 1) : x; return y < 0.03 ? 0 : (y - 0.03) / 0.97;
    } if ('h' in m) return Math.abs((g.axes[m.h] ?? 9) - m.v) < 0.12 ? 1 : 0;
    const a = g.axes[m.e]; if (a === undefined) return 0; const x = clamp((a - m.de) / (m.ate - m.de), c === 'volante' ? -1 : 0, 1), z = c === 'volante' ? this.S.atual.aj.zona : m.de ? 0.04 : Math.max(0.05, this.S.atual.aj.zona); return Math.abs(x) < z ? 0 : (x - Math.sign(x) * z) / (1 - z);
  }
  // Gatilhos: descobre se o botão informa pressão. Quando ele só liga e desliga, procura o eixo gêmeo,
  // aquele que repousa em −1 ou 1 e se move junto com o botão (comum no Linux e em controles genéricos).
  observar(ps) {
    for (const g of ps) {
      const E = this.eix[g.id] ||= []; const soltos = [];
      for (const c of ANALOGICOS) {
        const m = this.S.atual.pad[c]; if (!m || !('b' in m) || (m.d ? m.d !== g.id : g !== this.controle(ps))) continue; const b = g.buttons[m.b]; if (!b) continue; const k = g.id + ':' + m.b, x = b.value || +b.pressed;
        if (x > 0.04 && x < 0.96) this.meio[k] = true; if (x > 0.5) this.usado[k] = true; soltos.push(x < 0.1);
        if (x > 0.96 && !this.meio[k] && !this.par[k]) { const i = g.axes.findIndex((a, i) => E[i] && Math.abs(a - E[i]) > 0.25 && !Object.values(this.par).some(p => p.id === g.id && p.i === i)); if (i >= 0) this.par[k] = { id: g.id, i, de: E[i] }; }
      }
      if (soltos.every(Boolean)) g.axes.forEach((a, i) => { E[i] = Math.abs(Math.abs(a) - 1) < 0.02 ? Math.sign(a) : 0; });
    }
  }
  // 'pressão', 'liga e desliga' ou '' quando ainda não dá para saber
  sensibilidade(c) { const m = this.S.atual.pad[c]; if (!m) return ''; if ('e' in m) return 'pressão'; const g = m.d ? { id: m.d } : this.controle(), k = g && g.id + ':' + m.b; return !k ? '' : this.meio[k] || this.par[k] ? 'pressão' : this.usado[k] ? 'liga e desliga' : ''; }
  // Marca como já apertado o que está apertado agora, para não disparar ao voltar do menu.
  sincronizar() { const ps = this.pads(); for (const c in this.S.atual.pad) this.antes[c] = this.valor(c, ps) > 0.5; }
  // Solta a embreagem como um pé cuidadoso: rápido até o ponto de contato, devagar enquanto patina.
  soltar(dt, v) { const p = this.embreagem; this.embreagem = Math.max(0, p - dt * (p > CONTATO + 0.02 ? 3 : p > ACOPLADO ? (Math.abs(v) > 3 ? 1.6 : 0.34) : 4)); }
  ler(dt, v) {
    const T = this.toque, lim = limiteVolante(v), ps = this.pads(), K = c => this.tecla(c), aj = this.S.atual.aj; this.g = this.controle(ps); let lx = 0, tras = false;
    this.observar(ps); const V = {}; if (ps.length) {
      for (const c in this.S.atual.pad) V[c] = this.valor(c, ps);
      // Gatilho sem pressão: pisa aos poucos, como a tecla. Com pressão: segue o dedo, com curva ajustável.
      for (const c of ['acel', 'freio']) if (V[c] !== undefined) { if (this.sensibilidade(c) === 'liga e desliga') V[c] = this.rampa[c] = ir(this.rampa[c] || 0, V[c], dt * (V[c] ? 1.4 : 5)); else { this.rampa[c] = V[c]; V[c] **= aj.pedal; } }
      if (V.embreagem && this.sensibilidade('embreagem') === 'liga e desliga') { V.embSuave = 1; V.embreagem = 0; }
      const mexe = Object.keys(V).filter(c => Math.abs(V[c]) > 0.4); if (mexe.some(c => !this.mexia?.includes(c) && (this.tipo === 'toque' || c === 'volante' || DIRIGEM.includes(c)))) this.usar('controle'); this.mexia = mexe; if (mexe.length) this.padUsado = true;
      if (this.pendH && !(V[this.pendH] > 0.4)) this.pendH = null; if (this.pendH && this.embreagem > 0.75) { this.acao(this.pendH); this.pendH = null; }
      for (const c in V) { const p = V[c] > (this.antes[c] ? 0.4 : 0.5); if (ehAcao(c)) { if (p && !this.antes[c]) { if (aj.hReal && c[0] === 'g' && c !== 'g0' && this.embreagem < 0.75) this.pendH = c; this.acao(c); } else if (!p && this.antes[c] && aj.hReal && c[0] === 'g' && c !== 'g0') this.acao('soltaH'); } this.antes[c] = p; }
      const a = V.olharE || 0, b = V.olharD || 0; lx = a > 0.3 ? a * 1.35 : b > 0.3 ? -b * 1.35 : 0; tras = V.olharT > 0.5;
    }
    if (this.tipo === 'toque') {
      if (!T.volante) T.vol = ir(T.vol, 0, dt * Math.min(1.1, Math.abs(v) * 0.22));
      this.volante = T.vol; this.acel = ir(this.acel, T.acel ?? 0, dt * 5); this.freio = ir(this.freio, T.freio ?? 0, dt * 6);
      if (T.embreagem !== null) this.embreagem = ir(this.embreagem, T.embreagem, dt * 9); else this.soltar(dt, v);
    } else {
      // Pedais: vale quem pisar mais. A tecla sobe aos poucos; o eixo do controle é direto.
      const ac = K('acel'), fr = K('freio'), d = (K('dir') || V.dir > 0.5) - (K('esq') || V.esq > 0.5), x = V.volante || 0;
      this.kA = ir(this.kA || 0, ac ? 0.85 : 0, dt * (ac ? 1.3 : 4)); this.kF = ir(this.kF || 0, fr ? 0.9 : 0, dt * (fr ? 1.6 : 5));
      this.acel = Math.max(this.kA, V.acel || 0); this.freio = Math.max(this.kF, V.freio || 0);
      // Volante: a tecla manda enquanto apertada; solta, volta a valer o controle.
      if (d) { this.volante = ir(this.volante, d * lim, dt * 0.95 * this.sens); this.volPad = false; }
      else if (x || this.volPad) { this.volPad = true; const y = Math.sign(x) * Math.abs(x) ** aj.curva * this.sens; this.volante = aj.limite ? ir(this.volante, y * Math.min(1, lim * 1.15), dt * 2.6) : ir(this.volante, clamp(y, -1, 1), dt * 14); }
      else this.volante = ir(this.volante, 0, dt * (0.4 + Math.min(1.4, Math.abs(v) * 0.4)));
      // Embreagem: tecla e botão pisam até o fundo; o eixo segue o pé.
      const e = clamp((V.embreagem || 0) * 1.05, 0, 1), tecla = K('embreagem');
      if (tecla || V.embSuave > 0.5) { this.embreagem = tecla ? ir(this.embreagem, 1, dt * 9) : 1; this.eixoE = false; }
      else if (e > 0.02 && (this.eixoE || e >= this.embreagem - 0.05)) { this.eixoE = true; this.embreagem = e; }
      else if (this.eixoE) { this.eixoE = false; this.embreagem = e; }
      else { this.soltar(dt, v); this.embreagem = Math.max(this.embreagem, e); }
    }
    this.buzina = T.buzina || V.buzina > 0.5 || K('buzina');
    // Teclas de câmera: esquerda e direita giram a câmera e ela fica onde foi deixada; cima volta à frente; baixo olha a ré enquanto segurada.
    this.pan = K('camF') || V.camF > 0.5 ? ir(this.pan, 0, dt * 7) : clamp(this.pan + ((K('camE') || V.camE > 0.5) - (K('camD') || V.camD > 0.5)) * dt * 1.7, -1.9, 1.9);
    this.olhar(tras || K('olharT') || K('camR') || V.camR > 0.5 ? (this.pan < -0.1 ? -1 : 1) * Math.PI * 0.86 : K('olharE') ? 1.1 : K('olharD') ? -1.1 : lx ? lx : this.arraste ? this.arraste.x : this.pan, this.arraste ? this.arraste.y : 0, dt);
  }
  olhar(x, y, dt) { const f = Math.min(1, dt * 10); this.olharX += (x - this.olharX) * f; this.olharY += (y - this.olharY) * f; }
  vibrar(ms, forte, fraco) {
    try { if (this.tipo !== 'toque' && this.padUsado) this.g?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: forte, weakMagnitude: fraco })?.catch(() => {}); else if (this.tipo === 'toque' && forte > 0.4) navigator.vibrate?.(ms); } catch {}
  }
  // Liga os elementos de toque da página.
  ligarToque(q) {
    const pedal = (el, nome, base) => {
      let y0, id = null; const curso = 120;
      el.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; this.usar('toque'); id = e.pointerId; el.setPointerCapture(id); y0 = e.clientY; this.toque[nome] = base; });
      el.addEventListener('pointermove', e => { if (e.pointerId === id) this.toque[nome] = clamp(base + (e.clientY - y0) / curso, 0, 1); });
      const fim = e => { if (e.pointerId === id) { id = null; this.toque[nome] = null; } }; el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
    };
    pedal(q('#pEmb'), 'embreagem', 1); pedal(q('#pFre'), 'freio', 0.3); pedal(q('#pAce'), 'acel', 0.25);
    const r = q('#roda'); let id = null, ant = 0; const ang = e => { const b = r.getBoundingClientRect(); return Math.atan2(e.clientY - b.y - b.height / 2, e.clientX - b.x - b.width / 2); };
    r.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; this.usar('toque'); id = e.pointerId; r.setPointerCapture(id); ant = ang(e); this.toque.volante = true; });
    r.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = ang(e); let d = a - ant; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; ant = a; this.toque.vol = clamp(this.toque.vol + d / 3.6 * this.sens, -1, 1); });
    const fim = e => { if (e.pointerId === id) { id = null; this.toque.volante = false; } }; r.addEventListener('pointerup', fim); r.addEventListener('pointercancel', fim);
    const b = q('#buz'); b.addEventListener('pointerdown', e => { e.preventDefault(); this.toque.buzina = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { this.toque.buzina = false; });
    const c = q('#tela'); let o = null;
    c.addEventListener('pointerdown', e => { if (o) return; o = [e.pointerId, e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); this.arraste = { x: 0, y: 0 }; });
    c.addEventListener('pointermove', e => { if (o && e.pointerId === o[0]) this.arraste = { x: clamp((e.clientX - o[1]) / 130, -2.7, 2.7), y: clamp((e.clientY - o[2]) / 260, -0.6, 0.5) }; });
    const solta = e => { if (o && e.pointerId === o[0]) { o = null; this.arraste = null; } }; c.addEventListener('pointerup', solta); c.addEventListener('pointercancel', solta);
  }
}
