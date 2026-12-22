import { expect, test } from "@playwright/test";
import {
  abrir,
  atoAtual,
  atosVistos,
  descer,
  desvioDoAto,
  esperarSoltar,
  esperarTroca,
  raiz,
  registrarAtos,
  secao,
  subir,
  TOTAL_DE_ATOS,
  ULTIMO_ATO,
} from "./apoio";

test.describe("atos (modo 3D)", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page, "3d");
    await esperarSoltar(page);
  });

  test("CP0: a página tem uma tela de altura por ato", async ({ page }) => {
    for (let ato = 0; ato < TOTAL_DE_ATOS; ato++) await expect(secao(page, ato)).toHaveCount(1);
    await expect(page.locator("[data-ato]")).toHaveCount(TOTAL_DE_ATOS);
    const telas = await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight);
    expect(telas).toBeLessThanOrEqual(7.2);
  });

  test("CP1: um gesto por vez passa pelos atos de 0 a 6 em ordem, e volta", async ({ page }) => {
    // 12 trocas de ~3,1 s cada.
    test.setTimeout(150_000);
    expect(await atoAtual(page)).toBe(0);
    await registrarAtos(page);

    for (let ato = 1; ato <= ULTIMO_ATO; ato++) {
      await descer(page);
      await esperarTroca(page, ato);
      expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
    }

    // No último ato não há para onde descer: o gesto não troca nem trava.
    await descer(page);
    await page.waitForTimeout(500);
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", String(ULTIMO_ATO));
    await expect(raiz(page)).toHaveAttribute("data-travado", "false");

    for (let ato = ULTIMO_ATO - 1; ato >= 0; ato--) {
      await subir(page);
      await esperarTroca(page, ato);
      expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
    }

    // Nenhum ato pulado nem repetido no caminho.
    expect(await atosVistos(page)).toEqual([1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]);
  });
});
