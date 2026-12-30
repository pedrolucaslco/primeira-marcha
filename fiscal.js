// Fiscal: confere o que o motorista fez em cada cruzamento, na velocidade e com pedestres.
import { chegada, sinal, DIR, dirDe, mod4, RETEM, limiteEm, saidas } from './rede.js';
// Condutas e gravidades: Lei 9.503/1997 (CTB), texto compilado do Planalto.
export const INFRACOES = {
  vermelho: ['Avançou o sinal vermelho', 'No amarelo, já prepare a parada. No vermelho, pare antes da linha branca.', 'Gravíssima', 'art. 208'],
  pare: ['Não parou no PARE', 'PARE exige parada total, mesmo com a rua vazia. Pare antes da linha, olhe e só então siga.', 'Gravíssima', 'art. 208'],
  preferencia: ['Cortou a preferência', 'Vinha veículo na via preferencial. Espere um espaço em que ele não precise frear.', 'Grave', 'art. 215'],
  pedestre: ['Não deu a vez ao pedestre', 'Quem já está na faixa tem preferência. Pare antes dela e espere terminar a travessia.', 'Gravíssima', 'art. 214'],
  atropelou: ['Você atingiu um pedestre', 'Pare tudo e respire. Perto de faixas, tire o pé do acelerador e cubra o freio antes de chegar.', 'Gravíssima', 'art. 214'],
  faixa: ['Parou sobre a faixa', 'Os pedestres perderam a passagem. Pare antes da linha branca de retenção.', 'Média', 'art. 183'],
  seta: ['Virou sem dar seta', 'Ligue a seta antes de chegar ao cruzamento, para os outros saberem o que você vai fazer.', 'Grave', 'art. 196'],
  vel1: ['Acima da velocidade', 'O limite aqui é {lim} km/h. Alivie o acelerador.', 'Média', 'art. 218'],
  vel2: ['Bem acima da velocidade', 'O limite é {lim} km/h e você passou de 20% acima dele.', 'Grave', 'art. 218'],
  vel3: ['Velocidade perigosa', 'Você está mais de 50% acima do limite de {lim} km/h.', 'Gravíssima', 'art. 218'],
  contramao: ['Você está na contramão', 'Circule pela direita, com a linha amarela à sua esquerda.', 'Grave', 'art. 186'],
  calcada: ['Subiu na calçada', 'Volte para a pista. Na curva, comece a virar um pouco mais tarde.', 'Gravíssima', 'art. 193'],
  farol: ['Farol apagado à noite', 'À noite, a luz baixa é obrigatória com o carro em movimento. Acenda o farol.', 'Média', 'art. 250'],
  semCinto: ['Sem cinto', 'O cinto é obrigatório para todos os ocupantes.', 'Grave', 'art. 167'],
};
export class Fiscal {
  constructor(transito, multa, evento) { this.T = transito; this.multa = multa; this.evento = evento; this.zerar(); }
  zerar() { this.ant = null; this.cruz = null; this.parou = false; this.sob = 0; this.tv = 0; this.nivel = 0; this.setas = {}; this.corretos = 0; this.cruzados = 0; this.erro = false; this.limpo = 0; this.cand = null; }
  marcar(id) { this.erro = true; this.multa(id); }
  passo(dt, c, seta, t, naRua) {
    const fx = -Math.sin(c.ang), fz = -Math.cos(c.ang), px = c.x + fx * 3.15, pz = c.z + fz * 3.15, at = naRua ? chegada(px, pz, c.ang) : null, v = c.v;
    if (seta) this.setas[seta] = t;
    // Velocidade: sobe de nível uma vez por excesso
    const lim = this.lim = limiteEm(px, pz), k = naRua ? v * 3.6 / lim : 0, nv = k > 1.5 ? 3 : k > 1.2 ? 2 : k > 1.08 ? 1 : 0; this.tv = nv > this.nivel ? this.tv + dt : 0; if (this.tv > 1.2) { this.nivel = nv; this.tv = 0; this.multa('vel' + nv); } if (k < 0.98) this.nivel = 0;
    if (at && !this.cruz) {
      const { n, k, D } = at, r = n.regra[k], mesma = this.ant && this.ant.n === n && this.ant.k === k, cor = r === 'luz' ? sinal(n, k % 2, t)[0] : null;
      if (!mesma) { this.parou = false; this.passouVerm = false; this.sob = 0; }
      if (D < 16 && D > 7.4 && Math.abs(v) < 0.2) this.parou = true;
      const cai = l => mesma && this.ant.D > l && D <= l && v > 0;
      if (cai(RETEM)) { this.passouVerm = cor === 'vermelho'; this.ent = t; }
      if (cai(7.5) && r === 'pare' && !this.parou) this.marcar('pare');
      if (r === 'luz' && cor === 'vermelho' && D < 8.7 && D > 5.6 && Math.abs(v) < 0.1) { if ((this.sob += dt) > 1.4 && !this.jaFaixa) { this.jaFaixa = true; this.marcar('faixa'); } } else if (D > 9.2 || cor === 'verde') this.jaFaixa = false;
      if (cai(5.4)) {
        if (this.passouVerm && cor === 'vermelho') this.marcar('vermelho');
        if (r === 'pare' || r === 'pref') { const o = this.cortou(n, k, seta); if (o) this.cand = { o, t }; }
        this.cruz = { n, k, t };
      }
      this.ant = { n, k, D };
    } else if (!at && !this.cruz) this.ant = null;
    // Só é corte de preferência se o outro veículo precisou frear forte por isso.
    if (this.cand) { const { o, t: t1 } = this.cand; if (o.livre || (o.a < -3.4 && o.v > 0.8)) { this.marcar('preferencia'); this.cand = null; } else if (t - t1 > 2.5) this.cand = null; }
    // Saiu do cruzamento: para que lado virou, e tinha seta?
    if (this.cruz) {
      const { n, k, t: t0 } = this.cruz, dx = px - n.x, dz = pz - n.z, R = Math.max(Math.abs(dx), Math.abs(dz));
      if (R > 12.5) {
        const s = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz < 0 ? 0 : 2), g = mod4(s - k), lado = g === 1 ? 1 : g === 3 ? -1 : 0;
        if (saidas(n) > 2 && g !== 2) { if (lado && !(this.setas[lado] > t0 - 4)) this.marcar('seta'); this.cruzados++; if (!this.erro) this.corretos++; this.evento({ n, k, s, ok: !this.erro }); }
        this.erro = false; this.cruz = null; this.ant = null; this.parou = false;
      }
    }
    // Pedestres
    for (const p of this.T.p) {
      if (p.st !== 'cruza') continue; const rx = p.x - c.x, rz = p.z - c.z, f = rx * fx + rz * fz, l = rx * -fz + rz * fx;
      const a = DIR[p.k], ff = (px - p.n.x) * a[0] + (pz - p.n.z) * a[1], e = dirDe(a), w = (px - p.n.x) * e[0] + (pz - p.n.z) * e[1], indo = (p.dx * -rx + p.dz * -rz) > -1.2;
      if (Math.abs(ff - 6.6) < 1.3 && Math.abs(w) < 4.5 && v > 0.8 && p.u > 0.8 && p.u < 9.8 && indo && !(t - p.visto < 12)) { p.visto = t; this.marcar('pedestre'); }
    }
  }
  cortou(n, k, seta) {
    const d = DIR[k], e = dirDe(d);
    return this.T.v.find(o => { const rx = o.x - n.x, rz = o.z - n.z, ox = -Math.sin(o.ang), oz = -Math.cos(o.ang), al = -(rx * ox + rz * oz), lado = ox * e[0] + oz * e[1]; if (Math.abs(lado) < 0.8 || Math.abs(rx * oz - rz * ox) > 4.6 || o.v < 2.5) return false; return al > 1 && al < 5 + o.v * (lado > 0 ? 1.6 : 1.3) && (lado > 0 || seta !== 1); });
  }
}
