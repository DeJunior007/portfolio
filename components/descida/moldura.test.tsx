import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { estadoInicial, RefEstado } from "./mapa";
import { esquecerFalhaDeVideo, Moldura, TROCA_DE_PRINT_MS } from "./moldura";
import { CamadaDeTelas, ENTRADA_DA_TELA_MS } from "./telas-camada";
import type { Tela } from "./telas";

// o registro de verdade fica vazio até o orquestrador preencher: aqui entram duas telas de teste
vi.mock("./telas", () => ({
  TELAS: {
    ouri: {
      moldura: "monitor",
      video: "/descida/telas/ouri.webm",
      prints: ["/descida/telas/ouri-1.webp"],
      alt: { "pt-BR": "Painel do Ouri", "en-US": "Ouri dashboard" },
    },
    shapei: {
      moldura: "celular",
      prints: ["/descida/telas/_exemplo-celular-1.webp"],
      alt: { "pt-BR": "Tela do Shapei", "en-US": "Shapei screen" },
    },
  },
}));

const DE_PRINT: Tela = {
  moldura: "monitor",
  prints: ["/descida/telas/_exemplo-monitor-1.webp"],
  alt: { "pt-BR": "Tela de exemplo do projeto", "en-US": "Sample project screen" },
};

const DE_VIDEO: Tela = {
  moldura: "celular",
  video: "/descida/telas/exemplo.webm",
  prints: ["/descida/telas/_exemplo-celular-1.webp"],
  alt: { "pt-BR": "Vídeo de exemplo do projeto", "en-US": "Sample project video" },
};

// só os relógios: o requestAnimationFrame da camada é trocado à mão, mais abaixo
const RELOGIOS = ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] as const;

// o jsdom não toca mídia: play e pause viram espiões
const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();

beforeEach(() => {
  play.mockClear();
  pause.mockClear();
  vi.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(pause);
});

afterEach(() => {
  cleanup();
  esquecerFalhaDeVideo();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Moldura", () => {
  it("marca o projeto e mostra o print com o alt em português", () => {
    const { container } = render(<Moldura id="learn" tela={DE_PRINT} idioma="pt-BR" tocando={false} />);
    const raiz = container.querySelector("[data-tela]");
    expect(raiz).toHaveAttribute("data-tela", "learn");
    expect(raiz).toHaveAttribute("data-midia", "print");
    const print = screen.getByAltText("Tela de exemplo do projeto");
    expect(print).toHaveAttribute("src", "/descida/telas/_exemplo-monitor-1.webp");
    expect(print).toHaveStyle({ imageRendering: "auto" });
    expect(container.querySelector("video")).toBeNull();
  });

  it("troca o alt quando o idioma é inglês", () => {
    render(<Moldura id="learn" tela={DE_PRINT} idioma="en-US" tocando={false} />);
    expect(screen.getByAltText("Sample project screen")).toBeInTheDocument();
    expect(screen.queryByAltText("Tela de exemplo do projeto")).toBeNull();
  });

  it("com vídeo, não toca sozinho nem mostra controles", () => {
    const { container } = render(<Moldura id="shapei" tela={DE_VIDEO} idioma="pt-BR" tocando={false} />);
    expect(container.querySelector("[data-tela]")).toHaveAttribute("data-midia", "video");
    const video = container.querySelector("video") as HTMLVideoElement;
    expect(video).not.toBeNull();
    expect(video).not.toHaveAttribute("autoplay");
    expect(video.autoplay).toBe(false);
    expect(video).not.toHaveAttribute("controls");
    expect(video.controls).toBe(false);
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute("loop");
    expect(video).toHaveAttribute("playsinline");
    expect(video).toHaveAttribute("preload", "none");
    expect(video).toHaveAttribute("poster", "/descida/telas/_exemplo-celular-1.webp");
    expect(video).toHaveAttribute("aria-label", "Vídeo de exemplo do projeto");
    const fontes = Array.from(video.querySelectorAll("source")).map((s) => s.getAttribute("src"));
    expect(fontes).toEqual(["/descida/telas/exemplo.webm", "/descida/telas/exemplo.mp4"]);
    expect(play).not.toHaveBeenCalled();
  });

  it("toca quando é a vez dele e para ao sair", () => {
    const { rerender } = render(<Moldura id="shapei" tela={DE_VIDEO} idioma="pt-BR" tocando={false} />);
    expect(play).not.toHaveBeenCalled();
    rerender(<Moldura id="shapei" tela={DE_VIDEO} idioma="pt-BR" tocando />);
    expect(play).toHaveBeenCalledTimes(1);
    pause.mockClear();
    rerender(<Moldura id="shapei" tela={DE_VIDEO} idioma="pt-BR" tocando={false} />);
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it("com mais de um print, eles passam sozinhos enquanto é a vez dela", () => {
    vi.useFakeTimers({ toFake: [...RELOGIOS] });
    const varios: Tela = { ...DE_PRINT, prints: ["/descida/telas/a-1.webp", "/descida/telas/a-2.webp"] };
    render(<Moldura id="learn" tela={varios} idioma="pt-BR" tocando />);
    expect(screen.getByAltText("Tela de exemplo do projeto")).toHaveAttribute("src", "/descida/telas/a-1.webp");
    act(() => {
      vi.advanceTimersByTime(TROCA_DE_PRINT_MS);
    });
    expect(screen.getByAltText("Tela de exemplo do projeto")).toHaveAttribute("src", "/descida/telas/a-2.webp");
  });
});

describe("Moldura quando o vídeo falha", () => {
  const COM_PRINTS: Tela = { ...DE_VIDEO, prints: ["/descida/telas/v-1.webp", "/descida/telas/v-2.webp"] };
  const ALT = "Vídeo de exemplo do projeto";

  // o jsdom não preenche video.error: entra à mão, como o navegador faria
  const falharOVideo = (container: HTMLElement, code: number) => {
    const video = container.querySelector("video") as HTMLVideoElement;
    Object.defineProperty(video, "error", { configurable: true, value: { code } });
    fireEvent.error(video);
  };

  const esperarPrintsPassando = (container: HTMLElement) => {
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("[data-tela]")).toHaveAttribute("data-midia", "print");
    expect(screen.getByAltText(ALT)).toHaveAttribute("src", "/descida/telas/v-1.webp");
    act(() => {
      vi.advanceTimersByTime(TROCA_DE_PRINT_MS);
    });
    expect(screen.getByAltText(ALT)).toHaveAttribute("src", "/descida/telas/v-2.webp");
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...RELOGIOS] });
  });

  it("erro de decodificação: os prints passam e o próximo projeto já abre em print", () => {
    const { container, unmount } = render(<Moldura id="shapei" tela={COM_PRINTS} idioma="pt-BR" tocando />);
    expect(container.querySelector("video")).not.toBeNull();
    falharOVideo(container, 3);
    esperarPrintsPassando(container);
    unmount();

    play.mockClear();
    const outra: Tela = { ...COM_PRINTS, video: "/descida/telas/outro.webm" };
    const segundo = render(<Moldura id="ouri" tela={outra} idioma="pt-BR" tocando />);
    esperarPrintsPassando(segundo.container);
    expect(play).not.toHaveBeenCalled();
  });

  it("nenhuma <source> serviu: os prints passam, e só neste projeto", () => {
    const { container, unmount } = render(<Moldura id="shapei" tela={COM_PRINTS} idioma="pt-BR" tocando />);
    const [webm, mp4] = Array.from(container.querySelectorAll("source"));
    // a primeira falhou: o navegador ainda vai tentar o .mp4
    fireEvent.error(webm);
    expect(container.querySelector("video")).not.toBeNull();
    expect(container.querySelector("[data-tela]")).toHaveAttribute("data-midia", "video");
    fireEvent.error(mp4);
    esperarPrintsPassando(container);
    unmount();

    const outra: Tela = { ...COM_PRINTS, video: "/descida/telas/outro.webm" };
    const segundo = render(<Moldura id="ouri" tela={outra} idioma="pt-BR" tocando />);
    expect(segundo.container.querySelector("video")).not.toBeNull();
  });

  it("outro erro do vídeo (rede) não vale para os próximos projetos", () => {
    const { container, unmount } = render(<Moldura id="shapei" tela={COM_PRINTS} idioma="pt-BR" tocando />);
    falharOVideo(container, 2);
    esperarPrintsPassando(container);
    unmount();

    const outra: Tela = { ...COM_PRINTS, video: "/descida/telas/outro.webm" };
    const segundo = render(<Moldura id="ouri" tela={outra} idioma="pt-BR" tocando />);
    expect(segundo.container.querySelector("video")).not.toBeNull();
  });
});

describe("CamadaDeTelas", () => {
  // um requestAnimationFrame na mão: cada chamada de quadro() roda um passo da camada
  let fila: FrameRequestCallback[] = [];
  const quadro = () =>
    act(() => {
      const agora = fila;
      fila = [];
      agora.forEach((f) => f(0));
    });

  const comTela = (tela: Partial<ReturnType<typeof estadoInicial>["tela"]>): RefEstado => {
    const estado = estadoInicial();
    Object.assign(estado.tela, tela);
    return { current: estado };
  };

  const reduzirMovimento = (reduz: boolean) =>
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: reduz && query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      })),
    );

  beforeEach(() => {
    fila = [];
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => fila.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => {});
  });

  it("não mostra moldura quando a cena diz que não pode", () => {
    const estado = comTela({ id: "ouri", x: 100, y: 80, w: 480, h: 270, ok: false });
    const { container } = render(<CamadaDeTelas estado={estado} idioma="pt-BR" />);
    quadro();
    quadro();
    expect(container.querySelector("[data-tela]")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
    expect(play).not.toHaveBeenCalled();
  });

  it("não mostra nada para projeto sem registro em TELAS", () => {
    const estado = comTela({ id: "ledger", x: 100, y: 80, w: 480, h: 270, ok: true });
    const { container } = render(<CamadaDeTelas estado={estado} idioma="pt-BR" />);
    quadro();
    expect(container.querySelector("[data-tela]")).toBeNull();
  });

  it("mostra a moldura do projeto escolhido, no lugar que a cena mandou, e toca o vídeo", () => {
    const estado = comTela({ id: "ouri", x: 100.4, y: 80.2, w: 480, h: 270, ok: true });
    const { container } = render(<CamadaDeTelas estado={estado} idioma="en-US" />);
    quadro();
    const moldura = container.querySelector("[data-tela]") as HTMLElement;
    expect(moldura).toHaveAttribute("data-tela", "ouri");
    expect(moldura).toHaveAttribute("data-midia", "video");
    expect(container.querySelector("video")).toHaveAttribute("aria-label", "Ouri dashboard");
    const caixa = moldura.parentElement as HTMLElement;
    expect(caixa.style.width).toBe("480px");
    expect(caixa.style.height).toBe("270px");
    expect(caixa.style.transform).toBe("translate3d(100px, 80px, 0)");
    expect(caixa.style.opacity).toBe("1");
    expect(caixa.parentElement).toHaveClass("fixed", "inset-0", "pointer-events-none", "z-[6]");
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("esconde, pausa e tira a moldura quando o projeto deixa de ser o escolhido", () => {
    vi.useFakeTimers({ toFake: [...RELOGIOS] });
    const estado = comTela({ id: "ouri", x: 100, y: 80, w: 480, h: 270, ok: true });
    const { container } = render(<CamadaDeTelas estado={estado} idioma="pt-BR" />);
    quadro();
    expect(container.querySelector("[data-tela]")).not.toBeNull();
    pause.mockClear();
    estado.current.tela.ok = false;
    estado.current.tela.id = null;
    quadro();
    expect(pause).toHaveBeenCalled();
    const caixa = container.querySelector("[data-tela]")?.parentElement as HTMLElement;
    expect(caixa.style.opacity).toBe("0");
    act(() => {
      vi.advanceTimersByTime(ENTRADA_DA_TELA_MS + 1);
    });
    expect(container.querySelector("[data-tela]")).toBeNull();
  });

  it("troca de moldura quando o projeto escolhido muda", () => {
    const estado = comTela({ id: "ouri", x: 100, y: 80, w: 480, h: 270, ok: true });
    const { container } = render(<CamadaDeTelas estado={estado} idioma="pt-BR" />);
    quadro();
    Object.assign(estado.current.tela, { id: "shapei", w: 200, h: 433 });
    quadro();
    const moldura = container.querySelector("[data-tela]");
    expect(moldura).toHaveAttribute("data-tela", "shapei");
    expect(moldura).toHaveAttribute("data-midia", "print");
    expect(screen.getByAltText("Tela do Shapei")).toBeInTheDocument();
  });

  it("com reduzir movimento, fica só o print e o vídeo nunca toca", () => {
    reduzirMovimento(true);
    const estado = comTela({ id: "ouri", x: 100, y: 80, w: 480, h: 270, ok: true });
    const { container } = render(<CamadaDeTelas estado={estado} idioma="pt-BR" />);
    quadro();
    const moldura = container.querySelector("[data-tela]");
    expect(moldura).toHaveAttribute("data-tela", "ouri");
    expect(moldura).toHaveAttribute("data-midia", "print");
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByAltText("Painel do Ouri")).toHaveAttribute("src", "/descida/telas/ouri-1.webp");
    expect(play).not.toHaveBeenCalled();
  });
});
