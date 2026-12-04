/*
 * VOLTA PARA AS ÁREAS NOVAS (04/12/2026)
 *
 * A Área da Escola e a Área do Formador (repositórios area-da-escola e area-do-formador)
 * abrem o Calendário Escolar nesta mesma aba com ?de=area-escola ou ?de=area-formador.
 * Aqui o link "Página inicial" vira "Voltar para a Área da ...", na tela de entrada e no menu.
 * O ?de= fica guardado nesta aba enquanto a pessoa passa pelo login do Google.
 * Nada de dado pessoal: só o nome da área.
 */
(function () {
  'use strict';
  var SITE = 'https://formacaocontinuada-hue.github.io/';
  var AREAS = {
    'area-escola': { url: SITE + 'area-da-escola/', nome: 'Voltar para a Área da Escola' },
    'area-formador': { url: SITE + 'area-do-formador/', nome: 'Voltar para a Área do Formador' }
  };
  var CHAVE = 'portalVoltaArea';
  var de = '';
  try { de = new URLSearchParams(location.search).get('de') || ''; } catch (e) { de = ''; }
  try {
    if (AREAS[de]) sessionStorage.setItem(CHAVE, de);
    else de = sessionStorage.getItem(CHAVE) || '';
  } catch (e) {}
  var area = AREAS[de];
  if (!area) return;

  function aplicar() {
    document.querySelectorAll('a[href="index.html"]').forEach(function (a) {
      a.setAttribute('href', area.url);
      var svg = a.querySelector('svg');
      a.textContent = area.nome;
      if (svg) a.insertBefore(svg, a.firstChild);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar);
  else aplicar();
})();
