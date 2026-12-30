// Comandos do jogo, setups (conjuntos de teclas e botões) e nomes legíveis de cada tecla ou botão.
export const GRUPOS = [
  ['Direção', ['acel', 'freio', 'esq', 'dir', 'volante', 'embreagem', 'embSuave']],
  ['Câmbio', ['sobe', 'desce', 'g1', 'g2', 'g3', 'g4', 'g5', 'g-1', 'g0']],
  ['Carro', ['ligar', 'freioMao', 'cinto', 'farol', 'setaE', 'setaD', 'pisca', 'buzina']],
  ['Visão', ['camera', 'mapa', 'olharE', 'olharD', 'olharT', 'camE', 'camD', 'camF', 'camR']],
  ['Jogo', ['pausa', 'voltar', 'mudo', 'maisPoly', 'menosPoly']]];
export const NOMES = { acel: 'Acelerador', freio: 'Freio', esq: 'Virar à esquerda', dir: 'Virar à direita', volante: 'Volante', embreagem: 'Embreagem', embSuave: 'Embreagem que solta sozinha',
  sobe: 'Subir marcha (automático: até o D)', desce: 'Descer marcha (automático: até o P)', g1: '1ª marcha', g2: '2ª marcha', g3: '3ª marcha', g4: '4ª marcha', g5: '5ª marcha', 'g-1': 'Ré', g0: 'Neutro',
  ligar: 'Ligar o motor', freioMao: 'Freio de mão', cinto: 'Cinto', setaE: 'Seta à esquerda', setaD: 'Seta à direita', pisca: 'Pisca-alerta', buzina: 'Buzina', farol: 'Farol', mapa: 'Mapa completo',
  olharE: 'Olhar à esquerda', olharD: 'Olhar à direita', olharT: 'Olhar para trás', camE: 'Girar câmera à esquerda', camD: 'Girar câmera à direita', camF: 'Câmera para a frente', camR: 'Câmera para a ré',
  camera: 'Trocar câmera (dentro, atrás, de cima)', pausa: 'Pausa', voltar: 'Recomeçar', mudo: 'Som', maisPoly: 'Mais detalhe', menosPoly: 'Menos detalhe' };
export const SO_CONTROLE = ['volante', 'embSuave'], ANALOGICOS = ['volante', 'acel', 'freio', 'embreagem', 'olharE', 'olharD'];
export const DIRIGEM = ['acel', 'freio', 'esq', 'dir', 'embreagem'];
const SEGURA = [...DIRIGEM, 'volante', 'embSuave', 'buzina', 'olharE', 'olharD', 'olharT', 'camE', 'camD', 'camF', 'camR'];
export const ehAcao = c => !SEGURA.includes(c);
export const cabe = (tipo, c) => !(tipo === 'teclado' && SO_CONTROLE.includes(c));
// Código da tecla. Alguns teclados e remapeadores não mandam `code`; aí deduzimos pela tecla e posição.
const NUMP = { Home: 7, ArrowUp: 8, PageUp: 9, ArrowLeft: 4, Clear: 5, ArrowRight: 6, End: 1, ArrowDown: 2, PageDown: 3, Insert: 0, Delete: 'Decimal', '+': 'Add', '-': 'Subtract', '*': 'Multiply', '/': 'Divide', '.': 'Decimal', ',': 'Decimal', Enter: 'Enter' };
export function codigoTecla(e) {
  if (e.code && e.code !== 'Unidentified') return e.code; const k = e.key || '';
  if (e.location === 3 || (e.keyCode >= 96 && e.keyCode <= 111)) { const n = /^\d$/.test(k) ? k : NUMP[k]; if (n !== undefined) return 'Numpad' + n; }
  if (/^[a-z]$/i.test(k)) return 'Key' + k.toUpperCase(); if (/^\d$/.test(k)) return 'Digit' + k; if (k === ' ') return 'Space'; if (k === 'Shift') return e.location === 2 ? 'ShiftRight' : 'ShiftLeft';
  return { ',': 'Comma', '.': 'Period', '/': 'Slash', ';': 'Semicolon', '-': 'Minus', '=': 'Equal' }[k] || (/^\w{2,}$/.test(k) && k !== 'Unidentified' && k !== 'Dead' && k !== 'Process' ? k : '');
}

const TEC = { acel: ['KeyW'], freio: ['KeyS'], esq: ['KeyA'], dir: ['KeyD'], embreagem: ['ShiftLeft', 'ShiftRight'], sobe: ['KeyC'], desce: ['KeyZ'],
  g1: ['Numpad7', 'Digit1'], g2: ['Numpad1', 'Digit2'], g3: ['Numpad8', 'Digit3'], g4: ['Numpad2', 'Digit4'], g5: ['Numpad9', 'Digit5'], 'g-1': ['Numpad3', 'KeyR'], g0: ['Numpad5', 'Numpad4', 'Numpad6', 'Digit0', 'KeyN'],
  ligar: ['KeyI'], freioMao: ['Space'], cinto: ['KeyB'], setaE: ['Comma'], setaD: ['Period'], pisca: ['KeyF'], buzina: ['KeyH'], olharE: ['KeyQ'], olharD: ['KeyE'], olharT: ['KeyX'],
  camE: ['ArrowLeft'], camD: ['ArrowRight'], camF: ['ArrowUp'], camR: ['ArrowDown'], camera: ['KeyV'], farol: ['KeyL'], mapa: ['KeyG'], pausa: ['KeyP'], voltar: ['Backspace'], mudo: ['KeyM'], maisPoly: ['NumpadAdd'], menosPoly: ['NumpadSubtract'] };
const eixo = (e, ate) => ({ e, de: 0, ate }), b = b => ({ b });
const PAD = { volante: eixo(0, 1), acel: b(7), freio: b(6), embreagem: eixo(3, 1), embSuave: b(4), sobe: b(0), desce: b(2), freioMao: b(1), ligar: b(3), cinto: b(12), pisca: b(13), setaE: b(14), setaD: b(15), olharE: eixo(2, -1), olharD: eixo(2, 1), olharT: b(5), buzina: b(10), pausa: b(9), camera: b(8), farol: b(11) };
const AJ = { zona: 0.1, curva: 1.5, pedal: 1.4, limite: true, hReal: false };
export const PRONTOS = [
  { id: 'padrao', nome: 'Padrão', info: 'WASD dirige e o numpad é a alavanca em H. No controle, gatilhos nos pedais.', tec: TEC, pad: PAD, aj: AJ },
  { id: 'setas', nome: 'Setas dirigem', info: 'As setas dirigem e WASD gira a câmera. O controle fica igual ao padrão.', tec: { ...TEC, acel: ['ArrowUp'], freio: ['ArrowDown'], esq: ['ArrowLeft'], dir: ['ArrowRight'], camE: ['KeyA'], camD: ['KeyD'], camF: ['KeyW'], camR: ['KeyS'] }, pad: PAD, aj: AJ },
  { id: 'gatilho', nome: 'Embreagem no gatilho', info: 'No controle, LT é a embreagem gradual. O analógico direito acelera para cima e freia para baixo.', tec: TEC, pad: { ...PAD, embreagem: b(6), embSuave: null, acel: eixo(3, -1), freio: eixo(3, 1), olharE: b(4), olharD: b(5), olharT: b(11), farol: null }, aj: AJ },
  { id: 'volante', nome: 'Volante USB', info: 'Começa sem comandos no controle. Use "Mapear em sequência" para apresentar o volante, os pedais e o câmbio.', tec: TEC, pad: {}, aj: { zona: 0.02, curva: 1, pedal: 1, limite: false, hReal: true } }];

const copia = o => JSON.parse(JSON.stringify(o));
// Aceita só comandos conhecidos e valores no formato certo: vale para o que foi salvo e para códigos colados.
export function limpar(s) {
  if (!s || typeof s !== 'object') return null; const tec = {}, pad = {}, num = v => typeof v === 'number' && isFinite(v);
  for (const c in NOMES) {
    if (cabe('teclado', c)) tec[c] = Array.isArray(s.tec?.[c]) ? s.tec[c].filter(k => typeof k === 'string' && /^\w{1,24}$/.test(k)).slice(0, 6) : [];
    const p = s.pad?.[c]; if (!cabe('controle', c) || !p) continue; const d = typeof p.d === 'string' ? { d: p.d.slice(0, 200) } : {};
    if (Number.isInteger(p.b) && p.b >= 0) pad[c] = { b: p.b, ...d }; else if (Number.isInteger(p.h) && p.h >= 0 && num(p.v)) pad[c] = { h: p.h, v: p.v, ...d }; else if (Number.isInteger(p.e) && p.e >= 0 && num(p.de) && num(p.ate) && p.de !== p.ate) pad[c] = { e: p.e, de: p.de, ate: p.ate, ...d };
  }
  const a = s.aj || {}, F = (v, p, x, y) => num(v) ? Math.min(y, Math.max(x, v)) : p;
  return { nome: String(s.nome || 'Setup').slice(0, 30), tec, pad, aj: { zona: F(a.zona, 0.1, 0, 0.4), curva: F(a.curva, 1.5, 1, 3), pedal: F(a.pedal, 1.4, 1, 3), limite: a.limite !== false, hReal: a.hReal === true } };
}
// Setups salvos antes de existirem câmera, farol e mapa ganham esses comandos, se a tecla e o botão estiverem livres.
function herdar(m) { if (!m?.tec) return; for (const [c, k, n] of [['camera', 'KeyV', 8], ['farol', 'KeyL', 11], ['mapa', 'KeyG']]) if (!(c in m.tec)) { m.tec[c] = Object.values(m.tec).flat().includes(k) ? [] : [k]; if (n && m.pad && Object.keys(m.pad).length && !Object.values(m.pad).some(p => p?.b === n)) m.pad[c] = b(n); } }
export class Setups {
  constructor() {
    this.meus = []; this.id = 'padrao'; this.rotulos = {}; this.aoMudar = () => {};
    try { const s = JSON.parse(localStorage.getItem('pm-setups')) || {}; this.meus = (Array.isArray(s.meus) ? s.meus : []).map(m => { herdar(m); const l = limpar(m); return l && { ...l, id: String(m.id) }; }).filter(Boolean); this.id = s.atual || 'padrao'; for (const [k, v] of Object.entries(s.rotulos || {})) if (typeof v === 'string') this.rotulos[k] = v.slice(0, 3); } catch {}
    if (!this.lista.some(s => s.id === this.id)) this.id = 'padrao';
  }
  get lista() { return [...PRONTOS, ...this.meus]; }
  get atual() { return this.lista.find(s => s.id === this.id); }
  get pronto() { return PRONTOS.some(s => s.id === this.id); }
  salvar() { try { localStorage.setItem('pm-setups', JSON.stringify({ atual: this.id, meus: this.meus, rotulos: this.rotulos })); } catch {} this.aoMudar(); }
  usar(id) { this.id = id; this.salvar(); }
  novo(base = this.atual, nome) { let n = 1; while (this.lista.some(s => s.nome === 'Meu setup ' + n)) n++; const s = { ...limpar(copia(base)), id: 'm' + Date.now() + n, nome: nome || 'Meu setup ' + n }; this.meus.push(s); this.id = s.id; this.salvar(); return s; }
  // Setups prontos não mudam: ao editar um, nasce uma cópia sua.
  editavel() { return this.pronto ? this.novo() : this.atual; }
  zerar() { const s = this.editavel(); for (const c in s.tec) s.tec[c] = []; s.pad = {}; this.salvar(); return s; }
  apagar() { this.meus = this.meus.filter(s => s.id !== this.id); this.id = 'padrao'; this.salvar(); }
  codigo() { const { nome, tec, pad, aj } = this.atual; return btoa(unescape(encodeURIComponent(JSON.stringify({ nome, tec, pad, aj })))); }
  importar(txt) { let s; try { s = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); } catch { return false; } if (!s?.tec && !s?.pad) return false; const l = limpar(s); if (!l) return false; this.novo(l, l.nome); return true; }
}
const TN = { Space: 'Espaço', Backspace: 'Backspace', Enter: 'Enter', Tab: 'Tab', CapsLock: 'Caps Lock', ShiftLeft: 'Shift esquerdo', ShiftRight: 'Shift direito', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Minus: '-', Equal: '=', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'Page Up', PageDown: 'Page Down', NumpadAdd: '+ do numpad', NumpadSubtract: '− do numpad', NumpadMultiply: '* do numpad', NumpadDivide: '/ do numpad', NumpadEnter: 'Enter do numpad', NumpadDecimal: '. do numpad', NumpadComma: ', do numpad' };
export const nomeTecla = (k, rot = {}) => TN[k] && !rot[k] ? TN[k] : rot[k] || (/^Key/.test(k) ? k.slice(3) : /^Digit/.test(k) ? k.slice(5) : /^Numpad\d/.test(k) ? k.slice(6) + ' do numpad' : k);
const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Start', 'L3', 'R3', 'Direcional ▲', 'Direcional ▼', 'Direcional ◀', 'Direcional ▶', 'Guia'], PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', ...XB.slice(12, 16), 'PS'];
export function nomeBotao(p, pad) {
  if (!p) return ''; const std = !p.d && (!pad || pad.mapping === 'standard'), s = p.ate > p.de;
  if ('b' in p) return std ? (/sony|dual|054c|playstation/i.test(pad?.id || '') ? PS : XB)[p.b] || 'Botão ' + p.b : 'Botão ' + (p.b + 1);
  if ('h' in p) return 'Direcional ' + { '-1': '▲', '-0.4': '▶', '0.1': '▼', '0.7': '◀' }[Math.round(p.v * 10) / 10] || 'Direcional';
  return std && p.e < 4 ? `Analógico ${p.e < 2 ? 'esquerdo' : 'direito'} ${p.e % 2 ? (s ? '▼' : '▲') : (s ? '▶' : '◀')}` : `Eixo ${p.e + 1} ${s ? '+' : '−'}`;
}
// Troca {comando} pelo nome da tecla ou botão do setup em uso. {g1|sobe}: usa o primeiro que existir.
export const explicar = (txt, tipo, S, pad) => txt.replace(/\{([^}]+)\}/g, (_, cs) => {
  for (const c of cs.split('|')) { if (tipo === 'teclado') { const l = S.atual.tec[c]; if (l?.length) return l.includes('ShiftLeft') && l.includes('ShiftRight') ? 'Shift' : nomeTecla(l[0], S.rotulos); } else if (S.atual.pad[c]) return nomeBotao(S.atual.pad[c], pad); }
  // O teclado vale junto: sem botão no controle, a instrução indica a tecla.
  if (tipo === 'controle') for (const c of cs.split('|')) { const l = S.atual.tec[c]; if (l?.length) return 'tecla ' + nomeTecla(l[0], S.rotulos); }
  return `[${NOMES[cs.split('|')[0]].toLowerCase()}: sem comando]`;
});
