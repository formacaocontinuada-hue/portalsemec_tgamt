/**
 * =====================================================================
 * 83 — PORTA DA ÁREA DO ADMINISTRADOR (07/12/2026)
 * =====================================================================
 * Regra: o Apps Script NÃO mostra tela. As telas ficam no GitHub
 * (repositório area-do-administrador). Aqui só a porta de dados:
 *   - doGet  → só responde que o serviço está no ar (sem tela);
 *   - doPost → entrada por código + as mesmas funções ADM_* que a tela
 *              antiga usava (nada de regra nova: só muda o caminho).
 *
 * Entrada (igual às outras áreas, sem depender da conta do Chrome):
 *   1. a tela pede o código → ele vai para o e-mail da administração
 *      (ADM.PERMITIDOS, hoje portal.semec@);
 *   2. a pessoa digita o código (vale 10 minutos, 5 tentativas);
 *   3. "Quem está usando?" → equipe da SEMEC (aba GESTORES, ativos).
 *   A sessão vale 30 dias no aparelho. Nada de senha, nada de CPF.
 *
 * INSTALAÇÃO (projeto CERTIFICADOS_2026):
 *   1. Crie o arquivo 83_PortaAdministrador e cole este código.
 *   2. No arquivo 49_AreaAdministrador, APAGUE a função doGet (a tela antiga).
 *      Fica só a doGet daqui, que não mostra tela.
 *   3. Implantar › Nova implantação › App da Web:
 *        Executar como: Eu (portal.semec)   ·   Quem pode acessar: Qualquer pessoa
 *      ("Qualquer pessoa" é porque a tela do GitHub não usa a conta Google;
 *       quem entra é conferido aqui, pelo código e pela sessão.)
 *   4. Copie o endereço que termina em /exec e me mande: ele vai para
 *      js/config.js da Área do Administrador.
 *   5. Implantar › Gerenciar implantações › ARQUIVE a implantação antiga
 *      (a da tela antiga do administrador).
 * =====================================================================
 */
const PA = Object.freeze({
  CODIGO_MINUTOS: 10,
  CODIGO_TENTATIVAS: 5,
  CODIGOS_POR_HORA: 6,
  SESSAO_DIAS: 30,
  REMETENTE: 'Portal SEMEC',
  // Funções que a tela pode chamar (as mesmas da tela antiga). Nenhuma outra.
  ACOES: Object.freeze([
    'ADM_inicio', 'ADM_caixa', 'ADM_visaoGeral', 'ADM_filaIniciar', 'ADM_filaPausar', 'ADM_mandarParaFila',
    'ADM_fichaPedido', 'ADM_buscarBase', 'ADM_aprovarGerar', 'ADM_responderPedido', 'ADM_responderSolicitacao',
    'ADM_eventoOpcoes', 'ADM_eventoLerLista', 'ADM_eventoSimular', 'ADM_eventoCriar',
    'ADM_naoGerados', 'ADM_resolverPendente', 'ADM_naoEmitir', 'ADM_desfazerNaoEmitir',
    'ADM_buscarEmitidos', 'ADM_abrirPdf', 'ADM_reemitir', 'ADM_reemitirFormacao', 'ADM_presencasDoCertificado',
    'ADM_loteNomesPrevia', 'ADM_loteNomesAplicar', 'ADM_pedidos', 'ADM_equipes', 'ADM_salvarGestor',
    'ADM_desativarGestor', 'ADM_reativarGestor', 'ADM_atividade', 'ADM_relatorioEscola', 'ADM_incluirEtapa2Opcoes',
    // Eventos que as ilhas mandaram (aparecem na Caixa de entrada)
    'EVF_marcarVisto', 'EVF_liberar', 'EVF_descartar', 'EVF_abrirProva', 'EVF_lancarEtapa1',
    // Ateliê dos Colegas (84_Atelie.gs)
    'ATL_inicio', 'ATL_salvarColega', 'ATL_situacao', 'ATL_arquivos', 'ATL_enviar', 'ATL_apagarArquivo', 'ATL_salvarPedido', 'ATL_ajustes',
    // Funções acrescentadas em 08/12/2026 (certificado complementar, atuações, nomes em lote, evento com prova)
    'ADM_complementoEventos', 'ADM_complementoConferir', 'ADM_complementoEmitir',
    'ADM_quadroBuscar', 'ADM_quadroFicha', 'ADM_quadroConferir', 'ADM_quadroAplicar',
    'ADM_nomeIniciar', 'ADM_nomeConferir', 'ADM_nomeProximo', 'EVF_criarComProva'
  ])
});

/* ============================== PORTA ============================== */

function doGet() {
  return PA_json_({ ok: true, dados: { servico: 'Portal SEMEC — Área do Administrador (dados)', tela: 'https://formacaocontinuada-hue.github.io/area-do-administrador/' } });
}

function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return PA_json_({ ok: false, erro: 'Pedido inválido.' }); }
  const acao = String(req.acao || '');
  try {
    if (acao === 'entrada.pedirCodigo') return PA_json_({ ok: true, dados: PA_pedirCodigo_() });
    if (acao === 'entrada.conferir') return PA_json_({ ok: true, dados: PA_conferir_(req.codigo) });
    const s = PA_lerSessao_(req.token);
    if (!s) return PA_json_({ ok: false, erro: 'Sua entrada venceu. Entre de novo.', sair: true });
    // Daqui para a frente, as funções ADM_* enxergam a conta da administração (só nesta execução).
    ADM_email_ = function () { return s.conta; };
    if (acao === 'entrada.equipe') return PA_json_({ ok: true, dados: { equipe: PA_equipeSemec_() } });
    if (acao === 'entrada.quem') return PA_json_({ ok: true, dados: PA_quem_(req.token, req.idPessoa) });
    if (acao === 'entrada.sair') { PA_apagarSessao_(req.token); return PA_json_({ ok: true, dados: { ok: true } }); }
    if (acao !== 'adm' || PA.ACOES.indexOf(String(req.fn || '')) < 0) return PA_json_({ ok: false, erro: 'Ação desconhecida.' });
    const fn = globalThis[req.fn];
    if (typeof fn !== 'function') return PA_json_({ ok: false, erro: 'Função não instalada: ' + req.fn });
    const dados = req.arg === undefined || req.arg === null ? fn() : fn(req.arg);
    return PA_json_({ ok: true, dados: dados === undefined ? null : dados });
  } catch (err) {
    const msg = String((err && err.message) || err || 'Algo deu errado.').replace(/^Exception:\s*/, '');
    console.error(acao + (req.fn ? ' ' + req.fn : '') + ': ' + msg);
    return PA_json_({ ok: false, erro: msg });
  }
}

function PA_json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ============================== ENTRADA ============================== */

function PA_conta_() { return ADM.PERMITIDOS[0]; }
function PA_esconder_(email) { const p = String(email).split('@'); return p.length === 2 ? p[0].slice(0, 2) + '•••••@' + p[1] : ''; }

function PA_pedirCodigo_() {
  const conta = PA_conta_();
  const cache = CacheService.getScriptCache();
  const kf = 'pa_freio';
  const n = Number(cache.get(kf) || 0) + 1;
  if (n > PA.CODIGOS_POR_HORA) throw new Error('Muitos códigos pedidos em pouco tempo. Espere uma hora e tente de novo.');
  cache.put(kf, String(n), 3600);
  const codigo = String(100000 + Math.floor(Math.random() * 900000));
  const sal = Utilities.getUuid();
  // O código anterior continua valendo junto (quem pediu de novo pode digitar o do primeiro e-mail).
  const atual = JSON.parse(cache.get('pa_cod') || '{"codigos":[],"tentativas":0}');
  atual.codigos = atual.codigos.slice(-1).concat([{ hash: PA_hash_(codigo + sal), sal: sal }]);
  cache.put('pa_cod', JSON.stringify(atual), PA.CODIGO_MINUTOS * 60);
  const html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #d9e3f0;border-radius:14px;overflow:hidden">' +
    '<div style="background:#0b1f45;color:#fff;padding:18px 22px"><b style="font-size:18px">Portal SEMEC</b><br><span style="font-size:13px">Secretaria Municipal de Educação de Tangará da Serra</span></div>' +
    '<div style="padding:22px;color:#1d2b44"><p>Olá! Este é o código para entrar na Área do Administrador:</p>' +
    '<p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#0b1f45;text-align:center;margin:18px 0">' + codigo + '</p>' +
    '<p>O código vale <b>' + PA.CODIGO_MINUTOS + ' minutos</b>. Se não foi você que pediu, pode ignorar este e-mail.</p></div></div>';
  MailApp.sendEmail({ to: conta, subject: 'Código de entrada — Área do Administrador: ' + codigo, htmlBody: html,
    body: 'Código para entrar na Área do Administrador: ' + codigo + ' (vale ' + PA.CODIGO_MINUTOS + ' minutos).', name: PA.REMETENTE });
  PA_registrar_('CODIGO_ENTRADA_ADMIN', 'ENVIADO', '');
  return { enviado: true, email: PA_esconder_(conta) };
}

function PA_conferir_(codigoDigitado) {
  const cache = CacheService.getScriptCache();
  const g = JSON.parse(cache.get('pa_cod') || 'null');
  if (!g || !g.codigos.length) throw new Error('O código venceu ou não foi pedido. Peça um código novo.');
  if (g.tentativas >= PA.CODIGO_TENTATIVAS) { cache.remove('pa_cod'); throw new Error('Muitas tentativas. Peça um código novo.'); }
  const c = String(codigoDigitado || '').replace(/\D/g, '');
  const ok = g.codigos.some(function (x) { return PA_hash_(c + x.sal) === x.hash; });
  if (!ok) { g.tentativas++; cache.put('pa_cod', JSON.stringify(g), PA.CODIGO_MINUTOS * 60); throw new Error('Código errado. Confira no e-mail e tente de novo.'); }
  cache.remove('pa_cod');
  const conta = PA_conta_();
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const ate = Date.now() + PA.SESSAO_DIAS * 864e5;
  PropertiesService.getScriptProperties().setProperty('PA_' + PA_hash_(token), JSON.stringify({ conta: conta, ate: ate, quem: '' }));
  PA_registrar_('ENTRAR_ADMIN', 'OK', '');
  ADM_email_ = function () { return conta; };
  return { token: token, ate: ate, conta: PA_esconder_(conta), equipe: PA_equipeSemec_() };
}

/** "Quem está usando?": equipe da SEMEC ativa (aba GESTORES). */
function PA_equipeSemec_() {
  return ADM_equipes().pessoas.filter(function (p) { return p.ativo && p.funcao === 'EQUIPE_SEMEC'; })
    .map(function (p) { return { id: p.id, nome: p.nome }; });
}

function PA_quem_(token, idPessoa) {
  const p = PA_equipeSemec_().find(function (x) { return x.id === String(idPessoa || ''); });
  if (!p) throw new Error('Escolha um nome da lista.');
  const props = PropertiesService.getScriptProperties(); const k = 'PA_' + PA_hash_(token);
  const s = JSON.parse(props.getProperty(k)); s.quem = p.nome; props.setProperty(k, JSON.stringify(s));
  PA_registrar_('QUEM_ADMIN', 'OK', p.nome);
  return { id: p.id, nome: p.nome };
}

function PA_lerSessao_(token) {
  if (!/^[a-f0-9]{64}$/.test(String(token || ''))) return null;
  const v = PropertiesService.getScriptProperties().getProperty('PA_' + PA_hash_(token));
  if (!v) return null;
  const s = JSON.parse(v);
  if (!(s.ate > Date.now())) { PA_apagarSessao_(token); return null; }
  return s;
}
function PA_apagarSessao_(token) { if (token) PropertiesService.getScriptProperties().deleteProperty('PA_' + PA_hash_(token)); }

/** Rodar 1 vez por semana (acionador), se quiser: apaga as sessões vencidas. */
function PA_limparSessoesVencidas() {
  const props = PropertiesService.getScriptProperties(); const tudo = props.getProperties(); let n = 0;
  Object.keys(tudo).forEach(function (k) {
    if (k.indexOf('PA_') !== 0) return;
    try { if (!(JSON.parse(tudo[k]).ate > Date.now())) { props.deleteProperty(k); n++; } } catch (_) { props.deleteProperty(k); n++; }
  });
  Logger.log(n + ' sessões vencidas apagadas.');
}

function PA_hash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

/** Registro de acesso (mesma planilha de logs do Portal, se estiver configurada). */
function PA_registrar_(acao, resultado, detalhe) {
  try {
    const id = (typeof CFG !== 'undefined' && CFG.LOGS_ID) || (typeof ADM !== 'undefined' && ADM.LOGS_ID) || '';
    if (!id) return;
    const aba = SpreadsheetApp.openById(id).getSheetByName('LOGS_ACESSO');
    if (aba) aba.appendRow([Utilities.getUuid(), Utilities.formatDate(new Date(), 'America/Cuiaba', 'd/M/yyyy HH:mm'), 'INSTITUCIONAL', '', '', PA_conta_(), acao, resultado, 'AREA_ADMINISTRADOR' + (detalhe ? ' · ' + detalhe : '')]);
  } catch (_) { /* o registro nunca impede a entrada */ }
}

/** Teste no editor (não manda e-mail): confere se as funções da tela estão instaladas. */
function PA_conferirInstalacao() {
  const faltam = PA.ACOES.filter(function (n) { return typeof globalThis[n] !== 'function'; });
  const msg = faltam.length ? 'Faltam estas funções no projeto: ' + faltam.join(', ') : 'Tudo certo: as ' + PA.ACOES.length + ' funções da tela estão instaladas.';
  Logger.log(msg);
  return msg;
}
