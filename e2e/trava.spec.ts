import { expect, test, type Page } from "@playwright/test";
import {
  abrir,
  arrastar,
  aviso,
  descer,
  desvioDoAto,
  esperarSoltar,
  esperarTroca,
  girar,
  raiz,
  TROCA,
} from "./apoio";

// A rajada é medida em tempo, não em quantidade: no Chromium sem placa de vídeo cada gesto custa uns 100 ms,
// e uma rajada mais longa que a trava (~3,1 s) pede, com razão, o ato seguinte.
const RAJADA = 1800;

async function rajada(gesto: () => Promise<void>, minimo: number) {
  const inicio = Date.now();
  let feitos = 0;
  while (Date.now() - inicio < RAJADA) {
    await gesto();
    feitos++;
  }
  // Poucos gestos na janela não provam a trava: melhor falhar aqui do que passar sem testar.
  expect(feitos).toBeGreaterThanOrEqual(minimo);
}

// Depois de uma rajada de gestos: andou um ato só, travou pelo tempo da troca e soltou com o aviso.
async function conferirUmAtoSo(page: Page, inicio: number) {
  await expect(raiz(page)).toHaveAttribute("data-ato-atual", "1");
  await expect(raiz(page)).toHaveAttribute("data-travado", "true");
  await expect(aviso(page)).toBeHidden();

  await esperarSoltar(page);
  // A trava dura a troca inteira, não solta no meio.
  expect(Date.now() - inicio).toBeGreaterThanOrEqual(TROCA - 300);
  await expect(raiz(page)).toHaveAttribute("data-ato-atual", "1");
  await expect(aviso(page)).toBeVisible();
  await expect(aviso(page)).toContainText("role para descer");
  // A página não rolou solta: parou com o ato 1 no topo da janela.
  expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
}

test.describe("trava do scroll (modo 3D)", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page, "3d");
    await esperarSoltar(page);
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", "0");
    await expect(aviso(page)).toBeVisible();
  });

  test("roda do mouse: giros seguidos avançam um ato só", async ({ page }) => {
    const inicio = Date.now();
    // O primeiro giro leva o mouse ao lugar; os seguintes só giram, para caberem mais na janela.
    await girar(page, 120);
    await rajada(() => page.mouse.wheel(0, 120), 4);
    await conferirUmAtoSo(page, inicio);

    // Solta de verdade: o próximo giro leva ao ato seguinte.
    await descer(page);
    await esperarTroca(page, 2);
  });

  test("teclado: teclas seguidas avançam um ato só, e cada tecla pede o vizinho", async ({ page }) => {
    const inicio = Date.now();
    for (const tecla of ["ArrowDown", "ArrowDown", "PageDown", "Space", "ArrowDown", "PageDown", "Space", "ArrowDown"]) {
      await page.keyboard.press(tecla);
    }
    await conferirUmAtoSo(page, inicio);

    await page.keyboard.press("PageDown");
    await esperarTroca(page, 2);
    await page.keyboard.press("Space");
    await esperarTroca(page, 3);
    await page.keyboard.press("ArrowUp");
    await esperarTroca(page, 2);
    await page.keyboard.press("PageUp");
    await esperarTroca(page, 1);
    expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
  });

  test.describe("toque", () => {
    test.use({ hasTouch: true });

    test("arrastos seguidos avançam um ato só", async ({ page }) => {
      const inicio = Date.now();
      // Dedo subindo pede o ato de baixo.
      // Arrasto curto em passos (3): cada evento de toque espera um quadro do navegador.
      await rajada(() => arrastar(page, 650, 250, 3), 2);
      await conferirUmAtoSo(page, inicio);

      // Dedo descendo volta para o ato de cima.
      await arrastar(page, 250, 650);
      await esperarTroca(page, 0);
      expect(await desvioDoAto(page)).toBeLessThanOrEqual(1);
    });
  });
});
