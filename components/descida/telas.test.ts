import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PARADAS } from "@/content/descida";
import { Tela, TELAS } from "./telas";

const PUBLICO = path.resolve(__dirname, "../../public");
const noDisco = (endereco: string) => path.join(PUBLICO, endereco);

// Projeto = parada de cartão dos atos 2 (clientes) e 3 (produtos), fora a de abertura de cada ato.
const GERAIS = ["clientes", "produtos"];
const PROJETOS = PARADAS.filter((p) => (p.ato === 2 || p.ato === 3) && !GERAIS.includes(p.id)).map((p) => p.id);

describe("telas dos projetos", () => {
  it("são os nove projetos, e nenhum registro sobra", () => {
    expect(PROJETOS).toHaveLength(9);
    expect(Object.keys(TELAS).sort()).toEqual([...PROJETOS].sort());
  });

  it.each(PROJETOS)("%s tem vídeo com reserva em mp4, dois prints e descrição nos dois idiomas", (id) => {
    const tela = TELAS[id] as Tela;
    expect(tela, `falta registrar ${id} em telas.ts`).toBeDefined();
    expect(tela.video).toBe(`/descida/telas/${id}.webm`);
    expect(tela.prints).toEqual([`/descida/telas/${id}-1.webp`, `/descida/telas/${id}-2.webp`]);
    const arquivos = [tela.video as string, `/descida/telas/${id}.mp4`, ...tela.prints];
    for (const arquivo of arquivos) {
      expect(existsSync(noDisco(arquivo)), `falta ${arquivo}`).toBe(true);
      expect(statSync(noDisco(arquivo)).size).toBeGreaterThan(1000);
    }
    expect(tela.alt["pt-BR"].length).toBeGreaterThan(20);
    expect(tela.alt["en-US"].length).toBeGreaterThan(20);
    expect(tela.alt["pt-BR"]).not.toBe(tela.alt["en-US"]);
  });

  it("não há arquivo na pasta sem projeto", () => {
    const donos = readdirSync(noDisco("/descida/telas"))
      .filter((nome) => !nome.startsWith("_exemplo-") && !nome.startsWith("."))
      .map((nome) => nome.replace(/(-\d+)?\.[a-z0-9]+$/, ""));
    for (const dono of donos) expect(PROJETOS).toContain(dono);
  });
});
