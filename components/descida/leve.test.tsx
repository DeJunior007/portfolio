import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, within } from "@testing-library/react";
import { ATOS, Idioma, PARADAS_DO_ATO, PESSOA } from "@/content/descida";
import { SecaoLeve } from "./leve";

// Os registros de arte estão vazios hoje: os testes preenchem e esvaziam por conta própria.
const registros = vi.hoisted(() => ({
  telas: {} as Record<string, unknown>,
  arte: {} as Record<number, unknown>,
}));
vi.mock("./telas", () => ({ TELAS: registros.telas }));
vi.mock("./arte", () => ({ ARTE_DO_CENARIO: registros.arte }));

const esvaziar = (registro: Record<string | number, unknown>) => {
  for (const chave of Object.keys(registro)) delete registro[chave];
};

afterEach(() => {
  cleanup();
  esvaziar(registros.telas);
  esvaziar(registros.arte);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const montar = (i: number, idioma: Idioma, vivo: boolean) =>
  render(<SecaoLeve ato={ATOS[i]} paradas={PARADAS_DO_ATO[i]} idioma={idioma} vivo={vivo} />);

// Um IntersectionObserver que já avisa "entrou na tela", para a seção tentar pintar o fundo.
const secaoNaTela = () => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private aviso: IntersectionObserverCallback) {}
      observe(alvo: Element) {
        this.aviso(
          [{ isIntersecting: true, target: alvo } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
};

describe("SecaoLeve", () => {
  it("são 7 atos, cada um com pelo menos uma parada", () => {
    expect(ATOS).toHaveLength(7);
    expect(PARADAS_DO_ATO).toHaveLength(7);
    for (const paradas of PARADAS_DO_ATO) expect(paradas.length).toBeGreaterThan(0);
  });

  for (const idioma of ["pt-BR", "en-US"] as Idioma[]) {
    it(`sem navegador (vivo = false) entrega todos os títulos em ${idioma}, sem canvas`, () => {
      ATOS.forEach((ato, i) => {
        const { container, unmount } = montar(i, idioma, false);
        const titulos = within(container)
          .getAllByRole("heading")
          .map((t) => t.textContent);
        for (const parada of PARADAS_DO_ATO[i]) expect(titulos).toContain(parada.titulo[idioma]);
        expect(container.querySelector("canvas")).toBeNull();
        expect(container.querySelector("video")).toBeNull();
        // sem tela registrada, a única imagem é a foto, e só no ato 1
        expect(container.querySelectorAll("img")).toHaveLength(ato.id === 1 ? 1 : 0);
        expect(container.querySelectorAll("li").length).toBeGreaterThanOrEqual(PARADAS_DO_ATO[i].length);
        unmount();
      });
    });

    it(`número e nome do ato em ${idioma} vêm do cartão, na cor do ato; a seção não tem cabeçalho próprio`, () => {
      ATOS.forEach((ato, i) => {
        const { container, unmount } = montar(i, idioma, false);
        expect(container.querySelector("header")).toBeNull();
        const linha = `${idioma === "pt-BR" ? "Ato" : "Act"} ${ato.id} · ${ato.rotulo[idioma]}`;
        const linhas = within(container).queryAllByText(linha);
        // a capa (ato 0) não leva a linha; nos outros atos, uma por cartão
        expect(linhas).toHaveLength(PARADAS_DO_ATO[i].filter((p) => p.tipo !== "capa").length);
        for (const el of linhas) {
          expect(el).toHaveStyle({ color: ato.cor });
          expect(el.style.fontFamily).toContain("--fonte-pixel");
        }
        unmount();
      });
    });

    it(`o título do ato não aparece duplicado como heading em ${idioma}`, () => {
      ATOS.forEach((ato, i) => {
        const { container, unmount } = montar(i, idioma, false);
        const titulos = within(container).getAllByRole("heading");
        const textos = titulos.map((t) => t.textContent);
        expect(textos.filter((t) => t === ato.rotulo[idioma]).length).toBeLessThanOrEqual(1);
        // nenhum título repetido na seção: um heading por parada, e só
        expect(textos).toEqual(PARADAS_DO_ATO[i].map((p) => p.titulo[idioma]));
        // a abertura começa pelo h1 (o nome); os outros atos, por h2
        expect(titulos[0].tagName).toBe(ato.id === 0 ? "H1" : "H2");
        expect(container.querySelectorAll("h1")).toHaveLength(ato.id === 0 ? 1 : 0);
        unmount();
      });
    });

    it(`a Condessa está em cada seção com a fala do ato em ${idioma}, parada e dentro do fluxo`, () => {
      ATOS.forEach((ato, i) => {
        for (const vivo of [false, true]) {
          const { container, unmount } = montar(i, idioma, vivo);
          const bloco = container.querySelector(`[data-fala-do-ato="${ato.id}"]`) as HTMLElement;
          expect(bloco).not.toBeNull();
          expect(container.querySelectorAll("[data-condessa]")).toHaveLength(1);
          const condessa = bloco.querySelector("[data-condessa]") as HTMLElement;
          // pose fixa: o primeiro quadro da folha
          expect(condessa).toHaveAttribute("data-condessa", "idle");
          expect(condessa.style.backgroundPosition).toMatch(/^0(px)? 0(px)?$/);
          // o balão diz quem fala e traz a fala do ato
          const fala = within(bloco).getByText(ato.fala[idioma]);
          expect(fala).toHaveTextContent("Condessa");
          // nada preso à janela: nem classe nem estilo de posição fixa
          const nos = [bloco].concat(Array.from(bloco.querySelectorAll<HTMLElement>("*")));
          for (const no of nos) {
            expect(no.className).not.toMatch(/(^|\s)fixed(\s|$)/);
            expect(no.style.position).not.toBe("fixed");
          }
          unmount();
        }
      });
    });
  }

  it("a Condessa fica parada: depois de alguns quadros, nem troca de quadro nem sai do lugar", () => {
    const pedidos: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => pedidos.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const { container } = montar(3, "pt-BR", true);
    for (let quadro = 1; quadro <= 5; quadro++) {
      for (const f of pedidos.splice(0)) f(performance.now() + quadro * 200);
    }
    const condessa = container.querySelector("[data-condessa]") as HTMLElement;
    expect(condessa).toHaveAttribute("data-condessa", "idle");
    expect(condessa.style.backgroundPosition).toMatch(/^0(px)? 0(px)?$/);
    expect((condessa.parentElement as HTMLElement).style.transform).toBe("");
  });

  it("na abertura o nome vem antes da Condessa; nos outros atos ela abre a seção", () => {
    ATOS.forEach((ato, i) => {
      const { container, unmount } = montar(i, "pt-BR", false);
      const bloco = container.querySelector("[data-fala-do-ato]") as HTMLElement;
      const lista = container.querySelector("ul") as HTMLElement;
      const depois = Boolean(lista.compareDocumentPosition(bloco) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(depois).toBe(ato.id === 0);
      unmount();
    });
  });

  it("a foto do Deilton aparece só no ato 1, com o nome no alt e sem pixelar", () => {
    ATOS.forEach((ato, i) => {
      for (const idioma of ["pt-BR", "en-US"] as Idioma[]) {
        const { container, unmount } = montar(i, idioma, false);
        const fotos = Array.from(container.querySelectorAll<HTMLImageElement>('img[src="/deilton.jpg"]'));
        if (ato.id !== 1) {
          expect(fotos).toHaveLength(0);
          unmount();
          continue;
        }
        expect(fotos).toHaveLength(1);
        const foto = fotos[0];
        expect(foto).toHaveAttribute("alt", PESSOA.nome);
        expect(foto).toHaveAttribute("loading", "lazy");
        expect(foto).toHaveAttribute("width", "128");
        expect(foto).toHaveAttribute("height", "128");
        expect(foto.className).toContain("rounded-full");
        // o anel leva a cor do ato
        expect(foto.style.boxShadow).toContain(ato.cor);
        // nítida: nem ela nem quem a contém pede image-rendering: pixelated, e não há canvas
        expect(foto.style.imageRendering).toBe("auto");
        let no: HTMLElement | null = foto;
        while (no && container.contains(no)) {
          expect(no.style.imageRendering).not.toBe("pixelated");
          no = no.parentElement;
        }
        expect(foto.closest("canvas")).toBeNull();
        expect(container.querySelector("canvas")).toBeNull();
        unmount();
      }
    });
  });

  it("vivo = true não quebra quando o canvas 2D não existe (getContext devolve null)", () => {
    const contexto = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    secaoNaTela();
    ATOS.forEach((ato, i) => {
      const { container, unmount } = montar(i, "pt-BR", true);
      for (const parada of PARADAS_DO_ATO[i]) {
        expect(within(container).getAllByText(parada.titulo["pt-BR"]).length).toBeGreaterThan(0);
      }
      // o fundo é um canvas 2D comum, atrás do conteúdo e fora da leitura de tela
      const fundo = container.querySelector(`[data-fundo-do-ato="${ato.id}"]`);
      expect(fundo).toHaveAttribute("aria-hidden", "true");
      expect(fundo?.querySelectorAll("canvas")).toHaveLength(1);
      expect(container.querySelector("video")).toBeNull();
      unmount();
    });
    // a pintura foi tentada de verdade, e só com contexto 2D (nada de WebGL)
    expect(contexto).toHaveBeenCalled();
    for (const chamada of contexto.mock.calls) expect(chamada[0]).toBe("2d");
  });

  it("vivo = true também não quebra sem IntersectionObserver avisar nem ResizeObserver", () => {
    const contexto = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(() => montar(1, "en-US", true).unmount()).not.toThrow();
    // a seção ainda não entrou na tela: nada foi pintado
    expect(contexto).not.toHaveBeenCalled();
  });

  it("ato com arte pintada usa a imagem de fundo no lugar do canvas", () => {
    registros.arte[2] = {
      fundo: "/descida/cenario/2-fundo.png",
      meio: "/descida/cenario/2-meio.png",
      frente: "/descida/cenario/2-frente.png",
    };
    const { container } = montar(2, "pt-BR", true);
    const fundo = container.querySelector('[data-fundo-do-ato="2"]');
    expect(fundo?.querySelector("canvas")).toBeNull();
    const imagem = fundo?.querySelector("img");
    expect(imagem).toHaveAttribute("src", "/descida/cenario/2-fundo.png");
    expect(imagem).toHaveAttribute("alt", "");
  });

  it("parada com tela registrada mostra o primeiro print, com alt no idioma, e nunca vídeo", () => {
    const i = PARADAS_DO_ATO.findIndex((paradas) => paradas.length > 1);
    const parada = PARADAS_DO_ATO[i][1];
    registros.telas[parada.id] = {
      moldura: "monitor",
      video: `/descida/telas/${parada.id}.webm`,
      prints: [`/descida/telas/${parada.id}-1.webp`, `/descida/telas/${parada.id}-2.webp`],
      alt: { "pt-BR": "Tela do projeto", "en-US": "Project screen" },
    };

    for (const [idioma, alt] of [
      ["pt-BR", "Tela do projeto"],
      ["en-US", "Project screen"],
    ] as [Idioma, string][]) {
      const { container, unmount } = montar(i, idioma, false);
      const imagens = container.querySelectorAll("img");
      expect(imagens).toHaveLength(1);
      expect(imagens[0]).toHaveAttribute("src", `/descida/telas/${parada.id}-1.webp`);
      expect(imagens[0]).toHaveAttribute("alt", alt);
      expect(imagens[0]).toHaveAttribute("loading", "lazy");
      // logo depois do cartão da própria parada
      const item = imagens[0].closest("li");
      expect(within(item as HTMLElement).getAllByText(parada.titulo[idioma]).length).toBeGreaterThan(0);
      expect(container.querySelector(`[data-tela="${parada.id}"]`)).toHaveAttribute("data-midia", "print");
      expect(container.querySelector("video")).toBeNull();
      unmount();
    }
  });
});
