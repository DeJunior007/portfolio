import { useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { LanguageProvider } from "@/components/language-provider";
import { Descida } from "./descida";
import { GuardaDaCena } from "./guarda-da-cena";

const cena = vi.hoisted(() => ({ tentativas: 0, recusas: Infinity }));

// Igual ao <Canvas>: o erro sai do layout effect, na hora de criar o renderizador.
function CenaFalsa({ aoFicarPronta }: { aoFicarPronta?: () => void }) {
  useLayoutEffect(() => {
    cena.tentativas++;
    if (cena.tentativas <= cena.recusas) throw new Error("Error creating WebGL context.");
    aoFicarPronta?.();
  }, [aoFicarPronta]);
  return <i data-cena />;
}

vi.mock("next/dynamic", () => ({ default: () => CenaFalsa }));
// Pintam em canvas 2D, que o jsdom não tem, e não entram nesta prova.
vi.mock("./camadas", () => ({ Camadas: () => null }));
vi.mock("./telas-camada", () => ({ CamadaDeTelas: () => null }));

// O React em desenvolvimento repete no window e no console todo erro que a barreira segura: aqui é só ruído.
const calar = (e: ErrorEvent) => e.preventDefault();

beforeEach(() => {
  cena.tentativas = 0;
  cena.recusas = Infinity;
  window.addEventListener("error", calar);
  Element.prototype.scrollIntoView = vi.fn(); // o jsdom não tem; a página usa para manter o ato na queda
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  window.removeEventListener("error", calar);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GuardaDaCena", () => {
  it("sem erro, só mostra a cena", () => {
    const aoFalhar = vi.fn();
    const { container } = render(
      <GuardaDaCena aoFalhar={aoFalhar}>
        <b>cena</b>
      </GuardaDaCena>,
    );
    expect(container).toHaveTextContent("cena");
    expect(aoFalhar).not.toHaveBeenCalled();
  });

  it("com dois erros na mesma montagem, avisa uma vez, não desenha nada e deixa o resto de pé", () => {
    const aoFalhar = vi.fn();
    const { container } = render(
      <main>
        <p>página</p>
        <GuardaDaCena aoFalhar={aoFalhar}>
          <CenaFalsa />
          <CenaFalsa />
        </GuardaDaCena>
      </main>,
    );
    expect(cena.tentativas).toBe(2);
    expect(aoFalhar).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toBe("<main><p>página</p></main>");
  });

  it("com a key trocada, tenta de novo", () => {
    cena.recusas = 1;
    const aoFalhar = vi.fn();
    const montada = (vida: number) => (
      <GuardaDaCena key={vida} aoFalhar={aoFalhar}>
        <CenaFalsa />
      </GuardaDaCena>
    );
    const { container, rerender } = render(montada(0));
    expect(container.querySelector("[data-cena]")).toBeNull();
    rerender(montada(1));
    expect(container.querySelector("[data-cena]")).not.toBeNull();
    expect(aoFalhar).toHaveBeenCalledTimes(1);
  });
});

describe("Descida com o WebGL recusado logo na abertura", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    // o sprite da Condessa "carrega" na hora
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        set src(_: string) {
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    // a sondagem do começo encontra WebGL; quem é recusada é a cena
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
  });

  const abrir = () => {
    const { container } = render(
      <LanguageProvider>
        <Descida />
      </LanguageProvider>,
    );
    return container.querySelector("main")!;
  };
  const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("na quarta recusa cai para a leve, com os 7 atos e a tela de carregamento aberta antes do teto", async () => {
    const pagina = abrir();
    expect(pagina).toHaveAttribute("data-modo", "3d");
    expect(pagina).toHaveAttribute("data-pronto", "false");
    for (let vez = 0; vez < 3; vez++) await passar(300);
    expect(cena.tentativas).toBe(4);
    expect(pagina).toHaveAttribute("data-modo", "leve");
    expect(pagina).toHaveAttribute("data-pronto", "true");
    expect(pagina.querySelectorAll("[data-ato]")).toHaveLength(7);
  });

  it("recusou uma vez só: a cena nasce na tentativa seguinte e continua em 3D", async () => {
    cena.recusas = 1;
    const pagina = abrir();
    await passar(1000);
    expect(cena.tentativas).toBe(2);
    expect(pagina).toHaveAttribute("data-modo", "3d");
    expect(pagina).toHaveAttribute("data-pronto", "true");
    expect(pagina.querySelector("[data-cena]")).not.toBeNull();
  });
});
