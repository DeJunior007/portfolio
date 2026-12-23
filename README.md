# Portfólio de Deilton Pedro Junior

Meu portfólio como uma descida: você rola a página e atravessa sete atos em 3D e pixel art, guiado pela Condessa, a personagem do meu assistente pessoal.

**No ar:** https://deilton.portfolio.dekasis.com.br

![Abertura do site: cidade em pixel art à noite, o nome Deilton Pedro Junior e a Condessa convidando a descer](.github/readme/abertura.webp)

> **In English:** my portfolio as a scroll-driven descent through seven acts in 3D and pixel art. Built with Next.js, TypeScript and React Three Fiber. The site is available in English through the `EN` button in the header.

## O que tem na descida

| Ato | O que mostra |
|---|---|
| 0. Abertura | A Condessa se apresenta |
| 1. Quem | Formação, certificação AWS e idiomas |
| 2. Clientes em produção | Ouri Joias, MultiVideos e Wedding Platform |
| 3. Produtos próprios | Magi, Shapei, Assist-Learn, Tensura SMP, Ledger Distribuído e ReelForge |
| 4. A máquina | Os serviços, o agente e as VPS por baixo de tudo |
| 5. Trajetória | Onde trabalhei, de 2022 até aqui |
| 6. Contato | Como falar comigo |

Os projetos dos atos 2 e 3 aparecem com vídeo da tela real. Os sistemas de clientes foram gravados com dados de demonstração.

![Ato 3, produtos próprios: a tela do Magi dentro de um monitor em pixel art, ao lado do cartão do projeto](.github/readme/produtos.webp)

## Como funciona

- **Um gesto, um ato.** O scroll só dispara a troca. A sequência tem tempo próprio, e giros seguidos da roda, do teclado ou do toque não pulam atos.
- **3D e navegador na mesma grade de pixels.** A cena em React Three Fiber, os cenários em camadas, as partículas e a cortina de transição seguem um relógio só ([`transicao.ts`](components/descida/transicao.ts)).
- **Versão leve.** Telas com menos de 900 px, "reduzir movimento" ligado ou navegador sem WebGL recebem o mesmo conteúdo sem 3D.
- **O site não cai com a placa de vídeo.** Se o navegador perde o contexto WebGL, a cena se remonta sozinha. Se perde várias vezes seguidas, a página passa para a versão leve.
- **Carregamento sem montagem à vista.** A tela inicial já vem no HTML e só sai quando a fonte, o sprite e a cena estão prontos.
- **Arte com limite de peso.** `yarn peso` confere tamanho e formato de modelos, vídeos e imagens.

## Tecnologias

- **Base:** Next.js 13 (App Router, exportação estática), React 18 e TypeScript
- **3D:** Three.js e React Three Fiber
- **Interface:** Tailwind CSS, Radix UI (shadcn/ui) e Framer Motion
- **Testes:** Vitest, Testing Library e Playwright
- **CI:** GitHub Actions com lint, tipos, testes e build

## Rodar localmente

Precisa de Node.js 22.12 ou mais novo e Yarn 1.

```bash
git clone https://github.com/DeJunior007/portfolio.git
cd portfolio
yarn install
yarn dev
```

Abra http://localhost:3000.

| Comando | Para quê |
|---|---|
| `yarn build` | Gera o site estático em `out/` |
| `yarn lint` e `yarn typecheck` | Lint e checagem de tipos |
| `yarn test` | Testes de unidade e de componente |
| `yarn e2e` | Testes no navegador (antes, `yarn playwright install chromium`) |
| `yarn peso` | Confere o peso da arte |

## Onde fica cada coisa

```
app/                  página e metadados
components/descida/   a experiência: cena 3D, camadas, transição, Condessa e versão leve
components/ui/        componentes de base (shadcn/ui)
content/descida.ts    textos dos atos e dos projetos, em português e inglês
design-system/        catálogo dos componentes e histórico de mudanças
e2e/                  testes no navegador
public/descida/       sprite, modelos 3D, vídeos e prints
scripts/              conferência do peso da arte
```

Para mudar a história, edite `content/descida.ts`. Os rótulos da interface ficam nos componentes.

## Contato

[LinkedIn](https://www.linkedin.com/in/deilton-pedro/) · [GitHub](https://github.com/DeJunior007) · [deiltonp74@gmail.com](mailto:deiltonp74@gmail.com)
