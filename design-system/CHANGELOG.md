# Changelog do design system — portfolio

Toda mudança em token, componente ou padrão de tela, a mais recente primeiro.

## 2026-12-22 — recuperação quando o navegador perde os gráficos

- **Componente novo** `GuardaDaCena` (`components/descida/guarda-da-cena.tsx`): barreira de erro em volta da cena 3D; sem contexto WebGL, a página cai para a versão leve no mesmo ato, em vez de sumir.
- **`Moldura`**: vídeo que falha dá lugar aos prints. Falha de decodificação vale para a página toda até recarregar.
- **Cenários** (3D e versão leve) são repintados quando o contexto 2D volta.

## 2026-12-22 — telas de todos os projetos e primeira peça 3D

- **`Moldura` com mídia nos projetos** (`components/descida/telas.ts`): cada projeto tem vídeo (webm com mp4 de reserva) e dois prints; o teste `telas.test.ts` cruza projetos, registros e arquivos.
- **Peça do ambiente em modelo 3D** (`PecaDoAmbiente`): a torre das VPS vem de `public/descida/modelos/torre.glb`. O arquivo só é pedido um ato antes de aparecer, acende com o destaque do `Item`, e a prop nova `sempre` mantém por cima da peça o que é animado em código (as luzes). O registro ganhou `brilho` e `frente`.
- **Cabeçalho na versão leve** com fundo `--pixel-tinta` e borda na `--cor-ato`: o texto rolava por baixo e ficava ilegível.

## 2026-12-22 — adendo de abertura e celular (regularização)

- **`Progress` sem o `@radix-ui/react-progress`**: o minificador do Next 13.5.1 quebra o build com esse pacote; o componente passou a escrever o papel e os atributos de acessibilidade. Props e classes iguais.
- **`Progress`** (`components/ui/progress.tsx`): nova `variant: "pixel"` (sem raio, borda `--pixel-borda` na `--cor-ato`, fundo `--pixel-fundo`, indicador na `--cor-ato` cortado em blocos, avanço em degraus; só dentro de `.descida`). **Reuso:** a `TelaDeCarregamento` passa a compor o `Progress` pixel no lugar da barra de 12 blocos feita à mão.
- **Tokens novos** no escopo `.descida`: `--pixel-texto` (`#cbd5e1`, texto de apoio sobre o fundo escuro) e `--pixel-texto-fraco` (`#94a3b8`, aviso discreto), no lugar das cores do Tailwind soltas na tela de carregamento e no aviso do celular.
- **Padrões novos** no catálogo: "Aviso discreto" (parágrafo com ícone do lucide e `--pixel-texto-fraco`, sem ação; hoje o aviso do computador na versão leve, marcador `data-aviso-celular`) e "Abertura" (tela de carregamento em `z-[60]`, acima do cabeçalho `z-30`). O padrão "Camadas da experiência" ganha o `z-[60]`.
- **Catálogo limpo:** saíram a linha `ModeToggle` e o padrão "Seção de landing page", que citavam arquivos apagados na troca da home. A contagem de `components/ui/` foi refeita do código: 47 arquivos, 6 em uso (`button`, `tabs`, `card`, `badge`, `aspect-ratio`, `progress`) e 41 sem uso; o `dropdown-menu` ficou sem uso com a saída do seletor de tema. O cabeçalho do catálogo deixou de citar a pasta do SDD, que não é versionada.

## 2026-12-22 — tela de carregamento e aviso no celular

- **Componente novo** `TelaDeCarregamento` (`components/descida/carregando.tsx`): cobre a página até a fonte pixel, o sprite da Condessa e a cena estarem prontos. Nada no catálogo cobria a tela cheia de espera. A barra em blocos nasceu feita à mão, porque o `Progress` do shadcn era barra lisa com raio; corrigido no adendo acima: o `Progress` serve, com a `variant: "pixel"`, e a tela passa a usá-lo.
- **Padrão novo** na versão leve: aviso discreto de que no computador a experiência é animada, só em tela estreita.

## 2026-12-22 — SDD experiencia-scroll (integração de T01 a T09 e correção 1)

- **Componente novo** `Moldura` (`components/descida/moldura.tsx`): monitor ou celular em pixel com o print ou o vídeo do projeto; deixou de ser planejado.
- **`BalaoDeFala` na versão leve**: entra no fluxo de cada ato, ao lado da `Condessa` em pose fixa, com rabicho lateral desenhado em `leve.tsx` (o rabicho de baixo é escondido por `className`). No 3D continua fixo no canto.
- **Cartão**: o ícone do link segue o destino (GitHub, arquivo do site, link de fora).
- **Saíram** os componentes da landing antiga (`hero`, `about`, `skills`, `projects`, `contact`, `footer`, `header`, `certifications`, `mode-toggle`, `effects/*`) e o `Toaster` do layout. O site passa a ser só escuro (`forcedTheme="dark"`).
- `--fonte-pixel` passa a ser definida em `app/page.tsx`.

## 2026-12-22 — SDD experiencia-scroll (T01: peças e tokens da descida)

- **`Button`**: nova `variant: "pixel"` (borda `--pixel-borda` na `--cor-ato`, fundo `--pixel-fundo`, fonte `--fonte-pixel`, sem raio, sem o salto do hover; sem `size` fica baixo e justo). Usada no cabeçalho, na navegação lateral e nos links de contato do cartão.
- **Tokens novos** no escopo `.descida`: `--pixel-fundo`, `--pixel-fundo-rotulo`, `--pixel-tinta`, `--pixel-brilho`, `--pixel-rosa`. A raiz da experiência passa a definir `--cor-ato` e `--fundo-ato` a cada ato.
- **Classe nova** `.descida .pixel-caixa` (borda, fundo escuro e sombra dura na cor do ato).
- **Componentes novos** `Condessa` (`components/descida/condessa.tsx`) e `BalaoDeFala` (`components/descida/balao.tsx`), extraídos de `descida.tsx` sem mudar o comportamento.
- **Reuso**: as abas de itens do ato passam a ser `Tabs` (ganham seta esquerda/direita no teclado); o cartão passa a ser `Card` com `pixel-caixa`; as etiquetas de tecnologia passam a ser `Badge`.
- `descida.tsx` sem cor em hexadecimal. Continua planejado: `Moldura`.

## 2026-12-22 — SDD experiencia-scroll (design)

- **Catálogo criado** a partir do código: tokens de `app/globals.css`, componentes de `components/ui/` em uso e os padrões de tela.
- **Token** `--fonte-pixel`: novo, DotGothic16, para a experiência "A descida".
- **Padrão novo** "Ato da descida" e "Camadas da experiência", já no código da demo (`components/descida/`).
- **Planejado, ainda não feito:** `Button` com `variant: "pixel"`; tokens `--cor-ato`, `--fundo-ato`, `--pixel-borda`, `--pixel-sombra`; classe `pixel-caixa`; novos `Condessa` e `BalaoDeFala` extraídos de `descida.tsx` (nenhum componente existente anima folha de sprites nem faz balão com `aria-live`).
- **Planejado:** novo `Moldura` (monitor ou celular em pixel com print ou vídeo do projeto): nada no catálogo emoldura mídia como aparelho; a proporção reusa `AspectRatio`.
