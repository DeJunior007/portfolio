import { expect, test } from "@playwright/test";
import { abrir, ASSENTAR_CENA, derrubarContexto, esperarCena, raiz, telasWebGL } from "./apoio";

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
});
