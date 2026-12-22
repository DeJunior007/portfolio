import { expect, test, type Page } from "@playwright/test";
import { abrir, girar, raiz, secao, telasWebGL, TOTAL_DE_ATOS } from "./apoio";

const TITULOS = ["Shapei", "Ouri Joias", "Tensura SMP"];

// O que a versão leve garante: sem 3D, os 7 atos na página, rolagem normal e os projetos à vista.
async function conferirVersaoLeve(page: Page) {
  await expect(raiz(page)).toHaveAttribute("data-modo", "leve");
  expect((await telasWebGL(page)).presas).toBe(0);
  await expect(page.locator("canvas[data-engine]")).toHaveCount(0);

  await expect(page.locator("[data-ato]")).toHaveCount(TOTAL_DE_ATOS);
  for (let ato = 0; ato < TOTAL_DE_ATOS; ato++) await expect(secao(page, ato)).toHaveCount(1);

  // Rolagem normal do navegador: um giro anda um pouco, não salta um ato inteiro nem trava.
  await girar(page, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const topoDoAto1 = await secao(page, 1).evaluate((no) => no.getBoundingClientRect().top);
  expect(topoDoAto1).toBeGreaterThan(1);
  await expect(raiz(page)).not.toHaveAttribute("data-travado", "true");

  for (const titulo of TITULOS) {
    const cabecalho = page.getByRole("heading", { name: titulo, exact: true }).first();
    await cabecalho.scrollIntoViewIfNeeded();
    await expect(cabecalho).toBeVisible();
    await expect(cabecalho).toBeInViewport();
  }
}

test.describe("versão leve", () => {
  test.describe("CP3: reduzir movimento", () => {
    test.use({ reducedMotion: "reduce" });

    test("abre sem 3D, com os 7 atos e os projetos visíveis ao rolar", async ({ page }) => {
      await abrir(page, "leve");
      await conferirVersaoLeve(page);
      // tela larga: a versão leve não é por causa do aparelho, então não fala de computador
      await expect(page.locator("[data-aviso-celular]")).toHaveCount(0);
    });
  });

  test.describe("CP4: celular (390x844)", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("abre sem 3D, com os 7 atos, e sem rolagem horizontal", async ({ page }) => {
      await abrir(page, "leve");
      // aviso discreto: no computador a experiência é animada
      await expect(page.locator("[data-aviso-celular]")).toContainText("No computador");
      const cabe = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(await cabe()).toBe(true);
      await conferirVersaoLeve(page);
      // De novo depois de rolar: o que aparece ao entrar na tela também não pode vazar para o lado.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await cabe()).toBe(true);
    });
  });
});
