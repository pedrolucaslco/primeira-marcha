// Tela de mapeamento: escolher, criar e testar setups de teclado e controle.
import { GRUPOS, NOMES, ANALOGICOS, cabe, ehAcao, codigoTecla, nomeTecla, nomeBotao } from './comandos.js';
const q = s => document.querySelector(s), el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f); return e; };
const PROIBIDAS = /^(Control|Alt|Meta|OS|F\d+$|Escape|ContextMenu)/;
export function criarMapa(ent, S, aoFechar) {
  let tipo = 'teclado', cap = null, linhas = {}, aberto = false, seq = null;
  const dizer = t => { q('#mapaMsg').textContent = t; };
  const pads = () => ent.pads();
  function desenhar() {
    const s = S.atual, sel = q('#setup'); sel.replaceChildren(...S.lista.map(x => el('option', { value: x.id, textContent: x.nome }))); sel.value = s.id;
    q('#setupNome').value = s.nome; q('#nomeL').hidden = q('#apagar').hidden = S.pronto; q('#setupInfo').textContent = s.info || 'Setup seu. As mudanças são salvas na hora, neste navegador.';
    for (const b of document.querySelectorAll('[data-aba]')) b.setAttribute('aria-pressed', b.dataset.aba === tipo);
    q('#soPad').hidden = tipo !== 'controle'; q('#zona').value = s.aj.zona; q('#curva').value = s.aj.curva; q('#pedal').value = s.aj.pedal; q('#limVol').checked = s.aj.limite; q('#hreal').checked = s.aj.hReal;
    linhas = {}; q('#mapaL').replaceChildren(...GRUPOS.map(([t, cs]) => {
      const d = el('section', {}, el('h3', { textContent: t }));
      for (const c of cs.filter(c => cabe(tipo, c))) {
        const outro = tipo === 'teclado' ? nomeBotao(s.pad[c], ent.controle()) : (s.tec[c] || []).map(k => nomeTecla(k, S.rotulos)).join(', '), nome = el('span', { textContent: NOMES[c] }), chips = el('div', { className: 'chips' }), barra = el('i'), li = el('div', { className: 'lin' }, nome, chips, barra); const pct = el('small', { className: 'pct' }); if (tipo === 'controle' && ANALOGICOS.includes(c) && s.pad[c]) nome.append(pct); linhas[c] = { li, barra, pct }; if (outro) nome.append(el('small', { textContent: (tipo === 'teclado' ? 'Controle: ' : 'Teclado: ') + outro }));
        const chip = (txt, tira, extra) => { const x = el('span', { className: 'chip' }, el('button', { type: 'button', textContent: txt, title: 'Trocar', onclick: () => capturar(c, extra) }), el('button', { type: 'button', textContent: '×', ariaLabel: `Tirar ${txt} de ${NOMES[c]}`, onclick: tira })); return x; };
        if (tipo === 'teclado') { for (const k of s.tec[c] || []) chips.append(chip(nomeTecla(k, S.rotulos), () => { const e = S.editavel(); e.tec[c] = e.tec[c].filter(x => x !== k); S.salvar(); desenhar(); }, k)); chips.append(el('button', { type: 'button', className: 'mais', textContent: s.tec[c]?.length ? '+' : 'Definir', ariaLabel: 'Adicionar tecla para ' + NOMES[c], onclick: () => capturar(c) })); }
        else { const p = s.pad[c]; if (p) { chips.append(chip(nomeBotao(p, ent.controle()), () => { delete S.editavel().pad[c]; S.salvar(); desenhar(); })); if ('e' in p) chips.append(el('button', { type: 'button', className: 'mais', textContent: 'Inverter', onclick: () => { const x = S.editavel().pad[c]; if (c === 'volante' || !x.de) x.ate = 2 * x.de - x.ate; else [x.de, x.ate] = [x.ate, x.de]; S.salvar(); desenhar(); } })); } else chips.append(el('button', { type: 'button', className: 'mais', textContent: 'Definir', onclick: () => capturar(c) })); }
        d.append(li);
      } return d;
    }));
  }
  const igual = (a, b) => a && b && (a.d || '') === (b.d || '') && ('b' in a ? a.b === b.b : 'h' in a ? a.h === b.h && Math.abs(a.v - b.v) < 0.1 : a.e === b.e && Math.sign(a.ate - a.de) === Math.sign(b.ate - b.de));
  function gravar(c, v, troca) {
    const s = S.editavel(), saiu = [], tec = typeof v === 'string'; if (tec && c === 'embSuave') c = 'embreagem';
    if (tec) { for (const o in s.tec) if (o !== c && s.tec[o].includes(v)) { s.tec[o] = s.tec[o].filter(k => k !== v); saiu.push(NOMES[o]); } const l = s.tec[c] ||= []; const i = troca ? l.indexOf(troca) : -1; if (!l.includes(v)) i >= 0 ? l.splice(i, 1, v) : l.push(v); }
    else { for (const o in s.pad) if (o !== c && igual(s.pad[o], v)) { delete s.pad[o]; saiu.push(NOMES[o]); } s.pad[c] = v; }
    S.salvar(); dizer(`${NOMES[c]}: ${tec ? nomeTecla(v, S.rotulos) + (tipo === 'teclado' ? '' : ', no teclado') : nomeBotao(v, ent.controle()) + (tipo === 'teclado' ? ', no controle' : '')}.${saiu.length ? ' Saiu de: ' + saiu.join(', ') + '.' : ''}`);
  }
  const foto = () => new Map(pads().map(p => [p.id, { b: p.buttons.map(x => x.value), a: [...p.axes] }]));
  function capturar(c, troca) {
    cap = { c, troca, foto: foto() }; document.activeElement?.blur(); q('#capt').hidden = false; q('#pular').hidden = !seq; q('#captT').textContent = NOMES[c];
    q('#captD').textContent = c === 'volante' ? 'Gire tudo para a direita e volte ao centro' : ANALOGICOS.includes(c) ? 'Aperte uma tecla ou botão, ou pise no pedal até o fim e solte' : 'Aperte a tecla ou o botão que você quer usar';
  }
  function fim(ok) { const c = cap; cap = null; q('#capt').hidden = true; desenhar(); if (seq) { seq.shift(); if (seq.length) capturar(seq[0]); else { seq = null; dizer('Sequência concluída. Mexa nos comandos para conferir as barras.'); } } else if (!ok && c) dizer('Nada mudou.'); }
  const cancelar = () => { seq = null; fim(false); };
  addEventListener('keydown', e => {
    if (!aberto) return; const cod = codigoTecla(e); if (cod === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return cap ? cancelar() : fechar(); }
    if (!cap) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (PROIBIDAS.test(cod) || !cod) { q('#captD').textContent = 'Essa tecla é do navegador ou do sistema. Escolha outra'; return; }
    if (cap.c === 'volante') { q('#captD').textContent = 'Aqui vai o eixo do volante ou do analógico. Para teclas, use Virar à esquerda e à direita'; return; }
    if (e.key.length === 1 && e.key !== ' ' && !/^(Key|Digit|Numpad)/.test(cod)) S.rotulos[cod] = e.key.toUpperCase();
    const c = cap; gravar(c.c, cod, c.troca); fim(true);
  }, true);
  // Procura o que se mexeu desde o início. Nos eixos, espera soltar para saber onde é o repouso.
  function lerCaptura(agora) {
    const ps = pads(), pr = ent.controle(), dono = p => p === pr && p.mapping === 'standard' ? {} : { d: p.id };
    if (cap.x) {
      const x = cap.x, p = ps.find(p => p.id === x.id); if (!p) return cancelar(); const v = p.axes[x.i]; x.min = Math.min(x.min, v); x.max = Math.max(x.max, v); if (Math.abs(v - x.ult) > 0.03) { x.ult = v; x.t = agora; }
      const par = agora - x.t, solto = x.r === 0 ? Math.abs(v) < 0.2 || (Math.abs(v) > 0.85 && x.max - x.min > 1.2 && par > 1200) : Math.abs(v - x.r) < 0.25;
      if ((solto && par > 350) || agora - x.ini > 7000) {
        const cola = n => Math.abs(n) < 0.15 ? 0 : Math.abs(n) > 0.85 ? Math.sign(n) : +n.toFixed(2), de = cola(solto ? v : x.r), longe = x.max - de > de - x.min ? x.max : x.min, ate = cap.c === 'volante' ? de + Math.sign(longe - de) : cola(longe);
        if (Math.abs(ate - de) < 0.3) return; gravar(cap.c, { e: x.i, de, ate, ...dono(p) }); fim(true);
      } return;
    }
    if (cap.g) { // botão de um comando gradual: espera soltar e prefere o que informa pressão
      const G = cap.g, p = ps.find(p => p.id === G.id); if (!p) return cancelar(); const v = p.buttons[G.i].value || +p.buttons[G.i].pressed; if (v > 0.04 && v < 0.96) G.meio = true;
      p.axes.forEach((a, i) => { G.min[i] = Math.min(G.min[i], a); G.max[i] = Math.max(G.max[i], a); }); if (v > 0.1) { G.t = agora; return; } if (agora - G.t < 260) return;
      const amp = p.axes.map((a, i) => Math.abs(a) > 1.05 ? 0 : G.max[i] - G.min[i]), i = amp.indexOf(Math.max(...amp)); let m = { b: G.i, ...dono(p) }, pres = G.meio;
      if (!G.meio && amp[i] > 0.4) { const a = p.axes[i], de = Math.abs(a) < 0.15 ? 0 : Math.abs(a) > 0.85 ? Math.sign(a) : +a.toFixed(2), l = G.max[i] - de > de - G.min[i] ? G.max[i] : G.min[i]; m = { e: i, de, ate: Math.abs(l) > 0.85 ? Math.sign(l) : +l.toFixed(2), ...dono(p) }; pres = true; }
      const k = p.id + ':' + G.i; if ('b' in m) { ent.usado[k] = true; if (G.meio) ent.meio[k] = true; }
      gravar(cap.c, m); dizer(q('#mapaMsg').textContent + (pres ? ' Sente a pressão.' : ' Só liga e desliga: o controle ou o navegador não informa a pressão. O jogo vai pisar aos poucos.')); return fim(true);
    }
    for (const p of ps) {
      const f = cap.foto.get(p.id); if (!f) { cap.foto = foto(); return; }
      if (cap.c !== 'volante') for (let i = 0; i < p.buttons.length; i++) { const v = p.buttons[i].value || +p.buttons[i].pressed; if (v < 0.2) f.b[i] = 0; else if (v > 0.6 && f.b[i] < 0.3) { if (ANALOGICOS.includes(cap.c)) { cap.g = { id: p.id, i, t: agora, min: f.a.map((a, j) => Math.min(a, p.axes[j])), max: f.a.map((a, j) => Math.max(a, p.axes[j])), meio: v < 0.96 }; q('#captD').textContent = 'Isso. Agora solte'; return; } gravar(cap.c, { b: i, ...dono(p) }); return fim(true); } }
      for (let i = 0; i < p.axes.length; i++) { const v = p.axes[i], r = f.a[i]; if (Math.abs(v) > 1.05) f.a[i] = v; /* direcional solto */ else if (Math.abs(r) > 1.05) { if (cap.c !== 'volante' && Math.abs(v) <= 1.05) { gravar(cap.c, { h: i, v: +v.toFixed(2), ...dono(p) }); return fim(true); } } else if (Math.abs(v - r) > 0.4) { cap.x = { id: p.id, i, r: Math.abs(r) < 0.15 ? 0 : r, min: v, max: v, ult: v, t: agora, ini: agora }; q('#captD').textContent = cap.c === 'volante' ? 'Isso. Agora volte ao centro' : 'Isso. Agora solte'; return; } }
    }
  }
  function quadro(agora) {
    if (!aberto) return; requestAnimationFrame(quadro); if (cap) lerCaptura(agora);
    const ps = pads(); if (!cap) ent.observar(ps); q('#padInfo').textContent = tipo === 'teclado' ? 'Aperte uma tecla para ver onde ela está.' : ps.length ? 'Conectado: ' + ps.map(p => p.id.replace(/\s*\(.*$/, '').slice(0, 40) + (p.mapping === 'standard' ? '' : ' (sem padrão, precisa mapear)')).join('; ') : ent.erroControle ? 'Esta janela bloqueia o controle. Abra o link do jogo direto no navegador.' : 'Nenhum controle encontrado. Conecte e aperte qualquer botão nele.';
    for (const c in linhas) { const v = tipo === 'teclado' ? +ent.tecla(c) : ent.valor(c), { li, barra, pct } = linhas[c], a = Math.min(1, Math.abs(v)); if (pct.isConnected) { const m = ent.sensibilidade(c), x = `${Math.round(a * 100)}%${m === 'liga e desliga' ? ', só liga e desliga' : m && c !== 'volante' ? ', sente a pressão' : ''}`; if (pct.textContent !== x) pct.textContent = x; } li.classList.toggle('on', a > (ehAcao(c) ? 0.5 : 0.08)); barra.style.cssText = c === 'volante' ? `left:${v < 0 ? 50 - a * 50 : 50}%;width:${a * 50}%` : `width:${a * 100}%`; }
  }
  const mudar = f => { f(S.editavel()); S.salvar(); };
  function abrir(t) { tipo = t || (ent.tipo === 'controle' ? 'controle' : 'teclado'); aberto = ent.mapeando = true; ent.t = {}; q('#mapa').hidden = false; q('#mapa').scrollTop = 0; q('#codigoC').hidden = true; dizer(''); desenhar(); requestAnimationFrame(quadro); }
  function fechar() { if (cap) cancelar(); aberto = ent.mapeando = false; ent.t = {}; ent.sincronizar(); q('#mapa').hidden = true; aoFechar(); }
  q('#fecharMapa').onclick = fechar; q('#cancelar').onclick = cancelar; q('#pular').onclick = () => fim(false);
  q('#setup').onchange = e => { S.usar(e.target.value); dizer(''); desenhar(); }; q('#setupNome').onchange = e => { mudar(s => { s.nome = e.target.value.trim().slice(0, 30) || s.nome; }); desenhar(); };
  q('#duplicar').onclick = () => { S.novo(); desenhar(); dizer(`Criado: ${S.atual.nome}.`); };
  let certo = 0; q('#zerar').onclick = e => { // setup pronto vira cópia vazia; um seu pede confirmação
    if (!S.pronto && Date.now() - certo > 3500) { certo = Date.now(); e.target.textContent = 'Toque de novo para zerar'; setTimeout(() => { e.target.textContent = 'Zerar tudo'; }, 3500); return; }
    certo = 0; e.target.textContent = 'Zerar tudo'; S.zerar(); desenhar(); dizer(`${S.atual.nome} está vazio, no teclado e no controle. Mapeie um por um ou em sequência.`); };
  let certeza = 0; q('#apagar').onclick = e => { if (Date.now() - certeza > 3500) { certeza = Date.now(); e.target.textContent = 'Toque de novo para apagar'; setTimeout(() => { e.target.textContent = 'Apagar'; }, 3500); return; } certeza = 0; e.target.textContent = 'Apagar'; S.apagar(); desenhar(); dizer('Setup apagado.'); };
  for (const b of document.querySelectorAll('[data-aba]')) b.onclick = () => { tipo = b.dataset.aba; dizer(''); desenhar(); };
  q('#sequencia').onclick = () => { seq = [...(tipo === 'teclado' ? ['esq', 'dir'] : ['volante']), 'acel', 'freio', 'embreagem', ...(tipo === 'teclado' || S.atual.aj.hReal ? ['g1', 'g2', 'g3', 'g4', 'g5', 'g-1', 'g0'] : []), 'sobe', 'desce', 'ligar', 'freioMao', 'cinto', 'setaE', 'setaD', 'buzina', 'olharE', 'olharD', 'olharT', 'pausa']; capturar(seq[0]); if (!cap) seq = null; };
  q('#zona').oninput = e => mudar(s => { s.aj.zona = +e.target.value; }); q('#curva').oninput = e => mudar(s => { s.aj.curva = +e.target.value; }); q('#pedal').oninput = e => mudar(s => { s.aj.pedal = +e.target.value; }); for (const n of ['zona', 'curva', 'pedal']) q('#' + n).addEventListener('change', desenhar);
  q('#limVol').onchange = e => { mudar(s => { s.aj.limite = e.target.checked; }); desenhar(); }; q('#hreal').onchange = e => { mudar(s => { s.aj.hReal = e.target.checked; }); desenhar(); };
  q('#codigoB').onclick = () => { const d = q('#codigoC'); d.hidden = !d.hidden; q('#codigo').value = S.codigo(); };
  q('#copiar').onclick = async () => { q('#codigo').value = S.codigo(); q('#codigo').select(); try { await navigator.clipboard.writeText(q('#codigo').value); dizer('Código copiado. Cole no outro aparelho.'); } catch { dizer('Selecionei o código. Copie com Ctrl+C.'); } };
  q('#importar').onclick = () => { if (S.importar(q('#codigo').value)) { desenhar(); dizer(`Importado: ${S.atual.nome}.`); q('#codigoC').hidden = true; } else dizer('Esse código não é de um setup do jogo. Confira se copiou inteiro.'); };
  return { abrir, get aberto() { return aberto; } };
}
