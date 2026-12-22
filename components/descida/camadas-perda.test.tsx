import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Camadas } from "./camadas";
import { NOMES_DAS_CAMADAS, pintarCenarios } from "./cenario";
import { estadoInicial } from "./mapa";

// só a pintura é trocada: sete atos com telas vazias, novas a cada chamada, como a de verdade
vi.mock("./cenario", async (original) => {
  const nova = () => document.createElement("canvas");
  return {
    ...(await original<typeof import("./cenario")>()),
    pintarCenarios: vi.fn(() =>
      Object.fromEntries(Array.from({ length: 7 }, (_, ato) => [ato, { fundo: nova(), meio: nova(), frente: nova() }]))
    ),
  };
});

const pinturas = vi.mocked(pintarCenarios);

// requestAnimationFrame à mão: cada quadro() roda o que foi pedido até ali
let fila = new Map<number, FrameRequestCallback>();
let ultimo = 0;
let relogio = 0;
const quadro = () => {
  const agora = Array.from(fila.values());
  fila = new Map();
  relogio += 16;
  agora.forEach((f) => f(relogio));
};

beforeEach(() => {
  pinturas.mockClear();
  fila = new Map();
  relogio = performance.now();
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => {
    fila.set(++ultimo, f);
    return ultimo;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => fila.delete(id));
  const ctx = { clearRect: vi.fn(), fillRect: vi.fn(), globalAlpha: 1, fillStyle: "" };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as null);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const abrir = () => {
  const tela = render(
    <Camadas
      estado={{ current: estadoInicial() }}
      pixel={3}
      condessa={{ current: null }}
      idioma={{ current: "pt-BR" }}
    />
  );
  // as telas do cenário ficam dentro das camadas; as duas de partículas são filhas diretas
  const cenario = () => {
    const telas = Array.from(tela.container.querySelectorAll<HTMLCanvasElement>("div[aria-hidden] > canvas"));
    expect(telas).toHaveLength(21); // 7 atos x 3 camadas
    return telas;
  };
  return { ...tela, cenario };
};
const restaurar = (telas: HTMLCanvasElement[]) => telas.forEach((t) => t.dispatchEvent(new Event("contextrestored")));

describe("Camadas depois da queda do processo gráfico", () => {
  it("vários avisos no mesmo quadro repintam uma vez, e o ato volta visível nesse quadro", () => {
    const { cenario } = abrir();
    quadro();
    const antigas = cenario();
    expect(pinturas).toHaveBeenCalledTimes(1);

    restaurar(antigas);
    expect(pinturas).toHaveBeenCalledTimes(1); // só marca; quem pinta é o quadro
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);

    const novas = cenario();
    expect(novas.some((t) => antigas.includes(t))).toBe(false);
    const visiveis = novas.filter((t) => t.style.visibility === "visible");
    expect(visiveis).toHaveLength(NOMES_DAS_CAMADAS.length); // as três camadas do ato 0
    visiveis.forEach((t) => expect(t.style.transform).toContain("translate3d"));

    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);
  });

  it("as telas novas também ouvem, e aviso atrasado das antigas não repinta", () => {
    const { cenario } = abrir();
    quadro();
    const antigas = cenario();
    restaurar(antigas.slice(0, 1));
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);

    restaurar(antigas);
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);

    restaurar(cenario());
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(3);
  });

  it("redimensionar troca as telas sem deixar ouvinte nas antigas", () => {
    const { cenario } = abrir();
    quadro();
    const antigas = cenario();
    window.dispatchEvent(new Event("resize"));
    expect(pinturas).toHaveBeenCalledTimes(2);
    restaurar(antigas);
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);
  });

  it("repintar não mexe nos ouvintes da janela nem abre outro laço de quadro", () => {
    const { cenario } = abrir();
    quadro();
    const ouvir = vi.spyOn(window, "addEventListener");
    restaurar(cenario());
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);
    expect(ouvir).not.toHaveBeenCalled();
    expect(fila.size).toBe(1);
  });

  it("depois de desmontar nada repinta, nem com aviso já marcado", () => {
    const { cenario, unmount } = abrir();
    quadro();
    const telas = cenario();
    restaurar(telas);
    const largar = vi.spyOn(HTMLCanvasElement.prototype, "removeEventListener");
    unmount();
    const soltas = largar.mock.calls.filter(([tipo]) => tipo === "contextrestored");
    expect(soltas).toHaveLength(21);
    expect(fila.size).toBe(0);
    restaurar(telas);
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(1);
  });
});
