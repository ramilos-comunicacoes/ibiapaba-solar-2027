/* Sistema de Gestão Ibiapaba Solar — interface (JavaScript puro, sem dependências). */
'use strict';

/* ================= utilidades ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numf = (n, d = 0) => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n) => numf(n, 2).replace(/,00$/, '') + '%';
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const refTexto = (r) => r ? `${MESES_LONGO[Number(r.slice(5)) - 1]}/${r.slice(0, 4)}` : '';
const refCurta = (r) => r ? `${MESES[Number(r.slice(5)) - 1]}/${r.slice(2, 4)}` : '';
const dataBR = (d) => d ? d.slice(0, 10).split('-').reverse().join('/') : '';
const mesAtual = () => new Date().toISOString().slice(0, 7);
const mesAnterior = (r = mesAtual()) => { const [a, m] = r.split('-').map(Number); const d = new Date(a, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const mesSeguinte = (r = mesAtual()) => { const [a, m] = r.split('-').map(Number); const d = new Date(a, m, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const soDigitos = (s) => String(s || '').replace(/\D/g, '');
const linkZap = (tel, msg) => {
  let d = soDigitos(tel);
  if (!d) return null;
  if (!d.startsWith('55')) d = '55' + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
};

const ICONES = {
  painel: '<path d="M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z"/>',
  associados: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3m-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3m0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5m8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5"/>',
  usinas: '<path d="M3.5 18h17l-2-8h-13zM8 10l-.6 8M12 10v8M16 10l.6 8M4.5 14h15M12 2v3M5.6 4.6l1.5 1.5M18.4 4.6l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  faturamento: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9zM8 13h8v2H8zm0 4h5v2H8z"/>',
  comercial: '<path d="M3 4h18l-7 9v6l-4 2v-8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  assembleias: '<path d="M19 3h-4.18A3 3 0 0 0 12 1a3 3 0 0 0-2.82 2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2m-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2m-2 14-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9z"/>',
  config: '<path d="M19.14 12.94a7 7 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.5.5 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.5.5 0 0 0-.59.22L2.7 8.87a.5.5 0 0 0 .12.61l2.03 1.58a7 7 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54c.05.24.25.42.49.42h3.84c.25 0 .45-.18.49-.42l.36-2.54a7 7 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.5.5 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2"/>',
  escritorio: '<path d="M9 4h6v2H9zM7 4H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-2v3H7zm1 8.5 1.4-1.4 1.6 1.6 3.6-3.6L16 10.5l-5 5z"/>',
  conteudos: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2m6 4v8l6-4z"/>',
  mais: '<path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"/>',
  busca: '<path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"/>',
  baixar: '<path d="M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z"/>',
  zap: '<path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2m5.8 14.07c-.25.69-1.45 1.32-2 1.4-.51.08-1.16.11-1.87-.12-.43-.14-.98-.32-1.69-.62-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07s.77-2.18 1.04-2.48c.27-.3.6-.37.8-.37l.57.01c.18.01.43-.07.68.52.25.6.85 2.07.92 2.22.08.15.12.32.02.52-.1.2-.15.32-.3.5l-.45.52c-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.33 2.4 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.12.08.72-.17 1.4"/>',
  raio: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  casa: '<path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>',
  dinheiro: '<path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4"/>',
  alerta: '<path d="M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z"/>',
};
const icone = (n) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONES[n] || ''}</svg>`;

const ROTULOS = {
  status_assoc: { em_analise: ['Em análise', 'laranja'], ativo: ['Ativo', 'verde'], suspenso: ['Suspenso', 'vermelho'], desligado: ['Desligado', 'cinza'] },
  status_fat: { aberta: ['Em aberto', 'laranja'], paga: ['Paga', 'verde'], cancelada: ['Cancelada', 'cinza'], vencida: ['Vencida', 'vermelho'] },
  status_usina: { projeto: ['Projeto', 'cinza'], construcao: ['Em construção', 'azul'], operando: ['Operando', 'verde'], manutencao: ['Manutenção', 'laranja'], desativada: ['Desativada', 'cinza'] },
  classe: { residencial: 'Residencial', comercial: 'Comercial', rural: 'Rural', industrial: 'Industrial', poder_publico: 'Poder público', outra: 'Outra' },
  categoria: { fundador: 'Fundador', efetivo: 'Efetivo', colaborador: 'Colaborador' },
  etapas: { novo: 'Novos', contato: 'Em contato', proposta: 'Proposta enviada', documentos: 'Documentos', assembleia: 'Aguardando assembleia', convertido: 'Associado', perdido: 'Perdido' },
  papel: { admin: 'Administrador', operador: 'Operador', leitura: 'Somente leitura' },
  area: { diretoria: 'Diretoria', administrativo: 'Administrativo', financeiro: 'Financeiro', comercial: 'Comercial', marketing: 'Marketing', tecnico: 'Técnico', desenvolvimento: 'Desenvolvimento' },
  status_tarefa: { a_fazer: 'A fazer', fazendo: 'Fazendo', aguardando: 'Aguardando alguém', feito: 'Feito' },
  prioridade: { alta: ['Alta', 'vermelho'], normal: ['Normal', 'azul'], baixa: ['Baixa', 'cinza'] },
  formato: { post: 'Post', carrossel: 'Carrossel', reels: 'Reels', story: 'Story', video: 'Vídeo', motion: 'Motion', outro: 'Outro' },
  canal: { instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', tiktok: 'TikTok', youtube: 'YouTube', site: 'Site', outro: 'Outro' },
  status_conteudo: { ideia: 'Ideias', roteiro: 'Roteiro', producao: 'Em produção', revisao: 'Revisão', aprovado: 'Aprovado', agendado: 'Agendado', publicado: 'Publicado' },
  canal_conversa: { whatsapp: 'WhatsApp', instagram: 'Instagram', telefone: 'Telefone', presencial: 'Presencial', email: 'E-mail', outro: 'Outro' },
};
const tag = (grupo, v) => { const r = ROTULOS[grupo][v] || [v, 'cinza']; return `<span class="tag tag--${r[1]}">${esc(r[0])}</span>`; };

/* ================= API ================= */
async function api(caminho, opcoes = {}) {
  const r = await fetch('/api' + caminho, {
    method: opcoes.metodo || 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Ibi': '1' },
    body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
    credentials: 'same-origin',
  });
  const dados = await r.json().catch(() => ({}));
  if (r.status === 401 && caminho !== '/login') { estado.eu = null; desenharLogin(); throw new Error(dados.erro || 'Sessão expirada.'); }
  if (!r.ok) throw new Error(dados.erro || 'Algo deu errado.');
  return dados;
}

function aviso(msg, erro = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (erro ? ' toast--erro' : '');
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), erro ? 6000 : 3500);
}

/* ================= modal e formulários ================= */
// campos: [{ nome, rotulo, tipo: text|number|select|textarea|date|month, opcoes: [[valor, rotulo]], obrigatorio, ajuda, inteiro }]
function formulario(campos, valores = {}) {
  return `<div class="form-grade">${campos.map((c) => {
    const v = valores[c.nome] ?? c.padrao ?? '';
    const req = c.obrigatorio ? 'required' : '';
    const attrs = `name="${c.nome}" id="f_${c.nome}" ${req} ${c.attrs || ''}`;
    let input;
    if (c.tipo === 'select') {
      input = `<select class="entrada" ${attrs}>${c.opcoes.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>`;
    } else if (c.tipo === 'textarea') {
      input = `<textarea class="entrada" ${attrs}>${esc(v)}</textarea>`;
    } else {
      input = `<input class="entrada" type="${c.tipo || 'text'}" value="${esc(v)}" ${attrs} ${c.tipo === 'number' ? 'step="any"' : ''}>`;
    }
    return `<div class="campo ${c.inteiro ? 'inteiro' : ''}"><label for="f_${c.nome}">${esc(c.rotulo)}${c.obrigatorio ? ' *' : ''}</label>${input}${c.ajuda ? `<small>${esc(c.ajuda)}</small>` : ''}</div>`;
  }).join('')}</div>`;
}

function lerForm(form, campos) {
  const d = {};
  for (const c of campos) {
    const el = form.elements[c.nome];
    if (!el) continue;
    let v = el.value.trim();
    if (c.tipo === 'number') v = v === '' ? null : Number(v.replace(',', '.'));
    else if (v === '' && !c.obrigatorio) v = null;
    d[c.nome] = v;
  }
  return d;
}

function abrirModal({ titulo, texto, corpo, botao = 'Salvar', perigo = false, aoEnviar, aoAbrir }) {
  const fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  fundo.innerHTML = `<form class="modal" novalidate>
    <h2>${esc(titulo)}</h2>${texto ? `<p>${texto}</p>` : '<p></p>'}
    <div class="modal__corpo">${corpo || ''}</div>
    <div class="erro-form oculto"></div>
    <div class="form-acoes">
      <button type="button" class="btn btn--claro" data-fechar>Cancelar</button>
      ${botao ? `<button type="submit" class="btn ${perigo ? 'btn--perigo' : 'btn--primario'}">${esc(botao)}</button>` : ''}
    </div></form>`;
  document.body.appendChild(fundo);
  const form = $('form', fundo);
  const fechar = () => { fundo.remove(); document.removeEventListener('keydown', tecla); };
  const tecla = (e) => { if (e.key === 'Escape') fechar(); };
  document.addEventListener('keydown', tecla);
  $('[data-fechar]', fundo).onclick = fechar;
  fundo.addEventListener('mousedown', (e) => { if (e.target === fundo) fechar(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erroEl = $('.erro-form', fundo);
    erroEl.classList.add('oculto');
    const obrig = $$('[required]', form).find((el) => !el.value.trim());
    if (obrig) { erroEl.textContent = 'Preencha os campos obrigatórios.'; erroEl.classList.remove('oculto'); obrig.focus(); return; }
    const btn = $('[type=submit]', form);
    if (btn) btn.disabled = true;
    try {
      const r = await aoEnviar(form);
      if (r !== false) fechar();
    } catch (err) {
      erroEl.textContent = err.message;
      erroEl.classList.remove('oculto');
    } finally { if (btn) btn.disabled = false; }
  });
  if (aoAbrir) aoAbrir(form, fechar);
  setTimeout(() => { const p = $('input:not([type=hidden]), select, textarea', form); if (p) p.focus(); }, 30);
  return { form, fechar };
}

const confirmar = (titulo, texto, botao = 'Confirmar', perigo = true) => new Promise((ok) => {
  abrirModal({ titulo, texto, botao, perigo, aoEnviar: () => ok(true) });
});

/* ================= estado e rotas ================= */
const estado = { eu: null, config: null, cache: {} };
const pode = (papel) => ({ leitura: 1, operador: 2, admin: 3 }[estado.eu?.papel] || 0) >= ({ leitura: 1, operador: 2, admin: 3 }[papel]);

const ROTAS = [
  [/^#\/painel$/, telaPainel, 'painel'],
  [/^#\/associados$/, telaAssociados, 'associados'],
  [/^#\/associados\/(\d+)$/, telaAssociado, 'associados'],
  [/^#\/usinas$/, telaUsinas, 'usinas'],
  [/^#\/usinas\/(\d+)$/, telaUsina, 'usinas'],
  [/^#\/faturamento$/, telaFaturamento, 'faturamento'],
  [/^#\/comercial$/, telaComercial, 'comercial'],
  [/^#\/assembleias$/, telaAssembleias, 'assembleias'],
  [/^#\/assembleias\/(\d+)$/, telaAssembleia, 'assembleias'],
  [/^#\/escritorio$/, telaEscritorio, 'escritorio'],
  [/^#\/conteudos$/, telaConteudos, 'conteudos'],
  [/^#\/config$/, telaConfig, 'config'],
];

async function navegar() {
  if (!estado.eu) return;
  const h = location.hash || '#/painel';
  const rota = ROTAS.find(([re]) => re.test(h));
  if (!rota) { location.hash = '#/painel'; return; }
  const [re, fn, menu] = rota;
  $$('.menu a').forEach((a) => a.classList.toggle('ativo', a.dataset.menu === menu));
  $('.lateral')?.classList.remove('aberta');
  // Cada tela ganha um contêiner próprio: se o usuário trocar de tela antes de uma
  // terminar de carregar, a antiga escreve num elemento que já saiu da página.
  const conteudo = $('#conteudo');
  const alvo = document.createElement('div');
  alvo.innerHTML = '<div class="carregando">Carregando…</div>';
  conteudo.replaceChildren(alvo);
  window.scrollTo(0, 0);
  try {
    await fn(alvo, ...h.match(re).slice(1));
  } catch (e) {
    if (alvo.isConnected) alvo.innerHTML = `<div class="cartao vazio"><strong>Não foi possível abrir esta tela</strong>${esc(e.message)}</div>`;
  }
}
window.addEventListener('hashchange', navegar);
const recarregar = () => navegar();

/* ================= login e estrutura ================= */
function desenharLogin() {
  $('#raiz').innerHTML = `
  <div class="login">
    <section class="login__marca">
      <img src="img/logo-escuro.png" alt="Ibiapaba Solar">
      <div>
        <h1>Gestão da <span>energia compartilhada</span> da Serra.</h1>
        <p>Associados, usinas, rateio de créditos, cobranças e assembleias em um só lugar.</p>
      </div>
      <svg class="login__raios" viewBox="-100 -100 200 200" aria-hidden="true"><g stroke="#FC7C08" stroke-width="5" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${Math.cos(a) * 58}" y1="${Math.sin(a) * 58}" x2="${Math.cos(a) * 92}" y2="${Math.sin(a) * 92}"/>`; }).join('')}</g><circle r="44" fill="none" stroke="#FC7C08" stroke-width="6"/></svg>
    </section>
    <section class="login__form">
      <form class="login__card" id="form-login">
        <h2>Entrar</h2>
        <p>Use o e-mail e a senha cadastrados pela diretoria.</p>
        <div class="campo"><label for="l_email">E-mail</label><input class="entrada" id="l_email" name="email" type="email" autocomplete="username" required></div>
        <div class="campo mt"><label for="l_senha">Senha</label><input class="entrada" id="l_senha" name="senha" type="password" autocomplete="current-password" required></div>
        <div class="erro-form oculto"></div>
        <button class="btn btn--primario btn--cheio mt" type="submit">Entrar</button>
      </form>
    </section>
  </div>`;
  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const err = $('.erro-form', f);
    err.classList.add('oculto');
    try {
      estado.eu = await api('/login', { metodo: 'POST', corpo: { email: f.email.value, senha: f.senha.value } });
      iniciarApp();
    } catch (ex) { err.textContent = ex.message; err.classList.remove('oculto'); }
  });
}

function iniciarApp() {
  const itens = [
    ['painel', 'Painel', '#/painel'], ['associados', 'Associados', '#/associados'], ['usinas', 'Usinas e rateio', '#/usinas'],
    ['faturamento', 'Cobranças', '#/faturamento'], ['comercial', 'Funil comercial', '#/comercial'], ['assembleias', 'Assembleias e atas', '#/assembleias'],
    ['escritorio', 'Escritório e tarefas', '#/escritorio'], ['conteudos', 'Conteúdo e posts', '#/conteudos'],
    ['config', 'Configurações', '#/config'],
  ];
  $('#raiz').innerHTML = `
  <div class="barra-celular"><img src="img/logo-escuro.png" alt="Ibiapaba Solar"><button id="abrir-menu" aria-label="Abrir menu">☰</button></div>
  <div class="app">
    <aside class="lateral">
      <a class="lateral__logo" href="#/painel"><img src="img/logo-escuro.png" alt="Ibiapaba Solar"></a>
      <nav class="menu">${itens.map(([k, t, h]) => `<a href="${h}" data-menu="${k}">${icone(k)}<span>${t}</span>${k === 'comercial' ? '<span class="badge oculto" id="badge-leads"></span>' : ''}</a>`).join('')}</nav>
      <div class="lateral__rodape"><strong>${esc(estado.eu.nome)}</strong><span>${esc(ROTULOS.papel[estado.eu.papel] || estado.eu.papel)}</span><br><button id="sair">Sair</button><small class="versao" id="versao"></small></div>
    </aside>
    <main class="conteudo" id="conteudo"></main>
  </div>`;
  $('#sair').onclick = async () => { await api('/logout', { metodo: 'POST' }).catch(() => {}); estado.eu = null; desenharLogin(); };
  $('#abrir-menu').onclick = () => $('.lateral').classList.toggle('aberta');
  atualizarBadge();
  api('/versao').then((v) => { const e = $('#versao'); if (e) e.textContent = `Versão ${v.versao}`; }).catch(() => {});
  navegar();
}

async function atualizarBadge() {
  try {
    const leads = await api('/leads');
    const n = leads.filter((l) => l.etapa === 'novo').length;
    const b = $('#badge-leads');
    if (b) { b.textContent = n; b.classList.toggle('oculto', !n); }
  } catch { /* sem permissão ou offline */ }
}

/* ================= componentes ================= */
function rosca(percentual, rotulo = 'ocupado', tamanho = 132) {
  const r = 52, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, Number(percentual) || 0));
  const cor = p >= 99.99 ? '#1E8E5A' : '#FC7C08';
  return `<div class="rosca" style="width:${tamanho}px;height:${tamanho}px">
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#E3E7EA" stroke-width="14"/>
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="${cor}" stroke-width="14" stroke-linecap="round" stroke-dasharray="0 ${c}" data-alvo="${(p / 100) * c} ${c}"/></svg>
    <div class="rosca__centro"><div><strong>${pct(p)}</strong><span>${esc(rotulo)}</span></div></div></div>`;
}
function animarRoscas(el) {
  requestAnimationFrame(() => requestAnimationFrame(() => $$('circle[data-alvo]', el).forEach((c) => c.setAttribute('stroke-dasharray', c.dataset.alvo))));
}
const vazio = (titulo, texto, botao = '') => `<div class="vazio"><strong>${esc(titulo)}</strong>${esc(texto)}${botao ? `<div class="mt">${botao}</div>` : ''}</div>`;
const seletorMes = (id, valor) => `<input type="month" class="entrada" id="${id}" value="${valor}" style="width:auto">`;

/* ================= PAINEL ================= */
async function telaPainel(el) {
  const p = await api('/painel');
  const ativos = p.associados.ativo || 0;
  const analise = p.associados.em_analise || 0;
  const capTotal = p.usinas.reduce((s, u) => s + (u.potencia_kwp || 0), 0);
  const ocupMedia = p.usinas.length ? p.usinas.reduce((s, u) => s + u.ocupado * (u.potencia_kwp || 1), 0) / p.usinas.reduce((s, u) => s + (u.potencia_kwp || 1), 0) : 0;
  const maxSerie = Math.max(1, ...p.serie.map((s) => s.cobrado));
  const novos = p.funil.novo || 0;
  const hora = new Date().getHours();
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';

  el.innerHTML = `
  <div class="topo"><div><h1>${saud}, ${esc(estado.eu.nome.split(' ')[0])}</h1><p>Visão geral da associação em ${refTexto(p.referencia)}.</p></div>
    <div class="topo__acoes">${pode('operador') ? `<a class="btn btn--claro" href="#/comercial">${icone('comercial')} Funil</a><a class="btn btn--primario" href="#/faturamento">${icone('faturamento')} Cobranças do mês</a>` : ''}</div></div>

  <div class="grade g4">
    <div class="cartao kpi kpi--destaque"><span class="kpi__icone">${icone('associados')}</span><div class="kpi__rotulo">Associados ativos</div><div class="kpi__valor">${ativos}</div><div class="kpi__extra">${analise} em análise · ${p.unidades} unidades consumidoras</div></div>
    <div class="cartao kpi"><span class="kpi__icone">${icone('usinas')}</span><div class="kpi__rotulo">Ocupação das usinas</div><div class="kpi__valor">${pct(ocupMedia)}</div><div class="kpi__extra">${p.usinas.length} usina(s) · ${numf(capTotal, 1)} kWp</div></div>
    <div class="cartao kpi"><span class="kpi__icone">${icone('dinheiro')}</span><div class="kpi__rotulo">Cobrado em ${refCurta(p.faturamento.referencia)}</div><div class="kpi__valor">${brl(p.faturamento.total)}</div><div class="kpi__extra">${brl(p.faturamento.pago)} recebido · ${p.faturamento.qtd} cobrança(s)</div></div>
    <div class="cartao kpi"><span class="kpi__icone">${icone('alerta')}</span><div class="kpi__rotulo">Em atraso</div><div class="kpi__valor" style="color:${p.vencido.qtd ? 'var(--vermelho)' : 'inherit'}">${brl(p.vencido.total)}</div><div class="kpi__extra">${p.vencido.qtd} cobrança(s) vencida(s)</div></div>
  </div>

  <div class="grade g-2-1 mt">
    <div class="cartao">
      <div class="cartao__titulo"><div><h2>Usinas</h2><p>Percentual da capacidade já destinado aos associados neste mês.</p></div><a class="btn btn--claro btn--mini" href="#/usinas">Ver todas</a></div>
      ${p.usinas.length ? `<div class="grade g2">${p.usinas.map((u) => `
        <a class="usina-card" href="#/usinas/${u.id}" style="text-decoration:none">${rosca(u.ocupado)}
          <div><h3>${esc(u.nome)}</h3>${tag('status_usina', u.status)}
          <dl><dt>Potência</dt><dd>${u.potencia_kwp ? numf(u.potencia_kwp, 1) + ' kWp' : '—'}</dd>
          <dt>Disponível</dt><dd>${pct(100 - u.ocupado)}</dd>
          <dt>Última geração</dt><dd>${u.ultima_leitura ? `${numf(u.ultima_leitura.geracao_kwh)} kWh (${refCurta(u.ultima_leitura.referencia)})` : 'sem registro'}</dd></dl></div></a>`).join('')}</div>`
      : vazio('Nenhuma usina cadastrada', 'Cadastre a primeira usina para começar a distribuir as cotas.', pode('operador') ? `<a class="btn btn--primario" href="#/usinas">${icone('mais')} Cadastrar usina</a>` : '')}
    </div>
    <div class="cartao">
      <div class="cartao__titulo"><div><h2>Funil comercial</h2><p>Interessados em cada etapa.</p></div></div>
      ${['novo', 'contato', 'proposta', 'documentos', 'assembleia'].map((k) => {
        const n = p.funil[k] || 0; const tot = Math.max(1, ...Object.values(p.funil));
        return `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:.88rem;font-weight:600"><span>${ROTULOS.etapas[k]}</span><span>${n}</span></div><div class="progresso"><i style="width:${(n / tot) * 100}%"></i></div></div>`;
      }).join('')}
      ${novos ? `<div class="aviso">${novos} interessado(s) novo(s) esperando contato.</div>` : ''}
    </div>
  </div>

  <div class="grade g3 mt">
    <a class="cartao kpi" href="#/escritorio" style="text-decoration:none"><span class="kpi__icone">${icone('escritorio')}</span><div class="kpi__rotulo">Tarefas abertas</div><div class="kpi__valor">${p.tarefas.abertas}</div><div class="kpi__extra" style="color:${p.tarefas.atrasadas ? 'var(--vermelho)' : 'inherit'}">${p.tarefas.atrasadas} atrasada(s)</div></a>
    <a class="cartao kpi" href="#/comercial" style="text-decoration:none"><span class="kpi__icone">${icone('zap')}</span><div class="kpi__rotulo">Retornos para hoje</div><div class="kpi__valor">${p.retornos}</div><div class="kpi__extra">interessados esperando contato</div></a>
    <a class="cartao kpi" href="#/conteudos" style="text-decoration:none"><span class="kpi__icone">${icone('conteudos')}</span><div class="kpi__rotulo">Posts nos próximos 7 dias</div><div class="kpi__valor">${p.conteudos.length}</div><div class="kpi__extra">${p.conteudos.filter((c) => !['agendado', 'publicado', 'aprovado'].includes(c.status)).length} ainda sem aprovação</div></a>
  </div>

  <div class="grade g-2-1 mt">
    <div class="cartao">
      <div class="cartao__titulo"><div><h2>Cobranças por mês</h2><p>Total cobrado e quanto já foi recebido.</p></div>
        <div class="legenda"><span><i style="background:var(--cinza-2)"></i>Cobrado</span><span><i style="background:var(--laranja)"></i>Recebido</span></div></div>
      ${p.serie.length ? `<div class="barras">${p.serie.map((s) => `
        <div class="barra" title="${refTexto(s.referencia)}: cobrado ${brl(s.cobrado)}, recebido ${brl(s.pago)}">
          <b>${brl(s.cobrado).replace(',00', '')}</b>
          <div class="barra__col" style="height:${Math.max(4, (s.cobrado / maxSerie) * 150)}px"><div class="barra__pago" style="height:${s.cobrado ? (s.pago / s.cobrado) * 100 : 0}%"></div></div>
          <span>${refCurta(s.referencia)}</span></div>`).join('')}</div>`
      : vazio('Sem cobranças ainda', 'Gere as cobranças do mês na tela Cobranças.')}
    </div>
    <div class="cartao">
      <div class="cartao__titulo"><h2>Últimas ações</h2></div>
      ${p.atividades.length ? `<ul class="linha-tempo">${p.atividades.map((a) => `<li><b>${esc(a.acao)}</b>${a.detalhe ? ` — ${esc(a.detalhe)}` : ''}<div class="sub">${esc(a.autor || '')} · ${dataBR(a.quando)} ${a.quando.slice(11, 16)}</div></li>`).join('')}</ul>` : '<p class="sub">Nada registrado ainda.</p>'}
    </div>
  </div>`;
  animarRoscas(el);
}

/* ================= ASSOCIADOS ================= */
const CAMPOS_ASSOC = [
  { nome: 'nome', rotulo: 'Nome completo ou razão social', obrigatorio: true, inteiro: true },
  { nome: 'tipo_pessoa', rotulo: 'Tipo', tipo: 'select', opcoes: [['PF', 'Pessoa física'], ['PJ', 'Pessoa jurídica']] },
  { nome: 'documento', rotulo: 'CPF ou CNPJ' },
  { nome: 'telefone', rotulo: 'WhatsApp' },
  { nome: 'email', rotulo: 'E-mail', tipo: 'email' },
  { nome: 'cidade', rotulo: 'Cidade', attrs: 'list="cidades-serra"' },
  { nome: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: Object.entries(ROTULOS.categoria) },
  { nome: 'endereco', rotulo: 'Endereço', inteiro: true },
  { nome: 'status', rotulo: 'Situação', tipo: 'select', opcoes: Object.entries(ROTULOS.status_assoc).map(([k, v]) => [k, v[0]]) },
  { nome: 'data_admissao', rotulo: 'Data de admissão', tipo: 'date', ajuda: 'Preenchida automaticamente quando a assembleia é registrada.' },
  { nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
];
const CIDADES = ['Tianguá', 'Viçosa do Ceará', 'Ubajara', 'Ibiapina', 'São Benedito', 'Carnaubal', 'Guaraciaba do Norte', 'Croatá'];
const listaCidades = `<datalist id="cidades-serra">${CIDADES.map((c) => `<option value="${c}">`).join('')}</datalist>`;

function modalAssociado(atual, aoSalvar) {
  abrirModal({
    titulo: atual ? 'Editar associado' : 'Novo associado',
    texto: atual ? '' : 'O associado entra "em análise" e fica ativo quando a assembleia aprovar a admissão.',
    corpo: formulario(CAMPOS_ASSOC, atual || { tipo_pessoa: 'PF', categoria: 'efetivo', status: 'em_analise' }) + listaCidades,
    aoEnviar: async (f) => {
      const d = lerForm(f, CAMPOS_ASSOC);
      const r = atual ? await api(`/associados/${atual.id}`, { metodo: 'PATCH', corpo: d }) : await api('/associados', { metodo: 'POST', corpo: d });
      aviso(atual ? 'Associado atualizado.' : 'Associado cadastrado.');
      aoSalvar(r);
    },
  });
}

async function telaAssociados(el) {
  el.innerHTML = `
  <div class="topo"><div><h1>Associados</h1><p>Quem faz parte da associação e recebe parte da energia das usinas.</p></div>
    <div class="topo__acoes">${pode('operador') ? `<button class="btn btn--primario" id="novo">${icone('mais')} Novo associado</button>` : ''}</div></div>
  <div class="filtros">
    <label class="busca">${icone('busca')}<input class="entrada" id="busca" placeholder="Buscar por nome, CPF/CNPJ, cidade ou telefone" aria-label="Buscar"></label>
    <select class="entrada" id="filtro-status" style="width:auto"><option value="">Todas as situações</option>${Object.entries(ROTULOS.status_assoc).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select>
  </div>
  <div class="cartao"><div class="tabela-wrap" id="lista"></div></div>`;
  const carregar = async () => {
    const qs = new URLSearchParams({ busca: $('#busca', el).value, status: $('#filtro-status', el).value });
    const lista = await api('/associados?' + qs);
    $('#lista', el).innerHTML = lista.length ? `<table class="tabela"><thead><tr><th>Associado</th><th>Cidade</th><th>Situação</th><th class="num">UCs</th><th class="num">Cota atual</th><th></th></tr></thead><tbody>
      ${lista.map((a) => `<tr class="link" data-id="${a.id}"><td><div class="forte">${esc(a.nome)}</div><div class="sub">${esc(a.documento || 'sem CPF/CNPJ')} · ${esc(ROTULOS.categoria[a.categoria])}</div></td>
      <td>${esc(a.cidade || '—')}</td><td>${tag('status_assoc', a.status)}</td><td class="num">${a.unidades}</td><td class="num forte">${pct(a.percentual_total)}</td>
      <td class="acoes">${a.faturas_vencidas ? `<span class="tag tag--vermelho">${a.faturas_vencidas} vencida(s)</span>` : ''}</td></tr>`).join('')}</tbody></table>`
      : vazio('Nenhum associado encontrado', $('#busca', el).value ? 'Tente outra busca.' : 'Cadastre o primeiro associado ou converta um interessado do funil.');
    $$('tr[data-id]', el).forEach((tr) => tr.onclick = () => location.hash = `#/associados/${tr.dataset.id}`);
  };
  let t;
  $('#busca', el).oninput = () => { clearTimeout(t); t = setTimeout(carregar, 250); };
  $('#filtro-status', el).onchange = carregar;
  if ($('#novo', el)) $('#novo', el).onclick = () => modalAssociado(null, (a) => location.hash = `#/associados/${a.id}`);
  await carregar();
}

const CAMPOS_UC = [
  { nome: 'numero_uc', rotulo: 'Número da UC (conta Enel)', obrigatorio: true },
  { nome: 'classe', rotulo: 'Classe', tipo: 'select', opcoes: Object.entries(ROTULOS.classe) },
  { nome: 'titular', rotulo: 'Titular na conta de luz', ajuda: 'Deixe em branco se for o próprio associado.' },
  { nome: 'consumo_medio_kwh', rotulo: 'Consumo médio (kWh/mês)', tipo: 'number' },
  { nome: 'cidade', rotulo: 'Cidade', attrs: 'list="cidades-serra"' },
  { nome: 'endereco', rotulo: 'Endereço da unidade' },
  { nome: 'ativa', rotulo: 'Situação', tipo: 'select', opcoes: [['1', 'Ativa'], ['0', 'Inativa']] },
];

function modalUC(associadoId, atual, aoSalvar) {
  abrirModal({
    titulo: atual ? 'Editar unidade consumidora' : 'Nova unidade consumidora',
    texto: 'A unidade consumidora (UC) é a conta de luz que vai receber os créditos da usina.',
    corpo: formulario(CAMPOS_UC, atual || { classe: 'residencial', ativa: '1' }) + listaCidades,
    aoEnviar: async (f) => {
      const d = lerForm(f, CAMPOS_UC);
      d.ativa = Number(d.ativa);
      if (atual) await api(`/unidades/${atual.id}`, { metodo: 'PATCH', corpo: d });
      else await api('/unidades', { metodo: 'POST', corpo: { ...d, associado_id: associadoId } });
      aviso('Unidade consumidora salva.');
      aoSalvar();
    },
  });
}

async function modalCota({ usinaId, associadoId, unidades }, aoSalvar) {
  const usinas = await api('/usinas');
  if (!usinas.length) { aviso('Cadastre uma usina antes de destinar cotas.', true); return; }
  let ucs = unidades;
  let associados = [];
  if (!ucs) {
    associados = (await api('/associados')).filter((a) => a.status !== 'desligado');
  }
  const campos = [
    { nome: 'usina_id', rotulo: 'Usina', tipo: 'select', opcoes: usinas.map((u) => [u.id, `${u.nome} (${pct(100 - u.ocupado)} livre)`]), padrao: usinaId },
    ...(ucs ? [] : [{ nome: 'associado_id', rotulo: 'Associado', tipo: 'select', opcoes: [['', 'Escolha…'], ...associados.map((a) => [a.id, a.nome])], obrigatorio: true }]),
    { nome: 'unidade_id', rotulo: 'Unidade consumidora', tipo: 'select', opcoes: ucs ? ucs.filter((u) => u.ativa).map((u) => [u.id, `UC ${u.numero_uc}`]) : [['', 'Escolha o associado primeiro']], obrigatorio: true },
    { nome: 'percentual', rotulo: 'Percentual da usina (%)', tipo: 'number', obrigatorio: true, ajuda: 'Parte da geração da usina que vai para esta UC.' },
    { nome: 'inicio_vigencia', rotulo: 'Vale a partir de', tipo: 'month', padrao: mesSeguinte(), obrigatorio: true, ajuda: 'Normalmente o mês seguinte à aprovação.' },
    { nome: 'estimativa', rotulo: 'Estimativa', tipo: 'text', attrs: 'readonly tabindex="-1"', inteiro: true },
  ];
  abrirModal({
    titulo: 'Destinar cota de usina',
    texto: 'O total destinado de cada usina nunca passa de 100%. O ideal é aprovar a destinação em assembleia.',
    corpo: formulario(campos),
    botao: 'Destinar',
    aoAbrir: (f) => {
      const atualizarEstimativa = () => {
        const us = usinas.find((u) => String(u.id) === f.usina_id.value);
        const p = Number(String(f.percentual.value).replace(',', '.')) || 0;
        const cfg = estado.config || {};
        if (us && us.geracao_media_kwh && p) {
          const kwh = us.geracao_media_kwh * p / 100;
          const tarifa = Number(cfg.tarifa_referencia_kwh || 0.95);
          f.estimativa.value = `≈ ${numf(kwh)} kWh/mês de créditos, cerca de ${brl(kwh * tarifa)} em energia por mês.`;
        } else f.estimativa.value = us && !us.geracao_media_kwh ? 'Informe a geração média da usina para ver a estimativa.' : '';
      };
      f.percentual.oninput = atualizarEstimativa;
      f.usina_id.onchange = atualizarEstimativa;
      if (f.associado_id) {
        f.associado_id.onchange = async () => {
          const lista = f.associado_id.value ? await api(`/unidades?associado_id=${f.associado_id.value}`) : [];
          const ativas = lista.filter((u) => u.ativa);
          f.unidade_id.innerHTML = ativas.length ? ativas.map((u) => `<option value="${u.id}">UC ${esc(u.numero_uc)}</option>`).join('') : '<option value="">Este associado não tem UC ativa</option>';
        };
      }
    },
    aoEnviar: async (f) => {
      const d = lerForm(f, campos.filter((c) => c.nome !== 'estimativa' && c.nome !== 'associado_id'));
      const r = await api('/cotas', { metodo: 'POST', corpo: d });
      aviso('Cota destinada.');
      r.avisos.forEach((a) => aviso(a, true));
      aoSalvar();
    },
  });
}

async function telaAssociado(el, id) {
  const a = await api(`/associados/${id}`);
  const cfg = estado.config || (estado.config = await api('/config'));
  const vigentes = a.cotas.filter((c) => c.vigente);
  const totalPct = vigentes.reduce((s, c) => s + c.percentual, 0);
  const abertas = a.faturas.filter((f) => f.status === 'aberta');
  const zap = linkZap(a.telefone, `Olá, ${a.nome.split(' ')[0]}! Aqui é da ${cfg.nome_fantasia}.`);
  el.innerHTML = `
  <a class="voltar" href="#/associados">← Associados</a>
  <div class="topo"><div><h1>${esc(a.nome)}</h1><p>${tag('status_assoc', a.status)} &nbsp;${esc(ROTULOS.categoria[a.categoria])} · ${esc(a.cidade || 'cidade não informada')}</p></div>
    <div class="topo__acoes">
      ${zap ? `<a class="btn btn--zap" href="${zap}" target="_blank" rel="noopener">${icone('zap')} WhatsApp</a>` : ''}
      ${pode('operador') ? `<button class="btn btn--claro" id="editar">Editar</button>` : ''}
      ${pode('admin') ? `<button class="btn btn--perigo" id="excluir">Excluir</button>` : ''}
    </div></div>
  <div class="grade g3">
    <div class="cartao kpi kpi--destaque"><div class="kpi__rotulo">Cota vigente</div><div class="kpi__valor">${pct(totalPct)}</div><div class="kpi__extra">${vigentes.length} destinação(ões) ativa(s)</div></div>
    <div class="cartao kpi"><div class="kpi__rotulo">Cobranças em aberto</div><div class="kpi__valor">${brl(abertas.reduce((s, f) => s + f.valor_cobrado, 0))}</div><div class="kpi__extra">${abertas.length} cobrança(s)</div></div>
    <div class="cartao kpi"><div class="kpi__rotulo">Economia gerada</div><div class="kpi__valor" style="color:var(--verde)">${brl(a.faturas.filter((f) => f.status !== 'cancelada').reduce((s, f) => s + (f.valor_creditos - f.valor_cobrado), 0))}</div><div class="kpi__extra">soma das cobranças registradas</div></div>
  </div>
  <div class="grade g-2-1 mt">
    <div>
      <div class="cartao">
        <div class="cartao__titulo"><div><h2>Unidades consumidoras</h2><p>Contas de luz que recebem os créditos.</p></div>${pode('operador') ? `<button class="btn btn--claro btn--mini" id="nova-uc">${icone('mais')} UC</button>` : ''}</div>
        <div class="tabela-wrap">${a.unidades.length ? `<table class="tabela"><thead><tr><th>UC</th><th>Classe</th><th class="num">Consumo médio</th><th>Situação</th><th></th></tr></thead><tbody>
          ${a.unidades.map((u) => `<tr><td class="forte">${esc(u.numero_uc)}<div class="sub">${esc(u.titular || a.nome)}</div></td><td>${esc(ROTULOS.classe[u.classe])}</td><td class="num">${u.consumo_medio_kwh ? numf(u.consumo_medio_kwh) + ' kWh' : '—'}</td>
          <td>${u.ativa ? '<span class="tag tag--verde">Ativa</span>' : '<span class="tag tag--cinza">Inativa</span>'}</td>
          <td class="acoes">${pode('operador') ? `<button class="btn btn--claro btn--mini" data-uc="${u.id}">Editar</button>` : ''}</td></tr>`).join('')}</tbody></table>`
          : vazio('Nenhuma UC cadastrada', 'Cadastre a conta de luz que vai receber os créditos.')}</div>
      </div>
      <div class="cartao mt">
        <div class="cartao__titulo"><div><h2>Cotas nas usinas</h2><p>Percentual de cada usina destinado a este associado.</p></div>${pode('operador') && a.unidades.length ? `<button class="btn btn--primario btn--mini" id="nova-cota">${icone('mais')} Destinar cota</button>` : ''}</div>
        <div class="tabela-wrap">${a.cotas.length ? `<table class="tabela"><thead><tr><th>Usina</th><th>UC</th><th class="num">Percentual</th><th>Vigência</th><th></th></tr></thead><tbody>
          ${a.cotas.map((c) => `<tr><td class="forte">${esc(c.usina)}</td><td>${esc(c.numero_uc)}</td><td class="num forte">${pct(c.percentual)}</td>
          <td>${refCurta(c.inicio_vigencia)} → ${c.fim_vigencia ? refCurta(c.fim_vigencia) : 'sem fim'} ${c.vigente ? '<span class="tag tag--verde">vigente</span>' : c.inicio_vigencia > mesAtual() ? '<span class="tag tag--azul">agendada</span>' : '<span class="tag tag--cinza">encerrada</span>'}</td>
          <td class="acoes">${pode('operador') && !c.fim_vigencia ? `<button class="btn btn--claro btn--mini" data-encerrar="${c.id}">Encerrar</button>` : ''}</td></tr>`).join('')}</tbody></table>`
          : vazio('Sem cotas', a.unidades.length ? 'Destine um percentual de usina para uma das UCs.' : 'Cadastre uma UC primeiro.')}</div>
      </div>
      <div class="cartao mt">
        <div class="cartao__titulo"><h2>Cobranças</h2></div>
        <div class="tabela-wrap">${a.faturas.length ? tabelaFaturas(a.faturas, false) : vazio('Sem cobranças', 'Elas aparecem aqui quando o faturamento do mês é gerado.')}</div>
      </div>
    </div>
    <div class="cartao ficha">
      <div class="cartao__titulo"><h2>Dados</h2></div>
      <dl>
        <dt>${a.tipo_pessoa === 'PJ' ? 'CNPJ' : 'CPF'}</dt><dd>${esc(a.documento || '—')}</dd>
        <dt>WhatsApp</dt><dd>${esc(a.telefone || '—')}</dd>
        <dt>E-mail</dt><dd>${esc(a.email || '—')}</dd>
        <dt>Endereço</dt><dd>${esc(a.endereco || '—')}</dd>
        <dt>Admissão</dt><dd>${dataBR(a.data_admissao) || '—'}</dd>
        <dt>Cadastrado em</dt><dd>${dataBR(a.criado_em)}</dd>
        <dt>Observações</dt><dd style="font-weight:400">${esc(a.observacoes || '—').replace(/\n/g, '<br>')}</dd>
      </dl>
    </div>
  </div>`;
  if ($('#editar', el)) $('#editar', el).onclick = () => modalAssociado(a, recarregar);
  if ($('#excluir', el)) $('#excluir', el).onclick = async () => {
    if (await confirmar('Excluir associado?', `Isso apaga <b>${esc(a.nome)}</b>, as UCs, as cotas e as cobranças dele. Para manter o histórico, prefira mudar a situação para "Desligado".`, 'Excluir de vez')) {
      await api(`/associados/${a.id}`, { metodo: 'DELETE' }); aviso('Associado excluído.'); location.hash = '#/associados';
    }
  };
  if ($('#nova-uc', el)) $('#nova-uc', el).onclick = () => modalUC(a.id, null, recarregar);
  $$('[data-uc]', el).forEach((b) => b.onclick = () => modalUC(a.id, a.unidades.find((u) => u.id == b.dataset.uc), recarregar));
  if ($('#nova-cota', el)) $('#nova-cota', el).onclick = () => modalCota({ unidades: a.unidades }, recarregar);
  $$('[data-encerrar]', el).forEach((b) => b.onclick = () => modalEncerrarCota(b.dataset.encerrar, recarregar));
  ligarAcoesFaturas(el, a.faturas, recarregar);
}

function modalEncerrarCota(id, aoSalvar) {
  const campos = [{ nome: 'fim_vigencia', rotulo: 'Último mês com direito aos créditos', tipo: 'month', padrao: mesAtual(), obrigatorio: true }];
  abrirModal({
    titulo: 'Encerrar cota', texto: 'A partir do mês seguinte, o percentual volta a ficar disponível na usina.', corpo: formulario(campos), botao: 'Encerrar',
    aoEnviar: async (f) => { await api(`/cotas/${id}`, { metodo: 'PATCH', corpo: lerForm(f, campos) }); aviso('Cota encerrada.'); aoSalvar(); },
  });
}

/* ================= USINAS ================= */
const CAMPOS_USINA = [
  { nome: 'nome', rotulo: 'Nome da usina', obrigatorio: true, inteiro: true },
  { nome: 'uc_geradora', rotulo: 'UC geradora (Enel)' },
  { nome: 'status', rotulo: 'Situação', tipo: 'select', opcoes: Object.entries(ROTULOS.status_usina).map(([k, v]) => [k, v[0]]) },
  { nome: 'potencia_kwp', rotulo: 'Potência instalada (kWp)', tipo: 'number' },
  { nome: 'geracao_media_kwh', rotulo: 'Geração média (kWh/mês)', tipo: 'number' },
  { nome: 'cidade', rotulo: 'Cidade', attrs: 'list="cidades-serra"' },
  { nome: 'data_conexao', rotulo: 'Data de conexão', tipo: 'date' },
  { nome: 'endereco', rotulo: 'Endereço', inteiro: true },
  { nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
];
function modalUsina(atual, aoSalvar) {
  abrirModal({
    titulo: atual ? 'Editar usina' : 'Nova usina', corpo: formulario(CAMPOS_USINA, atual || { status: 'operando' }) + listaCidades,
    aoEnviar: async (f) => {
      const d = lerForm(f, CAMPOS_USINA);
      const r = atual ? await api(`/usinas/${atual.id}`, { metodo: 'PATCH', corpo: d }) : await api('/usinas', { metodo: 'POST', corpo: d });
      aviso('Usina salva.'); aoSalvar(r);
    },
  });
}

async function telaUsinas(el) {
  const usinas = await api('/usinas');
  el.innerHTML = `
  <div class="topo"><div><h1>Usinas e rateio</h1><p>Quanto de cada usina já foi destinado aos associados.</p></div>
    <div class="topo__acoes">${pode('operador') ? `<button class="btn btn--primario" id="nova">${icone('mais')} Nova usina</button>` : ''}</div></div>
  ${usinas.length ? `<div class="grade g2">${usinas.map((u) => `
    <a class="cartao usina-card" href="#/usinas/${u.id}" style="text-decoration:none">${rosca(u.ocupado)}
      <div style="flex:1"><h3>${esc(u.nome)}</h3>${tag('status_usina', u.status)}
      <dl><dt>Potência</dt><dd>${u.potencia_kwp ? numf(u.potencia_kwp, 1) + ' kWp' : '—'}</dd><dt>Geração média</dt><dd>${u.geracao_media_kwh ? numf(u.geracao_media_kwh) + ' kWh/mês' : '—'}</dd>
      <dt>UC geradora</dt><dd>${esc(u.uc_geradora || '—')}</dd><dt>Disponível</dt><dd style="color:var(--laranja)">${pct(100 - u.ocupado)}</dd></dl></div></a>`).join('')}</div>`
    : `<div class="cartao">${vazio('Nenhuma usina cadastrada', 'Cadastre a usina com potência e geração média para acompanhar a ocupação.')}</div>`}`;
  animarRoscas(el);
  if ($('#nova', el)) $('#nova', el).onclick = () => modalUsina(null, (u) => location.hash = `#/usinas/${u.id}`);
}

async function telaUsina(el, id, ref) {
  ref = ref || estado.cache['ref-usina'] || mesAtual();
  const u = await api(`/usinas/${id}?referencia=${ref}`);
  const leituraMes = u.leituras.find((l) => l.referencia === ref);
  el.innerHTML = `
  <a class="voltar" href="#/usinas">← Usinas</a>
  <div class="topo"><div><h1>${esc(u.nome)}</h1><p>${tag('status_usina', u.status)} &nbsp;${u.potencia_kwp ? numf(u.potencia_kwp, 1) + ' kWp' : ''} ${u.uc_geradora ? '· UC geradora ' + esc(u.uc_geradora) : ''}</p></div>
    <div class="topo__acoes">${seletorMes('ref', ref)}
      <a class="btn btn--claro" href="/api/usinas/${u.id}/rateio.csv?referencia=${ref}">${icone('baixar')} Lista de rateio</a>
      ${pode('operador') ? `<button class="btn btn--claro" id="editar">Editar</button><button class="btn btn--primario" id="nova-cota">${icone('mais')} Destinar cota</button>` : ''}</div></div>
  <div class="grade g-2-1">
    <div class="cartao">
      <div class="cartao__titulo"><div><h2>Rateio de ${refTexto(ref)}</h2><p>Lista de beneficiários que deve estar cadastrada na distribuidora.</p></div></div>
      <div class="tabela-wrap">${u.rateio.length ? `<table class="tabela"><thead><tr><th>Associado</th><th>UC</th><th class="num">Percentual</th><th class="num">Créditos estimados</th><th>Desde</th><th></th></tr></thead><tbody>
        ${u.rateio.map((c) => `<tr><td><a class="forte" href="#/associados/${c.associado_id}" style="text-decoration:none">${esc(c.associado)}</a><div class="sub">${esc(c.documento || '')}</div></td><td>${esc(c.numero_uc)}</td>
        <td class="num forte">${pct(c.percentual)}</td><td class="num">${(leituraMes || u.geracao_media_kwh) ? numf(((leituraMes ? leituraMes.geracao_kwh : u.geracao_media_kwh) * c.percentual) / 100) + ' kWh' : '—'}</td>
        <td>${refCurta(c.inicio_vigencia)}</td><td class="acoes">${pode('operador') && !c.fim_vigencia ? `<button class="btn btn--claro btn--mini" data-encerrar="${c.id}">Encerrar</button>` : ''}</td></tr>`).join('')}</tbody></table>`
        : vazio('Nenhuma cota neste mês', 'Destine percentuais desta usina às UCs dos associados.')}</div>
      ${u.agendadas.length ? `<div class="aviso mt">Agendadas para os próximos meses: ${u.agendadas.map((c) => `${esc(c.associado)} (${pct(c.percentual)} a partir de ${refCurta(c.inicio_vigencia)})`).join(', ')}.</div>` : ''}
    </div>
    <div>
      <div class="cartao" style="display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center">
        ${rosca(u.ocupado, 'destinado', 170)}
        <div><strong style="font-size:1.1rem">${pct(100 - u.ocupado)} disponível</strong><div class="sub">${u.geracao_media_kwh ? `≈ ${numf(u.geracao_media_kwh * (100 - u.ocupado) / 100)} kWh/mês para novos associados` : 'Informe a geração média para estimar.'}</div></div>
      </div>
      <div class="cartao mt">
        <div class="cartao__titulo"><div><h2>Geração</h2><p>kWh produzidos por mês.</p></div>${pode('operador') ? `<button class="btn btn--claro btn--mini" id="leitura">${icone('mais')} Registrar</button>` : ''}</div>
        ${u.leituras.length ? `<table class="tabela"><tbody>${u.leituras.slice(0, 8).map((l) => `<tr><td>${refTexto(l.referencia)}</td><td class="num forte">${numf(l.geracao_kwh)} kWh</td></tr>`).join('')}</tbody></table>` : '<p class="sub">Nenhuma geração registrada.</p>'}
      </div>
    </div>
  </div>`;
  animarRoscas(el);
  $('#ref', el).onchange = (e) => { estado.cache['ref-usina'] = e.target.value; telaUsina(el, id, e.target.value); };
  if ($('#editar', el)) $('#editar', el).onclick = () => modalUsina(u, () => telaUsina(el, id, ref));
  if ($('#nova-cota', el)) $('#nova-cota', el).onclick = () => modalCota({ usinaId: u.id }, () => telaUsina(el, id, ref));
  $$('[data-encerrar]', el).forEach((b) => b.onclick = () => modalEncerrarCota(b.dataset.encerrar, () => telaUsina(el, id, ref)));
  if ($('#leitura', el)) $('#leitura', el).onclick = () => {
    const campos = [
      { nome: 'referencia', rotulo: 'Mês', tipo: 'month', padrao: leituraMes ? ref : mesAnterior(), obrigatorio: true },
      { nome: 'geracao_kwh', rotulo: 'Geração (kWh)', tipo: 'number', obrigatorio: true },
      { nome: 'observacoes', rotulo: 'Observações', inteiro: true },
    ];
    abrirModal({ titulo: 'Registrar geração do mês', texto: 'Use o relatório do inversor ou a fatura da UC geradora.', corpo: formulario(campos),
      aoEnviar: async (f) => { await api(`/usinas/${u.id}/leituras`, { metodo: 'PUT', corpo: lerForm(f, campos) }); aviso('Geração registrada.'); telaUsina(el, id, ref); } });
  };
}

/* ================= COBRANÇAS ================= */
function tabelaFaturas(lista, mostrarAssoc = true) {
  return `<table class="tabela"><thead><tr>${mostrarAssoc ? '<th>Associado</th>' : '<th>Mês</th>'}<th>UC</th><th class="num">Créditos</th><th class="num">Valor da energia</th><th class="num">Cobrado</th><th>Vencimento</th><th>Situação</th><th></th></tr></thead><tbody>
  ${lista.map((f) => {
    const st = f.status === 'aberta' && (f.vencida || (f.vencimento && f.vencimento < new Date().toISOString().slice(0, 10))) ? 'vencida' : f.status;
    return `<tr><td>${mostrarAssoc ? `<a class="forte" href="#/associados/${f.associado_id}" style="text-decoration:none">${esc(f.associado)}</a><div class="sub">${pct(f.percentual || 0)} · ${esc(f.usina || '')}</div>` : `<span class="forte">${refTexto(f.referencia)}</span>`}</td>
    <td>${esc(f.numero_uc)}</td><td class="num">${numf(f.creditos_kwh)} kWh</td><td class="num">${brl(f.valor_creditos)}</td><td class="num forte">${brl(f.valor_cobrado)}</td>
    <td>${dataBR(f.vencimento)}</td><td>${tag('status_fat', st)}${f.pago_em ? `<div class="sub">em ${dataBR(f.pago_em)}</div>` : ''}</td>
    <td class="acoes">${pode('operador') ? `${f.status === 'aberta' ? `<button class="btn btn--claro btn--mini" data-cobrar="${f.id}" title="Enviar cobrança pelo WhatsApp">${icone('zap')}</button><button class="btn btn--primario btn--mini" data-pagar="${f.id}">Pago</button>` : ''}<button class="btn btn--claro btn--mini" data-ajustar="${f.id}">Ajustar</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table>`;
}

function ligarAcoesFaturas(el, lista, aoSalvar) {
  const achar = (id) => lista.find((f) => String(f.id) === String(id));
  $$('[data-pagar]', el).forEach((b) => b.onclick = () => {
    const f = achar(b.dataset.pagar);
    const campos = [
      { nome: 'pago_em', rotulo: 'Data do pagamento', tipo: 'date', padrao: new Date().toISOString().slice(0, 10), obrigatorio: true },
      { nome: 'forma_pagamento', rotulo: 'Forma', tipo: 'select', opcoes: [['pix', 'Pix'], ['boleto', 'Boleto'], ['dinheiro', 'Dinheiro'], ['transferencia', 'Transferência'], ['cartao', 'Cartão']] },
    ];
    abrirModal({ titulo: 'Dar baixa na cobrança', texto: `${brl(f.valor_cobrado)} de ${refTexto(f.referencia)}.`, corpo: formulario(campos), botao: 'Confirmar pagamento',
      aoEnviar: async (form) => { await api(`/faturas/${f.id}`, { metodo: 'PATCH', corpo: { ...lerForm(form, campos), status: 'paga' } }); aviso('Pagamento registrado.'); aoSalvar(); } });
  });
  $$('[data-ajustar]', el).forEach((b) => b.onclick = () => {
    const f = achar(b.dataset.ajustar);
    const campos = [
      { nome: 'creditos_kwh', rotulo: 'Créditos compensados (kWh)', tipo: 'number', obrigatorio: true, ajuda: 'Valor que aparece na fatura da Enel da UC.' },
      { nome: 'tarifa_kwh', rotulo: 'Tarifa (R$/kWh)', tipo: 'number', obrigatorio: true },
      { nome: 'desconto_percentual', rotulo: 'Desconto (%)', tipo: 'number', obrigatorio: true },
      { nome: 'vencimento', rotulo: 'Vencimento', tipo: 'date' },
      { nome: 'status', rotulo: 'Situação', tipo: 'select', opcoes: [['aberta', 'Em aberto'], ['paga', 'Paga'], ['cancelada', 'Cancelada']] },
      { nome: 'observacoes', rotulo: 'Observações', inteiro: true },
    ];
    abrirModal({ titulo: 'Ajustar cobrança', texto: `${esc(f.associado || '')} — UC ${esc(f.numero_uc)}, ${refTexto(f.referencia)}. O valor é recalculado ao salvar.`, corpo: formulario(campos, f),
      aoEnviar: async (form) => { await api(`/faturas/${f.id}`, { metodo: 'PATCH', corpo: lerForm(form, campos) }); aviso('Cobrança atualizada.'); aoSalvar(); } });
  });
  $$('[data-cobrar]', el).forEach((b) => b.onclick = () => {
    const f = achar(b.dataset.cobrar);
    const cfg = estado.config || {};
    const msg = `Olá, ${(f.associado || '').split(' ')[0]}! Aqui é da ${cfg.nome_fantasia || 'Ibiapaba Solar'}.\n\n` +
      `Sua contribuição de ${refTexto(f.referencia)} (UC ${f.numero_uc}) ficou em *${brl(f.valor_cobrado)}*, com vencimento em ${dataBR(f.vencimento)}.\n` +
      `Créditos de energia recebidos: ${numf(f.creditos_kwh)} kWh (${brl(f.valor_creditos)}). Sua economia: *${brl(f.valor_creditos - f.valor_cobrado)}*.\n\nQualquer dúvida, é só responder aqui.`;
    const link = linkZap(f.telefone, msg);
    if (link) window.open(link, '_blank', 'noopener'); else aviso('Este associado não tem WhatsApp cadastrado.', true);
  });
}

async function telaFaturamento(el, _x, ref) {
  ref = ref || estado.cache['ref-fat'] || mesAnterior();
  estado.config = estado.config || await api('/config');
  const lista = await api(`/faturas?referencia=${ref}`);
  const ativas = lista.filter((f) => f.status !== 'cancelada');
  const tot = (fn) => ativas.filter(fn).reduce((s, f) => s + f.valor_cobrado, 0);
  const cfg = estado.config;
  el.innerHTML = `
  <div class="topo"><div><h1>Cobranças</h1><p>Contribuição mensal de cada UC a partir dos créditos de energia recebidos.</p></div>
    <div class="topo__acoes">${seletorMes('ref', ref)}
      <a class="btn btn--claro" href="/api/faturas.csv?referencia=${ref}">${icone('baixar')} Planilha</a>
      ${pode('operador') ? `<button class="btn btn--primario" id="gerar">${icone('raio')} Gerar cobranças de ${refCurta(ref)}</button>` : ''}</div></div>
  <div class="grade g4">
    <div class="cartao kpi kpi--destaque"><div class="kpi__rotulo">Total do mês</div><div class="kpi__valor">${brl(tot(() => true))}</div><div class="kpi__extra">${ativas.length} cobrança(s)</div></div>
    <div class="cartao kpi"><div class="kpi__rotulo">Recebido</div><div class="kpi__valor" style="color:var(--verde)">${brl(tot((f) => f.status === 'paga'))}</div></div>
    <div class="cartao kpi"><div class="kpi__rotulo">A receber</div><div class="kpi__valor">${brl(tot((f) => f.status === 'aberta' && !f.vencida))}</div></div>
    <div class="cartao kpi"><div class="kpi__rotulo">Vencido</div><div class="kpi__valor" style="color:var(--vermelho)">${brl(tot((f) => f.status === 'aberta' && f.vencida))}</div></div>
  </div>
  <div class="cartao mt">
    <div class="cartao__titulo"><div><h2>${refTexto(ref)}</h2><p>Regra atual: ${cfg.modo_cobranca === 'fixo_percentual' ? `${brl(cfg.valor_por_ponto_percentual)} por ponto percentual de cota` : `valor da energia recebida com ${cfg.desconto_percentual}% de desconto (tarifa de referência ${brl(cfg.tarifa_referencia_kwh)}/kWh)`}. Mude em Configurações.</p></div></div>
    <div class="tabela-wrap">${lista.length ? tabelaFaturas(lista) : vazio('Nenhuma cobrança neste mês', 'Registre a geração das usinas e clique em "Gerar cobranças". O sistema usa o rateio vigente no mês.')}</div>
  </div>`;
  $('#ref', el).onchange = (e) => { estado.cache['ref-fat'] = e.target.value; telaFaturamento(el, null, e.target.value); };
  if ($('#gerar', el)) $('#gerar', el).onclick = async () => {
    try {
      const r = await api('/faturas/gerar', { metodo: 'POST', corpo: { referencia: ref } });
      aviso(`${r.criadas} cobrança(s) criada(s)${r.existentes ? `, ${r.existentes} já existiam` : ''}.`);
      if (r.sem_leitura.length) aviso(`Sem geração registrada em ${refCurta(ref)}: ${r.sem_leitura.join(', ')}. Os créditos ficaram zerados; ajuste depois.`, true);
      telaFaturamento(el, null, ref);
    } catch (e) { aviso(e.message, true); }
  };
  ligarAcoesFaturas(el, lista, () => telaFaturamento(el, null, ref));
}

/* ================= FUNIL COMERCIAL ================= */
const CAMPOS_LEAD = [
  { nome: 'nome', rotulo: 'Nome', obrigatorio: true, inteiro: true },
  { nome: 'telefone', rotulo: 'WhatsApp' },
  { nome: 'cidade', rotulo: 'Cidade', attrs: 'list="cidades-serra"' },
  { nome: 'valor_conta', rotulo: 'Conta de luz média (R$)', tipo: 'number' },
  { nome: 'email', rotulo: 'E-mail', tipo: 'email' },
  { nome: 'instagram', rotulo: 'Instagram', ajuda: 'Ex.: @padariadaserra' },
  { nome: 'etapa', rotulo: 'Etapa', tipo: 'select', opcoes: Object.entries(ROTULOS.etapas) },
  { nome: 'proximo_contato', rotulo: 'Próximo contato', tipo: 'date' },
  { nome: 'responsavel', rotulo: 'Responsável', ajuda: 'Pessoa ou agente que cuida deste contato.' },
  { nome: 'origem', rotulo: 'Origem', tipo: 'select', opcoes: [['manual', 'Cadastro manual'], ['site', 'Site'], ['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['indicacao', 'Indicação'], ['evento', 'Evento']] },
  { nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
];

async function telaComercial(el) {
  const leads = await api('/leads');
  const cfg = estado.config || (estado.config = await api('/config'));
  const desc = Number(cfg.desconto_percentual || 20) / 100;
  const etapas = ['novo', 'contato', 'proposta', 'documentos', 'assembleia', 'convertido', 'perdido'];
  const potencial = leads.filter((l) => !['convertido', 'perdido'].includes(l.etapa)).reduce((s, l) => s + (l.valor_conta || 0), 0);
  el.innerHTML = `
  <div class="topo"><div><h1>Funil comercial</h1><p>Interessados do site, do WhatsApp e de indicações, até virarem associados. Arraste os cartões entre as colunas.</p></div>
    <div class="topo__acoes">${pode('operador') ? `<button class="btn btn--primario" id="novo">${icone('mais')} Novo interessado</button>` : ''}</div></div>
  <div class="grade g3" style="margin-bottom:18px">
    <div class="cartao kpi"><div class="kpi__rotulo">Em negociação</div><div class="kpi__valor">${leads.filter((l) => !['convertido', 'perdido'].includes(l.etapa)).length}</div></div>
    <div class="cartao kpi"><div class="kpi__rotulo">Contas de luz em negociação</div><div class="kpi__valor">${brl(potencial)}</div><div class="kpi__extra">por mês</div></div>
    <div class="cartao kpi kpi--destaque"><div class="kpi__rotulo">Economia que podemos gerar</div><div class="kpi__valor">${brl(potencial * desc)}</div><div class="kpi__extra">por mês, com ${cfg.desconto_percentual}% de desconto</div></div>
  </div>
  <div class="kanban">${etapas.map((e) => {
    const doGrupo = leads.filter((l) => l.etapa === e);
    return `<section class="coluna" data-etapa="${e}"><h3>${ROTULOS.etapas[e]} <span>${doGrupo.length}</span></h3>
      ${doGrupo.map((l) => `<article class="card-lead" draggable="${pode('operador')}" data-id="${l.id}" tabindex="0">
        <strong>${esc(l.nome)}</strong><div class="sub">${esc(l.cidade || 'cidade?')} · ${esc(l.origem || '')}${l.instagram ? ` · ${esc(l.instagram)}` : ''}</div>
        ${l.proximo_contato && !['convertido', 'perdido'].includes(l.etapa) ? `<div class="mt-p">${l.proximo_contato <= hojeISO() ? '<span class="tag tag--vermelho">retornar hoje</span>' : `<span class="tag tag--azul">retornar ${dataBR(l.proximo_contato)}</span>`}</div>` : ''}
        ${l.valor_conta ? `<div class="eco">Conta ${brl(l.valor_conta)} → economia ${brl(l.valor_conta * desc)}/mês</div>` : ''}</article>`).join('')}</section>`;
  }).join('')}</div>`;
  if ($('#novo', el)) $('#novo', el).onclick = () => abrirModal({ titulo: 'Novo interessado', corpo: formulario(CAMPOS_LEAD, { etapa: 'novo', origem: 'manual' }) + listaCidades,
    aoEnviar: async (f) => { await api('/leads', { metodo: 'POST', corpo: lerForm(f, CAMPOS_LEAD) }); aviso('Interessado cadastrado.'); atualizarBadge(); recarregar(); } });

  $$('.card-lead', el).forEach((c) => {
    const abrir = () => modalLead(leads.find((l) => String(l.id) === c.dataset.id));
    c.onclick = abrir;
    c.onkeydown = (e) => { if (e.key === 'Enter') abrir(); };
    c.ondragstart = (e) => { e.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('arrastando'); };
    c.ondragend = () => c.classList.remove('arrastando');
  });
  $$('.coluna', el).forEach((col) => {
    col.ondragover = (e) => { e.preventDefault(); col.classList.add('sobre'); };
    col.ondragleave = () => col.classList.remove('sobre');
    col.ondrop = async (e) => {
      e.preventDefault(); col.classList.remove('sobre');
      const id = e.dataTransfer.getData('text/plain');
      try { await api(`/leads/${id}`, { metodo: 'PATCH', corpo: { etapa: col.dataset.etapa } }); atualizarBadge(); recarregar(); } catch (er) { aviso(er.message, true); }
    };
  });
}

function modalLead(l) {
  const cfg = estado.config || {};
  const zap = linkZap(l.telefone, `Olá, ${l.nome.split(' ')[0]}! Aqui é da ${cfg.nome_fantasia || 'Ibiapaba Solar'}. Vi seu interesse em economizar na conta de luz com a energia solar da Serra. Posso te explicar como funciona?`);
  const { form, fechar } = abrirModal({
    titulo: l.nome, texto: `Cadastrado em ${dataBR(l.criado_em)}${l.associado_id ? ` · <a href="#/associados/${l.associado_id}">ver associado</a>` : ''}`,
    corpo: formulario(CAMPOS_LEAD, l) + listaCidades +
      `<div class="form-acoes" style="justify-content:flex-start;margin-top:14px">${zap ? `<a class="btn btn--zap btn--mini" href="${zap}" target="_blank" rel="noopener">${icone('zap')} Chamar no WhatsApp</a>` : ''}
       ${!l.associado_id && pode('operador') ? '<button type="button" class="btn btn--escuro btn--mini" id="converter">Transformar em associado</button>' : ''}
       ${pode('admin') ? '<button type="button" class="btn btn--perigo btn--mini" id="excluir-lead">Excluir</button>' : ''}</div>
      <div class="conversas"><h3>Conversas</h3>
        ${pode('operador') ? `<div class="conversa-nova"><select class="entrada" id="conv-canal" aria-label="Canal">${Object.entries(ROTULOS.canal_conversa).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
          <input class="entrada" id="conv-resumo" placeholder="O que foi conversado?" aria-label="Resumo da conversa"><button type="button" class="btn btn--claro btn--mini" id="conv-salvar">Registrar</button></div>` : ''}
        <ul class="linha-tempo" id="conv-lista"><li class="sub">Carregando…</li></ul></div>`,
    aoEnviar: async (f) => { await api(`/leads/${l.id}`, { metodo: 'PATCH', corpo: lerForm(f, CAMPOS_LEAD) }); aviso('Interessado atualizado.'); atualizarBadge(); recarregar(); },
  });
  const carregarConversas = async () => {
    const lista = await api(`/leads/${l.id}/interacoes`);
    $('#conv-lista', form).innerHTML = lista.length ? lista.map((i) => `<li><b>${esc(ROTULOS.canal_conversa[i.canal] || i.canal)}</b> — ${esc(i.resumo)}<div class="sub">${esc(i.autor || '')} · ${dataBR(i.quando)} ${i.quando.slice(11, 16)}</div></li>`).join('') : '<li class="sub">Nenhuma conversa registrada.</li>';
  };
  carregarConversas();
  const convSalvar = $('#conv-salvar', form);
  if (convSalvar) convSalvar.onclick = async () => {
    const resumo = $('#conv-resumo', form).value.trim();
    if (!resumo) { $('#conv-resumo', form).focus(); return; }
    try { await api(`/leads/${l.id}/interacoes`, { metodo: 'POST', corpo: { canal: $('#conv-canal', form).value, resumo } }); $('#conv-resumo', form).value = ''; carregarConversas(); aviso('Conversa registrada.'); }
    catch (er) { aviso(er.message, true); }
  };
  const conv = $('#converter', form);
  if (conv) conv.onclick = async () => {
    fechar();
    const campos = [{ nome: 'tipo_pessoa', rotulo: 'Tipo', tipo: 'select', opcoes: [['PF', 'Pessoa física'], ['PJ', 'Pessoa jurídica']] }, { nome: 'documento', rotulo: 'CPF ou CNPJ' }];
    abrirModal({ titulo: 'Transformar em associado', texto: 'O associado entra "em análise". Depois, inclua-o na próxima assembleia para aprovar a admissão e a cota.', corpo: formulario(campos), botao: 'Criar associado',
      aoEnviar: async (f) => { const a = await api(`/leads/${l.id}/converter`, { metodo: 'POST', corpo: lerForm(f, campos) }); aviso('Associado criado. Cadastre a UC dele.'); location.hash = `#/associados/${a.id}`; } });
  };
  const exc = $('#excluir-lead', form);
  if (exc) exc.onclick = async () => { await api(`/leads/${l.id}`, { metodo: 'DELETE' }); fechar(); aviso('Interessado excluído.'); recarregar(); };
}

/* ================= ASSEMBLEIAS ================= */
const CAMPOS_ASSEMB = [
  { nome: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true },
  { nome: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: [['extraordinaria', 'Extraordinária'], ['ordinaria', 'Ordinária']] },
  { nome: 'hora', rotulo: 'Horário de início', tipo: 'time' },
  { nome: 'hora_encerramento', rotulo: 'Horário de encerramento', tipo: 'time' },
  { nome: 'assuntos_gerais', rotulo: 'Assuntos gerais', tipo: 'textarea', inteiro: true },
];

async function telaAssembleias(el) {
  const lista = await api('/assembleias');
  el.innerHTML = `
  <div class="topo"><div><h1>Assembleias e atas</h1><p>Admissão de associados e destinação de percentuais, com a ata gerada no modelo da associação.</p></div>
    <div class="topo__acoes">${pode('operador') ? `<button class="btn btn--primario" id="nova">${icone('mais')} Nova assembleia</button>` : ''}</div></div>
  <div class="cartao"><div class="tabela-wrap">${lista.length ? `<table class="tabela"><thead><tr><th>Data</th><th>Tipo</th><th class="num">Deliberações</th><th>Situação</th><th></th></tr></thead><tbody>
    ${lista.map((s) => `<tr class="link" data-id="${s.id}"><td class="forte">${dataBR(s.data)} ${s.hora ? `<span class="sub">às ${esc(s.hora)}</span>` : ''}</td><td>${s.tipo === 'ordinaria' ? 'Ordinária' : 'Extraordinária'}</td><td class="num">${s.itens}</td>
    <td>${s.status === 'realizada' ? '<span class="tag tag--verde">Realizada</span>' : '<span class="tag tag--laranja">Rascunho</span>'}</td><td class="acoes"><a class="btn btn--claro btn--mini" href="/api/assembleias/${s.id}/ata" target="_blank" onclick="event.stopPropagation()">Ata</a></td></tr>`).join('')}</tbody></table>`
    : vazio('Nenhuma assembleia ainda', 'Crie uma assembleia para aprovar novos associados e destinar percentuais das usinas.')}</div></div>`;
  $$('tr[data-id]', el).forEach((tr) => tr.onclick = () => location.hash = `#/assembleias/${tr.dataset.id}`);
  if ($('#nova', el)) $('#nova', el).onclick = () => abrirModal({ titulo: 'Nova assembleia', corpo: formulario(CAMPOS_ASSEMB, { tipo: 'extraordinaria', data: new Date().toISOString().slice(0, 10) }),
    aoEnviar: async (f) => { const s = await api('/assembleias', { metodo: 'POST', corpo: lerForm(f, CAMPOS_ASSEMB) }); location.hash = `#/assembleias/${s.id}`; } });
}

async function telaAssembleia(el, id) {
  const s = await api(`/assembleias/${id}`);
  const editavel = s.status !== 'realizada' && pode('operador');
  el.innerHTML = `
  <a class="voltar" href="#/assembleias">← Assembleias</a>
  <div class="topo"><div><h1>Assembleia de ${dataBR(s.data)}</h1><p>${s.status === 'realizada' ? '<span class="tag tag--verde">Realizada</span>' : '<span class="tag tag--laranja">Rascunho</span>'} &nbsp;${s.tipo === 'ordinaria' ? 'Ordinária' : 'Extraordinária'}${s.hora ? ' · ' + esc(s.hora) : ''}</p></div>
    <div class="topo__acoes"><a class="btn btn--claro" href="/api/assembleias/${s.id}/ata" target="_blank" rel="noopener">${icone('assembleias')} ${s.status === 'realizada' ? 'Ata' : 'Prévia da ata'}</a>
      ${editavel ? `<button class="btn btn--claro" id="editar">Editar</button><button class="btn btn--primario" id="realizar">Registrar como realizada</button>` : ''}</div></div>
  ${s.status !== 'realizada' ? '<div class="aviso" style="margin-bottom:18px">Ao registrar como realizada, os associados listados ficam <b>ativos</b> e as cotas entram no rateio a partir do mês seguinte à assembleia.</div>' : ''}
  <div class="cartao">
    <div class="cartao__titulo"><div><h2>Admissões e destinações</h2><p>Primeira e segunda deliberação da ata.</p></div>${editavel ? `<button class="btn btn--primario btn--mini" id="item">${icone('mais')} Incluir associado</button>` : ''}</div>
    <div class="tabela-wrap">${s.itens.length ? `<table class="tabela"><thead><tr><th>Associado</th><th>Usina</th><th>UC</th><th class="num">Percentual</th><th></th></tr></thead><tbody>
      ${s.itens.map((i) => `<tr><td class="forte">${esc(i.associado)}<div class="sub">${esc(i.documento || 'sem CPF/CNPJ')}</div></td><td>${esc(i.usina || '—')}</td><td>${esc(i.numero_uc || '—')}</td><td class="num forte">${i.percentual ? pct(i.percentual) : '—'}</td>
      <td class="acoes">${editavel ? `<button class="btn btn--perigo btn--mini" data-remover="${i.id}">Remover</button>` : ''}</td></tr>`).join('')}</tbody></table>`
      : vazio('Nenhum associado incluído', 'Inclua os associados que serão admitidos e o percentual de cada um.')}</div>
  </div>
  <div class="cartao mt"><div class="cartao__titulo"><h2>Assuntos gerais</h2></div><p>${esc(s.assuntos_gerais || 'Nenhum registrado.').replace(/\n/g, '<br>')}</p></div>`;

  if ($('#editar', el)) $('#editar', el).onclick = () => abrirModal({ titulo: 'Editar assembleia', corpo: formulario(CAMPOS_ASSEMB, s),
    aoEnviar: async (f) => { await api(`/assembleias/${s.id}`, { metodo: 'PATCH', corpo: lerForm(f, CAMPOS_ASSEMB) }); recarregar(); } });
  $$('[data-remover]', el).forEach((b) => b.onclick = async () => { await api(`/assembleias/${s.id}/itens/${b.dataset.remover}`, { metodo: 'DELETE' }); recarregar(); });
  if ($('#realizar', el)) $('#realizar', el).onclick = async () => {
    if (!(await confirmar('Registrar assembleia como realizada?', `${s.itens.length} associado(s) ficarão ativos e as cotas entram no rateio. Depois disso a assembleia não pode mais ser alterada.`, 'Registrar', false))) return;
    try {
      const r = await api(`/assembleias/${s.id}/realizar`, { metodo: 'POST' });
      aviso(`Assembleia registrada. Cotas valem a partir de ${refTexto(r.inicio_vigencia)}.`);
      r.avisos.forEach((a) => aviso(a, true));
      recarregar();
    } catch (e) { aviso(e.message, true); }
  };
  if ($('#item', el)) $('#item', el).onclick = async () => {
    const [assocs, usinas] = await Promise.all([api('/associados'), api('/usinas')]);
    const campos = [
      { nome: 'associado_id', rotulo: 'Associado', tipo: 'select', obrigatorio: true, inteiro: true, opcoes: [['', 'Escolha…'], ...assocs.filter((a) => a.status !== 'desligado').map((a) => [a.id, `${a.nome}${a.status === 'em_analise' ? ' (em análise)' : ''}`])] },
      { nome: 'usina_id', rotulo: 'Usina', tipo: 'select', opcoes: [['', 'Só admissão, sem cota'], ...usinas.map((u) => [u.id, `${u.nome} (${pct(100 - u.ocupado)} livre)`])] },
      { nome: 'unidade_id', rotulo: 'UC que recebe', tipo: 'select', opcoes: [['', 'Escolha o associado']] },
      { nome: 'percentual', rotulo: 'Percentual (%)', tipo: 'number' },
    ];
    abrirModal({ titulo: 'Incluir na assembleia', corpo: formulario(campos), botao: 'Incluir',
      aoAbrir: (f) => {
        f.associado_id.onchange = async () => {
          const ucs = f.associado_id.value ? (await api(`/unidades?associado_id=${f.associado_id.value}`)).filter((u) => u.ativa) : [];
          f.unidade_id.innerHTML = ucs.length ? ucs.map((u) => `<option value="${u.id}">UC ${esc(u.numero_uc)}</option>`).join('') : '<option value="">Sem UC cadastrada</option>';
        };
      },
      aoEnviar: async (f) => {
        const d = lerForm(f, campos);
        if (d.usina_id && (!d.percentual || !d.unidade_id)) throw new Error('Para destinar cota, escolha a UC e informe o percentual.');
        await api(`/assembleias/${s.id}/itens`, { metodo: 'POST', corpo: d }); recarregar();
      } });
  };
}

/* ================= quadro genérico (arrastar entre colunas) ================= */
function quadro(el, { colunas, rotulos, itens, campo, cartao, aoAbrir, aoMover }) {
  const alvo = $('.kanban', el);
  alvo.innerHTML = colunas.map((c) => {
    const grupo = itens.filter((i) => i[campo] === c);
    return `<section class="coluna" data-col="${c}"><h3>${esc(rotulos[c])} <span>${grupo.length}</span></h3>
      ${grupo.map((i) => `<article class="card-lead" draggable="${pode('operador')}" data-id="${i.id}" tabindex="0">${cartao(i)}</article>`).join('')}</section>`;
  }).join('');
  $$('.card-lead', alvo).forEach((c) => {
    const item = itens.find((i) => String(i.id) === c.dataset.id);
    c.onclick = () => aoAbrir(item);
    c.onkeydown = (e) => { if (e.key === 'Enter') aoAbrir(item); };
    c.ondragstart = (e) => { e.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('arrastando'); };
    c.ondragend = () => c.classList.remove('arrastando');
  });
  $$('.coluna', alvo).forEach((col) => {
    col.ondragover = (e) => { e.preventDefault(); col.classList.add('sobre'); };
    col.ondragleave = () => col.classList.remove('sobre');
    col.ondrop = async (e) => {
      e.preventDefault(); col.classList.remove('sobre');
      try { await aoMover(e.dataTransfer.getData('text/plain'), col.dataset.col); } catch (er) { aviso(er.message, true); }
    };
  });
}

/* ================= ESCRITÓRIO (tarefas) ================= */
const CAMPOS_TAREFA = [
  { nome: 'titulo', rotulo: 'O que precisa ser feito', obrigatorio: true, inteiro: true },
  { nome: 'area', rotulo: 'Área', tipo: 'select', opcoes: Object.entries(ROTULOS.area) },
  { nome: 'responsavel', rotulo: 'Responsável', ajuda: 'Pessoa ou agente de IA.' },
  { nome: 'prioridade', rotulo: 'Prioridade', tipo: 'select', opcoes: Object.entries(ROTULOS.prioridade).map(([k, v]) => [k, v[0]]) },
  { nome: 'prazo', rotulo: 'Prazo', tipo: 'date' },
  { nome: 'status', rotulo: 'Situação', tipo: 'select', opcoes: Object.entries(ROTULOS.status_tarefa) },
  { nome: 'descricao', rotulo: 'Detalhes', tipo: 'textarea', inteiro: true },
];

function modalTarefa(t, aoSalvar) {
  const { form, fechar } = abrirModal({
    titulo: t ? 'Tarefa' : 'Nova tarefa',
    texto: t ? `Criada por ${esc(t.criado_por || '—')} em ${dataBR(t.criado_em)}${t.concluido_em ? ` · concluída em ${dataBR(t.concluido_em)}` : ''}` : 'Tarefas aparecem para a equipe e para os agentes do escritório de IA.',
    corpo: formulario(CAMPOS_TAREFA, t || { area: 'administrativo', prioridade: 'normal', status: 'a_fazer' }) +
      (t && pode('operador') ? '<div class="form-acoes" style="justify-content:flex-start;margin-top:14px"><button type="button" class="btn btn--perigo btn--mini" id="excluir-tarefa">Excluir</button></div>' : ''),
    botao: pode('operador') ? 'Salvar' : '',
    aoEnviar: async (f) => {
      const d = lerForm(f, CAMPOS_TAREFA);
      if (t) await api(`/tarefas/${t.id}`, { metodo: 'PATCH', corpo: d }); else await api('/tarefas', { metodo: 'POST', corpo: d });
      aviso('Tarefa salva.'); aoSalvar();
    },
  });
  const exc = $('#excluir-tarefa', form);
  if (exc) exc.onclick = async () => { await api(`/tarefas/${t.id}`, { metodo: 'DELETE' }); fechar(); aviso('Tarefa excluída.'); aoSalvar(); };
}

async function telaEscritorio(el) {
  const area = estado.cache['area-tarefa'] || '';
  const todas = await api('/tarefas' + (area ? `?area=${area}` : ''));
  const hoje = hojeISO();
  const atrasadas = todas.filter((t) => t.status !== 'feito' && t.prazo && t.prazo < hoje).length;
  el.innerHTML = `
  <div class="topo"><div><h1>Escritório e tarefas</h1><p>O que a equipe e os agentes de IA estão fazendo. Arraste os cartões para mudar a situação.</p></div>
    <div class="topo__acoes"><select class="entrada" id="filtro-area" style="width:auto" aria-label="Área"><option value="">Todas as áreas</option>${Object.entries(ROTULOS.area).map(([k, v]) => `<option value="${k}" ${k === area ? 'selected' : ''}>${v}</option>`).join('')}</select>
    ${pode('operador') ? `<button class="btn btn--primario" id="nova">${icone('mais')} Nova tarefa</button>` : ''}</div></div>
  ${atrasadas ? `<div class="aviso" style="margin-bottom:18px">${atrasadas} tarefa(s) com prazo vencido.</div>` : ''}
  <div class="kanban"></div>`;
  const recarregarAqui = () => telaEscritorio(el);
  quadro(el, {
    colunas: Object.keys(ROTULOS.status_tarefa), rotulos: ROTULOS.status_tarefa, itens: todas, campo: 'status',
    cartao: (t) => `<strong>${esc(t.titulo)}</strong><div class="sub">${esc(ROTULOS.area[t.area])}${t.responsavel ? ` · ${esc(t.responsavel)}` : ''}</div>
      <div class="mt-p">${tag('prioridade', t.prioridade)} ${t.prazo ? `<span class="tag ${t.status !== 'feito' && t.prazo < hoje ? 'tag--vermelho' : 'tag--cinza'}">${dataBR(t.prazo)}</span>` : ''}</div>`,
    aoAbrir: (t) => modalTarefa(t, recarregarAqui),
    aoMover: async (id, status) => { await api(`/tarefas/${id}`, { metodo: 'PATCH', corpo: { status } }); recarregarAqui(); },
  });
  $('#filtro-area', el).onchange = (e) => { estado.cache['area-tarefa'] = e.target.value; recarregarAqui(); };
  if ($('#nova', el)) $('#nova', el).onclick = () => modalTarefa(null, recarregarAqui);
}

/* ================= CONTEÚDO (marketing) ================= */
const CAMPOS_CONTEUDO = [
  { nome: 'titulo', rotulo: 'Tema do conteúdo', obrigatorio: true, inteiro: true },
  { nome: 'formato', rotulo: 'Formato', tipo: 'select', opcoes: Object.entries(ROTULOS.formato) },
  { nome: 'canal', rotulo: 'Onde publicar', tipo: 'select', opcoes: Object.entries(ROTULOS.canal) },
  { nome: 'status', rotulo: 'Situação', tipo: 'select', opcoes: Object.entries(ROTULOS.status_conteudo) },
  { nome: 'publicar_em', rotulo: 'Data e hora da publicação', tipo: 'datetime-local' },
  { nome: 'objetivo', rotulo: 'Objetivo', inteiro: true, ajuda: 'Ex.: explicar como funciona a cota, atrair interessados de Ubajara.' },
  { nome: 'roteiro', rotulo: 'Roteiro ou texto das telas', tipo: 'textarea', inteiro: true },
  { nome: 'legenda', rotulo: 'Legenda', tipo: 'textarea', inteiro: true },
  { nome: 'hashtags', rotulo: 'Hashtags', inteiro: true },
  { nome: 'link', rotulo: 'Link da arte, vídeo ou post publicado', inteiro: true },
  { nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
];

function modalConteudo(c, aoSalvar) {
  const valores = c ? { ...c, publicar_em: c.publicar_em ? c.publicar_em.replace(' ', 'T').slice(0, 16) : '' } : { formato: 'post', canal: 'instagram', status: 'ideia' };
  const { form, fechar } = abrirModal({
    titulo: c ? c.titulo : 'Novo conteúdo',
    texto: c ? `Criado por ${esc(c.criado_por || '—')} em ${dataBR(c.criado_em)}` : 'Ideias, roteiros e posts agendados ficam no mesmo calendário para a equipe e o agente de marketing.',
    corpo: formulario(CAMPOS_CONTEUDO, valores) +
      (c ? `<div class="form-acoes" style="justify-content:flex-start;margin-top:14px">${c.legenda ? '<button type="button" class="btn btn--claro btn--mini" id="copiar-legenda">Copiar legenda</button>' : ''}${pode('operador') ? '<button type="button" class="btn btn--perigo btn--mini" id="excluir-conteudo">Excluir</button>' : ''}</div>` : ''),
    botao: pode('operador') ? 'Salvar' : '',
    aoEnviar: async (f) => {
      const d = lerForm(f, CAMPOS_CONTEUDO);
      if (d.publicar_em) d.publicar_em = d.publicar_em.replace('T', ' ');
      if (c) await api(`/conteudos/${c.id}`, { metodo: 'PATCH', corpo: d }); else await api('/conteudos', { metodo: 'POST', corpo: d });
      aviso('Conteúdo salvo.'); aoSalvar();
    },
  });
  const cop = $('#copiar-legenda', form);
  if (cop) cop.onclick = () => { navigator.clipboard.writeText([c.legenda, c.hashtags].filter(Boolean).join('\n\n')); aviso('Legenda copiada.'); };
  const exc = $('#excluir-conteudo', form);
  if (exc) exc.onclick = async () => { await api(`/conteudos/${c.id}`, { metodo: 'DELETE' }); fechar(); aviso('Conteúdo excluído.'); aoSalvar(); };
}

async function telaConteudos(el) {
  const todos = await api('/conteudos');
  const hoje = hojeISO();
  const limite = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const proximos = todos.filter((c) => c.publicar_em && c.publicar_em.slice(0, 10) >= hoje && c.publicar_em.slice(0, 10) <= limite && c.status !== 'publicado');
  const semana = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  el.innerHTML = `
  <div class="topo"><div><h1>Conteúdo e posts</h1><p>Do banco de ideias ao post publicado. Arraste os cartões conforme o trabalho anda.</p></div>
    <div class="topo__acoes">${pode('operador') ? `<button class="btn btn--primario" id="novo">${icone('mais')} Novo conteúdo</button>` : ''}</div></div>
  <div class="cartao" style="margin-bottom:18px">
    <div class="cartao__titulo"><div><h2>Próximos 14 dias</h2><p>O que está programado para sair.</p></div></div>
    ${proximos.length ? `<div class="agenda">${proximos.map((c) => { const d = new Date(c.publicar_em.replace(' ', 'T'));
      return `<button type="button" class="agenda__item" data-id="${c.id}"><span class="agenda__dia"><b>${String(d.getDate()).padStart(2, '0')}</b>${semana[d.getDay()]}</span>
        <span><strong>${esc(c.titulo)}</strong><span class="sub">${esc(ROTULOS.formato[c.formato])} · ${esc(ROTULOS.canal[c.canal])} · ${c.publicar_em.slice(11, 16)}</span></span>
        <span class="tag ${['aprovado', 'agendado'].includes(c.status) ? 'tag--verde' : 'tag--laranja'}">${esc(ROTULOS.status_conteudo[c.status])}</span></button>`; }).join('')}</div>`
      : '<p class="sub">Nada programado. Peça ideias ao agente de marketing ou crie um conteúdo.</p>'}
  </div>
  <div class="kanban"></div>`;
  const recarregarAqui = () => telaConteudos(el);
  quadro(el, {
    colunas: Object.keys(ROTULOS.status_conteudo), rotulos: ROTULOS.status_conteudo, itens: todos, campo: 'status',
    cartao: (c) => `<strong>${esc(c.titulo)}</strong><div class="sub">${esc(ROTULOS.formato[c.formato])} · ${esc(ROTULOS.canal[c.canal])}</div>
      ${c.publicar_em ? `<div class="mt-p"><span class="tag tag--azul">${dataBR(c.publicar_em)} ${c.publicar_em.slice(11, 16)}</span></div>` : ''}`,
    aoAbrir: (c) => modalConteudo(c, recarregarAqui),
    aoMover: async (id, status) => { await api(`/conteudos/${id}`, { metodo: 'PATCH', corpo: { status } }); recarregarAqui(); },
  });
  $$('.agenda__item', el).forEach((b) => b.onclick = () => modalConteudo(todos.find((c) => String(c.id) === b.dataset.id), recarregarAqui));
  if ($('#novo', el)) $('#novo', el).onclick = () => modalConteudo(null, recarregarAqui);
}

/* ================= CONFIGURAÇÕES ================= */
async function telaConfig(el, _x, aba) {
  aba = aba || estado.cache['aba-config'] || 'associacao';
  const cfg = estado.config = await api('/config');
  const abas = [['associacao', 'Associação'], ['cobranca', 'Regras de cobrança'], ...(pode('admin') ? [['usuarios', 'Usuários'], ['integracoes', 'Integrações e IA']] : []), ['senha', 'Minha senha'], ['historico', 'Histórico']];
  el.innerHTML = `<div class="topo"><div><h1>Configurações</h1><p>Dados da associação, regras e acessos.</p></div></div>
    <div class="abas">${abas.map(([k, t]) => `<button data-aba="${k}" class="${k === aba ? 'ativa' : ''}">${t}</button>`).join('')}</div><div id="aba"></div>`;
  $$('[data-aba]', el).forEach((b) => b.onclick = () => { estado.cache['aba-config'] = b.dataset.aba; telaConfig(el, null, b.dataset.aba); });
  const alvo = $('#aba', el);
  const admin = pode('admin');

  const salvarCfg = (campos) => async (e) => {
    e.preventDefault();
    try { estado.config = await api('/config', { metodo: 'PATCH', corpo: lerForm(e.target, campos) }); aviso('Configurações salvas.'); } catch (er) { aviso(er.message, true); }
  };

  if (aba === 'associacao') {
    const campos = [
      { nome: 'razao_social', rotulo: 'Razão social' }, { nome: 'nome_fantasia', rotulo: 'Nome fantasia' }, { nome: 'cnpj', rotulo: 'CNPJ' },
      { nome: 'distribuidora', rotulo: 'Distribuidora' }, { nome: 'endereco_sede', rotulo: 'Endereço da sede (usado nas atas)', inteiro: true },
      { nome: 'endereco_comercial', rotulo: 'Endereço comercial', inteiro: true }, { nome: 'cidade_foro', rotulo: 'Cidade das atas' },
      { nome: 'telefone', rotulo: 'Telefone' }, { nome: 'whatsapp', rotulo: 'WhatsApp (só números, com 55)' }, { nome: 'email', rotulo: 'E-mail' }, { nome: 'site', rotulo: 'Site' },
      { nome: 'mandato', rotulo: 'Mandato da diretoria' },
      { nome: 'presidente_nome', rotulo: 'Presidente' }, { nome: 'presidente_cpf', rotulo: 'CPF da presidente' },
      { nome: 'vice_nome', rotulo: 'Vice-presidente' }, { nome: 'vice_cpf', rotulo: 'CPF do vice' },
      { nome: 'tesoureira_nome', rotulo: 'Secretária/tesoureira' }, { nome: 'tesoureira_cpf', rotulo: 'CPF da tesoureira' },
    ];
    alvo.innerHTML = `<form class="cartao">${formulario(campos, cfg)}${admin ? '<div class="form-acoes"><button class="btn btn--primario">Salvar</button></div>' : ''}</form>`;
    if (!admin) $$('input,select', alvo).forEach((i) => i.disabled = true);
    $('form', alvo).onsubmit = salvarCfg(campos);
  }

  if (aba === 'cobranca') {
    const campos = [
      { nome: 'modo_cobranca', rotulo: 'Como calcular a contribuição', tipo: 'select', inteiro: true, opcoes: [['desconto', 'Valor da energia recebida menos um desconto'], ['fixo_percentual', 'Valor fixo por ponto percentual de cota']] },
      { nome: 'desconto_percentual', rotulo: 'Desconto ao associado (%)', tipo: 'number' },
      { nome: 'tarifa_referencia_kwh', rotulo: 'Tarifa de referência (R$/kWh)', tipo: 'number', ajuda: 'Tarifa da Enel com impostos, usada quando a cobrança é gerada.' },
      { nome: 'valor_por_ponto_percentual', rotulo: 'Valor por ponto percentual (R$)', tipo: 'number', ajuda: 'Só para o modo de valor fixo.' },
      { nome: 'dia_vencimento', rotulo: 'Dia de vencimento', tipo: 'number', ajuda: 'No mês seguinte ao de referência.' },
      { nome: 'max_percentual_por_titular', rotulo: 'Alerta de concentração por titular (%)', tipo: 'number', ajuda: 'O sistema avisa quando um associado passa deste percentual de uma usina.' },
    ];
    alvo.innerHTML = `<form class="cartao">
      <div class="aviso" style="margin-bottom:18px">A forma de cobrar a contribuição precisa seguir o Estatuto e a Lei 14.300/2022. Valide a regra escolhida com a assessoria jurídica da associação antes de usar.</div>
      ${formulario(campos, cfg)}${admin ? '<div class="form-acoes"><button class="btn btn--primario">Salvar regras</button></div>' : ''}</form>`;
    if (!admin) $$('input,select', alvo).forEach((i) => i.disabled = true);
    $('form', alvo).onsubmit = salvarCfg(campos);
  }

  if (aba === 'usuarios') {
    const lista = await api('/usuarios');
    alvo.innerHTML = `<div class="cartao"><div class="cartao__titulo"><div><h2>Usuários</h2><p>Quem pode entrar no sistema.</p></div><button class="btn btn--primario btn--mini" id="novo-usuario">${icone('mais')} Usuário</button></div>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Nome</th><th>E-mail</th><th>Acesso</th><th>Situação</th><th></th></tr></thead><tbody>
      ${lista.map((u) => `<tr><td class="forte">${esc(u.nome)}</td><td>${esc(u.email)}</td><td>${esc(ROTULOS.papel[u.papel])}</td><td>${u.ativo ? '<span class="tag tag--verde">Ativo</span>' : '<span class="tag tag--cinza">Bloqueado</span>'}</td>
      <td class="acoes"><button class="btn btn--claro btn--mini" data-usuario="${u.id}">Editar</button></td></tr>`).join('')}</tbody></table></div></div>`;
    const camposU = (novo) => [
      { nome: 'nome', rotulo: 'Nome', obrigatorio: true }, ...(novo ? [{ nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true }] : []),
      { nome: 'papel', rotulo: 'Acesso', tipo: 'select', opcoes: Object.entries(ROTULOS.papel) },
      ...(novo ? [] : [{ nome: 'ativo', rotulo: 'Situação', tipo: 'select', opcoes: [['1', 'Ativo'], ['0', 'Bloqueado']] }]),
      { nome: 'senha', rotulo: novo ? 'Senha inicial' : 'Nova senha (opcional)', tipo: 'password', obrigatorio: novo, ajuda: 'Mínimo de 8 caracteres.' },
    ];
    $('#novo-usuario', el).onclick = () => abrirModal({ titulo: 'Novo usuário', corpo: formulario(camposU(true), { papel: 'operador' }),
      aoEnviar: async (f) => { await api('/usuarios', { metodo: 'POST', corpo: lerForm(f, camposU(true)) }); aviso('Usuário criado.'); telaConfig(el, null, 'usuarios'); } });
    $$('[data-usuario]', alvo).forEach((b) => b.onclick = () => {
      const u = lista.find((x) => String(x.id) === b.dataset.usuario);
      abrirModal({ titulo: `Editar ${u.nome}`, corpo: formulario(camposU(false), { ...u, ativo: String(u.ativo) }),
        aoEnviar: async (f) => { const d = lerForm(f, camposU(false)); d.ativo = Number(d.ativo); await api(`/usuarios/${u.id}`, { metodo: 'PATCH', corpo: d }); aviso('Usuário atualizado.'); telaConfig(el, null, 'usuarios'); } });
    });
  }

  if (aba === 'integracoes') {
    const chaves = await api('/chaves');
    alvo.innerHTML = `<div class="grade g-2-1">
      <div class="cartao"><div class="cartao__titulo"><div><h2>Chaves de API</h2><p>Para o escritório de IA, automações e outros sistemas acessarem os dados.</p></div><button class="btn btn--primario btn--mini" id="nova-chave">${icone('mais')} Chave</button></div>
      <div class="tabela-wrap">${chaves.length ? `<table class="tabela"><thead><tr><th>Nome</th><th>Início</th><th>Acesso</th><th>Último uso</th><th></th></tr></thead><tbody>
      ${chaves.map((c) => `<tr><td class="forte">${esc(c.nome)}</td><td><code>${esc(c.prefixo)}…</code></td><td>${esc(ROTULOS.papel[c.papel])}</td><td>${c.ultimo_uso ? dataBR(c.ultimo_uso) : 'nunca'}</td>
      <td class="acoes">${c.ativo ? `<button class="btn btn--perigo btn--mini" data-revogar="${c.id}">Revogar</button>` : '<span class="tag tag--cinza">Revogada</span>'}</td></tr>`).join('')}</tbody></table>` : vazio('Nenhuma chave', 'Crie uma chave para conectar um agente de IA.')}</div></div>
      <div><div class="cartao kpi--destaque cartao--escuro"><div class="cartao__titulo"><div><h2>Escritório de IA</h2><p>Cria uma chave para cada um dos 6 agentes do OpenBot de uma vez e gera o arquivo de conexão.</p></div></div>
        <button class="btn btn--primario" id="chaves-escritorio">${icone('raio')} Criar chaves do escritório</button>
        <p class="sub mt" style="color:inherit;opacity:.75">Se já existirem, as chaves antigas dos agentes são revogadas e trocadas por novas.</p></div>
      <div class="cartao mt"><div class="cartao__titulo"><h2>Como conectar</h2></div>
        <p class="sub" style="margin-bottom:10px">Toda a API está descrita no padrão OpenAPI, que agentes de IA conseguem ler sozinhos.</p>
        <p><a class="btn btn--claro btn--mini" href="/api/openapi.json" target="_blank">${icone('baixar')} openapi.json</a></p>
        <p class="sub mt">Envie a chave no cabeçalho:<br><code>Authorization: Bearer ibi_…</code></p>
        <p class="sub mt">Formulário do site: <code>POST /api/publico/interesse</code> cria um interessado no funil sem precisar de chave.</p></div></div></div>`;
    $('#chaves-escritorio', el).onclick = async () => {
      if (!(await confirmar('Criar as chaves do escritório de IA?', 'Serão criadas 6 chaves, uma por agente. Chaves antigas dos agentes deixam de funcionar.', 'Criar chaves', false))) return;
      try {
        const r = await api('/chaves/escritorio', { metodo: 'POST' });
        const arquivo = JSON.stringify(r, null, 2);
        const url = URL.createObjectURL(new Blob([arquivo], { type: 'application/json' }));
        abrirModal({ titulo: 'Baixe o arquivo de conexão agora', botao: '',
          texto: 'As chaves só aparecem desta vez. Salve o arquivo como <b>agentes.json</b> na pasta <b>.ibiapaba</b> dentro da sua pasta de usuário (ex.: C:\\Users\\seu-nome\\.ibiapaba\\agentes.json). Não envie esse arquivo para ninguém.',
          corpo: `<a class="btn btn--primario" href="${url}" download="agentes.json">${icone('baixar')} Baixar agentes.json</a>` });
        telaConfig(el, null, 'integracoes');
      } catch (er) { aviso(er.message, true); }
    };
    $('#nova-chave', el).onclick = () => {
      const campos = [{ nome: 'nome', rotulo: 'Nome da integração', obrigatorio: true, padrao: 'Escritório de IA' }, { nome: 'papel', rotulo: 'Acesso', tipo: 'select', opcoes: [['leitura', 'Somente leitura'], ['operador', 'Operador (pode cadastrar e atualizar)'], ['admin', 'Administrador']] }];
      abrirModal({ titulo: 'Nova chave de API', texto: 'Dê só o acesso necessário. Comece com "Somente leitura".', corpo: formulario(campos), botao: 'Criar chave',
        aoEnviar: async (f) => {
          const r = await api('/chaves', { metodo: 'POST', corpo: lerForm(f, campos) });
          abrirModal({ titulo: 'Copie a chave agora', texto: 'Ela não vai aparecer de novo. Guarde num lugar seguro.', corpo: `<div class="chave-nova">${esc(r.chave)}</div><button type="button" class="btn btn--claro btn--mini" id="copiar">Copiar</button>`, botao: '',
            aoAbrir: (fm) => { $('#copiar', fm).onclick = () => { navigator.clipboard.writeText(r.chave); aviso('Chave copiada.'); }; } });
          telaConfig(el, null, 'integracoes');
        } });
    };
    $$('[data-revogar]', alvo).forEach((b) => b.onclick = async () => {
      if (await confirmar('Revogar chave?', 'A integração que usa esta chave para de funcionar na hora.', 'Revogar')) { await api(`/chaves/${b.dataset.revogar}`, { metodo: 'PATCH', corpo: { ativo: 0 } }); telaConfig(el, null, 'integracoes'); }
    });
  }

  if (aba === 'senha') {
    const campos = [{ nome: 'senha_atual', rotulo: 'Senha atual', tipo: 'password', obrigatorio: true }, { nome: 'nova_senha', rotulo: 'Nova senha', tipo: 'password', obrigatorio: true, ajuda: 'Mínimo de 8 caracteres.' }];
    alvo.innerHTML = `<form class="cartao" style="max-width:640px">${formulario(campos)}<div class="form-acoes"><button class="btn btn--primario">Trocar senha</button></div></form>`;
    $('form', alvo).onsubmit = async (e) => { e.preventDefault(); try { await api('/eu/senha', { metodo: 'POST', corpo: lerForm(e.target, campos) }); aviso('Senha trocada.'); e.target.reset(); } catch (er) { aviso(er.message, true); } };
  }

  if (aba === 'historico') {
    const at = await api('/atividades?limite=200');
    alvo.innerHTML = `<div class="cartao"><div class="tabela-wrap"><table class="tabela"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>Detalhe</th></tr></thead><tbody>
      ${at.map((a) => `<tr><td>${dataBR(a.quando)} ${a.quando.slice(11, 16)}</td><td>${esc(a.autor || '')}</td><td class="forte">${esc(a.acao)}</td><td class="sub">${esc(a.detalhe || '')}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
}

/* ================= início ================= */
(async () => {
  try {
    estado.eu = await api('/eu');
    estado.config = await api('/config');
    iniciarApp();
  } catch { desenharLogin(); }
})();
