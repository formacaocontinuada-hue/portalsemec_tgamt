# Portal SEMEC — mapa do sistema e Apps Script

Atualizado em 10/12/2026.

Este documento é para quem vai manter o Portal SEMEC. Ele explica onde fica cada parte, como as partes conversam e o que ainda falta instalar.

**Regra de segurança deste repositório:** ele é público. Aqui não ficam IDs de planilhas e pastas, endereços de implantação (/exec) nem dados de pessoas. Esses dados estão no guia de entrega, passado em mãos para a equipe de tecnologia.

## Como o Portal funciona

| Parte | Onde fica | O que faz |
| --- | --- | --- |
| Telas | GitHub Pages (repositórios abaixo) | Tudo o que a pessoa vê e clica |
| Back end | Google Apps Script, na conta institucional do Portal SEMEC | Confere quem entra, lê e grava as planilhas, gera os PDFs e manda e-mails |
| Dados | Google Planilhas e Google Drive institucionais | Base de servidores, acessos, logs, certificados e listas de presença |

As telas chamam o Apps Script por `fetch` (POST com JSON). O Apps Script não mostra telas: o `doGet` só responde que o serviço está no ar.

### Entrada nas áreas

Nenhuma área usa senha nem login do Google.

1. A pessoa escolhe a unidade: a escola, a ilha formativa ou a administração.
2. Um código de 6 números vai para o e-mail institucional dessa unidade. Ele vale 10 minutos e aceita 5 tentativas.
3. A pessoa escolhe o próprio nome em "Quem está usando?".

A sessão fica guardada no aparelho por 30 dias. O CPF nunca volta para a tela.

## Repositórios (organização formacaocontinuada-hue)

| Repositório | Endereço público | O que é | Back end que usa |
| --- | --- | --- | --- |
| portalsemec_tgamt | /portalsemec_tgamt/ | Página inicial do Portal, cards das áreas e ferramentas, Calendário Escolar (PDF) e o visual comum de todas as telas (`css/portal.css`, mascote, ícones) | — |
| area-da-escola | /area-da-escola/ | Área da Escola: certificados dos servidores, pedidos de correção, relatório da escola, formação na escola, pedidos de material, **gerador de horário** | API das áreas |
| area-do-formador | /area-do-formador/ | Área do Formador (ilhas formativas): encontros, presença, correções, eventos, gerar certificados | API das áreas |
| quadro-de-servidores | /quadro-de-servidores/ | Quadro de servidores da escola, fotos, carteira funcional e perfil do professor (@professor) | API das áreas |
| area-do-administrador | /area-do-administrador/ | Área do Administrador: caixa de pedidos, fila, gerar evento, não gerados, reemissão, equipes, atividade, certificado complementar, Ateliê dos Colegas | Motor de certificados (arquivo 83) |
| central-certificados-semec | /central-certificados-semec/ | Validação pública de certificados pelo código ou QR Code | Validação de certificados |
| calculadora-etapa1 | /calculadora-etapa1/ | Calculadora da Formação do professor (IN nº 004/2026/SEMEC) | — |
| tangara-sorteia | /tangara-sorteia/ | Bingo e sorteio para eventos das escolas | — |
| gerador-calendario | ainda não criado | Tela do Gerador de Calendário Escolar (código pronto, aguardando o repositório) | Calendário (PortaCalendario) |

Todos os endereços começam com `https://formacaocontinuada-hue.github.io`. Cada repositório tem `js/config.js` com o endereço /exec do back end que ele usa. Com o endereço vazio, a área abre em modo de demonstração, com dados inventados.

Todas as áreas usam o visual de `portalsemec_tgamt/css/portal.css`. Por isso esse repositório precisa continuar publicado.

## Projetos do Apps Script

Todos são da conta institucional do Portal SEMEC. A versão que vale é sempre a que está instalada no Apps Script. Para guardar o histórico, o recomendado é baixar cada projeto com o [clasp](https://github.com/google/clasp) (`clasp clone <ID do script>`) para um repositório **privado**.

| Projeto | O que faz | Implantação |
| --- | --- | --- |
| Motor de certificados (planilha CERTIFICADOS_2026) | Gera os certificados em lote a partir das listas de presença, numera, põe o QR Code, registra, reemite e mantém a fila. A Área do Administrador entra por ele (arquivo `83_PortaAdministrador`) | App da Web: executar como a conta do Portal; acesso "Qualquer pessoa" (quem entra é conferido pelo código) |
| Portal SEMEC — API das áreas | Back end da Área da Escola, da Área do Formador, do Quadro de servidores e da entrada da SEMEC | App da Web, igual ao acima |
| Validação de certificados | Consulta pública do código do certificado | App da Web público |
| Central de Certificados (antigo) | Páginas antigas das escolas. As escolas agora usam a Área da Escola | Pode ser arquivado depois de conferido |
| Calendário Escolar | Monta e publica o calendário anual da Rede | App da Web (arquivo `PortaCalendario`) |

As constantes de configuração (IDs de planilhas e pastas) ficam no início de cada projeto, em objetos como `CFG`, `ADM`, `AREAS` e `ATL`.

## O que falta instalar

Os arquivos estão em [`para-instalar/`](para-instalar/). Neles, IDs foram trocados por `COLE_AQUI_...`: use os valores do guia de entrega.

| Arquivo | Onde entra | O que libera |
| --- | --- | --- |
| `motor_83_PortaAdministrador.gs` | Motor, como `83_PortaAdministrador` (substitui a versão instalada) | Lista de funções que a Área do Administrador pode chamar, já com as funções de 08/12 e do Ateliê. Rode `PA_conferirInstalacao` no editor: ele diz se falta alguma função |
| `motor_84_Atelie.gs` | Motor, como `84_Atelie` | Ateliê dos Colegas. Rode `ATL_conferir` uma vez para autorizar o Drive |
| `api-areas_EntradaSemec.gs` | API das áreas, no fim da lista de arquivos | Entrada da área da SEMEC por código (a tela está na branch `entrada-semec-codigo` deste repositório) |
| `api-areas_Horario.gs` | API das áreas, no fim da lista de arquivos | Guarda na planilha o cadastro e o horário de cada escola. Sem ele, o gerador de horário funciona, mas guarda só no aparelho |
| `calendario_PortaCalendario.gs` | Projeto do Calendário | Tela nova do Gerador de Calendário (repositório gerador-calendario) |

Depois de colar um arquivo, siga **Implantar › Gerenciar implantações › editar › Nova versão**. Assim o endereço /exec continua o mesmo.

## Regras que o sistema segue

- O Apps Script não mostra telas: as telas ficam no GitHub.
- O CPF não aparece nas telas das escolas e não vai para e-mails, logs ou para o GitHub.
- Os dados pessoais ficam só nas planilhas restritas. A planilha de acessos não tem CPF.
- Toda alteração relevante vai para a planilha de logs (LOGS_ALTERACOES e LOGS_ACESSO).
- Etapas, cargas horárias e regras mudam todo ano: elas ficam em planilhas ou em constantes no início dos arquivos, não espalhadas no código.
