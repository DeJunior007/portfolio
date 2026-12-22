import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { ATOS } from "@/content/descida";
import { pintarCenarios } from "./cenario";
import { SecaoLeve } from "./leve";

// só a pintura é trocada: sete atos com telas novas a cada chamada, como a de verdade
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
const drawImage = vi.fn();

// requestAnimationFrame à mão: cada quadro() roda o que foi pedido até ali
let fila = new Map<number, FrameRequestCallback>();
let ultimo = 0;
let largura = 900;
const quadro = () => {
  const agora = Array.from(fila.values());
  fila = new Map();
  agora.forEach((f) => f(0));
};

beforeEach(() => {
  fila = new Map();
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => {
    fila.set(++ultimo, f);
    return ultimo;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => fila.delete(id));
  vi.stubGlobal("IntersectionObserver", undefined); // sem vigia: toda seção pinta ao montar
  vi.stubGlobal("innerWidth", (largura += 30)); // tamanho novo: o cenário guardado do teste anterior não serve
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as unknown as null);
  pinturas.mockClear();
  drawImage.mockClear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const abrir = (quantos: number) => {
  const tela = render(
    <>
      {ATOS.slice(0, quantos).map((ato) => (
        <SecaoLeve key={ato.id} ato={ato} paradas={[]} idioma="pt-BR" vivo />
      ))}
    </>
  );
  const fundos = Array.from(tela.container.querySelectorAll<HTMLCanvasElement>("[data-fundo-do-ato] canvas"));
  expect(fundos).toHaveLength(quantos);
  expect(pinturas).toHaveBeenCalledTimes(1);
  expect(drawImage).toHaveBeenCalledTimes(quantos);
  return { ...tela, fundos };
};
const restaurar = (tela: HTMLCanvasElement) => tela.dispatchEvent(new Event("contextrestored"));

describe("SecaoLeve depois da queda do processo gráfico", () => {
  it("vários avisos no mesmo quadro repintam uma vez, com cenário novo", () => {
    const { fundos } = abrir(1);
    const antiga = drawImage.mock.calls[0][0];
    restaurar(fundos[0]);
    restaurar(fundos[0]);
    expect(drawImage).toHaveBeenCalledTimes(1);
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);
    expect(drawImage).toHaveBeenCalledTimes(2);
    expect(drawImage.mock.calls[1][0]).not.toBe(antiga);
  });

  it("as sete seções dividem um cenário refeito, mesmo com avisos em quadros diferentes", () => {
    const { fundos } = abrir(7);
    restaurar(fundos[0]);
    quadro();
    fundos.slice(1).forEach(restaurar);
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(2);
    expect(drawImage).toHaveBeenCalledTimes(14);

    // outra queda: refaz de novo
    fundos.forEach(restaurar);
    quadro();
    expect(pinturas).toHaveBeenCalledTimes(3);
    expect(drawImage).toHaveBeenCalledTimes(21);
  });

  it("depois de desmontar nada repinta, nem com aviso já marcado", () => {
    const { fundos, unmount } = abrir(1);
    restaurar(fundos[0]);
    unmount();
    expect(fila.size).toBe(0);
    restaurar(fundos[0]);
    expect(fila.size).toBe(0);
    expect(drawImage).toHaveBeenCalledTimes(1);
  });
});
