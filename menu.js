// Menus: tela inicial em forma de grade do câmbio, preparação da partida, testes e configurações.
// Funcionam com mouse, toque, teclado (setas, Enter, Esc) e controle (direcional, A, B).
const q = s => document.querySelector(s), todos = (s, e = document) => [...e.querySelectorAll(s)];
export function criarMenu({ ativo, pausado, bloqueado, continuar, aoTrocar }) {
  const capa = q('#capa'), conf = q('#config'), itens = todos('#grade button').sort((a, b) => a.textContent.trim()[0] - b.textContent.trim()[0]), bola = q('#bola'), calmo = matchMedia('(prefers-reduced-motion:reduce)');
  let tela = 'inicio', marcha = 1, volta = null, anim = null;
  // ---- alavanca: sai da marcha, corre pelo neutro e entra na outra ----
  const lugar = m => { const g = q('#trilho').getBoundingClientRect(), b = itens[m - 1].querySelector('.n').getBoundingClientRect(); return [b.left + b.width / 2 - g.left, m % 2 ? 0 : g.height]; };
  function engatar(m, ja) {
    const [x, y] = lugar(m), [x0, y0] = bola.dataset.p?.split(',').map(Number) || [x, y], meio = q('#trilho').getBoundingClientRect().height / 2, T = (a, b) => `translate(${a}px,${b}px)`; itens.forEach((b, i) => b.classList.toggle('on', i === m - 1)); bola.textContent = m; marcha = m; bola.dataset.p = [x, y]; bola.style.transform = T(x, y); anim?.cancel();
    if (!ja && !calmo.matches && (x !== x0 || y !== y0)) anim = bola.animate(x === x0 ? [{ transform: T(x0, y0) }, { transform: T(x, y) }] : [{ transform: T(x0, y0) }, { transform: T(x0, meio), offset: 0.32 }, { transform: T(x, meio), offset: 0.68 }, { transform: T(x, y) }], { duration: x === x0 ? 170 : 260, easing: 'ease-in-out' });
  }
  const medir = () => { if (!capa.hidden && tela === 'inicio') { for (const m of [1, 3]) q('#trilho').style.setProperty('--x' + m, lugar(m)[0] + 'px'); engatar(marcha, true); } };
  itens.forEach((b, i) => { b.addEventListener('focus', () => engatar(i + 1)); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') engatar(i + 1); }); }); new ResizeObserver(medir).observe(capa); document.fonts?.ready.then(medir);
  // ---- telas ----
  const focar = (e, ctx) => { if (e) e.focus({ preventScroll: ctx }); };
  function ir(t) { const antes = tela; tela = t; capa.dataset.tela = t; for (const s of todos('#capa>[data-t]')) s.hidden = s.dataset.t !== t; aoTrocar(t); if (t === 'inicio') { medir(); focar(itens[{ jogar: 0, testes: 1 }[antes] ?? marcha - 1], true); } else { const s = q(`#capa>[data-t=${t}]`); s.querySelector('.rol').scrollTop = 0; focar(s.querySelector('.go'), true); } }
  function aba(n) { for (const b of todos('#abasC button')) { const on = b.dataset.c === n; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } for (const p of todos('#config [data-p]')) p.hidden = p.dataset.p !== n; q('#config .rol').scrollTop = 0; }
  function config(n = 'dirigir') { if (conf.hidden) volta = document.activeElement; conf.hidden = false; capa.inert = q('#pausa').inert = true; aba(n); focar(q('#abasC [aria-selected=true]'), true); if (!ativo()) aoTrocar('config'); }
  function fecharConfig() { conf.hidden = true; capa.inert = q('#pausa').inert = false; if (!ativo()) aoTrocar(tela); focar(volta?.isConnected ? volta : null, true); }
  for (const b of todos('#abasC button')) b.onclick = () => aba(b.dataset.c); for (const b of todos('[data-ir]')) b.onclick = () => ir(b.dataset.ir); for (const b of todos('[data-config]')) b.onclick = () => config(b.dataset.config || undefined); q('#fecharC').onclick = fecharConfig;
  // ---- navegação por direção ----
  const camada = () => bloqueado() ? null : !conf.hidden ? conf : !ativo() ? capa : pausado() ? q('#pausa') : null, vivos = c => todos('button,select,input,summary', c).filter(e => !e.disabled && e.offsetParent !== null);
  const caixa = e => (e.matches('input[type=radio]') ? e.nextElementSibling : e).getBoundingClientRect();
  function mover(dx, dy) {
    const c = camada(); if (!c) return; const L = vivos(c); let a = document.activeElement; if (!c.contains(a) || !L.includes(a)) return focar(c.querySelector('.go') && vivos(c).find(e => e.matches('.go')) || L[0]);
    if (dx && a.matches('input[type=range]')) { dx > 0 ? a.stepUp() : a.stepDown(); a.dispatchEvent(new Event('input', { bubbles: true })); return a.dispatchEvent(new Event('change', { bubbles: true })); }
    if (dx && a.matches('select')) { const o = [...a.options].filter(o => !o.hidden), i = o.indexOf(a.selectedOptions[0]) + dx; if (o[i]) { a.value = o[i].value; a.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    const r = caixa(a); let m = null, menor = 1e9; for (const e of L) { if (e === a) continue; const b = caixa(e), vai = dx ? (dx > 0 ? b.left - r.right : r.left - b.right) : dy > 0 ? b.top - r.bottom : r.top - b.bottom; if (vai < -6) continue; const lado = dx ? Math.max(0, b.top - r.bottom, r.top - b.bottom) : Math.max(0, b.left - r.right, r.left - b.right), cx = dx ? Math.abs(b.top + b.bottom - r.top - r.bottom) / 2 : Math.abs(b.left - r.left); if (dx && lado > 0) continue; const k = Math.max(0, vai) + lado * 2.2 + cx * 0.12; if (k < menor) { menor = k; m = e; } }
    if (m) { focar(m); if (m.closest('#abasC')) m.click(); m.scrollIntoView({ block: 'nearest' }); }
  }
  const usar = () => { const c = camada(), a = document.activeElement; if (!c) return; if (c.contains(a) && a !== c && vivos(c).includes(a)) a.click(); else mover(0, 1); };
  function voltar() { if (!conf.hidden) fecharConfig(); else if (ativo()) continuar(); else if (tela !== 'inicio') ir('inicio'); }
  addEventListener('keydown', e => {
    if (!camada() || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], a = document.activeElement;
    if (d) mover(...d); else if (e.key === 'Escape') { if (!e.repeat) voltar(); } else if (e.key === 'Enter' && !a?.matches('select')) { if (!e.repeat) usar(); } else return; e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  // Controle: chamado a cada quadro com os menus abertos
  let ant = null, prox = 0;
  function controle(g, t) {
    const b = i => !!g.buttons[i]?.pressed, eixo = g.mapping === 'standard' ? g.axes : [0, 0], pad = g.mapping === 'standard', dx = pad && b(15) || eixo[0] > 0.6 ? 1 : pad && b(14) || eixo[0] < -0.6 ? -1 : 0, dy = pad && b(13) || eixo[1] > 0.6 ? 1 : pad && b(12) || eixo[1] < -0.6 ? -1 : 0, n = { a: b(0), b: b(1), s: b(9), d: dx || dy }, o = ant; ant = n; if (!o) return null;
    if (n.d) { if (!o.d || t > prox) { prox = t + (o.d ? 130 : 380); dy ? mover(0, dy) : mover(dx, 0); } } if (n.b && !o.b) return 'b'; if (n.a && !o.a) return 'a'; return n.s && !o.s ? 's' : null;
  }
  return { ir, config, fecharConfig, aba, mover, usar, voltar, controle, soltar() { ant = null; }, get tela() { return tela; }, get configAberta() { return !conf.hidden; } };
}
