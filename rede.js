// Rede viária: cruzamentos, quem tem preferência em cada chegada e o tempo dos semáforos. Sem 3D.
export const LX = [-120, 0, 120], LZ = [-330, -120, 0, 120];
export const RETEM = 9.2, FAIXA = 6.6, PISTA = 2.1, LIMITE = 40;
// Reta de treino, ao sul: sai do cruzamento (0, 120), alarga para duas faixas por sentido e termina num retorno.
export const RETA = { z0: 124.5, z1: 1250, limite: 80, muda: 195, volta: { z: 1266, r: 21, ilha: 7 } };
export const meiaReta = z => z < 140 ? 4.5 : z > 190 ? 7.5 : 4.5 + 3 * (z - 140) / 50;
export const naReta = (x, z) => { const v = RETA.volta, r = Math.hypot(x, z - v.z); return (z >= RETA.z0 - 0.1 && z <= RETA.z1 && Math.abs(x) < meiaReta(z) && r > v.ilha) || (r < v.r && r > v.ilha); };
// Avenidas de 60: a norte-sul do meio (x = 0), a leste-oeste do meio (z = 0) e a do lado oeste (x = -120). O resto do bairro é 40.
export const LIMITE_AV = 60, AVX = [-120, 0], AVZ = [0];
export const avenida = (n, k) => k % 2 ? AVZ.includes(n.z) : AVX.includes(n.x); // via que passa pelo nó n no sentido k
export const limiteEm = (x, z) => { if (z > RETA.muda && naReta(x, z)) return RETA.limite; if (z > 125 && Math.abs(x) < 9) return LIMITE_AV;
  return AVX.some(l => Math.abs(x - l) < 4.6) || (AVZ.some(l => Math.abs(z - l) < 4.6) && Math.abs(x) < 125) ? LIMITE_AV : LIMITE; };
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // norte, leste, sul, oeste
export const dirDe = d => [-d[1], d[0]]; // direita de quem segue por d
export const mod4 = i => (i + 4) % 4;
export const NOS = [];
LX.forEach((x, i) => LZ.forEach((z, j) => NOS.push({ id: NOS.length, x, z, i, j, viz: [], luz: false, via: {} })));
const em = (i, j) => NOS.find(n => n.i === i && n.j === j);
for (const n of NOS) n.viz = [em(n.i, n.j - 1), em(n.i + 1, n.j), em(n.i, n.j + 1), em(n.i - 1, n.j)].map(v => v || null);
const no = (x, z) => NOS.find(n => n.x === x && n.z === z);
// regra[k]: controle de quem CHEGA seguindo na direção k
for (const n of NOS) n.regra = DIR.map((_, k) => n.viz[mod4(k + 2)] ? 'livre' : null);
for (const [x, z, f] of [[0, 0, 0], [-120, -120, 14]]) { const n = no(x, z); n.luz = true; n.fase = f; n.regra = n.regra.map(r => r && 'luz'); }
const por = (x, z, r, ...ks) => ks.forEach(k => { no(x, z).regra[k] = r; });
por(0, -120, 'pare', 1, 3); por(120, 0, 'pare', 1); por(-120, 0, 'pref', 3); por(120, -120, 'pref', 1); por(0, 120, 'pare', 2); por(0, -330, 'pref', 0); por(0, 120, 'pare', 0); // quem volta da reta para no PARE
export const saidas = n => n.viz.filter(Boolean).length;

const VERDE = 17, AMAR = 3.5, LIMPA = 1.5, CICLO = 2 * (VERDE + AMAR + LIMPA);
// eixo 0 = norte-sul, 1 = leste-oeste. Devolve cor e há quanto tempo.
export function sinal(n, eixo, t) {
  const u = (((t + n.fase - (eixo ? CICLO / 2 : 0)) % CICLO) + CICLO) % CICLO;
  return u < VERDE ? ['verde', u] : u < VERDE + AMAR ? ['amarelo', u - VERDE] : ['vermelho', u - VERDE - AMAR];
}
// Chegada em que um ponto se encontra: via, sentido k, próximo nó e distância até o centro dele.
export function chegada(x, z, ang) {
  const fx = -Math.sin(ang), fz = -Math.cos(ang), k = Math.abs(fz) > Math.abs(fx) ? (fz < 0 ? 0 : 2) : (fx > 0 ? 1 : 3), d = DIR[k];
  if (fx * d[0] + fz * d[1] < 0.85) return null;
  const v = k % 2 === 0, linha = (v ? LX : LZ).find(l => Math.abs((v ? x : z) - l) < 4.6); if (linha === undefined) return null;
  let n = null, D = 1e9; for (const m of NOS) if ((v ? m.x : m.z) === linha && m.regra[k]) { const e = (m.x - x) * d[0] + (m.z - z) * d[1]; if (e > -1 && e < D) { D = e; n = m; } }
  return n && { n, k, D };
}
