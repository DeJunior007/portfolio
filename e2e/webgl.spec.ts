import { expect, test } from "@playwright/test";
import { abrir, ASSENTAR_CENA, derrubarContexto, desvioDoAto, esperarCena, esperarTroca, raiz, telasWebGL } from "./apoio";

test.describe("perda do contexto WebGL", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page, "3d");
    await esperarCena(page);
  });

  test("perdeu uma vez: a cena se remonta sozinha", async ({ page }) => {
    expect(await derrubarContexto(page)).toBe(true);
    // Um canvas novo, com contexto vivo, em até 3 s.
    await expect.poll(async () => (await telasWebGL(page)).vivas, { timeout: 3_000 }).toBe(1);
    await expect(raiz(page)).toHaveAttribute("data-modo", "3d");
  });

  test("perdeu quatro vezes seguidas: cai para a versão leve", async ({ page }) => {
    // As três primeiras perdas (dentro de 20 s) ainda remontam a cena.
    for (let vez = 1; vez <= 3; vez++) {
      expect(await derrubarContexto(page), `perda ${vez}`).toBe(true);
      await expect.poll(async () => (await telasWebGL(page)).vivas, { timeout: 4_000 }).toBe(1);
      await expect(raiz(page)).toHaveAttribute("data-modo", "3d");
      await page.waitForTimeout(ASSENTAR_CENA);
    }
    // Na quarta a página desiste do 3D.
    expect(await derrubarContexto(page), "perda 4").toBe(true);
    await expect(raiz(page)).toHaveAttribute("data-modo", "leve", { timeout: 3_000 });
    await expect.poll(async () => (await telasWebGL(page)).presas).toBe(0);
    await expect(page.locator("[data-ato]")).toHaveCount(7);
  });

  test("o navegador recusa um contexto novo: cai para a versão leve, com a página inteira de pé e no mesmo ato", async ({ page }) => {
    await page.getByRole("button", { name: /^Ir para o ato 3: / }).click();
    await esperarTroca(page, 3);
    // Só o canvas que já tem contexto continua atendido; todo pedido novo de WebGL volta vazio.
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext as unknown as (
        this: HTMLCanvasElement,
        tipo: string,
        opcoes?: unknown,
      ) => RenderingContext | null;
      const recusado = function (this: HTMLCanvasElement, tipo: string, opcoes?: unknown) {
        const jaTem = (window.__e2eWebgl ?? []).some((item) => item.tela === this);
        if (/webgl/i.test(tipo) && !jaTem) {
          document.documentElement.setAttribute("data-e2e-recusou", "1");
          return null;
        }
        return original.call(this, tipo, opcoes);
      };
      HTMLCanvasElement.prototype.getContext = recusado as unknown as typeof HTMLCanvasElement.prototype.getContext;
    });
    expect(await derrubarContexto(page)).toBe(true);
    // A perda e as três remontagens recusadas (300 ms cada) somam as quatro que levam à versão leve.
    await expect(raiz(page)).toHaveAttribute("data-modo", "leve", { timeout: 6_000 });
    // Sem recusa a queda teria outro motivo e o teste não provaria nada.
    await expect(page.locator("html")).toHaveAttribute("data-e2e-recusou", "1");
    await expect(page.locator("[data-ato]")).toHaveCount(7);
    expect((await telasWebGL(page)).presas).toBe(0);
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", "3");
    // Na leve o ato para abaixo do cabeçalho fixo: a folga é o scroll-padding-top de 5rem do globals.css.
    await expect.poll(() => desvioDoAto(page)).toBeLessThanOrEqual(81);
  });
});
