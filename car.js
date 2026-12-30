// Física do carro manual: motor, embreagem, câmbio, freios e direção. Sem 3D, para poder ser testada sozinha.
// Números da ficha técnica do Fiat Argo 1.0 manual: marchas 4,273 / 2,429 / 1,520 / 1,029 / 0,795, ré 4,200, diferencial 4,600,
// pneus 175/65 R14, 1.083 kg (mais o motorista), entre-eixos de 2,52 m, 75 cv a 6.000 rpm e 10,7 kgfm a 3.250 rpm.
export const RAZOES = { '-1': -4.2, 0: 0, 1: 4.273, 2: 2.429, 3: 1.52, 4: 1.029, 5: 0.795 };
const FINAL = 4.6, RAIO = 0.286, MASSA = 1155, G = 9.81, J = 0.17, CORTE = 6500;
export const ENTRE_EIXOS = 2.52, DELTA_MAX = 34 * Math.PI / 180;
// Torque líquido com o pé no fundo, em Nm, a cada 500 rpm a partir de zero.
const TORQUE = [40, 58, 72, 84, 92, 98, 102.5, 104.5, 104, 102, 99, 94.5, 88, 77, 60];
export const torqueMax = rpm => { const i = Math.min(TORQUE.length - 1.001, Math.max(0, rpm / 500)), k = Math.floor(i); return TORQUE[k] + (TORQUE[k + 1] - TORQUE[k]) * (i - k); };
// Curso do pedal da embreagem: 1 = no fundo. Entre CONTATO e ACOPLADO ela patina.
export const CONTATO = 0.68, ACOPLADO = 0.32;
export const SELETOR = ['P', 'R', 'N', 'D'];
const DT = 1 / 480, RPM = 60 / (2 * Math.PI);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Carro {
  constructor(altura) { this.altura = altura; this.aviso = () => {}; this.auto = false; this.reset(0, 0, 0); }
  reset(x, z, ang) {
    Object.assign(this, { x, z, ang, v: 0, w: 0, marcha: 0, ligado: false, partida: 0, embreagem: 0, acel: 0, freio: 0,
      volante: 0, freioMao: true, cinto: false, a: 0, rampa: 0, sobra: 0, tempoMorto: 9, acoplado: 1, sel: 'P', trocaAuto: 0, vy: 0, giro: 0, desliza: 0, mu: 0.92, lat: 0, solto: 0 });
  }
  get rpm() { return this.w * RPM; }
  get rotulo() { return this.auto ? this.sel : this.marcha === 0 ? 'N' : this.marcha < 0 ? 'R' : String(this.marcha); }
  get kmh() { return this.v * 3.6; }
  ligar(assistida) {
    if (this.ligado) { this.ligado = false; return; }
    if (this.partida > 0) return;
    if (this.auto) {
      if (this.sel !== 'P' && this.sel !== 'N') return this.aviso('partidaSeletor');
      if (this.freio < 0.15) return this.aviso('partidaSemFreio');
    } else if (this.marcha !== 0 && this.embreagem < 0.7 && !assistida) return this.aviso('partidaEngatado');
    this.partida = 1;
  }
  engatar(m, assistida) {
    if (m === this.marcha || !(m in RAZOES)) return false;
    if (m !== 0 && this.embreagem < CONTATO - 0.03 && !assistida) { this.aviso('semEmbreagem'); return false; }
    if (m === -1 && this.v > 0.8) { this.aviso('reAndando'); return false; }
    if (m > 0 && this.v < -0.8) { this.aviso('frenteAndando'); return false; }
    this.marcha = m; this.aviso('marcha'); return true;
  }
  // Câmbio automático: alavanca P R N D.
  seletor(p) {
    if (p === this.sel) return false;
    if (this.sel === 'P' && this.freio < 0.15) { this.aviso('sairDoPSemFreio'); return false; }
    if (p === 'P' && Math.abs(this.v) > 0.5) { this.aviso('pAndando'); return false; }
    if (p === 'R' && this.v > 0.8) { this.aviso('reAndando'); return false; }
    if (p === 'D' && this.v < -0.8) { this.aviso('frenteAndando'); return false; }
    this.sel = p; this.marcha = p === 'D' ? 1 : p === 'R' ? -1 : 0; this.aviso('marcha'); return true;
  }
  // Escolhe a marcha pela velocidade e pela pressão no acelerador (pisar fundo reduz).
  trocar(tempo) {
    this.trocaAuto -= tempo; if (this.sel !== 'D' || this.trocaAuto > 0) return;
    const giro = m => this.v / RAIO * RAZOES[m] * FINAL * RPM, m = this.marcha;
    if (m < 5 && giro(m) > 1950 + this.acel * 3900) { this.marcha++; this.trocaAuto = 0.7; }
    else if (m > 1 && giro(m) < 950 + this.acel * 1500) { this.marcha--; this.trocaAuto = 0.5; }
  }
  passo(tempo) {
    if (this.auto) this.trocar(tempo);
    this.sobra = Math.min(this.sobra + tempo, 0.1);
    const v0 = this.v; let n = 0;
    while (this.sobra >= DT) { this.sobra -= DT; n++; this.sub(); }
    if (n) this.a += ((this.v - v0) / (n * DT) - this.a) * Math.min(1, tempo * 10);
    this.tempoMorto += tempo;
  }
  sub() {
    const rpm = this.rpm, atrito = 8 + rpm * 0.002;
    let T = 0;
    if (this.partida > 0) {
      this.partida -= DT; this.w += (30 - this.w) * DT * 10;
      if (this.partida <= 0) { this.ligado = true; this.w = 105; this.aviso('ligou'); }
    } else if (this.ligado) {
      T = rpm > CORTE ? 0 : this.acel ** 0.7 * (torqueMax(rpm) + atrito);
      T += clamp((900 - rpm) * 0.35, 0, 48);
    }
    T -= atrito * Math.min(1, this.w / 5);
    const r = RAZOES[this.marcha] * FINAL;
    this.acoplado = smooth((CONTATO - this.embreagem) / (CONTATO - ACOPLADO));
    let Tc = 0, saida = null;
    if (this.auto) {
      // Conversor de torque: patina em óleo, por isso não morre e arrasta o carro na marcha lenta.
      this.acoplado = 1;
      if (r && (this.ligado || this.partida > 0)) {
        const wt = this.v / RAIO * r, sr = wt / Math.max(20, this.w);
        if (this.marcha > 1 && this.v > 6 && this.trocaAuto < 0.45) Tc = clamp(6 * (this.w - wt), -110, 110);
        else { Tc = 0.0015 * this.w * this.w * clamp((1 - sr) * 4, -1, 1); saida = Tc * (1 + 0.8 * clamp(1 - sr, 0, 1)); }
      }
    } else if (r) {
      // Atrito de Coulomb com teto; k quase no limite estável, o que equivale a disco colado.
      const Jv = MASSA * RAIO * RAIO / (r * r), Jeq = J * Jv / (J + Jv);
      const cap = this.acoplado * 150;
      Tc = clamp(0.4 * Jeq / DT * (this.w - this.v / RAIO * r), -cap, cap);
    }
    this.w = Math.max(0, this.w + (T - Tc) / J * DT);
    const s = this.rampa;
    let F = (saida ?? Tc) * r / RAIO * (Tc > 0 ? 0.92 : 1) - MASSA * G * s / Math.hypot(1, s) - 0.47 * this.v * Math.abs(this.v);
    this.v += F / MASSA * DT;
    const para = (130 + MASSA * Math.min(this.freio * 8.4, G * this.mu * 0.96) + (this.freioMao ? MASSA * 3.6 : 0) + (this.auto && this.sel === 'P' ? MASSA * 9 : 0)) / MASSA * DT;
    this.v -= clamp(this.v, -para, para);
    if (this.ligado && !this.auto && this.rpm < 480) {
      this.ligado = false; this.tempoMorto = 0;
      this.aviso(this.freioMao ? 'morreuFreioMao' : this.freio > 0.15 ? 'morreuFreando' : this.marcha > 1 ? 'morreuMarchaAlta' : 'morreu');
    }
    this.rodar();
    const fx = -Math.sin(this.ang) * 1.2, fz = -Math.cos(this.ang) * 1.2;
    this.rampa = (this.altura(this.x + 2 * fx, this.z + 2 * fz) - this.altura(this.x, this.z)) / 2.4;
  }
  // Pneus: cada eixo segura de lado até um limite, que depende do peso sobre ele e do quanto está freando.
  // vy = velocidade lateral no centro de massa, à frente do meio do carro; giro = rotação para a direita.
  rodar() {
    const A = 1.12, B = 1.4, d = this.volante * DELTA_MAX, sd = Math.sin(d), cd = Math.cos(d), v = this.v, peso = MASSA * G * this.mu;
    const transf = clamp(this.a * 0.52 / (ENTRE_EIXOS * G), -0.09, 0.09), uso = clamp(this.freio * 8.4 / (G * this.mu), 0, 0.92), sobra = Math.sqrt(1 - uso * uso);
    const Nf = peso * (0.556 - transf) * sobra, Nr = peso * (0.444 + transf) * 1.13 * (this.freioMao ? Math.min(sobra, 0.45) : sobra), base = Math.max(1.6, Math.abs(v));
    const sf = (this.vy + A * this.giro) * cd - v * sd, sr = this.vy - B * this.giro, Ff = -Nf * Math.tanh(sf / base * 8.5), Fr = -Nr * Math.tanh(sr / base * 11);
    this.desliza = Math.max(Math.abs(sf), Math.abs(sr)) * (Math.abs(v) + Math.abs(this.vy) > 1.5 ? 1 : 0);
    this.lat = (Ff * cd + Fr) / MASSA;
    this.v += (-Ff * sd / MASSA + this.giro * this.vy) * DT; this.vy += (this.lat - this.giro * v) * DT; this.giro += (A * Ff * cd - B * Fr) / 1600 * DT;
    // Controle de estabilidade: segura a rodada, menos com o freio de mão puxado ou logo após uma batida.
    const lim = 8.2 / Math.max(3, Math.abs(this.v)), sobraG = this.giro - clamp(this.giro, -lim, lim); if (!this.freioMao && !(this.solto > 0)) { this.giro -= sobraG * DT * 14; if (Math.abs(this.v) > 3) this.vy -= (this.vy - clamp(this.vy, -1.6, 1.6)) * DT * 6; } this.solto -= DT;
    // o centro anda; o eixo traseiro, que é a referência do jogo, acompanha
    let s = Math.sin(this.ang), c = Math.cos(this.ang); const cx = this.x - s * B + (-s * this.v + c * this.vy) * DT, cz = this.z - c * B + (-c * this.v - s * this.vy) * DT;
    this.ang -= this.giro * DT; s = Math.sin(this.ang); c = Math.cos(this.ang); this.x = cx + s * B; this.z = cz + c * B;
  }
  // Carro como corpo rígido, para as colisões, e o caminho de volta.
  corpo() { const s = Math.sin(this.ang), c = Math.cos(this.ang), l = this.vy - 0.2 * this.giro; return { x: this.x - s * 1.2, z: this.z - c * 1.2, ang: this.ang, vx: -s * this.v + c * l, vz: -c * this.v - s * l, w: -this.giro, hl: 2, hw: 0.86, im: 1 / MASSA, ii: 1 / 1600 }; }
  aplicar(b) { const s = Math.sin(b.ang), c = Math.cos(b.ang); this.ang = b.ang; this.x = b.x + s * 1.2; this.z = b.z + c * 1.2; this.v = -s * b.vx - c * b.vz; this.giro = -b.w; this.vy = c * b.vx - s * b.vz + 0.2 * this.giro; }
}
// Quanto do volante faz sentido usar nesta velocidade (teclado e analógico).
export const limiteVolante = v => clamp(1.3 * Math.atan(ENTRE_EIXOS * 4.9 / Math.max(1, v * v)) / DELTA_MAX, 0.05, 1);
