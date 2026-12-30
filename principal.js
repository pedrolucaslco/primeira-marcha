import * as THREE from 'three';
import { Carro, SELETOR, CONTATO, ACOPLADO } from './car.js';
import { forca } from './ruido.js';
import { criarMundo, NIVEIS, altura, piso, INICIO, LX, LZ, MEIA } from './mundo.js';
import { criarCabine, criarLataria, OLHO } from './cabine.js';
import { Setups, explicar, GRUPOS, NOMES, cabe } from './comandos.js';
import { criarMapa } from './mapa.js';
import { toca, resolver, parede, ponto } from './colisao.js';
import { criarOclusao, ligarSombras } from './oclusao.js';
import { reflexo } from './alta.js';
import { reflexoCarros, matsCarros } from './transito.js';
import { Entrada } from './entrada.js';
import { Som } from './som.js';
import { criarPlacas } from './placas.js';
import { Transito } from './transito.js';
import { criarMenu } from './menu.js';
import { criarFora, criarCameraFora, CAMERAS, NOMES_CAM } from './fora.js';
import { TIPOS } from './perigos.js';
import { Fiscal, INFRACOES } from './fiscal.js';
import { criarMinimapa, criarMapaCheio, rotaAte } from './mapa2d.js';
import { Ambiente, HORAS } from './ambiente.js';
import { criarCinema, prepararSombras } from './cinema.js';
import { agua } from './superficie.js';
import { Particulas } from './particulas.js';
import { Missoes, TESTES } from './missoes.js';
import { chegada, DIR, dirDe, sinal, saidas, mod4, RETA, naReta, limiteEm } from './rede.js';
import { PASSOS, PASSOS_AUTO, AVISOS } from './aula.js';

const q = s => document.querySelector(s), raiz = document.body;
const op = Object.assign({ cambio: 'manual', sens: 1, som: true, vol: 0.8, voz: true, ao: !matchMedia('(pointer:coarse)').matches, carroHP: !matchMedia('(pointer:coarse)').matches, poly: matchMedia('(pointer:coarse)').matches ? 1 : 2, ruido: 1, qualidade: 'alta', treino: 'patio', mapa: true, transito: 40, perigos: 2, cam: 'dentro', alcance: matchMedia('(pointer:coarse)').matches ? 140 : 220, auto: true, hora: 'dia', testes: true, versao: 1 }, (() => { try { return JSON.parse(localStorage.getItem('pm-opcoes')) || {}; } catch { return {}; } })());
if (op.versao < 2) { op.versao = 2; op.transito = 40; } // quem já jogava passa a ver o trânsito intenso
if (!CAMERAS.includes(op.cam)) op.cam = 'dentro';
const salvar = () => { try { localStorage.setItem('pm-opcoes', JSON.stringify(op)); } catch {} };

const tela = q('#tela'), render = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
render.autoClear = false; const temSombras = prepararSombras(); render.shadowMap.type = THREE.PCFShadowMap; render.shadowMap.autoUpdate = false;
let haloMeu = null, haloPronto = false;
const cena = new THREE.Scene(), mundo = criarMundo(cena, op.poly), cab = criarCabine(op.poly), carroG = new THREE.Group(); carroG.add(criarLataria()); cena.add(carroG);
for (const e of cab.espelhos) carroG.add(e.cam);
const fora = criarFora((...a) => trans.afundar(...a), g => { haloMeu = g; if (haloPronto) amb.feixe.geometry = g; }), camF = criarCameraFora(mundo.bate); carroG.add(fora.g);
const cabeca = new THREE.Group(); carroG.add(cabeca);
const camM = new THREE.PerspectiveCamera(60, 1, 0.4, 1000), camC = new THREE.PerspectiveCamera(60, 1, 0.03, 6); cabeca.add(camM); cab.cena.add(camC);

const luzes = criarPlacas(cena, altura, mundo.solidos), trans = new Transito(cena, altura); trans.nivel = op.poly; forca.value = op.ruido;
const carro = new Carro(altura), som = new Som(); let ativo = false, passo = 0, seta = 0, viuVolta = false, fase = 0, tique = false, pausado = false;
const conta = { km: 0, morreu: 0, tempo: 0, batidas: 0, multas: {}, imp: {}, reacoes: [] };
const LARGADA = { x: -5.4, z: 214, ang: Math.PI }, PORTAO = { x: 26, z: 60, ang: Math.PI / 2 }, inicio = () => ({ patio: INICIO, reta: LARGADA })[op.treino] || PORTAO;
const automatico = () => op.cambio === 'automatico', aula = () => automatico() ? PASSOS_AUTO : PASSOS;
function montarCambio() { carro.auto = automatico(); raiz.dataset.cambio = op.cambio; q('#cambio').value = op.cambio; document.querySelectorAll('[name=cap]').forEach(e => { e.checked = e.value === op.cambio; }); }
montarCambio(); { const i = inicio(); carro.reset(i.x, i.z, i.ang); }

// Placa de aviso do instrutor
let tPlaca = 0; const ultimo = {};
function placa(titulo, texto, tipo = '', dur = 5, nota = '') { const p = q('#placa'); p.className = 'pl on ' + tipo; p.children[0].textContent = titulo; p.children[1].textContent = texto; p.children[2].textContent = nota; tPlaca = dur; }
function aviso(id, espera = 6) { if (conta.tempo - (ultimo[id] ?? -99) < espera) return; ultimo[id] = conta.tempo; placa(...AVISOS[id], 'alerta', 6); }
function multa(id) {
  if (conta.tempo - (ultimo[id] ?? -99) < 7) return; ultimo[id] = conta.tempo; conta.multas[id] = (conta.multas[id] || 0) + 1; missoes.evento('multa', id);
  const [t, x, g, a] = INFRACOES[id]; placa(t, x.replace('{lim}', fiscal.lim), 'infra', 7, `${g}, ${a} do CTB`); som.toc(300, 0.16, 0.25); ent.vibrar(220, 0.7, 0.3);
}
carro.aviso = e => {
  if (e === 'marcha') { som.alavanca(); return; }
  if (e === 'ligou') return;
  if (e.startsWith('morreu')) { missoes.evento('morreu'); conta.morreu++; som.morrer(); ent.vibrar(250, 0.9, 0.5); }
  if (e === 'semEmbreagem') { som.raspar(); ent.vibrar(180, 0.3, 0.8); }
  aviso(e, e.startsWith('morreu') ? 0 : 2);
};
const auto = () => op.cambio === 'assistida';
function acao(a) {
  if (a === 'pausa') return ativo && pausar(!pausado);
  if (a === 'maisPoly' || a === 'menosPoly') { trocarPoly(op.poly + (a === 'maisPoly' ? 1 : -1)); return ativo && !pausado && placa('Detalhe: ' + NIVEIS[op.poly], 'Teclas + e − do numpad', '', 2); }
  if (a === 'mudo') { op.som = !op.som; q('#som').checked = op.som; som.mudar(!op.som); salvar(); return ativo && !pausado && placa(op.som ? 'Som ligado' : 'Som desligado', 'Tecla M', '', 1.5); }
  if (a === 'mapa') return ativo && abrirMapaG(!mapaAberto);
  if (a === 'camera') { trocarCam(CAMERAS[(CAMERAS.indexOf(op.cam) + 1) % 3]); return ativo && !pausado && placa(NOMES_CAM[op.cam], '', '', 1.4); }
  if (!ativo || pausado) return;
  if (a === 'farol') { amb.farol = !amb.farol; return som.rele(amb.farol); }
  if (a === 'soltaH') return automatico() || carro.engatar(0, auto());
  if (automatico() && (/^(sobe|desce|sel-)/.test(a) || a[0] === 'g')) {
    const i = SELETOR.indexOf(carro.sel); // 1 a 5 no teclado valem como D
    carro.seletor(a === 'sobe' ? SELETOR[Math.min(3, i + 1)] : a === 'desce' ? SELETOR[Math.max(0, i - 1)] : a[0] === 's' ? a.slice(4) : { g0: 'N', 'g-1': 'R' }[a] || 'D');
  } else if (a === 'sobe') carro.engatar(Math.min(5, carro.marcha + 1), auto()); else if (a === 'desce') carro.engatar(Math.max(-1, carro.marcha - 1), auto());
  else if (a[0] === 'g') carro.engatar(+a.slice(1), auto());
  else if (a === 'freioMao') { carro.freioMao = !carro.freioMao; som.catraca(carro.freioMao); }
  else if (a === 'ligar') carro.ligar(auto()); else if (a === 'cinto') { carro.cinto = !carro.cinto; som.fivela(carro.cinto); }
  else if (a === 'setaE') { seta = seta === -1 ? 0 : -1; viuVolta = false; } else if (a === 'setaD') { seta = seta === 1 ? 0 : 1; viuVolta = false; } else if (a === 'pisca') seta = seta === 2 ? 0 : 2;
  else if (a === 'voltar') voltar();
}
const setups = new Setups(), ent = new Entrada(acao, setups); ent.ligarToque(q); ent.sens = op.sens; ent.aoTrocar = t => { const tq = raiz.dataset.tipo === 'toque' || t === 'toque'; raiz.dataset.tipo = t; if (tq) medir(); mostrarPasso(); }; raiz.dataset.tipo = ent.tipo;
const missoes = new Missoes((t, novo, n) => { placa('Teste concluído: ' + t.t, n === TESTES.length ? 'Você completou todos os testes de direção.' : `${n} de ${TESTES.length} feitos. Próximo: ${missoes.atual.t}.`, '', 6); som.sino(880, 0.14, 0.5); setTimeout(() => som.sino(1175, 0.14, 0.7), 160); listarTestes(); });
const fiscal = new Fiscal(trans, multa, e => {
    missoes.evento('cruz', e);
    if (e.ok) som.toc(1050, 0.05, 0.1); if (rota.on) { rota.n++; mostrarPasso(); if (rota.n >= rota.total) { rota.on = false; mostrarPasso(); setTimeout(() => { if (ativo && !pausado) pausar(true, true); }, 1200); } }
});
trans.solidos = mundo.solidos; trans.batida = (c, dv) => { const r = Math.hypot(c.x - carro.x, c.z - carro.z); if (r < 70) som.bater(dv / (1 + r / 12)); };
trans.buzina = c => { const r = Math.hypot(c.x - carro.x, c.z - carro.z); som.buzinada(Math.max(0.04, 0.16 - r * 0.005), ((c.x - carro.x) * Math.cos(carro.ang) - (c.z - carro.z) * Math.sin(carro.ang)) / (r || 1)); aviso('buzina', 40); };
trans.fechada = () => aviso('fechou', 6);
// Fim de um imprevisto: mostra o tempo de reação e por quanto você escapou
const vg = (x, n = 1) => x.toFixed(n).replace('.', ',');
trans.perigos.aoFim = r => {
  missoes.evento('imprevisto', r);
  const [nome, dica] = TIPOS[r.tipo], c = conta.imp[r.tipo] ||= { n: 0, bateu: 0 }; c.n++; if (r.bateu) c.bateu++; if (r.reag) conta.reacoes.push(r.reag);
  const t = r.reag === null ? '' : r.reag === 0 ? 'Você já estava freando' : `Reagiu em ${vg(r.reag, 2)} s`, nota = !r.reag ? '' : r.reag < 0.75 ? 'Reflexo excelente' : r.reag < 1.15 ? 'Bom tempo de reação' : r.reag < 1.7 ? 'Dá para ser mais rápido: deixe o pé perto do freio' : 'Demorou. Olhe mais longe, para prever antes';
  if (r.bateu) placa(nome + ': bateu', (t ? t + '. ' : 'Não deu tempo de reagir. ') + dica, 'alerta', 7); else placa(t || 'Passou perto', `${nome}. Você passou a ${vg(r.min)} m.${t ? '' : ' ' + dica}`, r.reag === null ? 'alerta' : '', 5, nota);
  if (!r.bateu && r.reag !== null) som.toc(1050, 0.05, 0.1);
};
trans.jogLivre = () => { if (carro.freioMao && !carro.ligado) return false; const f = [carro.x - Math.sin(carro.ang) * 3.15, carro.z - Math.cos(carro.ang) * 3.15], a = chegada(...f, carro.ang); if (!a || a.D > 22) return true; const r = a.n.regra[a.k]; return (r === 'luz' ? sinal(a.n, a.k % 2, trans.t)[0] === 'verde' : r === 'livre') && !trans.pedestreNa(a.n, mod4(a.k + 2)); };

// Aula de cruzamentos: o instrutor dita o caminho a cada quarteirão.
const rota = { on: false, n: 0, total: 10, id: '', txt: '', dica: '' };
function guiar() {
  if (!rota.on) return; const a = chegada(carro.x - Math.sin(carro.ang) * 3.15, carro.z - Math.cos(carro.ang) * 3.15, carro.ang); if (!a || a.D < 16) return;
  const id = a.n.id + '-' + a.k; if (id === rota.id) return; rota.id = id;
  const op4 = [0, 1, 3].filter(g => a.n.viz[mod4(a.k + g)]), g = op4[Math.floor(Math.random() * op4.length)], onde = { luz: 'No semáforo', pare: 'No PARE', pref: 'Na placa de preferência', livre: 'No próximo cruzamento' }[a.n.regra[a.k]];
  if (saidas(a.n) < 3) { rota.txt = g === 1 ? 'Siga a curva para a direita' : 'Siga a curva para a esquerda'; rota.dica = 'Reduza antes de entrar na curva'; }
  else { rota.txt = `${onde}, ${g === 0 ? 'siga em frente' : g === 1 ? 'vire à direita' : 'vire à esquerda'}`; rota.dica = g ? 'Retrovisor, seta e só depois o volante' : 'Olhe os dois lados antes de cruzar'; }
  rota.alvo = { n: a.n, k: a.k, s: mod4(a.k + g) }; som.falar(rota.txt); mostrarPasso();
}
function voltar() {
  const i = inicio(); carro.reset(i.x, i.z, i.ang); Object.assign(rota, { alvo: null, on: op.treino === 'cruz', n: 0, id: '', txt: 'Saia pelo portão e entre na rua', dica: 'Cinto, motor, e espere um espaço no trânsito' }); fiscal.zerar(); trans.perigos.zerar(); cab.consertar(); fora.consertar(); camF.soltar(); varf = vrol = tranco = 0;
  Object.assign(trans.jog, { x: i.x, z: i.z, ang: i.ang, v: 0 }); trans.ajustar(+op.transito); trans.v.forEach(c => trans.colocar(c, true)); mundo.erguerCones(); seta = 0; passo = 0; ent.toque.vol = ent.volante = ent.pan = 0; q('#placa').className = 'pl'; mostrarPasso();
}

// Reta de 80: indica a hora de cada marcha e cronometra o 0 a 80.
const TROCA = [0, 20, 35, 50, 70], reta = { txt: '', cron: null, melhor: 0, trocas: 0, m: 0 };
function treinarReta(dt) {
  const dentro = naReta(carro.x, carro.z) && carro.z > 150, v = carro.kmh, m = carro.marcha;
  if (dentro && Math.abs(v) < 0.6) Object.assign(reta, { cron: 0, trocas: 0, m }); else if (reta.cron !== null) {
    reta.cron += dt; if (m > reta.m) { reta.trocas++; reta.m = m; } if (!dentro || reta.cron > 60) reta.cron = null;
    else if (v >= 80) { const s = reta.cron, novo = !reta.melhor || s < reta.melhor, f = x => x.toFixed(1).replace('.', ','); placa(`0 a 80 em ${f(s)} s`, `${automatico() ? '' : `${reta.trocas} ${reta.trocas === 1 ? 'troca' : 'trocas'}. `}${novo ? 'Seu melhor tempo nesta sessão.' : `Seu melhor é ${f(reta.melhor)} s.`}`, '', 5); if (novo) reta.melhor = s; reta.cron = null; }
  }
  if (op.treino !== 'reta') return; let a, b; const indo = Math.cos(carro.ang) < 0, resta = indo ? RETA.z1 - carro.z : carro.z - 150;
  if (!dentro) { a = 'A reta fica ao sul do bairro'; b = 'Na pausa, use Recomeçar para voltar à largada'; }
  else if (Math.hypot(carro.x, carro.z - RETA.volta.z) < 26) { a = 'Retorno: contorne pela direita'; b = automatico() ? 'Devagar, até uns 20 km/h' : 'Em 2ª marcha, até uns 20 km/h'; }
  else if (resta < 60 + Math.max(0, v) * 1.7) { a = indo ? 'Fim da reta: freie agora' : 'Bairro à frente: freie agora'; b = automatico() ? 'O câmbio reduz sozinho' : 'Tire o pé, freie e reduza uma marcha por vez'; }
  else if (!carro.ligado || (m < 1 && v < 3)) { a = automatico() ? 'Ligue o motor e passe para D' : 'Ligue o motor e engate a 1ª'; b = 'Reta livre, com limite de 80 km/h'; }
  else if (automatico()) { a = v > 76 ? 'Mantenha 80 km/h' : 'Acelere e sinta as trocas'; b = 'Pisar fundo segura mais a marcha'; }
  else if (m >= 5) { a = v < 50 ? 'Marcha alta demais: reduza' : 'Mantenha até 80 km/h'; b = v < 50 ? 'Em 5ª, abaixo de 50 km/h, o motor sofre' : 'A 5ª é para manter velocidade, com giro baixo'; }
  else if (v > TROCA[m] - 3) { a = `Passe a ${m + 1}ª`; b = 'Tire o pé, embreagem no fundo, troque, solte e acelere'; }
  else { a = `Acelere em ${m}ª até ${TROCA[m]} km/h`; b = `Depois, passe a ${m + 1}ª`; }
  if (a !== reta.txt) { reta.txt = a; reta.dica = b; mostrarPasso(); if (/^Passe|freie/.test(a)) som.falar(a); } else reta.dica = b;
  q('#aulaB').style.width = Math.min(100, Math.max(0, v / 80 * 100)) + '%';
}
function mostrarPasso() {
  if (op.treino === 'reta') { q('#aula').hidden = false; q('#aulaN').textContent = 'Reta de 80 km/h, trocas de marcha'; q('#aulaT').textContent = reta.txt; q('#aulaC').textContent = reta.dica || ''; return; }
  const a = q('#aula'); if (op.treino !== 'patio') { a.hidden = !rota.on; q('#aulaN').textContent = `Cruzamentos, ${Math.min(rota.n + 1, rota.total)} de ${rota.total}`; q('#aulaT').textContent = rota.txt; q('#aulaC').textContent = rota.dica; q('#aulaB').style.width = rota.n / rota.total * 100 + '%'; return; }
  const p = aula()[passo]; a.hidden = !p; if (!p) return;
  q('#aulaN').textContent = `Primeira saída, passo ${passo + 1} de ${aula().length}`; q('#aulaT').textContent = p.t; q('#aulaC').textContent = ent.tipo === 'toque' ? p.c.toque : explicar(p.c[ent.tipo], ent.tipo, setups, ent.controle()); q('#aulaB').style.width = passo / aula().length * 100 + '%';
}
function checarAula() {
  if (op.treino === 'reta') return; if (op.treino !== 'patio') return guiar();
  const p = aula()[passo]; if (!p) return;
  if (auto() && passo === 1) { passo++; return mostrarPasso(); }
  if (p.ok(carro)) { passo++; som.toc(900, 0.08, 0.12); mostrarPasso(); if (passo === aula().length) placa('Primeira saída concluída', automatico() ? 'Próximo passo: nas Configurações, escolha a aula Cruzamentos. Ou treine a ré entre os cones do pátio.' : 'Próximo passo: nas Configurações, escolha a aula Cruzamentos. Ou treine nos cones e na ladeira, ao norte.', '', 9); }
}

// Instrutor: observa a direção a cada quadro
let tContra = 0, tAlto = 0, tBaixo = 0, tMao = 0, tCinto = 0, tDois = 0, antes = 'patio';
function instrutor(dt) {
  const fx = -Math.sin(carro.ang), fz = -Math.cos(carro.ang), cx = carro.x + fx * 1.2, cz = carro.z + fz * 1.2, v = Math.abs(carro.v), p = piso(cx, cz);
  if (p === 'calcada' && antes !== 'calcada') { som.batida(0.9, 0.16, 300); ent.vibrar(200, 0.6, 0.4); if (v > 0.5) multa('calcada'); } antes = p;
  fiscal.passo(dt, carro, seta === 2 ? 0 : seta, trans.t, p === 'rua');
  const conta1 = (t, c) => c ? t + dt : 0;
  let contra = false;
  if (p === 'rua' && carro.v > 1.5) {
    const lx = LX.find(l => Math.abs(cx - l) < MEIA), lz = LZ.find(l => Math.abs(cz - l) < MEIA);
    if (lx !== undefined && lz === undefined && Math.abs(fz) > 0.85) contra = (cx - lx) * -Math.sign(fz) < -0.7;
    if (lz !== undefined && lx === undefined && Math.abs(fx) > 0.85) contra = (cz - lz) * Math.sign(fx) < -0.7;
  }
  if (p === 'rua' && cz > 150 && carro.v > 1.5) { const V = RETA.volta, dx = cx, dz = cz - V.z; contra = cz < RETA.z1 - 8 ? Math.abs(fz) > 0.85 && cx * -Math.sign(fz) < -0.7 : Math.hypot(dx, dz) < V.r && Math.hypot(dx, dz) > V.ilha && (dx * fz - dz * fx) > 0.75 * Math.hypot(dx, dz); }
  if ((tContra = conta1(tContra, contra)) > 1.2) multa('contramao'), tContra = -8;
  if ((tAlto = conta1(tAlto, carro.rpm > 4300 && carro.marcha > 0 && carro.marcha < 5 && !carro.auto && carro.acoplado > 0.9)) > 2.5) aviso('giroAlto', 12);
  if ((tBaixo = conta1(tBaixo, !carro.auto && carro.ligado && carro.rpm < 1150 && carro.marcha > 1 && carro.acoplado > 0.9 && carro.acel > 0.3)) > 1.2) aviso('giroBaixo', 12);
  if ((tMao = conta1(tMao, carro.freioMao && v > 1.5)) > 0.8) aviso('freioMaoAndando', 8);
  if ((tDois = conta1(tDois, carro.auto && carro.ligado && carro.acel > 0.2 && carro.freio > 0.25)) > 0.8) aviso('doisPedais', 12);
  if ((tCinto = conta1(tCinto, !carro.cinto && v > 2)) > 1) multa('semCinto'), tCinto = -20;
}
// Colisões do seu carro com muros, veículos, cones e pedestres. Todas trocam impulso de verdade.
let tBat = -9;
let clarao = null;
function impacto(dv, q, id) {
  if (dv > 2) fora.amassar(q, carro, dv); if (efeito('particulas') && dv > 1.2) { const y = chao(q.px, q.pz) + 0.55, n = Math.min(26, 4 + dv * 2.5); part.jato('faisca', n, q.px, y, q.pz, 0.7); clarao = { x: q.px, y, z: q.pz }; if (dv > 5) part.jato('vidro', 16, q.px, y + 0.35, q.pz, 0.6); part.jato('poeira', 3, q.px, y - 0.4, q.pz, 0.25); }
  const s = Math.sin(carro.ang), c = Math.cos(carro.ang); carro.solto = Math.max(carro.solto, Math.min(1.2, dv * 0.12));
  // a cabine balança no sentido da pancada
  varf += Math.min(1.6, dv * 0.16) * (q.nx * s + q.nz * c); vrol += Math.min(1.6, dv * 0.16) * (q.nx * c - q.nz * s); if (dv < 0.9) return; tranco = Math.max(tranco, Math.min(0.09, dv * 0.011));
  if (conta.tempo - tBat > 0.4) { som.bater(dv); ent.vibrar(180 + dv * 25, Math.min(1, dv / 7), Math.min(1, dv / 9)); } if (conta.tempo - tBat > 1.5) { conta.batidas++; missoes.evento('batida'); if (id) { fiscal.erro = true; aviso(id, 2); } } tBat = conta.tempo;
  const frente = (q.px - carro.x) * -s + (q.pz - carro.z) * -c > 2.4; if (dv > 3) cab.amassar?.(dv, frente); if (dv > 6.5 && carro.ligado) carro.ligado = false;
}
function colidir() {
  let b = carro.corpo(), mudou = false; const perto = (x, z, r) => Math.abs(x - b.x) < r && Math.abs(z - b.z) < r;
  for (const s of mundo.solidos) if (perto((s[0] + s[1]) / 2, (s[2] + s[3]) / 2, 2.4 + Math.max(s[1] - s[0], s[3] - s[2]) / 2)) { const w = parede(s), q = toca(b, w); if (q) { const dv = resolver(b, w, q); mudou = true; if (dv > 0.2) impacto(dv, q, 'batida'); } }
  for (const c of trans.v) if (perto(c.x, c.z, 5)) { const q = trans.bater(null, c, b, trans.corpo(c)); if (q) { mudou = true; if (q.dv > 0.2) impacto(q.dv, q, trans.perigos.tocou(c) || tBat > conta.tempo - 2 ? null : 'batidaCarro'); } }
  if (mudou) carro.aplicar(b);
  for (const c of mundo.cones) if (perto(c.m.position.x, c.m.position.z, 3.2) && trans.encosta(b, c.m.position, 0.16)) {
    const v = ponto(b, c.m.position.x, c.m.position.z), n = Math.hypot(...v); if (n < 0.3) continue; if (!c.caido) { som.batida(0.3, 0.1, 1200); aviso('cone', 2); missoes.evento('cone'); c.gira = 0; } if (c.m.position.y < 0.4 && !(conta.tempo - c.t < 0.7)) Object.assign(c, { t: conta.tempo, caido: true, calmo: false, vx: v[0] * 0.8 + (c.m.position.x - b.x) * n * 0.12 + (Math.random() - 0.5) * n * 0.3, vz: v[1] * 0.8 + (c.m.position.z - b.z) * n * 0.12 + (Math.random() - 0.5) * n * 0.3, vy: Math.min(3.5, 0.5 + n * 0.25), ex: -v[0], ez: -v[1] });
  }
  for (const p of trans.p) if (perto(p.x, p.z, 3) && p.st !== 'caido' && p.st !== 'levanta' && trans.encosta(b, p)) {
    const v = ponto(b, p.x, p.z), n = Math.hypot(...v); if (n < 0.9) { const dx = p.x - b.x, dz = p.z - b.z, r = Math.hypot(dx, dz) || 1; p.x += dx / r * 0.03; p.z += dz / r * 0.03; continue; }
    p.visto = trans.t; trans.derrubar(p, v[0], v[1]); carro.v *= 0.93; tranco = Math.max(tranco, 0.03); som.batida(0.45, 0.2, 260); ent.vibrar(260, 0.8, 0.4); if (!trans.perigos.tocou(p)) fiscal.marcar('atropelou');
  }
}

let tranco = 0, arfL = 0, arf = 0, rol = 0, yCarro = 0, tInst = 0, varf = 0, vrol = 0, vy = 0;
function simular(dt) {
  conta.tempo += dt; ent.ler(dt, carro.v);
  carro.volante = ent.volante; carro.acel = ent.acel; carro.freio = ent.freio;
  if (automatico()) carro.embreagem = 0;
  else if (auto()) { // embreagem automática: patina na saída e abre antes de o motor morrer
    const alvo = carro.marcha === 0 ? 0 : conta.tempo - trocou < 0.35 ? 1 : carro.v * Math.sign(carro.marcha) > 3 ? 0 : carro.acel > 0.04 ? CONTATO - Math.min(1, Math.max(0, (carro.rpm - 950) / 1300)) * (CONTATO - ACOPLADO + 0.1) : 1;
    carro.embreagem += (alvo - carro.embreagem) * Math.min(1, dt * 12);
  } else carro.embreagem = ent.embreagem;
  if (carro.marcha !== marchaAnt) { marchaAnt = carro.marcha; trocou = conta.tempo; if (auto()) carro.embreagem = 1; }
  const fora = piso(carro.x - Math.sin(carro.ang) * 1.2, carro.z - Math.cos(carro.ang) * 1.2) === 'calcada'; carro.mu = (fora ? 0.62 : 0.92) * (1 - 0.3 * amb.molhado); if (fora) carro.v -= Math.sign(carro.v) * Math.min(Math.abs(carro.v), dt * Math.min(0.7, Math.abs(carro.v) * 0.12)); // grama segura menos e freia
  carro.passo(dt); mundo.moverCones(dt);
  { const fx = -Math.sin(carro.ang), fz = -Math.cos(carro.ang); trans.passo(dt, { x: carro.x + fx * 1.2, z: carro.z + fz * 1.2, ang: carro.ang, v: carro.v, a: carro.a, vx: fx * carro.v - fz * carro.vy, vz: fz * carro.v + fx * carro.vy, freio: carro.freio, volante: carro.volante, fora: antes !== 'rua' }); } colidir();
  conta.km += Math.abs(carro.v) * dt / 1000; instrutor(dt); checarAula(); treinarReta(dt); amb.passo(dt, carro.x, carro.z, carro.ang, raioV()); amb.objetos(dt, carro, trans.v, semaforoPerto(), clarao, chao); clarao = null; testar(dt); if (op.fx.particulas) part.emitir(carro, dt, { chuva: amb.chuva, molhado: amb.molhado, noPatio: antes === 'patio', alt: chao(carro.x, carro.z), ativo, dia: amb.dia, dentro: op.cam === 'dentro' });
  // seta desliga sozinha depois da curva
  if (Math.abs(seta) === 1) { if (carro.volante * seta > 0.22) viuVolta = true; else if (viuVolta && carro.volante * seta < 0.06) seta = 0; }
  const f0 = fase; fase = seta ? (fase + dt * 1.45) % 1 : 0; const lig = seta && fase < 0.5; if (!!lig !== tique) { tique = !!lig; if (seta || f0) som.rele(lig); }
  // leve vibração no ponto de contato: ajuda a achá-lo no controle
  if (carro.marcha && carro.ligado && carro.acoplado > 0.03 && carro.acoplado < 0.7 && Math.abs(carro.v) < 3 && conta.tempo - tVib > 0.12) { tVib = conta.tempo; ent.vibrar(130, 0, 0.35); }
}
let trocou = -9, marchaAnt = 0, tVib = 0;

const chao = (x, z) => altura(x, z) + (piso(x, z) === 'calcada' ? 0.15 : 0);
function posicionar(dt) {
  cab.atualizar(carro, dt); // volante, alavanca e freio de mão acompanham os comandos
  const fx = -Math.sin(carro.ang), fz = -Math.cos(carro.ang), cx = carro.x + fx * 1.2, cz = carro.z + fz * 1.2;
  // Suspensão: molas na altura, na frente/ré e nas laterais
  const mola = (x, v, alvo, k, c) => { for (let i = 0, h = dt / 3; i < 3; i++) { v += ((alvo - x) * k - v * c) * h; x += v * h; } return [x, v]; }, lim = (v, m) => Math.max(-m, Math.min(m, v)), alvoY = chao(cx, cz);
  if (Math.abs(alvoY - yCarro) > 1.5) { yCarro = alvoY; vy = 0; } [yCarro, vy] = mola(yCarro, vy, alvoY, 210, 17); const ladeira = Math.atan(carro.rampa);
  if (Math.abs(ladeira - arfL) > 0.3) arfL = ladeira; arfL += (ladeira - arfL) * Math.min(1, dt * 9); [arf, varf] = mola(arf, varf, lim(carro.a * 0.0062, 0.058), 85, 9.5); [rol, vrol] = mola(rol, vrol, lim(carro.lat * 0.0072, 0.055), 75, 9.5);
  const treme = carro.ligado && carro.rpm < 720 ? Math.sin(conta.tempo * 60) * (720 - carro.rpm) * 0.00003 : 0; tranco *= 1 - Math.min(1, dt * 7);
  carroG.position.set(cx, yCarro + treme + (Math.random() - 0.5) * tranco, cz); carroG.rotation.set(arfL + arf, carro.ang, rol, 'YXZ');
  const ox = ent.olharX, gira = OLHO[0] + (Math.abs(ox) > 1.6 ? 0.16 : 0);
  cabeca.position.set(gira, OLHO[1] + treme * 2, OLHO[2] - carro.a * 0.004); cabeca.rotation.set(incl + ent.olharY, desvio + ox, 0, 'YXZ');
  if (!dentroDoCarro()) { camF.quadro(ativo ? op.cam : capa, cx, yCarro, cz, carro, ox, dt); fora.quadro(carro, seta && fase < 0.5 ? seta : 0, dt, amb.farol); }
  camC.position.copy(cabeca.position); camC.rotation.copy(cabeca.rotation);
}

const capa = { lado: 0.62 }, dentroDoCarro = () => ativo && op.cam === 'dentro';
let L = 0, A = 0, incl = -0.09, desvio = -0.07;
let cinema = null, oclusao = null; // criada só quando ligada
function medir() {
  const r = tela.parentElement.getBoundingClientRect(); L = Math.max(1, r.width); A = Math.max(1, r.height); const asp = L / A;
  render.setPixelRatio(Math.min(devicePixelRatio || 1, op.qualidade === 'alta' ? 1.5 : 1) * [1, 0.85, 0.7, 0.6][economia]); render.setSize(L, A, false);
  const h = Math.min(96, 58 + asp * 22) * Math.PI / 180, v = Math.min(82, Math.max(50, 2 * Math.atan(Math.tan(h / 2) / asp) * 180 / Math.PI));
  oclusao?.medir(L * render.getPixelRatio(), A * render.getPixelRatio()); cinema?.medir(L * render.getPixelRatio(), A * render.getPixelRatio());
  desvio = asp > 1.4 ? -0.1 : 0.0; for (const c of [camM, camC]) { c.aspect = asp; c.fov = v; c.updateProjectionMatrix(); } camF.cam.aspect = asp; camF.cam.fov = asp < 1 ? 72 : 55; camF.cam.updateProjectionMatrix();
}
addEventListener('resize', medir); new ResizeObserver(medir).observe(tela.parentElement);

// Só o que está dentro do alcance é desenhado. `economia` sobe quando o jogo fica lento e volta quando sobra folga.
let economia = 0; const raioV = () => Math.round(op.alcance * [1, 1, 0.8, 0.65][economia]);
function alcancar() { const R = raioV(); mundo.alcance(R); trans.alcance = R; for (const c of [camM, camF.cam, ...cab.espelhos.map(e => e.cam)]) { c.far = R + 60; c.updateProjectionMatrix(); } q('#alcance').value = op.alcance; q('#alcanceT').textContent = `${op.alcance} m em volta do carro`; }
let somaT = 0, nT = 0, folga = 0, travada = 0;
function ajustarRitmo(dt) {
  somaT += dt; if (++nT < 90 && somaT < 1.6) return; const m = somaT / nT; somaT = nT = 0; if (!op.auto) return;
  if (m > 0.0235 && economia < 3) { economia++; folga = 0; travada++; medir(); alcancar(); } else if (m < 0.0175 && economia && travada < 5) { if (++folga > 9) { economia--; folga = 0; medir(); alcancar(); } } else folga = 0;
}
function trocarCam(m) { op.cam = m; raiz.dataset.cam = m; q('#cam').value = m; camF.soltar(); salvar(); }
// ---- efeitos de cinema ----
const FX = ['pbr', 'sombras', 'reflexo', 'volume', 'particulas', 'foco', 'borrao', 'brilho', 'cor'], CONJUNTOS = [[], ['pbr', 'sombras', 'particulas', 'brilho', 'cor'], FX], CORTES = [[], [], ['foco', 'volume'], ['foco', 'volume', 'reflexo', 'borrao']];
if (!op.fx) op.fx = Object.fromEntries(FX.map(k => [k, !matchMedia('(pointer:coarse)').matches])); if (!['seco', 'molhado', 'chuva'].includes(op.clima)) op.clima = 'seco';
const efeito = k => !!op.fx[k] && !CORTES[economia].includes(k), emCinema = () => ['reflexo', 'volume', 'foco', 'borrao', 'brilho', 'cor'].some(k => op.fx[k]), part = new Particulas(cena), D3 = THREE.Vector3, eR = new D3(), eU = new D3(), eC = new D3(), velC = new D3(), posC = new D3(), farO = new D3(), farD = new D3(), gan = new D3(), som3 = new D3(), corP = new THREE.Color();
let tDes = 0, hEnv = -9, nEnv = 0, cEnv = -1, envAtual = null;
mundo.sol.shadow.mapSize.set(2048, 2048); mundo.sol.shadow.bias = -0.0005; mundo.sol.shadow.normalBias = 0.05; mundo.sol.shadow.radius = 1; Object.assign(mundo.sol.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); mundo.sol.shadow.camera.updateProjectionMatrix(); cena.add(mundo.sol.target);
const marcarSombras = () => cena.traverse(o => { if (o.isMesh && !o.userData.sb) { o.userData.sb = 1; const t = o.material.type; if (t === 'MeshLambertMaterial' || t === 'MeshStandardMaterial') o.castShadow = o.receiveShadow = true; } });
function aplicarFX() {
  const c = emCinema(); if (c && !cinema) cinema = criarCinema(render); mundo.ceu.material.uniforms.uHd.value = +c; const s = temSombras && op.fx.sombras; if (s) marcarSombras(); render.shadowMap.enabled = s; mundo.sol.castShadow = s; amb.comSombra = s; amb.spot.castShadow = s; mundo.material(op.fx.pbr); amb.envVivo = true; hEnv = -9; ligarSombras(op.ao || s, s ? 0.55 : 1); part.m.visible = op.fx.particulas; medir(); amb.aplicar();
  document.querySelectorAll('[data-fx]').forEach(e => { e.checked = op.fx[e.dataset.fx]; }); const i = CONJUNTOS.findIndex(l => FX.every(k => op.fx[k] === l.includes(k))); q('#fxP').value = i < 0 ? 'x' : i;
}
function trocarClima(c, ja) { op.clima = c; amb.mudarClima(c, ja); q('#clima').value = c; document.querySelectorAll('[name=cli]').forEach(e => { e.checked = e.value === c; }); salvar(); }
// Reflexos do ambiente: refeitos quando a hora ou o tempo mudam
function renovarAmbiente() {
  if (++nEnv % 40 && hEnv > -9) return; if (Math.abs(amb.h - hEnv) < 0.3 && Math.abs(amb.nuvem - cEnv) < 0.2) return; hEnv = amb.h; cEnv = amb.nuvem; const v = envAtual, e = envAtual = reflexo(render, mundo.ceu, 0.06 + 0.94 * amb.dia); cab.reflexo(e); reflexoCarros(e); fora.reflexo(e); if (op.fx.pbr) { const m = mundo.material(true); m.envMap = e; m.needsUpdate = true; amb.matMundo = m; amb.aplicar(); } v?.alvo?.dispose();
}
function luzDoSol() { // a área com sombra acompanha o carro em passos de um texel, para a borda não tremer
  const s = mundo.sol, d = amb.dir, t = 96 / 2048; eC.set(carro.x - Math.sin(carro.ang) * 20, chao(carro.x, carro.z), carro.z - Math.cos(carro.ang) * 20); eR.set(d.z, 0, -d.x).normalize(); eU.crossVectors(d, eR); for (const e of [eR, eU]) { const k = eC.dot(e); eC.addScaledVector(e, Math.round(k / t) * t - k); } s.target.position.copy(eC); s.position.copy(eC).addScaledVector(d, 120); s.target.updateMatrixWorld(); s.updateMatrixWorld();
}
// Semáforo à frente, com a cor que vale para você
function semaforoPerto() { const a = chegada(carro.x - Math.sin(carro.ang) * 1.2, carro.z - Math.cos(carro.ang) * 1.2, carro.ang); if (!a?.n.luz || a.D > 55) return null; const d = DIR[a.k], e = dirDe(d); return { x: a.n.x + d[0] * 7 + e[0] * 3, z: a.n.z + d[1] * 7 + e[1] * 3, cor: { verde: 0x2fff86, amarelo: 0xffb21a, vermelho: 0xff3322 }[sinal(a.n, a.k % 2, trans.t)[0]] }; }
let nq = 0;
function desenhar() {
  const cam = dentroDoCarro() ? camM : camF.cam, dtF = Math.min(0.1, Math.max(0, conta.tempo - tDes)); tDes = conta.tempo; renovarAmbiente(); luzDoSol(); if (op.fx.sombras && nq % 45 === 0) marcarSombras();
  agua.uM.value = amb.molhado; agua.uCh.value = amb.chuva; agua.uPl.value = 0; cab.limpar(conta.tempo, op.fx.particulas ? amb.chuva : 0); cam.updateWorldMatrix(true, false); posC.setFromMatrixPosition(cam.matrixWorld);
  if (op.fx.particulas) part.passo(dtF, posC, corP.set(1, 1, 1).lerp(mundo.hemi.color, 0.5).multiplyScalar(0.12 + 0.88 * amb.dia), A * render.getPixelRatio() * 1.1, conta.tempo, amb.chuva, velC.set(-Math.sin(carro.ang) * carro.v, 0, -Math.cos(carro.ang) * carro.v), chao);
  nq++; mundo.quadro(carro.x, carro.z, conta.tempo); luzes(trans.t, carro.x, carro.z, raioV()); trans.desenhar(trans.t); cena.updateMatrixWorld(); const dentro = dentroDoCarro();
  const passoE = op.qualidade === 'alta' ? 2 : 3;
  if (dentro && nq % passoE === 0) { const e = cab.espelhos[(nq / passoE) % 3]; render.setRenderTarget(e.rt); render.clear(); render.render(cena, e.cam); render.setRenderTarget(null); }
  if (op.fx.sombras) render.shadowMap.needsUpdate = true; // uma vez por quadro; o espelho usa o mapa do quadro anterior
  if (cinema && emCinema()) {
    const n = amb.n, g = amb.poente, d = amb.dia, S = mundo.sol; agua.uPl.value = 0; carroG.updateWorldMatrix(true, true); amb.spot.getWorldPosition(farO); amb.spot.target.getWorldPosition(farD).sub(farO).normalize(); farD.y -= 0.03;
    gan.set(1.03 + 0.05 * g - 0.03 * n, 1 - 0.02 * g, 0.97 - 0.06 * g + 0.04 * n); som3.set(0.97 - 0.17 * n, 0.99 - 0.13 * n, 1.05 - 0.02 * n);
    return cinema.desenhar(cena, cam, dentro ? cab.cena : null, camC, { ao: op.ao, reflexo: efeito('reflexo'), volume: efeito('volume'), foco: efeito('foco'), borrao: efeito('borrao'), brilho: op.fx.brilho, cor: op.fx.cor, particulas: op.fx.particulas }, { t: conta.tempo, dt: dtF, molhado: amb.molhado, chuva: amb.chuva, plano: Math.abs(carro.rampa) < 0.015 ? chao(carro.x, carro.z) : null, sol: amb.n > 0.8 ? amb.dir : mundo.ceu.material.uniforms.sol.value, corSol: S.color.clone().multiplyScalar(S.intensity * (amb.n > 0.8 ? 0.16 : 0.5)), luzSol: S, sombras: op.fx.sombras, densidade: 0.0022 + 0.0035 * g + 0.0055 * n + 0.006 * amb.chuva + 0.002 * amb.molhado, chao: chao(carro.x, carro.z), postes: amb.pts, farol: amb.farol ? 0.2 + 0.8 * n : 0, farolO: farO, farolD: farD, horizonte: cena.fog.color, cima: ativo && op.cam === 'cima', limiar: 1.02 - 0.3 * n, brilho: 0.3 + 0.2 * n, ganho: gan, tomSombra: som3, saturacao: 1.12 - 0.08 * n - 0.12 * amb.nuvem, contraste: 0.2 - 0.06 * n });
  }
  if (op.ao && oclusao) return oclusao.desenhar(cena, dentro ? camM : camF.cam, dentro ? cab.cena : null, camC);
  render.clear(); render.render(cena, dentro ? camM : camF.cam); if (!dentro) return; render.clearDepth(); render.render(cab.cena, camC);
}
// ---- hora do dia, testes e mapa completo ----
const amb = new Ambiente(cena, mundo, carroG, cab, matchMedia('(pointer:coarse)').matches ? 2 : 4); amb.luz = op.luz ??= 0.25; haloPronto = true; if (haloMeu) amb.feixe.geometry = haloMeu; amb.mats = [...cab.mats, ...matsCarros, fora.mat]; amb.placas = criarPlacas.brilho;
function trocarHora(h) { op.hora = h; amb.mudar(h); q('#horario').value = h; document.querySelectorAll('[name=hor]').forEach(e => { e.checked = e.value === h; }); salvar(); painel(); }
let tFarol = 0; const destino = { p: null, c: null, t: 0 };
function testar(dt) {
  const naRua = antes === 'rua'; if (op.testes) missoes.passo(carro, dt, { auto: automatico(), limite: fiscal.lim, naRua, trans, molhado: amb.molhado > 0.3, farol: amb.farol, noite: amb.n });
  if ((tFarol = amb.n > 0.7 && !amb.farol && naRua && Math.abs(carro.v) > 3 ? tFarol + dt : 0) > 5) { multa('farol'); tFarol = -30; }
  if (destino.p && (destino.t -= dt) < 0) { destino.t = 0.5; destino.c = rotaAte(carro, destino.p); const f = destino.c.at(-1); if (Math.hypot(f[0] - carro.x, f[1] - carro.z) < 14) { destino.p = destino.c = null; placa('Você chegou', 'Destino marcado no mapa', '', 4); som.toc(1050, 0.08, 0.12); } }
}
function mostrarTeste() {
  const m = q('#mis'); m.hidden = !op.testes; if (!op.testes) return; const t = missoes.atual, e = missoes.e; const v = e.erro ? e.erro + '. Tente de novo' : e.v || ''; for (const [id, s] of [['#misN', `Teste ${missoes.i + 1} de ${TESTES.length}${missoes.feitos[t.id] ? ', já feito' : ''}`], ['#misT', t.t], ['#misD', (automatico() && t.auto) || t.d], ['#misV', v]]) { const n = q(id); if (n.textContent !== s) n.textContent = s; }
  q('#misV').className = e.erro ? 'mal' : ''; q('#misB').style.width = Math.max(0, Math.min(1, e.p || 0)) * 100 + '%';
}
function listarTestes() {
  q('#tesT').textContent = q('#tesM').textContent = `Testes de direção: ${missoes.total} de ${TESTES.length}`;
  for (const [id, longo] of [['#tes', false], ['#tesL', true]]) q(id).replaceChildren(...TESTES.map((t, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), d = automatico() && t.auto || t.d; b.type = 'button'; b.textContent = t.t; b.title = d; b.className = missoes.feitos[t.id] ? 'ok' : ''; b.setAttribute('aria-pressed', i === missoes.i); b.setAttribute('aria-label', `${t.t}. ${d}${missoes.feitos[t.id] ? '. Feito' : ''}`);
    if (longo) { const s = document.createElement('small'); s.textContent = d; b.append(s); } b.onclick = () => { missoes.escolher(i); listarTestes(); mostrarTeste(); q(id).children[i].firstChild.focus({ preventScroll: true }); }; li.append(b); return li;
  }));
}
let mapaAberto = false; const mapaG = criarMapaCheio(q('#mapaG canvas'), p => { destino.p = p; destino.c = rotaAte(carro, p); destino.t = 0; dadosMapa(); });
const extras = () => ({ rota: rota.on && rota.alvo, alvo: op.testes && missoes.atual.alvo, destino: destino.p && destino.c?.at(-1), caminho: destino.c });
function dadosMapa() { q('#mgL').hidden = !destino.p; const c = destino.c; q('#mgD').textContent = c ? `Rota de ${Math.round(c.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - c[i][0], p[1] - c[i][1]), 0) / 10) * 10} m` : 'Toque numa rua para traçar a rota'; mapaG.dados({ k: carro, veic: trans.v, t: trans.t, x: extras() }); }
function abrirMapaG(l) { if (l && pausado) return; mapaAberto = l; q('#mapaG').hidden = !l; if (l) { btnMenu = true; dadosMapa(); mapaG.enquadrar(); } else document.activeElement?.blur(); }
q('#mgX').onclick = () => abrirMapaG(false); q('#mgM').onclick = () => mapaG.zoom(1.4); q('#mgN').onclick = () => mapaG.zoom(0.7); q('#mgC').onclick = () => mapaG.centrar(); q('#mgL').onclick = () => { destino.p = destino.c = null; dadosMapa(); }; q('#mini').onclick = () => abrirMapaG(true); q('#misP').onclick = () => { missoes.escolher(missoes.i + 1); mostrarTeste(); };
q('#ticks').innerHTML = Array.from({ length: 8 }, (_, i) => { const a = (0.75 + 1.5 * i / 7) * Math.PI, c = Math.cos(a), s = Math.sin(a); return `<line x1="${100 + c * 82}" y1="${100 + s * 82}" x2="${100 + c * 76}" y2="${100 + s * 76}"/><text x="${100 + c * 66}" y="${100 + s * 66}">${i}</text>`; }).join('');
const minimapa = criarMinimapa(q('#mini canvas')), telaMapa = criarMinimapa(cab.telaC, true); let nTela = 0;
const els = { mar: q('#mar'), kmh: q('#kmh'), rpm: q('#rpm'), hE: q('#hE'), hF: q('#hF'), hA: q('#hA'), roda: q('#roda'), se: q('#se'), sd: q('#sd'), iC: q('#iC'), iF: q('#iF'), iM: q('#iM'), iL: q('#iL') };
function painel() {
  const pisca = seta && fase < 0.5 ? seta : 0;
  cab.desenhar.hora = amb.relogio; cab.desenhar(carro, pisca === 2 ? 1 : pisca, amb.farol); cab.seta(pisca); trans.noite = amb.n > 0.35; mostrarTeste(); q('#hora').textContent = op.hora === 'dia' ? '' : amb.relogio; const X = extras(); if (op.cam === 'dentro' && nTela++ % 4 === 0) { telaMapa(carro, trans.v, trans.t, X, 0.2); cab.telaPronta(); }
  if (op.mapa) { minimapa(carro, trans.v, trans.t, X, 0.05); const l = limiteEm(carro.x, carro.z), e = q('#limite'); if (e.textContent !== String(l)) e.textContent = l; e.classList.toggle('mal', Math.abs(carro.kmh) > l * 1.08); }
  els.mar.textContent = carro.rotulo; els.kmh.textContent = Math.round(Math.abs(carro.kmh)); els.rpm.setAttribute('stroke-dasharray', `${Math.min(100, carro.rpm / 70).toFixed(1)} 200`); els.rpm.setAttribute('class', carro.rpm > 5800 || (carro.ligado && carro.rpm < 700) ? 'mal' : '');
  els.iC.className = 'ind ' + (carro.cinto ? 'ok' : 'mal'); els.iF.className = 'ind ' + (carro.freioMao ? 'mal' : ''); els.iM.className = 'ind ' + (carro.ligado ? 'ok' : 'av'); els.iL.className = 'ind ' + (amb.farol ? 'ok' : amb.n > 0.6 ? 'mal' : '');
  for (const [e, v] of [[els.hE, carro.embreagem], [els.hF, carro.freio], [els.hA, carro.acel]]) e.setAttribute('stroke-dasharray', `${(v * 100).toFixed(1)} 200`);
  els.roda.style.transform = `rotate(${carro.volante * 206}deg)`; els.se.classList.toggle('on', pisca === -1 || pisca === 2); els.sd.classList.toggle('on', pisca === 1 || pisca === 2);
  document.querySelectorAll('[data-a]').forEach(b => { const a = b.dataset.a; b.setAttribute('aria-pressed', a[0] === 'g' ? +a.slice(1) === carro.marcha : a.startsWith('sel-') ? a.slice(4) === carro.sel : a === 'freioMao' ? carro.freioMao : a === 'cinto' ? carro.cinto : a === 'ligar' ? carro.ligado : a === 'farol' ? amb.farol : a === 'setaE' ? seta === -1 || seta === 2 : a === 'setaD' ? seta === 1 || seta === 2 : false); });
  document.querySelectorAll('.pedal i').forEach((e, i) => { e.style.height = [carro.embreagem, carro.freio, carro.acel][i] * 100 + '%'; });
}

let t0 = 0, parar = false, lento = 0, dica = false;
function quadro(t) {
  if (parar) return; requestAnimationFrame(quadro); const dt = Math.min(0.05, (t - t0) / 1000 || 0); t0 = t;
  // Se ficar lento por um tempo, sugere uma vez o que desligar.
  if (ativo && !pausado) ajustarRitmo(dt);
  if (ativo && !pausado && !dica && (!op.auto || economia === 3)) { lento = dt > 0.036 ? lento + dt : Math.max(0, lento - dt * 2); if (lento > 6 && tPlaca <= 0) { dica = true; placa('O jogo está lento?', Object.values(op.fx).some(Boolean) ? 'Nas Configurações, mude os Efeitos de cinema para Equilibrados ou Desligados.' : op.ao ? 'Nas Configurações, desligue a Oclusão de ambiente. É o efeito mais pesado.' : op.carroHP ? 'Nas Configurações, desligue o Carro em high poly.' : 'Nas Configurações, baixe o Detalhe ou use a resolução Leve.', '', 7); } }
  if (mapaAberto) { lerMenu(); return dadosMapa(); }
  if (ativo && !pausado) { simular(dt); if (tPlaca > 0 && (tPlaca -= dt) <= 0) q('#placa').className = 'pl'; } else { lerMenu(); if (!ativo) vitrine(dt); if (++nMenu % 6 === 0) trans.adiantar(); }
  posicionar(Math.max(dt, 0.001)); if ((tInst += dt) > 0.05) { tInst = 0; painel(); } som.atualizar(carro, ent.buzina, ativo && !pausado, trans, dt, op.cam); som.chuva(ativo && !pausado ? amb.chuva : 0, op.cam !== 'dentro'); desenhar();
}
// Atrás do menu inicial, a cidade continua viva: hora, tempo e trânsito andam com o carro parado e o farol aceso.
function vitrine(dt) {
  conta.tempo += dt; amb.farol = true; amb.passo(dt, carro.x, carro.z, carro.ang, raioV()); const fx = -Math.sin(carro.ang), fz = -Math.cos(carro.ang);
  trans.passo(dt, { x: carro.x + fx * 1.2, z: carro.z + fz * 1.2, ang: carro.ang, v: 0, a: 0, vx: 0, vz: 0, freio: 0, volante: 0, fora: true }); amb.objetos(dt, carro, trans.v, null, null, chao);
}
// Nos menus, o direcional do controle escolhe, A confirma, B volta e Start continua o jogo.
let btnMenu = true, nMenu = 0;
function lerMenu() {
  if (mapa.aberto) { btnMenu = true; return; }
  if (mapaAberto) { const g = ent.controle(), p = g && (g.buttons[1]?.pressed || g.buttons[0]?.pressed || g.buttons[9]?.pressed); if (p && !btnMenu) { ent.sincronizar(); abrirMapaG(false); } btnMenu = p; return; }
  const g = ent.controle(); q('#semControle').hidden = !ent.erroControle; q('#temControle').hidden = !g; if (!g) return;
  const b = menu.controle(g, performance.now()), p = g.buttons[0]?.pressed || g.buttons[1]?.pressed || g.buttons[9]?.pressed; if (b && !btnMenu) { ent.usar('controle'); ent.sincronizar(); if (b === 'b') menu.voltar(); else if (b === 's' && ativo && !menu.configAberta) pausar(false); else menu.usar(); } btnMenu = p;
}
function comecar() { som.mudar(!op.som); som.iniciar(); amb.farol = false; camF.soltar(); ativo = true; raiz.classList.add('jogo'); q('#capa').hidden = true; medir(); mostrarPasso(); document.activeElement?.blur(); }
function sair() { pausar(false); ativo = false; raiz.classList.remove('jogo'); carro.reset(inicio().x, inicio().z, inicio().ang); voltar(); q('#capa').hidden = false; medir(); resumir(); menu.ir('inicio'); }
// O que está escolhido, dito no próprio menu
function resumir() { const nome = n => document.querySelector(`[name=${n}]:checked+span`); q('#resumoJ').textContent = [nome('tre')?.querySelector('b').textContent, nome('cap')?.textContent.toLowerCase(), nome('hor')?.textContent.toLowerCase()].filter(Boolean).join(', '); q('#resumoT').textContent = `${missoes.total} de ${TESTES.length} feitos`; }
function relatorio() {
  const ul = q('#rel'), it = Object.entries(conta.multas); ul.replaceChildren(...it.map(([id, n]) => { const [t, x, g, a] = INFRACOES[id], li = document.createElement('li'), b = document.createElement('b'), i = document.createElement('i'), s = document.createElement('span'); b.textContent = t + (n > 1 ? `, ${n} vezes` : ''); i.textContent = `${g}, ${a}`; s.textContent = x.replace('de {lim} km/h', 'da via').replace('é {lim} km/h', 'está na placa'); li.append(b, i, s); return li; }));
  const pts = it.reduce((s, [id, n]) => s + n * { Média: 4, Grave: 5, Gravíssima: 7 }[INFRACOES[id][2]], 0);
  q('#relT').textContent = it.length ? `Infrações da sessão: ${pts} pontos na carteira` : 'Nenhuma infração até aqui'; q('#cruzOk').textContent = fiscal.cruzados ? `${fiscal.corretos} de ${fiscal.cruzados} cruzamentos sem erro.` : '';
  const im = Object.entries(conta.imp), med = conta.reacoes; q('#impT').hidden = !im.length; q('#impT').textContent = med.length ? `Imprevistos: reação média de ${vg(med.reduce((a, b) => a + b, 0) / med.length, 2)} s` : 'Imprevistos'; q('#imp').replaceChildren(...im.map(([t, c]) => { const li = document.createElement('li'), b = document.createElement('b'), i = document.createElement('i'), s = document.createElement('span'); b.textContent = TIPOS[t][0]; i.textContent = `evitou ${c.n - c.bateu} de ${c.n}`; s.textContent = TIPOS[t][1]; li.append(b, i, s); return li; }));
}
function pausar(p, fim) { if (mapaAberto) abrirMapaG(false); listarTestes(); q('#tituloP').textContent = fim ? 'Relatório da aula' : 'Pausado'; if (p) { relatorio(); q('#pausa').scrollTop = 0; try { speechSynthesis.cancel(); } catch {} } pausado = p; raiz.classList.toggle('pausado', p); btnMenu = true; q('#pausa').hidden = !p; if (p) q('#resumo').textContent = `${conta.km.toFixed(1).replace('.', ',')} km rodados${conta.batidas ? `, ${conta.batidas} ${conta.batidas === 1 ? 'batida' : 'batidas'}` : ''}${automatico() || !conta.morreu ? '' : ` e motor morto ${conta.morreu} ${conta.morreu === 1 ? 'vez' : 'vezes'}`} nesta sessão.`; else document.activeElement?.blur(); }

q('#ir').onclick = comecar; q('#sair').onclick = sair; q('#bPausa').onclick = () => pausar(true); q('#seguir').onclick = () => pausar(false); q('#recomecar').onclick = () => { pausar(false); voltar(); };
// Limpar a sessão apaga infrações e contadores; opções, comandos e testes já feitos ficam. Pede um segundo toque.
let tLimpar = 0;
q('#limpar').onclick = e => {
  const b = e.currentTarget, rotulo = () => { b.textContent = 'Limpar sessão'; tLimpar = 0; };
  if (!tLimpar) { b.textContent = 'Toque de novo para limpar'; tLimpar = setTimeout(rotulo, 3500); return; }
  clearTimeout(tLimpar); rotulo();
  Object.assign(conta, { km: 0, morreu: 0, batidas: 0, multas: {}, imp: {}, reacoes: [] }); for (const id in ultimo) delete ultimo[id];
  Object.assign(reta, { txt: '', cron: null, melhor: 0, trocas: 0, m: 0 }); missoes.escolher(missoes.i);
  pausar(false); voltar(); placa('Sessão limpa', 'Infrações e contadores zerados. Comece de novo.');
};
document.querySelectorAll('[data-a]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); ent.usar(e.pointerType === 'mouse' && ent.tipo !== 'toque' ? ent.tipo : 'toque'); acao(b.dataset.a); painel(); }));
q('#cambio').value = op.cambio; q('#sens').value = op.sens; q('#som').checked = op.som; q('#vol').value = op.vol; q('#voz').checked = op.voz; som.vol = op.vol; som.voz = op.voz;
q('#vol').oninput = e => { op.vol = +e.target.value; som.volume(op.vol); som.sino(880, 0.12, 0.2); salvar(); }; q('#voz').onchange = e => { op.voz = e.target.checked; som.voz = op.voz; if (op.voz) som.falar('Voz do instrutor ligada'); else som.calar(); salvar(); };
// O navegador só libera áudio depois de um gesto, e o celular o suspende ao trocar de app.
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (ativo && som.c && som.c.state !== 'running') som.iniciar(); }, true);
q('#qual').value = op.qualidade;
const trocarCambio = c => { if (c === op.cambio) return; op.cambio = c; salvar(); montarCambio(); voltar(); listarComandos(); };
q('#cambio').onchange = e => trocarCambio(e.target.value); function rotuloPoly() { q('#poly').value = op.poly; q('#polyT').textContent = `${NIVEIS[op.poly]}, ${Math.round(mundo.total / 1000)} mil triângulos no bairro`; }
function trocarPoly(n) { n = Math.max(0, Math.min(4, n)); if (n === op.poly) return; op.poly = n; mundo.detalhe(n); cab.detalhe(n); trans.detalhe(n); salvar(); rotuloPoly(); }
let tPoly; q('#poly').oninput = e => { const n = +e.target.value; q('#polyT').textContent = NIVEIS[n] + ', montando…'; clearTimeout(tPoly); tPoly = setTimeout(() => { trocarPoly(n); rotuloPoly(); }, 180); };
// Melhorias visuais, cada uma com seu botão
document.querySelectorAll('[data-fx]').forEach(e => { e.onchange = () => { op.fx[e.dataset.fx] = e.checked; aplicarFX(); salvar(); }; }); q('#fxP').onchange = e => { const l = CONJUNTOS[+e.target.value]; if (l) { for (const k of FX) op.fx[k] = l.includes(k); aplicarFX(); salvar(); } };
function visual() {
  forca.value = op.ruido; if (op.ao && !oclusao) { oclusao = criarOclusao(render); medir(); } ligarSombras(op.ao || op.fx.sombras, op.fx.sombras ? 0.55 : 1); cab.alta(op.carroHP); trans.alta(op.carroHP); fora.alta(op.carroHP);
  q('#mini').hidden = !op.mapa; q('#misOn').checked = op.testes; q('#mapaOn').checked = op.mapa; q('#ruido').checked = op.ruido > 0; q('#ao').checked = op.ao; q('#carrohp').checked = op.carroHP;
}
q('#mapaOn').onchange = e => { op.mapa = e.target.checked; visual(); salvar(); }; q('#ruido').onchange = e => { op.ruido = +e.target.checked; visual(); salvar(); }; q('#ao').onchange = e => { op.ao = e.target.checked; visual(); salvar(); }; q('#carrohp').onchange = e => { op.carroHP = e.target.checked; visual(); salvar(); }; visual(); rotuloPoly(); trans.detalhe(op.poly);
q('#treino').value = op.treino; q('#transito').value = op.transito; q('#perigos').value = op.perigos; trans.perigos.nivel = op.perigos; q('#auto').checked = op.auto; trocarCam(op.cam); alcancar();
trocarHora(op.hora); aplicarFX(); trocarClima(op.clima, true); q('#luzA').value = op.luz * 100; q('#luzA').oninput = e => { op.luz = amb.luz = e.target.value / 100; amb.aplicar(); salvar(); }; q('#clima').onchange = e => trocarClima(e.target.value); document.querySelectorAll('[name=cli]').forEach(e => { e.onchange = () => trocarClima(e.value, true); }); q('#horario').onchange = e => trocarHora(e.target.value); document.querySelectorAll('[name=hor]').forEach(e => { e.onchange = () => trocarHora(e.value); }); q('#misOn').onchange = e => { op.testes = e.target.checked; mostrarTeste(); salvar(); };
q('#perigos').onchange = e => { op.perigos = trans.perigos.nivel = +e.target.value; trans.perigos.zerar(); salvar(); }; q('#cam').onchange = e => trocarCam(e.target.value); q('#alcance').oninput = e => { op.alcance = +e.target.value; alcancar(); salvar(); }; q('#auto').onchange = e => { op.auto = e.target.checked; economia = travada = 0; medir(); alcancar(); salvar(); };
const trocarTreino = t => { op.treino = t; salvar(); q('#treino').value = t; document.querySelectorAll('[name=tre]').forEach(e => { e.checked = e.value === t; }); voltar(); };
q('#treino').onchange = e => trocarTreino(e.target.value); const trocarTransito = v => { op.transito = +v; salvar(); trans.ajustar(op.transito); q('#transito').value = v; document.querySelectorAll('[name=tra]').forEach(e => { e.checked = +e.value === +v; }); }; q('#transito').onchange = e => trocarTransito(e.target.value); document.querySelectorAll('[name=tra]').forEach(e => { e.checked = +e.value === op.transito; e.onchange = () => trocarTransito(e.value); }); document.querySelectorAll('[name=tre]').forEach(e => { e.onchange = () => trocarTreino(e.value); });
document.querySelectorAll('[name=cap]').forEach(e => { e.onchange = () => trocarCambio(e.value); }); q('#sens').oninput = e => { op.sens = ent.sens = +e.target.value; salvar(); }; q('#som').onchange = e => { op.som = e.target.checked; som.mudar(!op.som); salvar(); }; q('#qual').onchange = e => { op.qualidade = e.target.value; medir(); salvar(); };
q('#cheia').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } catch {} };
if (!document.fullscreenEnabled) q('#cheia').hidden = true;
document.addEventListener('visibilitychange', () => { if (document.hidden && ativo && !pausado) pausar(true); });
document.addEventListener('contextmenu', e => { if (ativo) e.preventDefault(); });
addEventListener('gamepadconnected', () => { ent.usar('controle'); listarComandos(); });
trocarTreino(op.treino);
// Lista de comandos do setup em uso, na pausa e na tela inicial
function listarComandos() {
  for (const [id, tipo] of [['#dlT', 'teclado'], ['#dlC', 'controle']]) {
    const L = []; for (const [, cs] of GRUPOS) for (const c of cs) { const m = tipo === 'teclado' ? setups.atual.tec[c]?.length : setups.atual.pad[c]; if (!cabe(tipo, c) || !m) continue; const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = explicar(`{${c}}`, tipo, setups, ent.controle()); dd.textContent = NOMES[c]; if (/^(g|emb)/.test(c)) dt.className = dd.className = 'sM'; L.push(dt, dd); }
    q(id).replaceChildren(...L);
  }
  q('#capaT').textContent = explicar(`Teclado: {acel} acelera, {freio} freia, {esq} e {dir} viram${op.cambio === 'manual' ? ', {embreagem} é a embreagem' : ''}.`, 'teclado', setups); q('#setupAtual').textContent = 'Setup em uso: ' + setups.atual.nome;
}
setups.aoMudar = () => { listarComandos(); mostrarPasso(); }; const mapa = criarMapa(ent, setups, () => { btnMenu = true; listarComandos(); mostrarPasso(); });
q('#abrirMapa').onclick = () => mapa.abrir(); listarComandos();
const menu = criarMenu({ ativo: () => ativo, pausado: () => pausado, bloqueado: () => mapa.aberto || mapaAberto, continuar: () => pausar(false), aoTrocar: t => { capa.lado = { inicio: 0.62, jogar: 2.45, testes: -0.7, config: 0.3 }[t] ?? 0.62; listarTestes(); resumir(); } });
q('#irT').onclick = () => { op.testes = true; q('#misOn').checked = true; if (op.treino !== 'livre') trocarTreino('livre'); comecar(); mostrarTeste(); };
window.__sim = { menu, sair, vitrine, part, aplicarFX, trocarClima, FX, agua, amb, trocarHora, missoes, TESTES, destino, mapaG, abrirMapaG, extras, testar, fora, camF, trocarCam, alcancar, get economia() { return economia; }, reta, setups, mapa, render, cena, camM, camC, visual, som, mundo, trocarPoly, forca, trans, fiscal, rota, multa, op, trocarTreino, pausar, carro, ent, acao, cab, conta, comecar, simular, posicionar, painel, desenhar, pararLoop() { parar = true; }, passo: () => passo, THREE };
medir(); q('#carregando').hidden = true; q('#ir').hidden = false; menu.ir('inicio'); requestAnimationFrame(quadro);
