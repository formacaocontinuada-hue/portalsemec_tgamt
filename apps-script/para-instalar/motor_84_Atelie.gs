/**
 * Motor CERTIFICADOS_2026 — 84_Atelie.gs (07/12/2026)
 *
 * ATELIÊ DOS COLEGAS — só para a Área do Administrador (só a Roselaine).
 * Guarda a ficha de cada colega (para fazer as artes), as fotos, as artes prontas
 * e os pedidos de arte. A tela fica no GitHub (area-do-administrador); aqui só os dados.
 *
 * Onde fica:
 *  - Planilha "Ateliê dos Colegas" (criada sozinha na pasta do ateliê) com as abas
 *    COLEGAS, PEDIDOS e CONFIG.
 *  - Pasta do ateliê no Drive: a que você escolher na tela (Ajustes → Pasta do Drive).
 *    Dentro dela, uma pasta por colega (usa a que já existir com o mesmo nome) com
 *    as subpastas Fotos, Grupo e Artes.
 *
 * Nada de CPF, endereço ou telefone: só o que serve para a arte.
 *
 * INSTALAR
 *  1. No projeto do motor (CERTIFICADOS_2026): Arquivo → novo script → "84_Atelie" → cole este arquivo.
 *  2. Troque o 83_PortaAdministrador.gs pela versão nova (já tem as funções ATL_ na lista).
 *  3. Rode ATL_conferir uma vez no editor (pede a autorização do Drive) e veja o registro.
 *  4. Implantar → Gerenciar implantações → editar a da Área do Administrador → Nova versão.
 */

const ATL = Object.freeze({
  NOME_PLANILHA: 'Ateliê dos Colegas',
  NOME_PASTA: 'Ateliê dos Colegas',
  PASTA_PORTAL: 'COLE_AQUI_ID_DA_PASTA_PORTAL_SEMEC', // raiz Portal SEMEC (usada se você não escolher outra pasta)
  PROP_PASTA: 'ATL_PASTA_ID',
  PROP_PLANILHA: 'ATL_PLANILHA_ID',
  TIPOS: { pessoa: 'Fotos', grupo: 'Grupo', arte: 'Artes' },
  MAX_BYTES: 8 * 1024 * 1024,
  COL_COLEGAS: ['ID', 'NOME', 'APELIDO', 'SETOR', 'FUNCAO', 'ANIVERSARIO', 'CABELO', 'OLHOS_PELE', 'OCULOS', 'ESTILO', 'CORES', 'GOSTOS', 'OBS', 'SITUACAO', 'PASTA_ID', 'ATUALIZADO'],
  COL_PEDIDOS: ['ID', 'COLEGA_ID', 'QUEM_PEDIU', 'OCASIAO', 'FORMATO', 'PRAZO', 'SITUACAO', 'OBS', 'ATUALIZADO'],
  PROMPT_PADRAO: 'Ilustração estilo anime chibi, corpo inteiro, proporção 2 cabeças, traço limpo e cores suaves, fundo simples claro, formato retrato A4.\n' +
    'Personagem: {APELIDO_OU_NOME}, {FUNCAO} da SEMEC ({SETOR}).\n' +
    'Aparência: cabelo {CABELO}; {OLHOS_PELE}; {OCULOS}.\n' +
    'Roupa e estilo: {ESTILO}. Cores preferidas: {CORES}.\n' +
    'Detalhes que combinam com a pessoa: {GOSTOS}.\n' +
    'Ocasião: {OCASIAO}.\n' +
    'Use a foto anexada só como referência de traços; expressão alegre e acolhedora, sem texto na imagem.'
});

/* ============================== BASE ============================== */

function ATL_props_() { return PropertiesService.getScriptProperties(); }

function ATL_pasta_() {
  const id = ATL_props_().getProperty(ATL.PROP_PASTA);
  if (id) { try { return DriveApp.getFolderById(id); } catch (_) { /* pasta apagada: cria de novo */ } }
  const raiz = DriveApp.getFolderById(ATL.PASTA_PORTAL);
  const it = raiz.getFoldersByName(ATL.NOME_PASTA);
  const p = it.hasNext() ? it.next() : raiz.createFolder(ATL.NOME_PASTA);
  ATL_props_().setProperty(ATL.PROP_PASTA, p.getId());
  return p;
}

function ATL_planilha_() {
  const id = ATL_props_().getProperty(ATL.PROP_PLANILHA);
  if (id) { try { return SpreadsheetApp.openById(id); } catch (_) { /* recria */ } }
  const pasta = ATL_pasta_();
  const it = pasta.getFilesByName(ATL.NOME_PLANILHA);
  let ss;
  if (it.hasNext()) ss = SpreadsheetApp.open(it.next());
  else { ss = SpreadsheetApp.create(ATL.NOME_PLANILHA); DriveApp.getFileById(ss.getId()).moveTo(pasta); }
  ATL_props_().setProperty(ATL.PROP_PLANILHA, ss.getId());
  ATL_aba_(ss, 'COLEGAS', ATL.COL_COLEGAS); ATL_aba_(ss, 'PEDIDOS', ATL.COL_PEDIDOS); ATL_aba_(ss, 'CONFIG', ['CHAVE', 'VALOR']);
  const padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && ss.getSheets().length > 1) ss.deleteSheet(padrao);
  return ss;
}

function ATL_aba_(ss, nome, cab) {
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}

function ATL_ler_(nome, cab) {
  const sh = ATL_aba_(ATL_planilha_(), nome, cab);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getDisplayValues().map(function (l, i) {
    const o = { _linha: i + 2 }; cab.forEach(function (c, k) { o[c] = String(l[k] || '').trim(); }); return o;
  }).filter(function (o) { return o.ID; });
}

function ATL_gravar_(nome, cab, obj) {
  const sh = ATL_aba_(ATL_planilha_(), nome, cab);
  const linhas = ATL_ler_(nome, cab);
  const achou = linhas.find(function (x) { return x.ID === obj.ID; });
  const n = achou ? achou._linha : sh.getLastRow() + 1;
  obj.ATUALIZADO = Utilities.formatDate(new Date(), 'America/Cuiaba', 'dd/MM/yyyy HH:mm');
  sh.getRange(n, 1, 1, cab.length).setNumberFormat('@').setValues([cab.map(function (c) { return String(obj[c] == null ? '' : obj[c]); })]);
  return obj;
}

function ATL_texto_(v, max) {
  const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 300);
  if (/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/.test(t)) throw new Error('Tire o número que parece CPF. O ateliê não guarda CPF.');
  return t;
}

function ATL_config_(chave) {
  const sh = ATL_aba_(ATL_planilha_(), 'CONFIG', ['CHAVE', 'VALOR']);
  const v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues() : [];
  const l = v.find(function (x) { return x[0] === chave; });
  return l ? String(l[1]) : '';
}

function ATL_colegaJson_(c) {
  return { id: c.ID, nome: c.NOME, apelido: c.APELIDO, setor: c.SETOR, funcao: c.FUNCAO, aniversario: c.ANIVERSARIO,
    cabelo: c.CABELO, olhosPele: c.OLHOS_PELE, oculos: c.OCULOS, estilo: c.ESTILO, cores: c.CORES, gostos: c.GOSTOS, obs: c.OBS,
    ativo: c.SITUACAO !== 'INATIVO', temPasta: !!c.PASTA_ID, atualizado: c.ATUALIZADO };
}

function ATL_pedidoJson_(p) {
  return { id: p.ID, colegaId: p.COLEGA_ID, quemPediu: p.QUEM_PEDIU, ocasiao: p.OCASIAO, formato: p.FORMATO, prazo: p.PRAZO, situacao: p.SITUACAO || 'Pedido', obs: p.OBS, atualizado: p.ATUALIZADO };
}

/** Pasta do colega: usa a que já existir com o mesmo nome (ou apelido) dentro da pasta do ateliê. */
function ATL_pastaColega_(c) {
  if (c.PASTA_ID) { try { return DriveApp.getFolderById(c.PASTA_ID); } catch (_) { /* sumiu: procura de novo */ } }
  const base = ATL_pasta_();
  let pasta = null;
  [c.NOME, c.APELIDO].filter(Boolean).some(function (n) { const it = base.getFoldersByName(n); if (it.hasNext()) { pasta = it.next(); return true; } return false; });
  if (!pasta) pasta = base.createFolder(c.NOME);
  c.PASTA_ID = pasta.getId();
  ATL_gravar_('COLEGAS', ATL.COL_COLEGAS, c);
  return pasta;
}

function ATL_sub_(pasta, nome) { const it = pasta.getFoldersByName(nome); return it.hasNext() ? it.next() : pasta.createFolder(nome); }

/* ============================== FUNÇÕES DA TELA ============================== */

function ATL_inicio() {
  ADM_exigir_();
  const pasta = ATL_pasta_();
  return {
    colegas: ATL_ler_('COLEGAS', ATL.COL_COLEGAS).map(ATL_colegaJson_).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }),
    pedidos: ATL_ler_('PEDIDOS', ATL.COL_PEDIDOS).map(ATL_pedidoJson_),
    prompt: ATL_config_('PROMPT') || ATL.PROMPT_PADRAO,
    pasta: { nome: pasta.getName(), url: pasta.getUrl() },
    planilha: ATL_planilha_().getUrl()
  };
}

/** r = { id?, nome, apelido, setor, funcao, aniversario (dd/mm), cabelo, olhosPele, oculos, estilo, cores, gostos, obs } */
function ATL_salvarColega(r) {
  ADM_exigir_();
  r = r || {};
  const nome = ATL_texto_(r.nome, 120);
  if (!nome) throw new Error('Escreva o nome do colega.');
  const aniv = ATL_texto_(r.aniversario, 5);
  if (aniv && !/^\d{2}\/\d{2}$/.test(aniv)) throw new Error('Aniversário no formato dia/mês (ex.: 07/12).');
  const lista = ATL_ler_('COLEGAS', ATL.COL_COLEGAS);
  const antes = r.id ? lista.find(function (c) { return c.ID === r.id; }) : null;
  if (!antes && lista.some(function (c) { return c.NOME.toLowerCase() === nome.toLowerCase(); })) throw new Error('Já existe um colega com esse nome.');
  const c = antes || { ID: 'C' + Utilities.getUuid().slice(0, 8), SITUACAO: 'ATIVO', PASTA_ID: '' };
  c.NOME = nome; c.APELIDO = ATL_texto_(r.apelido, 60); c.SETOR = ATL_texto_(r.setor, 120); c.FUNCAO = ATL_texto_(r.funcao, 120);
  c.ANIVERSARIO = aniv; c.CABELO = ATL_texto_(r.cabelo); c.OLHOS_PELE = ATL_texto_(r.olhosPele); c.OCULOS = ATL_texto_(r.oculos, 120);
  c.ESTILO = ATL_texto_(r.estilo); c.CORES = ATL_texto_(r.cores, 200); c.GOSTOS = ATL_texto_(r.gostos, 500); c.OBS = ATL_texto_(r.obs, 500);
  ATL_gravar_('COLEGAS', ATL.COL_COLEGAS, c);
  return ATL_colegaJson_(c);
}

/** r = { id, ativo: true|false } — inativar não apaga nada. */
function ATL_situacao(r) {
  ADM_exigir_();
  const c = ATL_ler_('COLEGAS', ATL.COL_COLEGAS).find(function (x) { return x.ID === (r && r.id); });
  if (!c) throw new Error('Colega não encontrado.');
  c.SITUACAO = r.ativo ? 'ATIVO' : 'INATIVO';
  ATL_gravar_('COLEGAS', ATL.COL_COLEGAS, c);
  return ATL_colegaJson_(c);
}

/** r = { id } → arquivos do colega por tipo, com miniatura. */
function ATL_arquivos(r) {
  ADM_exigir_();
  const c = ATL_ler_('COLEGAS', ATL.COL_COLEGAS).find(function (x) { return x.ID === (r && r.id); });
  if (!c) throw new Error('Colega não encontrado.');
  const pasta = ATL_pastaColega_(c);
  const out = { pasta: pasta.getUrl(), pessoa: [], grupo: [], arte: [] };
  Object.keys(ATL.TIPOS).forEach(function (tipo) {
    const it = ATL_sub_(pasta, ATL.TIPOS[tipo]).getFiles();
    while (it.hasNext() && out[tipo].length < 24) {
      const f = it.next();
      let mini = '';
      try { const t = f.getThumbnail(); if (t) mini = 'data:' + (t.getContentType() || 'image/png') + ';base64,' + Utilities.base64Encode(t.getBytes()); } catch (_) { /* sem miniatura */ }
      out[tipo].push({ id: f.getId(), nome: f.getName(), url: f.getUrl(), mini: mini, data: Utilities.formatDate(f.getDateCreated(), 'America/Cuiaba', 'dd/MM/yyyy') });
    }
    out[tipo].sort(function (a, b) { return b.data.split('/').reverse().join('').localeCompare(a.data.split('/').reverse().join('')); });
  });
  // Fotos soltas na pasta do colega (de antes do ateliê) contam como fotos da pessoa
  const soltas = pasta.getFiles();
  while (soltas.hasNext() && out.pessoa.length < 60) {
    const f = soltas.next();
    if (!/^image\//.test(f.getMimeType())) continue;
    let mini = ''; try { const t = f.getThumbnail(); if (t) mini = 'data:image/png;base64,' + Utilities.base64Encode(t.getBytes()); } catch (_) { /* */ }
    out.pessoa.push({ id: f.getId(), nome: f.getName(), url: f.getUrl(), mini: mini, data: Utilities.formatDate(f.getDateCreated(), 'America/Cuiaba', 'dd/MM/yyyy') });
  }
  return out;
}

/** r = { id, tipo: pessoa|grupo|arte, nome, mime, base64 } */
function ATL_enviar(r) {
  ADM_exigir_();
  r = r || {};
  if (!ATL.TIPOS[r.tipo]) throw new Error('Escolha onde guardar: foto da pessoa, foto em grupo ou arte.');
  if (!/^(image\/(png|jpe?g|webp|gif)|application\/pdf)$/.test(String(r.mime))) throw new Error('Mande imagem (PNG, JPG, WEBP) ou PDF.');
  const bytes = Utilities.base64Decode(String(r.base64 || ''));
  if (!bytes.length) throw new Error('O arquivo chegou vazio.');
  if (bytes.length > ATL.MAX_BYTES) throw new Error('Arquivo grande demais (até 8 MB).');
  const c = ATL_ler_('COLEGAS', ATL.COL_COLEGAS).find(function (x) { return x.ID === r.id; });
  if (!c) throw new Error('Colega não encontrado.');
  const nome = ATL_texto_(r.nome, 120).replace(/[\\/:*?"<>|]/g, '-') || (ATL.TIPOS[r.tipo] + '.png');
  const f = ATL_sub_(ATL_pastaColega_(c), ATL.TIPOS[r.tipo]).createFile(Utilities.newBlob(bytes, r.mime, nome));
  return { id: f.getId(), nome: f.getName(), url: f.getUrl() };
}

/** r = { id do arquivo } — vai para a lixeira do Drive (dá para recuperar por 30 dias). */
function ATL_apagarArquivo(r) {
  ADM_exigir_();
  const f = DriveApp.getFileById(String(r && r.id));
  // Só arquivos que estão dentro da pasta do ateliê
  const base = ATL_pasta_().getId();
  let dentro = false; const pais = f.getParents();
  while (pais.hasNext() && !dentro) { let p = pais.next(); for (let i = 0; i < 4 && p; i++) { if (p.getId() === base) { dentro = true; break; } const pp = p.getParents(); p = pp.hasNext() ? pp.next() : null; } }
  if (!dentro) throw new Error('Esse arquivo não é do ateliê.');
  f.setTrashed(true);
  return { ok: true };
}

/** r = { id?, colegaId, quemPediu, ocasiao, formato, prazo (aaaa-mm-dd), situacao, obs } */
function ATL_salvarPedido(r) {
  ADM_exigir_();
  r = r || {};
  if (!r.colegaId) throw new Error('Escolha para qual colega é a arte.');
  const ocasiao = ATL_texto_(r.ocasiao, 150); if (!ocasiao) throw new Error('Escreva a ocasião (ex.: aniversário, despedida).');
  const lista = ATL_ler_('PEDIDOS', ATL.COL_PEDIDOS);
  const p = (r.id && lista.find(function (x) { return x.ID === r.id; })) || { ID: 'A' + Utilities.getUuid().slice(0, 8) };
  p.COLEGA_ID = String(r.colegaId); p.QUEM_PEDIU = ATL_texto_(r.quemPediu, 120); p.OCASIAO = ocasiao; p.FORMATO = ATL_texto_(r.formato, 60) || 'Retrato A4';
  p.PRAZO = /^\d{4}-\d{2}-\d{2}$/.test(String(r.prazo)) ? r.prazo : ''; p.SITUACAO = ['Pedido', 'Fazendo', 'Entregue'].indexOf(r.situacao) >= 0 ? r.situacao : 'Pedido';
  p.OBS = ATL_texto_(r.obs, 500);
  ATL_gravar_('PEDIDOS', ATL.COL_PEDIDOS, p);
  return ATL_pedidoJson_(p);
}

/** r = { prompt?, pastaLink? } — o modelo de prompt e a pasta do Drive do ateliê. */
function ATL_ajustes(r) {
  ADM_exigir_();
  r = r || {};
  if (r.pastaLink) {
    const m = String(r.pastaLink).match(/[-\w]{25,}/);
    if (!m) throw new Error('Cole o link da pasta do Drive.');
    const p = DriveApp.getFolderById(m[0]); p.getName();
    ATL_props_().setProperty(ATL.PROP_PASTA, m[0]);
    ATL_props_().deleteProperty(ATL.PROP_PLANILHA); // procura/cria a planilha na pasta nova
  }
  if (typeof r.prompt === 'string') {
    const t = r.prompt.trim().slice(0, 4000);
    const sh = ATL_aba_(ATL_planilha_(), 'CONFIG', ['CHAVE', 'VALOR']);
    const v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
    const i = v.findIndex(function (l) { return l[0] === 'PROMPT'; });
    if (i >= 0) sh.getRange(i + 2, 2).setValue(t || ATL.PROMPT_PADRAO); else sh.appendRow(['PROMPT', t || ATL.PROMPT_PADRAO]);
  }
  return ATL_inicio();
}

/** Rode no editor uma vez: cria a pasta e a planilha e mostra onde ficaram. */
function ATL_conferir() {
  const p = ATL_pasta_(); const ss = ATL_planilha_();
  Logger.log('Pasta: ' + p.getName() + ' — ' + p.getUrl());
  Logger.log('Planilha: ' + ss.getUrl());
  Logger.log('Colegas: ' + ATL_ler_('COLEGAS', ATL.COL_COLEGAS).length + ' · Pedidos: ' + ATL_ler_('PEDIDOS', ATL.COL_PEDIDOS).length);
}
