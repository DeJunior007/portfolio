import { expect, test } from "@playwright/test";
import { abrir, aviso, desvioDoAto, esperarSoltar, esperarTroca, raiz, secao, TOTAL_DE_ATOS, ULTIMO_ATO } from "./apoio";

test.describe("atalhos (modo 3D)", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page, "3d");
    await esperarSoltar(page);
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", "0");
  });

  test("CP5: \"Pular para o contato\" leva ao último ato", async ({ page }) => {
    await page.getByText("Pular para o contato", { exact: true }).click();
    await esperarTroca(page, ULTIMO_ATO);
    expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
    // No último ato não há mais para onde descer: o aviso não aparece.
    await expect(aviso(page)).toHaveCount(0);
  });

  test("CP5: a navegação lateral leva a um ato do meio", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Atos", exact: true });
    await expect(nav.getByRole("button")).toHaveCount(TOTAL_DE_ATOS);
    await nav.getByRole("button", { name: /^Ir para o ato 3: / }).click();
    await esperarTroca(page, 3);
    expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
    await expect(aviso(page)).toBeVisible();
  });

  test("troca de idioma: o cabeçalho, a navegação e o aviso mudam para inglês e voltam", async ({ page }) => {
    await expect(aviso(page)).toContainText("role para descer");
    await page.getByRole("button", { name: "Switch to English", exact: true }).click();

    await expect(page.getByText("Skip to contact", { exact: true })).toBeVisible();
    await expect(page.getByText("Pular para o contato", { exact: true })).toHaveCount(0);
    const nav = page.getByRole("navigation", { name: "Acts", exact: true });
    await expect(nav.getByRole("button", { name: /^Go to act 6: / })).toHaveCount(1);
    await expect(aviso(page)).toContainText("scroll to descend");
    // Trocar o idioma não troca de ato.
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", "0");

    await page.getByRole("button", { name: "Mudar para português", exact: true }).click();
    await expect(page.getByText("Pular para o contato", { exact: true })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Atos", exact: true })).toBeVisible();
  });

  test("abas do ato 2: clicar numa aba escolhe o item", async ({ page }) => {
    await page
      .getByRole("navigation", { name: "Atos", exact: true })
      .getByRole("button", { name: /^Ir para o ato 2: / })
      .click();
    await esperarTroca(page, 2);

    const abas = secao(page, 2).getByRole("tablist").getByRole("tab");
    const escolhidas = secao(page, 2).locator('[role="tab"][aria-selected="true"]');
    expect(await abas.count()).toBeGreaterThan(1);

    const ultima = abas.last();
    await ultima.click();
    await expect(ultima).toHaveAttribute("aria-selected", "true");
    await expect(escolhidas).toHaveCount(1);

    const primeira = abas.first();
    await primeira.click();
    await expect(primeira).toHaveAttribute("aria-selected", "true");
    await expect(ultima).toHaveAttribute("aria-selected", "false");
    await expect(escolhidas).toHaveCount(1);
  });
});
