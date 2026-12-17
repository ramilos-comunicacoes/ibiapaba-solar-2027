// Gera a Ata de Assembleia Geral no modelo da "ATA ATUALIZADA" da associação,
// preenchida com as admissões, as destinações de percentual e o demonstrativo da usina.
'use strict';
const { db, getConfig } = require('./db');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const UN = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
  'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CEN = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

function extenso(n) {
  n = Math.floor(n);
  if (n < 20) return UN[n];
  if (n < 100) return DEZ[Math.floor(n / 10)] + (n % 10 ? ' e ' + UN[n % 10] : '');
  if (n === 100) return 'cem';
  if (n < 1000) return CEN[Math.floor(n / 100)] + (n % 100 ? ' e ' + extenso(n % 100) : '');
  const mil = Math.floor(n / 1000), resto = n % 1000;
  const m = mil === 1 ? 'mil' : extenso(mil) + ' mil';
  if (!resto) return m;
  return m + (resto < 100 || resto % 100 === 0 ? ' e ' : ' ') + extenso(resto);
}

function percentualExtenso(p) {
  const [int, dec] = Number(p).toFixed(2).split('.');
  let s = extenso(Number(int));
  if (Number(dec)) s += ' vírgula ' + extenso(Number(dec));
  return s + ' por cento';
}
const pct = (p) => Number(p).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function gerarAta(id, { rateioUsina, proximoMes }) {
  const cfg = getConfig();
  const s = db.prepare('SELECT * FROM assembleias WHERE id = ?').get(id);
  if (!s) return '<p>Assembleia não encontrada.</p>';
  const itens = db.prepare(`
    SELECT i.*, a.nome, a.documento, us.nome usina, un.numero_uc
    FROM assembleia_itens i JOIN associados a ON a.id = i.associado_id
    LEFT JOIN usinas us ON us.id = i.usina_id LEFT JOIN unidades un ON un.id = i.unidade_id
    WHERE i.assembleia_id = ? ORDER BY a.nome`).all(id);

  const [ano, mes, dia] = s.data.split('-').map(Number);
  const dataExt = `${dia} (${extenso(dia)}) dias do mês de ${MESES[mes - 1]} do ano de ${ano}`;
  const hora = s.hora || '______';
  const cidade = cfg.cidade_foro || 'Tianguá/CE';

  // Demonstrativo: como cada usina envolvida fica a partir do mês seguinte (já com as novas destinações).
  const refDemo = proximoMes(s.data.slice(0, 7));
  const usinaIds = [...new Set(itens.map((i) => i.usina_id).filter(Boolean))];
  if (!usinaIds.length) {
    const todas = db.prepare("SELECT id FROM usinas WHERE status != 'desativada'").all();
    usinaIds.push(...todas.map((u) => u.id));
  }
  const demonstrativos = usinaIds.map((uid) => {
    const usina = db.prepare('SELECT * FROM usinas WHERE id = ?').get(uid);
    const linhas = rateioUsina(uid, refDemo).map((c) => ({ nome: c.associado, documento: c.documento, percentual: c.percentual, uc: c.numero_uc }));
    if (s.status !== 'realizada') {
      for (const i of itens.filter((x) => x.usina_id === uid && x.percentual)) {
        linhas.push({ nome: i.nome, documento: i.documento, percentual: i.percentual, uc: i.numero_uc, novo: true });
      }
    }
    // agrupa por associado
    const porAssoc = new Map();
    for (const l of linhas) {
      const k = l.documento || l.nome;
      const a = porAssoc.get(k) || { nome: l.nome, documento: l.documento, percentual: 0 };
      a.percentual += l.percentual;
      porAssoc.set(k, a);
    }
    const lista = [...porAssoc.values()].sort((a, b) => a.nome.localeCompare(b.nome));
    const distribuido = lista.reduce((t, l) => t + l.percentual, 0);
    return { usina, lista, distribuido };
  });

  const admissoes = itens.length
    ? itens.map((i) => `<p>A Presidente apresentou aos presentes o pedido de ingresso de <b>${esc(i.nome)}</b>, CPF/CNPJ nº <b>${esc(i.documento || '________________')}</b>, como associado(a) da ${esc(cfg.razao_social)}.</p>`).join('')
    : '<p>A Presidente apresentou aos presentes o pedido de ingresso do(a) Sr.(a) ______________________________, CPF/CNPJ nº ____________________, como associado(a) da Associação.</p>';

  const destinacoes = itens.filter((i) => i.percentual).length
    ? itens.filter((i) => i.percentual).map((i) =>
      `<p>Foi deliberada e aprovada a destinação de <b>${pct(i.percentual)}% (${percentualExtenso(i.percentual)})</b> da capacidade de geração compartilhada da usina solar <b>${esc(i.usina || '')}</b> ao(à) associado(a) <b>${esc(i.nome)}</b>${i.numero_uc ? `, a ser destinado à unidade consumidora nº <b>${esc(i.numero_uc)}</b>` : ''}.</p>`).join('')
    : '<p>Foi deliberada e aprovada a destinação de _______ % (________________ por cento) da capacidade de geração compartilhada da usina solar ao associado acima aprovado.</p>';

  const tabelas = demonstrativos.map((d) => `
    <h3 class="tab-titulo">Demonstrativo de distribuição — ${esc(d.usina.nome)}${d.usina.potencia_kwp ? ` (${pct(d.usina.potencia_kwp)} kWp)` : ''}</h3>
    <table>
      <thead><tr><th>Nº</th><th>Associado</th><th>CPF/CNPJ</th><th>Percentual (%)</th></tr></thead>
      <tbody>${d.lista.map((l, i) => `<tr><td>${String(i + 1).padStart(2, '0')}</td><td>${esc(l.nome)}</td><td>${esc(l.documento || '')}</td><td class="num">${pct(l.percentual)} %</td></tr>`).join('') || '<tr><td colspan="4">Nenhum percentual distribuído.</td></tr>'}</tbody>
    </table>
    <table class="resumo">
      <thead><tr><th>Resumo da capacidade da usina</th><th>Percentual</th></tr></thead>
      <tbody>
        <tr><td>Capacidade total da usina</td><td class="num">100,00 %</td></tr>
        <tr><td>Percentual distribuído</td><td class="num">${pct(d.distribuido)} %</td></tr>
        <tr><td>Percentual disponível</td><td class="num">${pct(100 - d.distribuido)} %</td></tr>
      </tbody>
    </table>`).join('');

  const presentes = itens.map((i) => `<tr><td>${esc(i.nome)}</td><td>${esc(i.documento || '')}</td><td></td></tr>`).join('')
    + '<tr><td>&nbsp;</td><td></td><td></td></tr>'.repeat(Math.max(3, 6 - itens.length));

  return `<!DOCTYPE html><html lang="pt-br"><head><meta charset="utf-8">
<title>Ata ${esc(s.data)} — ${esc(cfg.nome_fantasia)}</title>
<style>
  @page { size: A4; margin: 2.2cm 2cm; }
  body { font-family: 'Times New Roman', Georgia, serif; font-size: 12pt; line-height: 1.55; color: #111; max-width: 17cm; margin: 0 auto; padding: 24px; }
  header { text-align: center; border-bottom: 2px solid #0B1F33; padding-bottom: 10px; margin-bottom: 18px; }
  header img { height: 70px; }
  header h1 { font-size: 13pt; margin: 6px 0 2px; letter-spacing: .02em; }
  header p { margin: 0; font-size: 10pt; }
  h2 { text-align: center; font-size: 13pt; margin: 18px 0; }
  h3 { font-size: 11.5pt; margin: 20px 0 6px; }
  p { text-align: justify; margin: 0 0 10px; }
  ol { margin: 0 0 10px 24px; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 14px; font-size: 10.5pt; }
  th, td { border: 1px solid #333; padding: 4px 6px; text-align: left; }
  th { background: #E8ECEF; }
  .num { text-align: right; white-space: nowrap; }
  .resumo { width: 70%; }
  .assinaturas { display: grid; grid-template-columns: 1fr 1fr; gap: 40px 32px; margin-top: 40px; text-align: center; font-size: 10.5pt; }
  .assinaturas div { border-top: 1px solid #111; padding-top: 4px; }
  .barra { position: sticky; top: 0; background: #0B1F33; color: #fff; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; font-family: system-ui, sans-serif; font-size: 14px; }
  .barra button { background: #FC7C08; color: #0B1F33; border: 0; border-radius: 99px; padding: 8px 16px; font-weight: 700; cursor: pointer; }
  @media print { .barra { display: none; } body { padding: 0; } }
</style></head><body>
<div class="barra"><span>${s.status === 'realizada' ? 'Ata da assembleia realizada' : 'Prévia da ata (assembleia ainda em rascunho)'}</span><button onclick="window.print()">Imprimir ou salvar em PDF</button></div>
<header>
  <img src="/img/logo-claro.png" alt="">
  <h1>${esc(cfg.razao_social).toUpperCase()}</h1>
  <p>CNPJ: ${esc(cfg.cnpj)}</p>
  <p>Endereço: ${esc(cfg.endereco_sede)}</p>
</header>
<h2>ATA DE ASSEMBLEIA GERAL ${s.tipo === 'ordinaria' ? 'ORDINÁRIA' : 'EXTRAORDINÁRIA'}</h2>
<p>Aos ${dataExt}, às ${esc(hora)} horas, na sede da ${esc(cfg.razao_social)}, situada no ${esc(cfg.endereco_sede)}, reuniram-se os associados em Assembleia Geral, convocada na forma prevista no Estatuto Social, para deliberarem sobre a seguinte ordem do dia:</p>
<ol>
  <li>Admissão de novo(s) associado(s);</li>
  <li>Deliberação sobre a distribuição dos percentuais da capacidade de geração compartilhada da usina solar;</li>
  <li>Prestação de informações quanto à ocupação da capacidade da usina;</li>
  <li>Assuntos gerais.</li>
</ol>
<p>Assumiu a presidência dos trabalhos a Sra. ${esc(cfg.presidente_nome)}, Presidente da Associação, CPF nº ${esc(cfg.presidente_cpf || '______________')}, que convidou a Sra. ${esc(cfg.tesoureira_nome)}, CPF nº ${esc(cfg.tesoureira_cpf || '______________')}, Secretária/Tesoureira, para secretariar os trabalhos. Também esteve presente o Vice-Presidente, Sr. ${esc(cfg.vice_nome)}, CPF nº ${esc(cfg.vice_cpf || '______________')}.</p>
<p>Constatado o quórum necessário, a Presidente declarou aberta a Assembleia.</p>

<h3>PRIMEIRA DELIBERAÇÃO</h3>
${admissoes}
<p>Após discussão, todos os presentes declararam concordar com a admissão do(s) interessado(s), sendo APROVADA POR UNANIMIDADE sua inclusão no quadro social da Associação, passando a usufruir dos direitos e assumir todas as obrigações previstas no Estatuto Social e demais normas internas.</p>

<h3>SEGUNDA DELIBERAÇÃO</h3>
${destinacoes}
<p>Ficou ainda deliberado que referido percentual poderá ser destinado às unidades consumidoras indicadas pelo associado, observando-se as normas da ANEEL, da concessionária de energia e do Estatuto Social, com vigência a partir de ${MESES[Number(refDemo.slice(5)) - 1]} de ${refDemo.slice(0, 4)}.</p>

<h3>TERCEIRA DELIBERAÇÃO</h3>
<p>A Presidente apresentou aos associados o demonstrativo atualizado da ocupação da capacidade da usina solar, ficando registrado que a distribuição dos percentuais encontra-se da seguinte forma:</p>
${tabelas}
<p>A Assembleia tomou conhecimento do demonstrativo acima, declarando que as informações refletem a situação atual da capacidade de geração compartilhada da Associação.</p>

<h3>ASSUNTOS GERAIS</h3>
<p>${esc(s.assuntos_gerais || 'Não houve.').replace(/\n/g, '<br>')}</p>

<p>Nada mais havendo a tratar, a Presidente encerrou a Assembleia às ${esc(s.hora_encerramento || '______')} horas, determinando que fosse lavrada a presente Ata, a qual, após lida e aprovada, segue assinada pela Presidente, pela Secretária e pelos demais associados presentes.</p>
<p style="text-align:right">${esc(cidade)}, ${dia} de ${MESES[mes - 1]} de ${ano}.</p>

<div class="assinaturas">
  <div>PRESIDENTE<br>${esc(cfg.presidente_nome)}<br>CPF: ${esc(cfg.presidente_cpf || '______________')}</div>
  <div>VICE-PRESIDENTE<br>${esc(cfg.vice_nome)}<br>CPF: ${esc(cfg.vice_cpf || '______________')}</div>
  <div>SECRETÁRIA/TESOUREIRA<br>${esc(cfg.tesoureira_nome)}<br>CPF: ${esc(cfg.tesoureira_cpf || '______________')}</div>
</div>

<h3>ASSOCIADOS PRESENTES</h3>
<table><thead><tr><th>Nome</th><th>CPF</th><th style="width:35%">Assinatura</th></tr></thead><tbody>${presentes}</tbody></table>
</body></html>`;
}

module.exports = { gerarAta, extenso };
