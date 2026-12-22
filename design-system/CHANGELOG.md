# Changelog do design system — portfolio

Toda mudança em token, componente ou padrão de tela, a mais recente primeiro.

## 2026-12-22 — SDD experiencia-scroll (design)

- **Catálogo criado** a partir do código: tokens de `app/globals.css`, componentes de `components/ui/` em uso e os padrões de tela.
- **Token** `--fonte-pixel`: novo, DotGothic16, para a experiência "A descida".
- **Padrão novo** "Ato da descida" e "Camadas da experiência", já no código da demo (`components/descida/`).
- **Planejado, ainda não feito:** `Button` com `variant: "pixel"`; tokens `--cor-ato`, `--fundo-ato`, `--pixel-borda`, `--pixel-sombra`; classe `pixel-caixa`; novos `Condessa` e `BalaoDeFala` extraídos de `descida.tsx` (nenhum componente existente anima folha de sprites nem faz balão com `aria-live`).
- **Planejado:** novo `Moldura` (monitor ou celular em pixel com print ou vídeo do projeto): nada no catálogo emoldura mídia como aparelho; a proporção reusa `AspectRatio`.
