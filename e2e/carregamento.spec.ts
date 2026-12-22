import { expect, test } from "@playwright/test";
import {
  abrir,
  abrirSegurando,
  atosVistos,
  descer,
  esperarPronta,
  esperarSoltar,
  esperarTroca,
  raiz,
  registrarAtos,
  ROTA,
} from "./apoio";

// Tempo para um ato trocado por engano aparecer na raiz antes de a página ser conferida.
const ASSENTAR_GESTO = 400;

test.describe("tela de carregamento", () => {
  test("vem no HTML do servidor, cobre a página e sai quando tudo está pronto", async ({ page, request }) => {
    const html = await (await request.get(ROTA)).text();
    expect(html).toContain("data-carregando");
    // sem JavaScript ela não pode esconder o conteúdo
    expect(html).toContain(".descida-carregando{display:none}");
    expect(html).toContain('data-pronto="false"');

    // abrir() espera data-pronto="true" e a tela fora do DOM
    await abrir(page, "3d");
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", "0");
    await expect(page.locator("[data-condessa]")).toBeVisible();
  });

  test("com a tela na frente, gesto de descer não troca de ato; depois de pronta, troca", async ({ page }) => {
    // O sprite da Condessa fica preso na rede: a tela de carregamento não sai até o teste soltar.
    const soltar = await abrirSegurando(page, "3d");
    await expect(raiz(page)).toHaveAttribute("data-pronto", "false");
    await expect(page.locator("[data-carregando]")).toBeVisible();

    // Os mesmos gestos que, com a página pronta, pedem o ato de baixo. São poucos de propósito:
    // a página abre sozinha em 8 s, e tudo até a conferência tem de acontecer antes disso.
    await registrarAtos(page);
    await descer(page); // leva o mouse à janela e gira a roda
    await page.mouse.wheel(0, 120);
    await page.mouse.wheel(0, 120);
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(ASSENTAR_GESTO);

    // Uma leitura só, para a porta não abrir entre uma conferência e outra.
    const durante = await page.evaluate(() => {
      const no = document.querySelector("[data-modo]");
      return {
        pronto: no ? no.getAttribute("data-pronto") : null,
        ato: no ? no.getAttribute("data-ato-atual") : null,
        travado: no ? no.getAttribute("data-travado") : null,
        rolagem: window.scrollY,
        tela: document.querySelectorAll("[data-carregando]").length,
      };
    });
    // Se a porta já abriu (teto de 8 s), os gestos não foram feitos durante o carregamento.
    expect(durante.pronto, "a página ficou pronta antes do fim dos gestos").toBe("false");
    expect(durante.tela).toBe(1);
    expect(durante.ato).toBe("0");
    expect(durante.travado).not.toBe("true");
    expect(durante.rolagem).toBe(0);
    expect(await atosVistos(page)).toEqual([]);

    soltar();
    await esperarPronta(page);
    // Os gestos de antes não ficaram guardados: a página abre parada no ato 0.
    await esperarSoltar(page);
    await expect(raiz(page)).toHaveAttribute("data-ato-atual", "0");
    expect(await atosVistos(page)).toEqual([]);

    // Pronta, um giro leva ao ato 1.
    await descer(page);
    await esperarTroca(page, 1);
  });
});
