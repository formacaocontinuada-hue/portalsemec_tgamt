/**
 * Portal SEMEC — API das áreas — Horario.gs (07/12/2026)
 *
 * Guarda o cadastro do horário e o horário montado de cada escola.
 * A tela fica na Área da Escola (GitHub). Aqui só ficam os dados.
 *
 * Ações (só para a entrada da escola; cada escola mexe só no que é dela):
 *   horario.ler        → { base, grade }  (o que a escola guardou por último)
 *   horario.salvar     → r.base   (cadastro: sino, turmas, professores, aulas, espaços)
 *   horario.salvarGrade→ r.grade  (o horário montado: aulas, regras, semente)
 *
 * Onde fica: aba HORARIO_ESCOLAS da Base de Dados (a aba é criada sozinha).
 * Colunas: ID_ESCOLA · TIPO (BASE/GRADE) · ANO · QUEM · QUANDO · PARTES · JSON_1 · JSON_2 …
 * (o texto é dividido em partes porque cada célula aceita até 50 mil caracteres).
 *
 * INSTALAR: novo arquivo "Horario" no projeto "Portal SEMEC — API das áreas",
 * DEPOIS do API.gs (no fim da lista). Implantar → Gerenciar implantações → editar → Nova versão.
 * Nada de CPF: textos com 11 números seguidos são recusados.
 */

const HORARIO = { ABA: 'HORARIO_ESCOLAS', PARTE: 45000, MAX: 400000 };

function HO_aba_() {
  const ss = SpreadsheetApp.openById(CFG.BASE_DADOS_ID);
  let sh = ss.getSheetByName(HORARIO.ABA);
  if (!sh) {
    sh = ss.insertSheet(HORARIO.ABA);
    sh.getRange(1, 1, 1, 7).setValues([['ID_ESCOLA', 'TIPO', 'ANO', 'QUEM', 'QUANDO', 'PARTES', 'JSON_1']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function HO_linha_(sh, idEscola, tipo) {
  if (sh.getLastRow() < 2) return 0;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (let i = 0; i < v.length; i++) if (texto_(v[i][0]) === idEscola && texto_(v[i][1]) === tipo) return i + 2;
  return 0;
}

function HO_ler_(idEscola, tipo) {
  const sh = HO_aba_();
  const n = HO_linha_(sh, idEscola, tipo);
  if (!n) return null;
  const partes = Number(sh.getRange(n, 6).getValue()) || 1;
  const json = sh.getRange(n, 7, 1, partes).getValues()[0].join('');
  try { return JSON.parse(json); } catch (_) { return null; }
}

function HO_gravar_(idEscola, tipo, obj, quem) {
  const json = JSON.stringify(obj || {});
  if (json.length > HORARIO.MAX) throw new Error('O horário ficou grande demais para guardar. Fale com a SEMEC.');
  if (/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/.test(json.replace(/"(id|[a-zA-Z]*Id|seed|geradoEm)":"?[^",}]*"?/g, ''))) {
    throw new Error('Há um número parecido com CPF no cadastro. Tire e tente de novo.');
  }
  const partes = [];
  for (let i = 0; i < json.length; i += HORARIO.PARTE) partes.push(json.slice(i, i + HORARIO.PARTE));
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = HO_aba_();
    let n = HO_linha_(sh, idEscola, tipo);
    if (!n) n = sh.getLastRow() + 1;
    const largura = Math.max(sh.getLastColumn(), 6 + partes.length);
    const linha = [idEscola, tipo, Number(obj && obj.ano) || '', quem, new Date(), partes.length].concat(partes);
    while (linha.length < largura) linha.push('');
    sh.getRange(n, 1, 1, linha.length).setNumberFormat('@').setValues([linha.map(String)]);
    sh.getRange(n, 5).setNumberFormat('dd/MM/yyyy HH:mm').setValue(new Date());
    if (sh.getRange(1, 6 + partes.length).getValue() === '') sh.getRange(1, 6 + partes.length).setValue('JSON_' + partes.length).setFontWeight('bold');
  } finally { lock.releaseLock(); }
  return { ok: true, quando: Utilities.formatDate(new Date(), CFG.FUSO, 'dd/MM/yyyy HH:mm') };
}

function horarioLer_() {
  return { base: HO_ler_(SESSAO.idEscola, 'BASE'), grade: HO_ler_(SESSAO.idEscola, 'GRADE') };
}

function horarioSalvar_(r) {
  const b = r && r.base;
  if (!b || !Array.isArray(b.escolas) || !Array.isArray(b.turmas)) throw new Error('O cadastro chegou incompleto. Tente de novo.');
  // Cada escola só guarda o próprio cadastro
  b.escolaId = SESSAO.idEscola;
  b.escolas = b.escolas.slice(0, 1).map(function (e) { e.id = SESSAO.idEscola; e.nome = SESSAO.nomeEscola || e.nome; return e; });
  b.turmas.forEach(function (t) { t.escolaId = SESSAO.idEscola; });
  (b.escolas[0].espacos || []).forEach(function (e) { e.escolaId = SESSAO.idEscola; });
  (b.professores || []).forEach(function (p) { (p.disponibilidade || []).forEach(function (d) { d.escolaId = SESSAO.idEscola; }); });
  return HO_gravar_(SESSAO.idEscola, 'BASE', b, AR_quem_(r));
}

function horarioSalvarGrade_(r) {
  const g = r && r.grade;
  if (!g || !Array.isArray(g.aulas)) throw new Error('O horário chegou incompleto. Gere de novo e guarde.');
  return HO_gravar_(SESSAO.idEscola, 'GRADE', { versao: g.versao, ano: g.ano, seed: g.seed, regras: g.regras, aulas: g.aulas, geradoEm: g.geradoEm }, AR_quem_(r));
}

// Liga as ações na porta da API (este arquivo precisa ficar depois do API.gs).
ACOES_API['horario.ler'] = { tipo: 'escola', fazer: horarioLer_ };
ACOES_API['horario.salvar'] = { tipo: 'escola', fazer: horarioSalvar_ };
ACOES_API['horario.salvarGrade'] = { tipo: 'escola', fazer: horarioSalvarGrade_ };
