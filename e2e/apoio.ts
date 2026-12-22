// Apoio dos testes de ponta a ponta da descida: a rota, os marcadores da §0 do design e os gestos.
// As funções passadas a `evaluate` e `addInitScript` rodam dentro do navegador: nada de fora entra nelas.
import { expect, type Locator, type Page } from "@playwright/test";

// A experiência mora em "/" (hoje ainda em "/descida": rode com E2E_ROTA=/descida).
export const ROTA = process.env.E2E_ROTA ?? "/";

export const TOTAL_DE_ATOS = 7;
export const ULTIMO_ATO = TOTAL_DE_ATOS - 1;
// A troca de ato leva ~2,8 s e a trava solta ~3,1 s depois do gesto.
export const TROCA = 2800;
const ESPERA_DA_PAGINA = 45_000;
const ESPERA_DA_TRAVA = 8_000;
// Depois que o canvas ganha contexto, a cena ainda termina de montar e só então passa a ouvir a perda.
export const ASSENTAR_CENA = 800;

declare global {
  interface Window {
    __e2eWebgl?: Array<{ tela: HTMLCanvasElement; gl: WebGLRenderingContext | WebGL2RenderingContext }>;
    __e2eAtos?: number[];
  }
}

export const raiz = (page: Page): Locator => page.locator("[data-modo]");
export const secao = (page: Page, ato: number): Locator => page.locator(`[data-ato="${ato}"]`);
export const aviso = (page: Page): Locator => page.getByText(/role para descer|scroll to descend/);

// Anota todo canvas que recebeu contexto WebGL. Perguntar depois com getContext("webgl2") criaria um
// contexto em canvas que ainda não tem nenhum (e quebraria os de 2D), então a anotação é feita na origem.
async function anotarWebGL(page: Page) {
  await page.addInitScript(() => {
    if (window.__e2eWebgl) return;
    const lista: NonNullable<Window["__e2eWebgl"]> = [];
    window.__e2eWebgl = lista;
    const original = HTMLCanvasElement.prototype.getContext as unknown as (
      this: HTMLCanvasElement,
      tipo: string,
      opcoes?: unknown,
    ) => RenderingContext | null;
    const anotado = function (this: HTMLCanvasElement, tipo: string, opcoes?: unknown) {
      const contexto = original.call(this, tipo, opcoes);
      if (contexto && /webgl/i.test(tipo)) {
        const tela = this;
        if (!lista.some((item) => item.tela === tela)) {
          lista.push({ tela, gl: contexto as WebGLRenderingContext | WebGL2RenderingContext });
        }
      }
      return contexto;
    };
    HTMLCanvasElement.prototype.getContext = anotado as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });
}

// Vai para a rota e espera a página decidir o modo (sair de "carregando").
export async function abrir(page: Page, modo?: "3d" | "leve") {
  await anotarWebGL(page);
  await page.goto(ROTA);
  await expect(raiz(page)).toHaveAttribute("data-modo", modo ?? /^(3d|leve)$/, { timeout: ESPERA_DA_PAGINA });
  await esperarPronta(page);
}

// A tela de carregamento cobre a página até tudo estar pronto; depois sai do DOM.
export async function esperarPronta(page: Page) {
  await expect(raiz(page)).toHaveAttribute("data-pronto", "true", { timeout: ESPERA_DA_PAGINA });
  await expect(page.locator("[data-carregando]")).toHaveCount(0);
}

// Abre a rota com o sprite da Condessa preso na rede: a tela de carregamento fica na frente até o teste
// soltar. Devolve a função que solta. A página abre sozinha no teto da abertura (8 s): o que o teste
// faz antes de soltar tem de caber, com folga, em menos de 6 s.
export async function abrirSegurando(page: Page, modo: "3d" | "leve" = "3d"): Promise<() => void> {
  let soltar: () => void = () => {};
  const solto = new Promise<void>((resolver) => {
    soltar = resolver;
  });
  let pedidos = 0;
  // Todo pedido do sprite (o da abertura e o do fundo da Condessa) espera o teste soltar.
  await page.route("**/descida/condessa.png", async (rota) => {
    pedidos++;
    await solto;
    await rota.continue();
  });
  await anotarWebGL(page);
  // Imagem presa segura o evento "load": o goto espera só o HTML, senão nunca voltaria.
  await page.goto(ROTA, { waitUntil: "domcontentloaded" });
  await expect(raiz(page)).toHaveAttribute("data-modo", modo, { timeout: ESPERA_DA_PAGINA });
  // Sem pedido preso a tela sairia sozinha e o teste não provaria nada.
  await expect.poll(() => pedidos, { message: "a página não pediu /descida/condessa.png" }).toBeGreaterThan(0);
  return soltar;
}

export async function atoAtual(page: Page): Promise<number> {
  const valor = await raiz(page).getAttribute("data-ato-atual");
  return valor === null ? Number.NaN : Number(valor);
}

export async function esperarAto(page: Page, ato: number) {
  await expect(raiz(page)).toHaveAttribute("data-ato-atual", String(ato));
}

export async function esperarSoltar(page: Page) {
  await expect(raiz(page)).toHaveAttribute("data-travado", "false", { timeout: ESPERA_DA_TRAVA });
}

// Uma troca inteira: o ato muda, a trava fecha e depois solta. Esperar a trava fechar antes de
// esperar soltar evita ler o "false" de antes da troca.
export async function esperarTroca(page: Page, ato: number) {
  await esperarAto(page, ato);
  await expect(raiz(page)).toHaveAttribute("data-travado", "true");
  await esperarSoltar(page);
  await esperarAto(page, ato);
}

// Distância, em pixels, entre o topo da seção do ato atual e o topo da janela (0 = parou no ato).
export function desvioDoAto(page: Page): Promise<number> {
  return page.evaluate(() => {
    const atual = document.querySelector("[data-ato-atual]")?.getAttribute("data-ato-atual");
    const bloco = document.querySelector(`[data-ato="${atual}"]`);
    return bloco ? Math.abs(bloco.getBoundingClientRect().top) : 9999;
  });
}

// Guarda, em ordem, cada valor por que `data-ato-atual` passar daqui em diante.
export async function registrarAtos(page: Page) {
  await page.evaluate(() => {
    const lista: number[] = [];
    window.__e2eAtos = lista;
    const no = document.querySelector("[data-ato-atual]");
    if (!no) return;
    new MutationObserver(() => {
      const n = Number(no.getAttribute("data-ato-atual"));
      if (lista[lista.length - 1] !== n) lista.push(n);
    }).observe(no, { attributes: true, attributeFilter: ["data-ato-atual"] });
  });
}

export function atosVistos(page: Page): Promise<number[]> {
  return page.evaluate(() => window.__e2eAtos ?? []);
}

// ---- gestos ----

const pontoDoGesto = (page: Page) => {
  const janela = page.viewportSize() ?? { width: 1440, height: 900 };
  return { x: Math.round(janela.width * 0.7), y: Math.round(janela.height * 0.5) };
};

// Um giro da roda do mouse (dy > 0 desce).
export async function girar(page: Page, dy: number) {
  const { x, y } = pontoDoGesto(page);
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, dy);
}

export const descer = (page: Page) => girar(page, 120);
export const subir = (page: Page) => girar(page, -120);

// Um arrasto de dedo de verdade (entrada do navegador, não evento sintético), de deY até ateY.
// Dedo subindo (ateY < deY) pede o ato de baixo. Precisa de contexto com `hasTouch`.
export async function arrastar(page: Page, deY: number, ateY: number, passos = 8) {
  const { x } = pontoDoGesto(page);
  const dedo = (y: number) => [{ x, y: Math.round(y), id: 1, radiusX: 1, radiusY: 1, force: 1 }];
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: dedo(deY) });
    for (let i = 1; i <= passos; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: dedo(deY + ((ateY - deY) * i) / passos),
      });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await cdp.detach();
  }
}

// ---- WebGL ----

// presas = canvas com contexto WebGL que estão na página; vivas = as que não perderam o contexto
// nem foram derrubadas pelo teste.
export function telasWebGL(page: Page): Promise<{ presas: number; vivas: number }> {
  return page.evaluate(() => {
    const naPagina = (window.__e2eWebgl ?? []).filter((item) => item.tela.isConnected);
    const vivas = naPagina.filter(
      (item) => !item.gl.isContextLost() && !item.tela.hasAttribute("data-e2e-derrubada"),
    );
    return { presas: naPagina.length, vivas: vivas.length };
  });
}

// Espera a cena 3D estar de pé e ouvindo a perda de contexto.
export async function esperarCena(page: Page, espera = 20_000) {
  await expect.poll(async () => (await telasWebGL(page)).vivas, { timeout: espera }).toBe(1);
  await page.waitForTimeout(ASSENTAR_CENA);
}

// Derruba o contexto do canvas WebGL vivo, como o navegador faz quando a GPU some.
export function derrubarContexto(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const viva = (window.__e2eWebgl ?? []).find(
      (item) => item.tela.isConnected && !item.gl.isContextLost() && !item.tela.hasAttribute("data-e2e-derrubada"),
    );
    if (!viva) return false;
    const contexto = viva.tela.getContext("webgl2") ?? viva.tela.getContext("webgl");
    const extensao = contexto?.getExtension("WEBGL_lose_context");
    if (!extensao) return false;
    viva.tela.setAttribute("data-e2e-derrubada", "1");
    extensao.loseContext();
    return true;
  });
}
