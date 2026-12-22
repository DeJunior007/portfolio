# Design system — portfolio

> Antes de criar componente, procure aqui. Ordem: **reusar → estender por prop → novo com justificativa**.
> Proibido duplicar (`Button` × `ButtonDashboard`): variação é prop ou token. Toda mudança entra no [CHANGELOG](./CHANGELOG.md).
> Levantado do código em 2026-12-22. O que estiver marcado **(planejado)** ainda não existe no código.

## Tokens

Fonte da verdade: `app/globals.css` (variáveis em HSL, tema claro em `:root` e escuro em `.dark`), expostas ao Tailwind em `tailwind.config.ts`.

| Token | Uso |
|---|---|
| `--background`, `--foreground` | fundo e texto da página |
| `--card`, `--card-foreground` | superfícies elevadas |
| `--popover`, `--popover-foreground` | menus e balões flutuantes |
| `--primary`, `--primary-foreground` | ação principal (roxo) |
| `--secondary`, `--accent` e os `-foreground` | destaque secundário (ciano) |
| `--muted`, `--muted-foreground` | texto e fundo de apoio |
| `--destructive`, `--destructive-foreground` | erro e ação perigosa |
| `--border`, `--input`, `--ring` | bordas, campos e foco |
| `--radius` | raio de canto (0.5rem) |

Tokens da experiência "A descida", escopo `.descida`:

| Token | Valor | Uso |
|---|---|---|
| `--fonte-pixel` | DotGothic16, definida em `app/page.tsx` | todo texto da experiência |
| `--cor-ato`, `--fundo-ato` | trocados a cada ato pela raiz (`<main class="descida">`); valores em `ATOS` (`content/descida.ts`) | borda, destaque e fundo do ato atual. Um cartão ou uma lista de abas de outro ato redefine `--cor-ato` no próprio elemento |
| `--pixel-borda` | `2px` | borda de toda caixa pixel |
| `--pixel-sombra` | `4px 4px 0` | sombra dura, sem desfoque (a cor vem depois: `var(--pixel-sombra) var(--cor-ato)`) |
| `--pixel-fundo` | `#0c0916` | fundo escuro das caixas (cartão, balão, abas, aviso de descer) |
| `--pixel-fundo-rotulo` | `#07050dcc` | fundo dos rótulos que ficam por cima do 3D |
| `--pixel-tinta` | `#000` | texto e sombra dura sobre cor cheia (aba escolhida, atalho de contato, etiquetas do retrato) |
| `--pixel-brilho` | `#ffffffcc` | luz que pisca na plataforma da Condessa |
| `--pixel-rosa` | `#ff7ac8` | a cor da Condessa (sombra do balão) |
| `--pixel-texto` | `#cbd5e1` | texto de apoio sobre o fundo escuro (tela de carregamento) |
| `--pixel-texto-fraco` | `#94a3b8` | aviso discreto (o aviso do computador na versão leve) |

As 7 cores de ato têm fonte única em `ATOS`, porque a cena 3D lê os mesmos valores.

Classe utilitária, também no escopo `.descida`: **`pixel-caixa`** (borda `var(--pixel-borda)` na `--cor-ato`, fundo `--pixel-fundo`, sombra `var(--pixel-sombra)`, sem raio de canto). Ela ganha das classes do Tailwind (seletor com dois níveis), então um desvio de medida vai por `style` no próprio elemento, como o cartão faz (borda de 3px e sombra de 6px).

## Componentes

Base: shadcn/ui em `components/ui/` (47 arquivos). **Seis são usados hoje** pela experiência (`components/descida/`): `button`, `tabs`, `card`, `badge`, `aspect-ratio` (pela `Moldura`) e `progress` (pela `TelaDeCarregamento`).

| Componente | Arquivo | Props / variações | Quando usar | Quando NÃO usar |
|---|---|---|---|---|
| `Button` | `components/ui/button.tsx` | `variant`, `size`, `asChild`; `variant: "pixel"` (borda na `--cor-ato`, fundo `--pixel-fundo`, fonte pixel, sem raio; sem `size` fica baixo e justo; só dentro de `.descida`) | toda ação e todo link com cara de botão | texto corrido com link |
| `DropdownMenu` | `components/ui/dropdown-menu.tsx` | padrão do Radix | menu de poucas opções (instalado, sem uso hoje: o seletor de tema saiu) | navegação principal |
| `Tabs` | `components/ui/tabs.tsx` | padrão do Radix (modo controlado, setas esquerda/direita trocam de aba) | trocar de item dentro de um ato | navegação entre atos (é a navegação lateral) |
| `Card` | `components/ui/card.tsx` | partes `CardHeader`, `CardContent`…; classe `pixel-caixa` na experiência | bloco de texto com título | balão de fala |
| `Badge` | `components/ui/badge.tsx` | `variant` (na experiência: `outline`, sem raio) | etiqueta de tecnologia | botão |
| `Progress` | `components/ui/progress.tsx` | `value` (0 a 100), `max`; `variant: "default" \| "pixel"`; sem o pacote do Radix (o componente escreve `role="progressbar"` e os `aria-value*`); a `pixel` tem sempre 12 blocos (a `pixel`: sem raio, borda `--pixel-borda` na `--cor-ato`, fundo `--pixel-fundo`, indicador na `--cor-ato` cortado em blocos, avanço em degraus; só dentro de `.descida`) | avanço de algo com começo e fim (a abertura da experiência) | espera sem medida conhecida; posição entre os atos (é a navegação lateral) |
| `Cartao` | `components/descida/cartao.tsx` | `parada`, `ato`, `idioma` | o texto de uma parada de um ato; monta `Card`, `Badge` e `Button` pixel | fora da experiência |
| `Condessa` | `components/descida/condessa.tsx` | `gesto`, `escala`, `cor`, `parada`, `corpo`; marca `data-condessa="<gesto>"` no sprite | o sprite da Condessa (folha em `public/descida/condessa.png`) | qualquer outra animação |
| `Moldura` | `components/descida/moldura.tsx` | `id`, `tela` (registro de `components/descida/telas.ts`: `moldura: "monitor" \| "celular"`, `video`, `prints`, `alt`), `idioma`, `tocando`; marca `data-tela` e `data-midia` | a tela real de um projeto, em print ou vídeo; usa `AspectRatio` por dentro | foto de pessoa ou imagem decorativa |
| `TelaDeCarregamento` | `components/descida/carregando.tsx` | `pronto`, `progresso` (0 a 1), `idioma`; marca `data-carregando`. Compõe o `Progress` pixel e o texto em `--pixel-texto` | abertura da experiência, enquanto fonte, sprite e cena chegam | espera de ação do usuário (use o estado do próprio botão) |
| `BalaoDeFala` | `components/descida/balao.tsx` | `quem`, `children`, `visivel`, `className` | fala da Condessa, com `aria-live` | aviso de sistema (use `Button` pixel ou texto) |
| `LanguageProvider` | `components/language-provider.tsx` | `defaultLanguage` | idioma pt-BR / en-US do site inteiro | — |

Os outros 41 arquivos de `components/ui/` estão instalados e sem uso (entre eles o `dropdown-menu`, que só o seletor de tema usava). Antes de criar algo novo, veja se um deles já resolve.

`Cartao`, `Condessa` e `BalaoDeFala` saíram de `components/descida/descida.tsx` para arquivos próprios; esse arquivo não tem mais cor escrita em hexadecimal (cor fixa é token, cor de ato vem de `ATOS`).

## Padrões de tela

| Padrão | Onde já existe | Peças |
|---|---|---|
| Ato da descida (uma tela: cartão à esquerda, objetos 3D no centro-direita, Condessa no canto inferior direito) | `components/descida/descida.tsx` | abas de itens, cartão, balão, Condessa, aviso de descer |
| Camadas da experiência (ordem fixa de `z-index`, do fundo do ato ao cabeçalho em `z-30`; acima de tudo, a abertura em `z-[60]`) | `components/descida/camadas.tsx`, `components/descida/descida.tsx` e `components/descida/carregando.tsx` | cenário em 3 camadas, canvas 3D, efeitos, HTML, tela de carregamento |
| Abertura (tela cheia em `z-[60]`, acima do cabeçalho `z-30`, que cobre a página até tudo estar pronto e sai sozinha) | `components/descida/carregando.tsx`, montada em `components/descida/descida.tsx` | `TelaDeCarregamento`, `Progress` pixel, texto em `--pixel-texto` |
| Aviso discreto (parágrafo com ícone do lucide e texto em `--pixel-texto-fraco`, sem ação) | `components/descida/descida.tsx`, marcador `data-aviso-celular`: o aviso do computador no fim do ato 0 da versão leve em tela estreita | ícone `Monitor`, fonte pixel; não é `Button` (ação) nem `BalaoDeFala` (voz da Condessa) |
