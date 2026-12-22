import { describe, expect, it, vi } from "vitest";
import { ARTE_DO_CENARIO, ArteDoAto } from "./arte";
import { encaixeDaImagem, fonteDaCamada, NOMES_DAS_CAMADAS, pintarImagem } from "./cenario";

const arte = (ato: number): ArteDoAto => ({
  fundo: `/descida/cenario/${ato}-fundo.png`,
  meio: `/descida/cenario/${ato}-meio.png`,
  frente: `/descida/cenario/${ato}-frente.png`,
});

describe("fonteDaCamada", () => {
  it("devolve código para todo ato e camada quando o registro está vazio", () => {
    for (let ato = 0; ato < 7; ato++) {
      for (const camada of NOMES_DAS_CAMADAS) {
        expect(fonteDaCamada(ato, camada, {})).toEqual({ tipo: "codigo" });
      }
    }
  });

  it("devolve a imagem com a URL certa de cada camada quando o ato tem registro", () => {
    const registro = { 2: arte(2) };
    expect(fonteDaCamada(2, "fundo", registro)).toEqual({ tipo: "imagem", url: "/descida/cenario/2-fundo.png" });
    expect(fonteDaCamada(2, "meio", registro)).toEqual({ tipo: "imagem", url: "/descida/cenario/2-meio.png" });
    expect(fonteDaCamada(2, "frente", registro)).toEqual({ tipo: "imagem", url: "/descida/cenario/2-frente.png" });
  });

  it("devolve código para o ato sem registro mesmo que outro ato tenha", () => {
    const registro = { 2: arte(2) };
    for (const camada of NOMES_DAS_CAMADAS) {
      expect(fonteDaCamada(3, camada, registro)).toEqual({ tipo: "codigo" });
      expect(fonteDaCamada(0, camada, registro)).toEqual({ tipo: "codigo" });
    }
  });

  it("sem registro passado, segue o ARTE_DO_CENARIO", () => {
    for (let ato = 0; ato < 7; ato++) {
      for (const camada of NOMES_DAS_CAMADAS) {
        const url = ARTE_DO_CENARIO[ato]?.[camada];
        expect(fonteDaCamada(ato, camada)).toEqual(url ? { tipo: "imagem", url } : { tipo: "codigo" });
      }
    }
  });
});

describe("encaixeDaImagem", () => {
  it("na mesma proporção, cobre a tela exatamente", () => {
    expect(encaixeDaImagem(640, 360, 320, 180)).toEqual({ x: 0, y: 0, largura: 320, altura: 180 });
  });

  it("em tela mais larga, corta em cima e fica ancorada embaixo", () => {
    const e = encaixeDaImagem(640, 360, 640, 200);
    expect(e).toEqual({ x: 0, y: -160, largura: 640, altura: 360 });
    expect(e.y + e.altura).toBe(200);
  });

  it("em tela mais alta, corta dos lados por igual e fica ancorada embaixo", () => {
    const e = encaixeDaImagem(640, 360, 200, 360);
    expect(e).toEqual({ x: -220, y: 0, largura: 640, altura: 360 });
    expect(e.y + e.altura).toBe(360);
  });

  it("nunca deixa borda à mostra, em tamanhos quebrados", () => {
    for (const [w, h] of [
      [504, 294],
      [345, 211],
      [121, 287],
      [1003, 77],
    ]) {
      const e = encaixeDaImagem(640, 360, w, h);
      expect(e.x).toBeLessThanOrEqual(0);
      expect(e.y).toBeLessThanOrEqual(0);
      expect(e.x + e.largura).toBeGreaterThanOrEqual(w);
      expect(e.y + e.altura).toBe(h);
    }
  });
});

describe("pintarImagem", () => {
  const telaFalsa = () => {
    const ctx = { clearRect: vi.fn(), drawImage: vi.fn(), imageSmoothingEnabled: true };
    const tela = { width: 504, height: 294, getContext: () => ctx } as unknown as HTMLCanvasElement;
    return { tela, ctx };
  };
  const imagemFalsa = (complete: boolean, naturalWidth: number, naturalHeight: number) =>
    ({ complete, naturalWidth, naturalHeight }) as unknown as HTMLImageElement;

  it("limpa a tela e desenha a imagem cobrindo tudo, sem suavizar", () => {
    const { tela, ctx } = telaFalsa();
    const imagem = imagemFalsa(true, 640, 360);
    expect(pintarImagem(tela, imagem)).toBe(true);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 504, 294);
    expect(ctx.imageSmoothingEnabled).toBe(false);
    const e = encaixeDaImagem(640, 360, 504, 294);
    expect(ctx.drawImage).toHaveBeenCalledWith(imagem, e.x, e.y, e.largura, e.altura);
  });

  it("não toca na tela se a imagem não carregou ou veio quebrada", () => {
    for (const imagem of [imagemFalsa(false, 640, 360), imagemFalsa(true, 0, 0)]) {
      const { tela, ctx } = telaFalsa();
      expect(pintarImagem(tela, imagem)).toBe(false);
      expect(ctx.clearRect).not.toHaveBeenCalled();
      expect(ctx.drawImage).not.toHaveBeenCalled();
    }
  });
});
