/**
 * =====================================================================
 * ENTRADA DA ÁREA DA SEMEC POR CÓDIGO (07/12/2026)
 * Projeto: "Portal SEMEC — API das áreas" (o mesmo da Escola, do Formador e do Quadro)
 * =====================================================================
 * A Área da SEMEC deixa de usar a página de login do Google (que era uma tela
 * do Apps Script). Agora entra igual às outras áreas:
 *   1. a pessoa digita o e-mail institucional do setor (@edu);
 *   2. se o e-mail estiver na aba CONTAS_INSTITUCIONAIS (planilha Acessos)
 *      com NIVEL_ACESSO = SEMEC ou ADMINISTRACAO e SITUACAO = ATIVA,
 *      o código vai para esse e-mail (a resposta é sempre igual, para não
 *      contar quem está cadastrado);
 *   3. digita o código (vale 10 minutos) e escolhe "Quem está usando?"
 *      (equipe da SEMEC na aba GESTORES).
 *
 * INSTALAÇÃO: crie um arquivo novo no FIM da lista (EntradaSemec) e cole este
 * código. Depois: Implantar › Gerenciar implantações › editar a implantação
 * atual › Versão: Nova versão › Implantar. O endereço continua o mesmo.
 * =====================================================================
 */
const SEMEC_ENTRADA = Object.freeze({
  NIVEIS: Object.freeze(['SEMEC', 'ADMINISTRACAO']),
  DOMINIO: '@edu.tangaradaserra.mt.gov.br'
});

function SE_contaSemec_(email) {
  return lerAba_(SpreadsheetApp.openById(CFG.ACESSOS_ID), 'CONTAS_INSTITUCIONAIS').some(function (c) {
    return texto_(c.EMAIL_CONTA).toLowerCase() === email &&
      SEMEC_ENTRADA.NIVEIS.indexOf(normalizar_(c.NIVEL_ACESSO)) >= 0 && normalizar_(c.SITUACAO) === 'ATIVA';
  });
}

/** r = { email } — sempre responde igual (não conta se o e-mail existe). */
function pedirCodigoSemec_(r) {
  let email = texto_(r.email).toLowerCase().replace(/\s/g, '');
  if (email.indexOf('@') < 0) email += SEMEC_ENTRADA.DOMINIO;
  if (email.slice(-SEMEC_ENTRADA.DOMINIO.length) !== SEMEC_ENTRADA.DOMINIO || !/^[a-z0-9._-]{3,}@/.test(email)) {
    throw new Error('Digite o e-mail institucional do seu setor (@edu.tangaradaserra.mt.gov.br).');
  }
  freioCodigos_('P' + email);
  const ok = SE_contaSemec_(email);
  if (ok) {
    // Guardado com a mesma chave do professor ("P" + e-mail): o conferirCodigo_ que já existe serve.
    const codigo = guardarCodigo_('P' + email, { tipo: 'semec', conta: email });
    enviarCodigo_(email, codigo, 'a Área da SEMEC');
  }
  registrarAcesso_(email, 'CODIGO_ENTRADA_SEMEC', ok ? 'ENVIADO' : 'CONTA_NAO_CADASTRADA', '', '');
  return { enviado: true, email: esconderEmail_(email) };
}

/** Depois do código: quem pode escolher "Quem está usando?" (equipe da SEMEC, ativos). */
function inicioSemec_() {
  const acessos = SpreadsheetApp.openById(CFG.ACESSOS_ID);
  const semec = lerAba_(acessos, 'ESCOLAS').filter(function (e) { return normalizar_(e.TIPO_UNIDADE) === 'SEMEC'; })
    .map(function (e) { return texto_(e.ID_ESCOLA); });
  const hoje = inicioDoDia_(new Date());
  const equipe = lerAba_(acessos, 'GESTORES').filter(function (g) {
    if (normalizar_(g.SITUACAO) !== 'ATIVO' || !texto_(g.NOME_GESTOR) || !texto_(g.ID_GESTOR)) return false;
    if (g.DATA_FIM instanceof Date && g.DATA_FIM < hoje) return false;
    return semec.indexOf(texto_(g.ID_ESCOLA)) >= 0 && normalizar_(g.FUNCAO) === 'EQUIPE_SEMEC';
  }).map(function (g) { return { id: texto_(g.ID_GESTOR), nome: texto_(g.NOME_GESTOR) }; })
    .sort(function (x, y) { return x.nome.localeCompare(y.nome, 'pt-BR'); });
  registrarAcesso_(SESSAO.conta, 'ENTRAR_AREA_SEMEC', 'OK', '', '');
  return { conta: esconderEmail_(SESSAO.conta), equipe: equipe };
}

/** r = { idPessoa } — só registra quem escolheu o nome (o nome fica no aparelho). */
function quemSemec_(r) {
  const p = inicioSemec_().equipe.find(function (x) { return x.id === texto_(r.idPessoa); });
  if (!p) throw new Error('Escolha um nome da lista.');
  registrarAcesso_(SESSAO.conta, 'QUEM_SEMEC', 'OK', '', p.nome);
  return p;
}

// Liga as ações na porta da API (este arquivo precisa ficar depois do API.gs).
ACOES_API['entrada.codigoSemec'] = { publica: true, fazer: pedirCodigoSemec_ };
ACOES_API['semec.inicio'] = { tipo: 'semec', fazer: inicioSemec_ };
ACOES_API['semec.quem'] = { tipo: 'semec', fazer: quemSemec_ };
