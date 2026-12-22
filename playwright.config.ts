import { defineConfig, devices } from "@playwright/test";
import { ROTA } from "./e2e/apoio";

// Porta própria, para não disputar com o `yarn dev` do dia a dia. E2E_PORTA reaproveita um servidor já de pé
// (dois `next dev` na mesma pasta brigam pelo `.next`).
const PORTA = Number(process.env.E2E_PORTA ?? 3217);
const BASE = `http://localhost:${PORTA}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 6_000 },
  workers: 1,
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: BASE,
    locale: "pt-BR",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    launchOptions: {
      // E2E_NAVEGADOR aponta para um Chromium já instalado, quando o da versão do Playwright não foi baixado.
      executablePath: process.env.E2E_NAVEGADOR || undefined,
      // WebGL sem placa de vídeo: o Chromium sem janela desenha por software (SwiftShader).
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    },
  },
  // Só Chromium. A janela vem depois do aparelho, que traria 1280x720.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: `yarn next dev -p ${PORTA}`,
    // Esperar pela própria rota faz a primeira compilação cair neste prazo, não no do primeiro teste.
    url: `${BASE}${ROTA}`,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
