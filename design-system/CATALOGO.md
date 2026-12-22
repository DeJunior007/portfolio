# Design system — portfolio

> Antes de criar componente, procure aqui. Ordem: **reusar → estender por prop → novo com justificativa**.
> Proibido duplicar (`Button` × `ButtonDashboard`): variação é prop ou token. Toda mudança entra no [CHANGELOG](./CHANGELOG.md).
> Levantado do código em 2026-12-22. O que está marcado **(planejado)** ainda não existe: sai do SDD `sdd/experiencia-scroll/`.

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
| `--fonte-pixel` | DotGothic16, definida em `app/descida/page.tsx` | todo texto da experiência |
| `--cor-ato`, `--fundo-ato` **(planejado)** | trocados a cada ato; valores em `ATOS` (`content/descida.ts`) | borda, destaque e fundo do ato atual |
| `--pixel-borda` **(planejado)** | `2px` | borda de toda caixa pixel |
| `--pixel-sombra` **(planejado)** | `4px 4px 0` | sombra dura, sem desfoque |

As 7 cores de ato têm fonte única em `ATOS`, porque a cena 3D lê os mesmos valores.

## Componentes

Base: shadcn/ui em `components/ui/` (47 arquivos). **Só dois são usados hoje** fora da própria pasta: `button` e `dropdown-menu`. O `aspect-ratio` passa a ser usado pela `Moldura`.

| Componente | Arquivo | Props / variações | Quando usar | Quando NÃO usar |
|---|---|---|---|---|
| `Button` | `components/ui/button.tsx` | `variant`, `size`, `asChild`; `variant: "pixel"` **(planejado)** | toda ação e todo link com cara de botão | texto corrido com link |
| `DropdownMenu` | `components/ui/dropdown-menu.tsx` | padrão do Radix | menu de poucas opções (tema) | navegação principal |
| `Tabs` | `components/ui/tabs.tsx` | padrão do Radix | trocar de item dentro de um ato **(planejado)** | navegação entre atos (é a navegação lateral) |
| `Card` | `components/ui/card.tsx` | partes `CardHeader`, `CardContent`…; classe `pixel-caixa` **(planejado)** | bloco de texto com título | balão de fala |
| `Badge` | `components/ui/badge.tsx` | `variant` | etiqueta de tecnologia | botão |
| `Condessa` **(planejado)** | `components/descida/condessa.tsx` | `gesto`, `escala`, `cor` | o sprite da Condessa (folha em `public/descida/condessa.png`) | qualquer outra animação |
| `Moldura` **(planejado)** | `components/descida/moldura.tsx` | `tipo: "monitor" \| "celular"`, `video`, `prints`, `alt` | a tela real de um projeto, em print ou vídeo; usa `AspectRatio` por dentro | foto de pessoa ou imagem decorativa |
| `BalaoDeFala` **(planejado)** | `components/descida/balao.tsx` | `quem`, `children` | fala da Condessa, com `aria-live` | aviso de sistema (use `Button` pixel ou texto) |
| `ModeToggle` | `components/mode-toggle.tsx` | — | seletor de tema da home atual | na experiência (ela é só escura) |
| `LanguageProvider` | `components/language-provider.tsx` | `defaultLanguage` | idioma pt-BR / en-US do site inteiro | — |

Os outros 42 arquivos de `components/ui/` estão instalados e sem uso. Antes de criar algo novo, veja se um deles já resolve.

Hoje `Cartao` e `Condessa` existem como funções dentro de `components/descida/descida.tsx`, com estilo escrito no lugar. A extração para as peças acima é tarefa do SDD.

## Padrões de tela

| Padrão | Onde já existe | Peças |
|---|---|---|
| Seção de landing page (título, texto, grade de cartões com animação de entrada) | `components/about.tsx`, `skills.tsx`, `projects.tsx`, `contact.tsx` | `Button`, Framer Motion; sai do ar quando a experiência virar a home |
| Ato da descida (uma tela: cartão à esquerda, objetos 3D no centro-direita, Condessa no canto inferior direito) | `components/descida/descida.tsx` | abas de itens, cartão, balão, Condessa, aviso de descer |
| Camadas da experiência (ordem fixa de `z-index`, do fundo do ato ao cabeçalho) | `components/descida/camadas.tsx` e `descida.tsx` | cenário em 3 camadas, canvas 3D, efeitos, HTML |
