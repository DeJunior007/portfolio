// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { LanguageProvider } from "@/components/language-provider";
import { ATOS, Idioma, PARADAS, PESSOA } from "@/content/descida";
import { Descida } from "./descida";

// O que o servidor entrega (e o que o buscador lê) tem de trazer todo o texto, sem o 3D.
// Roda em ambiente node, sem window nem document, como no `next build`: se a página
// tocar no navegador durante a renderização, o teste quebra aqui.
// A cena entra por next/dynamic com ssr: false; no teste ela vira um componente vazio,
// então nem o three chega a ser importado.
vi.mock("next/dynamic", () => ({
  default: () => () => null,
}));

// O React escapa estes caracteres no HTML; o texto procurado passa pelo mesmo filtro.
const escapar = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

const noServidor = (idioma: Idioma) =>
  renderToString(
    <LanguageProvider defaultLanguage={idioma}>
      <Descida />
    </LanguageProvider>
  );

describe("Descida no servidor (sem 3D)", () => {
  it("roda sem navegador", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it("entrega o nome e o título em pt-BR de todas as paradas", () => {
    const html = noServidor("pt-BR");
    expect(html).toContain(escapar(PESSOA.nome));
    const faltando = PARADAS.filter((p) => !html.includes(escapar(p.titulo["pt-BR"]))).map((p) => p.id);
    expect(faltando).toEqual([]);
  });

  it("entrega o título em en-US de todas as paradas quando o idioma é inglês", () => {
    const html = noServidor("en-US");
    expect(html).toContain(escapar(PESSOA.nome));
    const faltando = PARADAS.filter((p) => !html.includes(escapar(p.titulo["en-US"]))).map((p) => p.id);
    expect(faltando).toEqual([]);
  });

  it("tem uma seção com data-ato para cada um dos 7 atos", () => {
    const html = noServidor("pt-BR");
    const atos = Array.from(html.matchAll(/\sdata-ato="(\d+)"/g), (m) => Number(m[1]));
    expect(atos).toHaveLength(7);
    expect(atos).toEqual(ATOS.map((a) => a.id));
  });

  it("ainda não escolheu o modo: sai como carregando, sem canvas", () => {
    const html = noServidor("pt-BR");
    expect(html).toContain('data-modo="carregando"');
    expect(html).not.toContain("<canvas");
  });
});
