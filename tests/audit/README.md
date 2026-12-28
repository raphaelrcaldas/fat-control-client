# Auditoria de UI/UX

Abre uma rota num navegador real, em vários aparelhos, e mede **o que foi
renderizado** — não o que o código pretendia. O breakpoint `mobile` é o
**Galaxy S25** (360x780 CSS, dpr 3, dedo) e o `iphone` é o **iPhone 16** no
WebKit, o motor do Safari: ajuste de mobile se confere nos dois. Nasceu para dar evidência ao
agente `ui-ux-auditor`, mas roda sozinho.

Serve os três frontends: o alvo é só a URL (`client:4000`, `fatbird:5000`,
`login:3000`). Mora aqui porque é aqui que o Playwright e o axe-core já estão
instalados.

## Uso

O dev server do serviço-alvo precisa estar no ar — este script não sobe
servidor nenhum.

```bash
node tests/audit/audit.mjs --url http://localhost:4000/ops/operacoes
node tests/audit/audit.mjs --url http://localhost:3000/ --no-auth
node tests/audit/audit.mjs --url http://localhost:4000/users \
  --actions '[{"click":"button:has-text(\"Novo Usuário\")"},{"wait":"[role=dialog]"}]'

node tests/audit/audit.mjs --help
```

Rota protegida precisa de sessão: o token sai de `--token`, de `AUDIT_TOKEN` ou
de `client/.e2e_token` (o mesmo cookie `token` que os e2e usam para pular o
login).

### iPhone: o motor do Safari

```bash
npm run audit:ui -- --url http://localhost:4000/<rota> --breakpoints mobile,iphone
```

O WebKit roda num contêiner do Podman, com a imagem oficial do Playwright
(`core/webkit.mjs`): sobe quando o `iphone` é pedido e termina junto com a
auditoria. Sem a imagem, o erro mostra o `podman pull` a rodar; ao atualizar o
Playwright, é preciso baixar a da versão nova. O `peek` não tem `iphone`: ele
anexa por CDP, que só o Chromium oferece.

O deslocamento de layout (CLS) só o Chromium mede. É o motor do Safari, não o
iOS. Só em aparelho real: zoom ao focar um campo (a
auditoria acusa a causa, letra abaixo de 16px), teclado virtual, seletor nativo
de data e a fonte do sistema.

### O escopo ativo muda a tela — confira ANTES de medir

O `client` tem dois escopos, e eles não renderizam a mesma página:

| Escopo                        | `activeOrg` | Tema                         | O que se vê                                     |
| ----------------------------- | ----------- | ---------------------------- | ----------------------------------------------- |
| **Organização** (11GT, 12GT…) | a sigla     | a do tenant (`red`, `blue`…) | os módulos operacionais                         |
| **Sistema**                   | `null`      | `slate` fixo                 | o control plane: `/admin/*`, telas cross-tenant |

O escopo não é escolha do harness: ele vem do token. No login o backend
**prioriza o vínculo de sistema** (`resolve_default_org`, com
`nulls_first()`), então quem tem os dois vínculos cai no Sistema — e um
relatório de `/ops/*` feito ali mede a sidebar errada, porque
`filtrarNavItems` troca os itens do menu conforme `isSystemContext`.

Consequências concretas ao ler um relatório:

- **Cor**: no Sistema o tema é `slate` por decisão, não por bug. Um achado de
  "marca ausente" ali é falso positivo. Na organização, o mesmo elemento sai
  em `primary-*`.
- **Navegação**: contar paradas de Tab ou medir a sidebar num escopo não vale
  para o outro.
- **Permissão**: `/admin/*` exige admin de sistema (`activeOrg === null` **e**
  papel admin). Com token de org a rota redireciona, e o harness audita a tela
  de destino sem avisar — confira o screenshot antes de concluir qualquer coisa.

Para saber em qual escopo a aba está, leia o switcher da navbar (mostra a sigla,
ou "Sistema") e o `data-org-theme` do `<html>`. No `peek`, que reusa o login da
aba, a troca de perfil pelo switcher **persiste entre execuções** — se a medição
anterior trocou de escopo, a seguinte herda.

Audite a tela no escopo de quem a usa, **sempre na 11GT**: as demais
organizações não têm dados para amostra. Sob o tema vermelho, `red-*` cravado
se confere no código, não no screenshot — ver `docs/ai/notes/ui-ux.md`.

Saída em `client/.audit/<rota>/` (fora do Git): `report.md`, `report.json` e um
PNG full-page por breakpoint.

## O que é medido

Escala tipográfica · paleta · espaçamento e grade de 4px · raios e sombras ·
medida de linha · alvos de toque · estouro horizontal · **conteúdo cortado** ·
árvore de títulos · foco por teclado · layout shift (CLS) · WCAG 2.2 AA
(axe-core).

Chromium, não o Firefox dos e2e: `layout-shift` só existe lá.

### Duas leituras que costumam confundir

**Conteúdo cortado ≠ truncado.** `overflow: hidden` sem reticências corta no
meio do glifo e mente para quem lê (`REP` vira `REI`); com `text-overflow:
ellipsis` a degradação é deliberada e avisa (`CEMAL venci…`). Só o primeiro é
reportado como defeito — o segundo aparece apenas como contagem. É uma classe
de defeito que nenhuma outra métrica enxerga: o texto está no DOM, o leitor de
tela lê inteiro, o axe não reclama e não há scroll lateral.

**Paradas de Tab medidas ≠ paradas existentes.** Navbar e sidebar vêm antes do
conteúdo e sozinhas passam de 30 paradas: elas são atravessadas sem consumir o
orçamento (`focusRing.maxStops`), que vale só para o conteúdo. Quando o
relatório diz _"teto atingido — há mais adiante"_, a tela tem mais elementos
focáveis do que foram medidos; suba `maxStops` se precisar varrer tudo.

## Estrutura

O orquestrador não conhece nenhuma métrica nem nenhum formato de saída — ele roda
os coletores e os reporters que recebeu. Quem os escolhe é o composition root
(`audit.mjs`), o único arquivo que conhece implementações concretas.

```
audit.mjs             composition root — monta e injeta as dependências
cli/                  parse de argumentos, resolução do token
config/heuristics.mjs as réguas (24px, grade de 4px, 45-75 caracteres…)
core/auditor.mjs      orquestrador — só fala com os contratos abaixo
core/browserSession.mjs   único módulo que sabe dirigir o Playwright
browser/domUtils.mjs  helpers injetados na página (window.__audit)
collectors/           uma métrica por arquivo
reporters/            json, markdown, console
```

### Contratos

```js
// Collector — mede uma coisa e sabe se descrever.
{
  name: string,
  initScript?: () => void,              // roda antes do primeiro paint (ex: observer de CLS)
  collect({ page, breakpoint }): data,
  render(data): { rows?: [label, valor][], sections?: [{ title, items: string[] }] }
}

// Reporter — escreve o resultado em algum lugar.
{ emit({ report, outDir }) }
```

**Métrica nova** = um arquivo em `collectors/` + uma linha em `buildCollectors()`
(`audit.mjs`). O orquestrador e o relatório não mudam: o markdown renderiza o
`view` que o coletor produziu de si mesmo.

**Limiar novo ou ajustado** = `config/heuristics.mjs`. Os coletores recebem a
régua por injeção; nenhum deles crava um número.

Um coletor que quebra é registrado como erro e não derruba os demais.

---

## Ciclo curto: `peek.mjs`

`audit.mjs` responde _"esta tela está pronta?"_ — sobe um browser limpo, mede
cinco breakpoints, grava relatório. É caro porque auditoria se faz uma vez, no
fim.

`peek.mjs` responde _"e agora, ficou melhor?"_ — a pergunta que se faz vinte
vezes seguidas enquanto se mexe num easing.

```bash
npm run peek -- --url http://localhost:4000/ops/operacoes
npm run peek -- --url http://localhost:4000/users --only motion
npm run peek -- --url http://localhost:4000/users --viewport mobile
node tests/audit/peek.mjs --help
```

|                | `audit.mjs`                     | `peek.mjs`                    |
| -------------- | ------------------------------- | ----------------------------- |
| Browser        | sobe e descarta a cada execução | um Chromium persistente (CDP) |
| Sessão         | cookie de `.e2e_token`          | o login que já está na aba    |
| Estado da tela | recomeça do zero                | **sobrevive entre execuções** |
| Viewports      | 5                               | 1, menos `iphone`             |
| Saída          | `report.md` + `report.json`     | resumo no terminal + PNG      |
| Custo típico   | dezenas de segundos             | ~1s                           |

### O que o torna diferente

Na primeira execução ele sobe o Chromium que o **Playwright já instalou** (não há
Chrome de sistema envolvido) com `--remote-debugging-port` e perfil próprio em
`client/.peek-chrome/`, **desanexado** do processo Node, sempre **headless**
(sem janela). As execuções seguintes reatam nesse mesmo browser. Headless
também faz toda aba pintar: com janela, só a aba da frente renderiza, e script
que anexa por CDP numa aba própria travava em `click` e teclado.

### Uma aba, sempre

O `peek` trabalha numa aba só: rota nova **navega a aba existente** em vez de
abrir outra. Isso importa porque o Chromium é persistente — ele sobrevive ao fim
do processo Node, de propósito —, então aba aberta aqui não se fecha sozinha e a
próxima execução, ou o próximo agente, herda o que ficou. Auditar oito telas
chegava a deixar oito abas de pé.

Se encontrar sobra de uma execução anterior, `--solo` fecha as outras antes de
medir (o estado delas é descartado):

```bash
npm run peek -- --url http://localhost:4000/users --solo
```

Para conferir o que está aberto sem abrir o navegador:

```bash
curl -s http://127.0.0.1:9222/json/list | grep '"url"'
```

#### Aba aberta por script: feche ao terminar

O `peek` cuida da aba dele. Quem anexa no **mesmo Chromium** por script próprio
(`chromium.connectOverCDP("http://127.0.0.1:9222")`), para interceptar
requisição ou cronometrar algo que o `peek` não faz, deve seguir estas regras:

- abra uma aba **sua** (`context.newPage()`) e feche-a num `finally`
  (`await page.close()`), inclusive quando o script falha;
- não feche o navegador e não apague o `SingletonLock`;
- não feche a última aba, porque o Chromium fecha junto;
- não feche abas de outro agente: o navegador é compartilhado, e uma aba
  alheia pode estar medindo agora.

Para fechar uma sobra sua pelo id (o id sai do `json/list`):

```bash
curl -s http://127.0.0.1:9222/json/close/<id>
```

Ao fim de cada execução, o `peek` lista as abas abertas quando há mais de uma,
junto com o comando para fechar cada uma. Ele só avisa e não fecha nada.

Por isso ele **não recarrega a página por padrão**: o Fast Refresh do Next já
repintou a tela depois da sua edição, e recarregar jogaria fora o estado que se
quer inspecionar — o modal aberto, a aba selecionada, o filtro aplicado. Você
navega até o estado uma vez (`--actions`) e mede quantas vezes quiser. Use
`--reload` quando quiser justamente o contrário.

"Mesma rota" considera a query: a aba é reusada quando tem o mesmo pathname e
**cada parâmetro que você pediu** com o mesmo valor. `?anv=2858` e `?anv=9999`
são telas diferentes — a segunda navega. Parâmetros que a própria tela acrescenta
à URL (ex.: `data_ini`/`data_fim` em `relatorios-voo`) ou que um filtro da UI
gravou não impedem o reuso; por isso `--url` sem query mantém a aba como está.
Para voltar à URL exata que pediu, descartando esses extras, use `--reload` — ele
navega para a URL pedida (ou recarrega, se a aba já estiver nela). O hash só
conta se estiver na `--url`.

Login também se faz **uma vez**: o perfil persiste, então não há token de longa
duração para expirar em silêncio.

### Ponteiro: viewport nomeada emula o dedo

`--viewport mobile` não estreita só a janela: emula o aparelho inteiro, com
`pointer: coarse`. Isso **não muda a régua de alvo** — ela é 24px em qualquer
ponteiro —, mas muda o que a página renderiza, porque `@media (pointer: coarse)`
passa a valer. Como `hasTouch`/`isMobile` são opções de _contexto_ — e recriar o
contexto custaria o perfil logado, que é o motivo de existir a ferramenta —, a
emulação vai por CDP na própria aba (`Emulation.setDeviceMetricsOverride` +
`setTouchEmulationEnabled`), o mesmo caminho do modo dispositivo do DevTools.

O override é **por sessão CDP**: ela fica aberta até o fim da execução de
propósito, porque `detach()` reverte tudo na hora — a primeira versão media a
página já revertida, com o ponteiro do sistema. Ao terminar, a aba volta ao
ponteiro do sistema.

`--viewport 400x900` (WxH avulso) é só um retângulo, com ponteiro de mouse.

`layoutShift` e `focusRing` também ficam de fora, por incompatibilidade real: o
primeiro precisa instrumentar a página antes do primeiro paint; o segundo
percorre a tela com Tab e deixaria o foco pousado num controle para a execução
seguinte encontrar.

## Sem API: `sintetico.mjs`

Só screenshot, não mede nada. Uso no cabeçalho do arquivo; quando usar, em
`docs/ai/playbooks/conferencia-visual.md`.

---

## O coletor `motion`

Roda nos dois modos e é o único que mede o que **não** aparece no screenshot:

- **Propriedade cara** — `transform`/`opacity` sobem para a GPU; `width`, `top`,
  `padding` forçam reflow a cada quadro. `transition-property: all` (o
  `transition-all` do Tailwind) é sinalizado por construção: anima o que quer que
  venha a mudar, layout incluso.
- **Duração** — acima de `maxDurationMs` a interface parece arrastada. Animação
  infinita (`animate-pulse` de skeleton) é isenta: ali a duração é ritmo, não
  espera.
- **`prefers-reduced-motion`** — segundo passe com a media emulada, relendo o
  computed style. Pega uma falha que ler o CSS fonte **não** pega: o bloco
  `@media (prefers-reduced-motion: reduce)` pode existir e mesmo assim não valer,
  porque um shorthand `transition:` declarado depois reescreve a duração inteira.
  A régua é `reducedMaxMs`, não zero — encolher para `0.01ms` é o padrão correto
  com Radix, já que com duração zero o painel não chega a desmontar.
