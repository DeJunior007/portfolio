import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { Idioma, PESSOA } from "@/content/descida";
import { Progress } from "@/components/ui/progress";
import { SAIDA_DO_CARREGAMENTO, TelaDeCarregamento } from "./carregando";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const montar = (progresso: number, idioma: Idioma = "pt-BR", pronto = false) =>
  render(<TelaDeCarregamento pronto={pronto} progresso={progresso} idioma={idioma} />);

const barra = (raiz: HTMLElement) => raiz.querySelector('[role="progressbar"]') as HTMLElement;

describe("TelaDeCarregamento", () => {
  it("já vem no HTML do servidor, com a regra do noscript e a barra", () => {
    const html = renderToString(<TelaDeCarregamento pronto={false} progresso={0} idioma="pt-BR" />);
    expect(html).toContain("data-carregando");
    expect(html).toContain('role="status"');
    expect(html).toContain("<noscript><style>.descida-carregando{display:none}</style></noscript>");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain("descida-carregando");
    expect(html).toContain(PESSOA.nome);
    expect(html).toContain("preparando a descida");
  });

  it("aria-valuenow acompanha o progresso", () => {
    const casos: Array<[number, string]> = [
      [0, "0"],
      [0.5, "50"],
      [1, "100"],
    ];
    casos.forEach(([progresso, esperado]) => {
      const { container, unmount } = montar(progresso);
      expect(barra(container).getAttribute("aria-valuenow")).toBe(esperado);
      expect(barra(container).getAttribute("aria-valuemax")).toBe("100");
      unmount();
    });
  });

  it("progresso fora de 0 a 1 não quebra a barra", () => {
    const acima = montar(1.4);
    expect(barra(acima.container).getAttribute("aria-valuenow")).toBe("100");
    acima.unmount();
    const abaixo = montar(-0.2);
    expect(barra(abaixo.container).getAttribute("aria-valuenow")).toBe("0");
  });

  it("a barra é o Progress pixel, em degraus de bloco inteiro", () => {
    const { container, rerender } = montar(0);
    const raiz = barra(container);
    expect(raiz.getAttribute("data-variant")).toBe("pixel");
    expect(raiz.className).toContain("rounded-none");
    expect(raiz.className).toContain("border-[color:var(--cor-ato)]");
    expect(raiz.className).toContain("bg-[color:var(--pixel-fundo)]");
    expect(raiz.className).not.toContain("rounded-full");

    const recorte = () => (raiz.firstElementChild as HTMLElement).style.clipPath;
    expect(recorte()).toContain("* 0 / 12");
    // 0,5 enche 6 dos 12 blocos; 0,52 ainda são 6 (não desliza); 1 enche os 12
    rerender(<TelaDeCarregamento pronto={false} progresso={0.5} idioma="pt-BR" />);
    expect(recorte()).toContain("* 6 / 12");
    rerender(<TelaDeCarregamento pronto={false} progresso={0.52} idioma="pt-BR" />);
    expect(recorte()).toContain("* 6 / 12");
    rerender(<TelaDeCarregamento pronto={false} progresso={1} idioma="pt-BR" />);
    expect(recorte()).toContain("* 12 / 12");
    expect((raiz.firstElementChild as HTMLElement).style.transform).toBe("");
  });

  it("fala nos dois idiomas, no texto e no nome da barra", () => {
    const pt = montar(0.5, "pt-BR");
    expect(pt.getByRole("status").textContent).toContain("preparando a descida");
    expect(pt.getByRole("status").textContent).toContain(PESSOA.nome);
    expect(pt.getByRole("progressbar", { name: "Carregando a descida" })).toBeTruthy();
    pt.unmount();

    const en = montar(0.5, "en-US");
    expect(en.getByRole("status").textContent).toContain("preparing the descent");
    expect(en.getByRole("status").textContent).not.toContain("preparando a descida");
    expect(en.getByRole("progressbar", { name: "Loading the descent" })).toBeTruthy();
  });

  it("o texto de apoio usa o token, sem cor solta", () => {
    const { container } = montar(0);
    const classes = Array.from(container.querySelectorAll("[class]"))
      .map((el) => el.getAttribute("class"))
      .join(" ");
    expect(classes).toContain("text-[color:var(--pixel-texto)]");
    expect(classes).not.toMatch(/slate|white|#[0-9a-fA-F]{3,8}/);
  });

  it("com pronto, apaga e sai do DOM depois de SAIDA_DO_CARREGAMENTO", () => {
    vi.useFakeTimers();
    const { container, rerender } = montar(0.5);
    const tela = () => container.querySelector("[data-carregando]") as HTMLElement | null;
    expect(tela()?.style.opacity).toBe("1");

    // sem pronto, o tempo passa e ela continua lá
    act(() => {
      vi.advanceTimersByTime(SAIDA_DO_CARREGAMENTO * 3);
    });
    expect(tela()).not.toBeNull();

    rerender(<TelaDeCarregamento pronto progresso={1} idioma="pt-BR" />);
    expect(tela()?.style.opacity).toBe("0");
    expect(tela()?.style.pointerEvents).toBe("none");
    act(() => {
      vi.advanceTimersByTime(SAIDA_DO_CARREGAMENTO - 1);
    });
    expect(tela()).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(tela()).toBeNull();
  });
});

describe("Progress", () => {
  it("sem variant continua com as classes e o transform padrão", () => {
    const { getByRole } = render(<Progress value={30} />);
    const raiz = getByRole("progressbar");
    expect(raiz.className).toBe("relative h-4 w-full overflow-hidden rounded-full bg-secondary");
    expect(raiz.getAttribute("data-variant")).toBe("default");
    expect(raiz.getAttribute("aria-valuenow")).toBe("30");
    const indicador = raiz.firstElementChild as HTMLElement;
    expect(indicador.className).toBe("h-full w-full flex-1 bg-primary transition-all");
    expect(indicador.style.transform).toBe("translateX(-70%)");
    expect(indicador.style.clipPath).toBe("");
  });

  it("variant pixel não tem raio nem transição e aceita className por cima", () => {
    const { getByRole } = render(<Progress variant="pixel" value={100} className="w-[200px]" />);
    const raiz = getByRole("progressbar");
    expect(raiz.className).toContain("rounded-none");
    expect(raiz.className).toContain("w-[200px]");
    expect(raiz.className).not.toContain("w-full");
    expect(raiz.className).not.toContain("bg-secondary");
    const indicador = raiz.firstElementChild as HTMLElement;
    expect(indicador.className).toContain("transition-none");
    expect(indicador.className).toContain("bg-[color:var(--cor-ato)]");
    expect(indicador.className).toContain("[mask-image:");
  });
});
