import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { MINIMO_DA_ABERTURA, ModoDaDescida, SPRITE_DA_CONDESSA, TETO_DA_ABERTURA, useAbertura } from "./abertura";

// O jsdom não tem `document.fonts` nem carrega imagem: os dois são simulados aqui e fecham quando o teste manda.
const FAMILIA = '"Press Start 2P"';

interface Adiada {
  promessa: Promise<void>;
  resolver: () => void;
  rejeitar: (erro: unknown) => void;
}
const adiada = (): Adiada => {
  let resolver: () => void = () => {};
  let rejeitar: (erro: unknown) => void = () => {};
  const promessa = new Promise<void>((ok, falha) => {
    resolver = ok;
    rejeitar = falha;
  });
  return { promessa, resolver, rejeitar };
};

class ImagemFalsa {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  constructor() {
    imagens.push(this);
  }
}

let imagens: ImagemFalsa[] = [];
let fonteCarregada: Adiada; // o `document.fonts.load` da fonte pixel
let fontesProntas: Adiada; // o `document.fonts.ready`
let carregarFonte: ReturnType<typeof vi.fn>;

const tirarFontes = () => {
  delete (document as unknown as { fonts?: unknown }).fonts;
};

beforeEach(() => {
  vi.useFakeTimers();
  imagens = [];
  vi.stubGlobal("Image", ImagemFalsa);
  fonteCarregada = adiada();
  fontesProntas = adiada();
  carregarFonte = vi.fn(() => fonteCarregada.promessa);
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load: carregarFonte, ready: fontesProntas.promessa },
  });
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  tirarFontes();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const montar = (modoInicial: ModoDaDescida, familia = FAMILIA) => {
  const elemento = document.createElement("main");
  if (familia) elemento.style.setProperty("--fonte-pixel", familia);
  document.body.appendChild(elemento);
  const raiz = { current: elemento };
  return renderHook(({ modo }: { modo: ModoDaDescida }) => useAbertura({ modo, raiz }), {
    initialProps: { modo: modoInicial },
  });
};
type Montado = ReturnType<typeof montar>;

// deixa a cadeia de promessas das fontes chegar ao fim
const assentar = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};
const fecharFontes = () =>
  act(async () => {
    fonteCarregada.resolver();
    fontesProntas.resolver();
    await assentar();
  });
const fecharSprite = () => act(() => imagens[0].onload?.());
const fecharCena = (montado: Montado) => act(() => montado.result.current.aoFicarPronta());
const passar = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
// tudo o que não depende do modo nem da cena
const fecharOComum = async () => {
  await fecharFontes();
  fecharSprite();
  passar(MINIMO_DA_ABERTURA);
};

describe("useAbertura", () => {
  it("começa fechada e abre quando todas as etapas fecham", async () => {
    const montado = montar("3d");
    expect(montado.result.current.pronto).toBe(false);

    await fecharFontes();
    fecharSprite();
    fecharCena(montado);
    expect(montado.result.current.pronto).toBe(false); // ainda falta o tempo mínimo
    passar(MINIMO_DA_ABERTURA - 1);
    expect(montado.result.current.pronto).toBe(false);
    passar(1);

    expect(montado.result.current.pronto).toBe(true);
    expect(montado.result.current.progresso).toBe(1);
  });

  it("no 3D espera a cena avisar que desenhou", async () => {
    const montado = montar("3d");
    await fecharOComum();
    expect(montado.result.current.pronto).toBe(false);

    fecharCena(montado);
    expect(montado.result.current.pronto).toBe(true);
  });

  it("na versão leve não espera a cena", async () => {
    const montado = montar("leve");
    await fecharOComum();
    expect(montado.result.current.pronto).toBe(true);
    expect(montado.result.current.progresso).toBe(1);
  });

  it("sem modo decidido não abre antes do teto", async () => {
    const montado = montar(null);
    await fecharOComum();
    fecharCena(montado);
    passar(TETO_DA_ABERTURA - MINIMO_DA_ABERTURA - 1);
    expect(montado.result.current.pronto).toBe(false);
    expect(montado.result.current.progresso).toBeLessThan(1);

    passar(1);
    expect(montado.result.current.pronto).toBe(true);
  });

  it("abre assim que o modo é decidido, se o resto já fechou", async () => {
    const montado = montar(null);
    await fecharOComum();
    expect(montado.result.current.pronto).toBe(false);

    montado.rerender({ modo: "leve" });
    expect(montado.result.current.pronto).toBe(true);
  });

  it("abre no teto com uma etapa faltando", async () => {
    const montado = montar("3d");
    await fecharFontes();
    fecharCena(montado); // o sprite nunca chega
    passar(TETO_DA_ABERTURA - 1);
    expect(montado.result.current.pronto).toBe(false);
    expect(montado.result.current.progresso).toBe(4 / 5);

    passar(1);
    expect(montado.result.current.pronto).toBe(true);
    expect(montado.result.current.progresso).toBe(1);
  });

  it("abre no teto mesmo sem nenhuma etapa fechada", () => {
    const montado = montar(null);
    passar(TETO_DA_ABERTURA);
    expect(montado.result.current.pronto).toBe(true);
    expect(montado.result.current.progresso).toBe(1);
  });

  it("depois de aberta não fecha, mesmo trocando de modo", async () => {
    const montado = montar("leve");
    await fecharOComum();
    expect(montado.result.current.pronto).toBe(true);

    // do leve para o 3D a cena passa a ser esperada e ainda não avisou
    montado.rerender({ modo: "3d" });
    expect(montado.result.current.pronto).toBe(true);
    expect(montado.result.current.progresso).toBe(1);

    montado.rerender({ modo: null });
    expect(montado.result.current.pronto).toBe(true);
    expect(montado.result.current.progresso).toBe(1);

    fecharCena(montado);
    passar(TETO_DA_ABERTURA);
    expect(montado.result.current.pronto).toBe(true);
  });

  it("o progresso cresce a cada etapa e chega a 1 quando abre", async () => {
    const montado = montar(null);
    const visto = [montado.result.current.progresso];
    const anotar = () => visto.push(montado.result.current.progresso);

    montado.rerender({ modo: "3d" });
    anotar();
    await fecharFontes();
    anotar();
    fecharSprite();
    anotar();
    passar(MINIMO_DA_ABERTURA);
    anotar();
    expect(montado.result.current.pronto).toBe(false);
    fecharCena(montado);
    anotar();

    expect(visto).toEqual([0, 1 / 5, 2 / 5, 3 / 5, 4 / 5, 1]);
    expect(montado.result.current.pronto).toBe(true);
  });

  it("na versão leve o progresso conta quatro etapas", async () => {
    const montado = montar("leve");
    expect(montado.result.current.progresso).toBe(1 / 4);
    await fecharFontes();
    expect(montado.result.current.progresso).toBe(2 / 4);
    fecharSprite();
    expect(montado.result.current.progresso).toBe(3 / 4);
    fecharCena(montado); // a cena não conta no leve
    expect(montado.result.current.progresso).toBe(3 / 4);
    passar(MINIMO_DA_ABERTURA);
    expect(montado.result.current.progresso).toBe(1);
  });

  it("etapa fechada não reabre: o modo decidido continua contando se voltar a null", async () => {
    const montado = montar("3d");
    await fecharFontes();
    expect(montado.result.current.progresso).toBe(2 / 5);

    montado.rerender({ modo: null });
    expect(montado.result.current.progresso).toBe(2 / 5);

    // e fechar a mesma etapa duas vezes não conta em dobro
    fecharSprite();
    fecharSprite();
    fecharCena(montado);
    fecharCena(montado);
    expect(montado.result.current.progresso).toBe(4 / 5);
    expect(montado.result.current.pronto).toBe(false);
  });

  it("sprite que falha e fonte que falha também fecham a etapa", async () => {
    const montado = montar("leve");
    await act(async () => {
      fonteCarregada.rejeitar(new Error("sem fonte"));
      await assentar();
    });
    expect(montado.result.current.progresso).toBe(2 / 4);

    act(() => imagens[0].onerror?.());
    expect(montado.result.current.progresso).toBe(3 / 4);

    passar(MINIMO_DA_ABERTURA);
    expect(montado.result.current.pronto).toBe(true);
  });

  it("pede a fonte pixel da raiz e só fecha a etapa quando ela e as outras fontes chegam", async () => {
    const montado = montar("leve");
    expect(carregarFonte).toHaveBeenCalledTimes(1);
    expect(carregarFonte).toHaveBeenCalledWith(`16px ${FAMILIA}`);

    await act(async () => {
      fonteCarregada.resolver();
      await assentar();
    });
    expect(montado.result.current.progresso).toBe(1 / 4);

    await act(async () => {
      fontesProntas.resolver();
      await assentar();
    });
    expect(montado.result.current.progresso).toBe(2 / 4);
  });

  it("sem família na raiz espera só o `document.fonts.ready`", async () => {
    const montado = montar("leve", "");
    expect(carregarFonte).not.toHaveBeenCalled();
    expect(montado.result.current.progresso).toBe(1 / 4);

    await act(async () => {
      fontesProntas.resolver();
      await assentar();
    });
    expect(montado.result.current.progresso).toBe(2 / 4);
  });

  it("sem `document.fonts` a etapa da fonte fecha sozinha", async () => {
    tirarFontes();
    const montado = montar("leve");
    await act(assentar);
    expect(montado.result.current.progresso).toBe(2 / 4);
  });

  it("carrega o sprite da Condessa uma vez só", () => {
    const montado = montar("3d");
    montado.rerender({ modo: "leve" });
    montado.rerender({ modo: "3d" });
    expect(imagens).toHaveLength(1);
    expect(imagens[0].src).toBe(SPRITE_DA_CONDESSA);
  });

  it("devolve sempre o mesmo `aoFicarPronta`", async () => {
    const montado = montar("3d");
    const primeiro = montado.result.current.aoFicarPronta;
    await fecharOComum();
    montado.rerender({ modo: "leve" });
    expect(montado.result.current.aoFicarPronta).toBe(primeiro);
  });

  it("ao desmontar limpa os temporizadores e solta a imagem", () => {
    const montado = montar("3d");
    expect(vi.getTimerCount()).toBe(2);
    expect(imagens[0].onload).toBeTypeOf("function");
    expect(imagens[0].onerror).toBeTypeOf("function");

    montado.unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(imagens[0].onload).toBeNull();
    expect(imagens[0].onerror).toBeNull();
  });
});
