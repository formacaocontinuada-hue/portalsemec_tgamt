/**
 * =====================================================================
 * PORTA DO GERADOR DE CALENDÁRIO (07/12/2026)
 * Projeto: o do Gerador de Calendário Escolar (o que tem o Código.gs do calendário)
 * =====================================================================
 * Regra: o Apps Script NÃO mostra tela. A tela fica no GitHub
 * (repositório gerador-calendario). Aqui só a porta de dados:
 *   - doGet  → só responde que o serviço está no ar (sem tela);
 *   - doPost → entrada por código + as mesmas funções que a tela antiga usava.
 *
 * Entrada (igual às outras áreas):
 *   1. a pessoa digita o e-mail institucional da SEMEC;
 *   2. se ele estiver na lista de sempre (emailsSemec_: contas SEMEC ativas),
 *      o código vai para esse e-mail (a resposta é sempre igual);
 *   3. digita o código (vale 10 minutos). "Quem está lançando?" continua na tela.
 *   A sessão vale 30 dias no aparelho. Nada de senha, nada de CPF.
 *
 * INSTALAÇÃO (projeto do calendário):
 *   1. Crie o arquivo PortaCalendario e cole este código.
 *   2. No Código.gs do calendário, APAGUE a função doGet (a tela antiga)
 *      e o arquivo Index (a tela antiga). Fica só a doGet daqui, que não mostra tela.
 *   3. Implantar › Nova implantação › App da Web:
 *        Executar como: Eu (portal.semec)   ·   Quem pode acessar: Qualquer pessoa
 *   4. Copie o endereço que termina em /exec e me mande: ele vai para
 *      js/config.js do repositório gerador-calendario.
 *   5. Implantar › Gerenciar implantações › ARQUIVE a implantação antiga.
 * =====================================================================
 */
const PC = Object.freeze({
  CODIGO_MINUTOS: 10,
  CODIGO_TENTATIVAS: 5,
  CODIGOS_POR_HORA: 6,
  SESSAO_DIAS: 30,
  DOMINIO: '@edu.tangaradaserra.mt.gov.br',
  ACOES: Object.freeze(['getEstado', 'cadastrarCodigo', 'editarCodigo', 'apagarCodigo', 'salvarFeriado', 'apagarFeriado',
    'salvarDias', 'gerarPdf', 'trocarAno', 'publicarParaEscolas'])
});

function doGet() {
  return PC_json_({ ok: true, dados: { servico: 'Portal SEMEC — Gerador de Calendário (dados)', tela: 'https://formacaocontinuada-hue.github.io/gerador-calendario/' } });
}

function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return PC_json_({ ok: false, erro: 'Pedido inválido.' }); }
  const acao = String(req.acao || '');
  try {
    if (acao === 'entrada.pedirCodigo') return PC_json_({ ok: true, dados: PC_pedirCodigo_(req.email) });
    if (acao === 'entrada.conferir') return PC_json_({ ok: true, dados: PC_conferir_(req.email, req.codigo) });
    const s = PC_lerSessao_(req.token);
    if (!s) return PC_json_({ ok: false, erro: 'Sua entrada venceu. Entre de novo.', sair: true });
    // Daqui para a frente, o acesso vale pela sessão (só nesta execução).
    conferirAcesso_ = function () { return { ok: true, email: s.conta }; };
    if (acao === 'entrada.sair') { PropertiesService.getScriptProperties().deleteProperty('PC_' + PC_hash_(req.token)); return PC_json_({ ok: true, dados: { ok: true } }); }
    if (acao !== 'cal' || PC.ACOES.indexOf(String(req.fn || '')) < 0) return PC_json_({ ok: false, erro: 'Ação desconhecida.' });
    const fn = globalThis[req.fn];
    if (typeof fn !== 'function') return PC_json_({ ok: false, erro: 'Função não instalada: ' + req.fn });
    const dados = fn(req.arg === undefined ? null : req.arg);
    return PC_json_({ ok: true, dados: dados === undefined ? null : dados });
  } catch (err) {
    const msg = String((err && err.message) || err || 'Algo deu errado.').replace(/^Exception:\s*/, '');
    console.error(acao + (req.fn ? ' ' + req.fn : '') + ': ' + msg);
    return PC_json_({ ok: false, erro: msg });
  }
}

function PC_json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function PC_email_(v) { let e = String(v || '').toLowerCase().replace(/\s/g, ''); if (e && e.indexOf('@') < 0) e += PC.DOMINIO; return e; }
function PC_esconder_(email) { const p = String(email).split('@'); return p.length === 2 ? p[0].slice(0, 2) + '•••••@' + p[1] : ''; }

/** Sempre responde igual (não conta se o e-mail está cadastrado). */
function PC_pedirCodigo_(emailDigitado) {
  const email = PC_email_(emailDigitado);
  if (email.slice(-PC.DOMINIO.length) !== PC.DOMINIO || !/^[a-z0-9._-]{3,}@/.test(email)) throw new Error('Digite o seu e-mail institucional (@edu.tangaradaserra.mt.gov.br).');
  const cache = CacheService.getScriptCache();
  const kf = 'pc_freio_' + PC_hash_(email);
  const n = Number(cache.get(kf) || 0) + 1;
  if (n > PC.CODIGOS_POR_HORA) throw new Error('Muitos códigos pedidos em pouco tempo. Espere uma hora e tente de novo.');
  cache.put(kf, String(n), 3600);
  if (emailsSemec_().indexOf(email) >= 0) {
    const codigo = String(100000 + Math.floor(Math.random() * 900000));
    const sal = Utilities.getUuid();
    const k = 'pc_cod_' + PC_hash_(email);
    const atual = JSON.parse(cache.get(k) || '{"codigos":[],"tentativas":0}');
    atual.codigos = atual.codigos.slice(-1).concat([{ hash: PC_hash_(codigo + sal), sal: sal }]);
    cache.put(k, JSON.stringify(atual), PC.CODIGO_MINUTOS * 60);
    const html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #d9e3f0;border-radius:14px;overflow:hidden">' +
      '<div style="background:#0b1f45;color:#fff;padding:18px 22px"><b style="font-size:18px">Portal SEMEC</b><br><span style="font-size:13px">Secretaria Municipal de Educação de Tangará da Serra</span></div>' +
      '<div style="padding:22px;color:#1d2b44"><p>Olá! Este é o código para entrar no Gerador de Calendário Escolar:</p>' +
      '<p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#0b1f45;text-align:center;margin:18px 0">' + codigo + '</p>' +
      '<p>O código vale <b>' + PC.CODIGO_MINUTOS + ' minutos</b>. Se não foi você que pediu, pode ignorar este e-mail.</p></div></div>';
    MailApp.sendEmail({ to: email, subject: 'Código de entrada — Gerador de Calendário: ' + codigo, htmlBody: html,
      body: 'Código para entrar no Gerador de Calendário: ' + codigo + ' (vale ' + PC.CODIGO_MINUTOS + ' minutos).', name: 'Portal SEMEC' });
  }
  return { enviado: true, email: PC_esconder_(email) };
}

function PC_conferir_(emailDigitado, codigoDigitado) {
  const email = PC_email_(emailDigitado);
  const cache = CacheService.getScriptCache(); const k = 'pc_cod_' + PC_hash_(email);
  const g = JSON.parse(cache.get(k) || 'null');
  if (!g || !g.codigos.length) throw new Error('O código venceu ou não foi pedido. Peça um código novo.');
  if (g.tentativas >= PC.CODIGO_TENTATIVAS) { cache.remove(k); throw new Error('Muitas tentativas. Peça um código novo.'); }
  const c = String(codigoDigitado || '').replace(/\D/g, '');
  if (!g.codigos.some(function (x) { return PC_hash_(c + x.sal) === x.hash; })) {
    g.tentativas++; cache.put(k, JSON.stringify(g), PC.CODIGO_MINUTOS * 60);
    throw new Error('Código errado. Confira no e-mail e tente de novo.');
  }
  cache.remove(k);
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const ate = Date.now() + PC.SESSAO_DIAS * 864e5;
  PropertiesService.getScriptProperties().setProperty('PC_' + PC_hash_(token), JSON.stringify({ conta: email, ate: ate }));
  return { token: token, ate: ate, conta: PC_esconder_(email) };
}

function PC_lerSessao_(token) {
  if (!/^[a-f0-9]{64}$/.test(String(token || ''))) return null;
  const v = PropertiesService.getScriptProperties().getProperty('PC_' + PC_hash_(token));
  if (!v) return null;
  const s = JSON.parse(v);
  if (!(s.ate > Date.now())) { PropertiesService.getScriptProperties().deleteProperty('PC_' + PC_hash_(token)); return null; }
  return s;
}

function PC_hash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

/** Teste no editor (não manda e-mail): confere se as funções da tela estão no projeto. */
function PC_conferirInstalacao() {
  const faltam = PC.ACOES.filter(function (n) { return typeof globalThis[n] !== 'function'; });
  const msg = faltam.length ? 'Faltam estas funções: ' + faltam.join(', ') : 'Tudo certo: as ' + PC.ACOES.length + ' funções da tela estão no projeto.';
  Logger.log(msg);
  return msg;
}
