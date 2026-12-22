import { describe, expect, it } from "vitest";
import { ATOS, PARADAS, PARADAS_DO_ATO, PESSOA, ROTULO_CURTO } from "./descida";

// Regras de fato do conteúdo de "A descida": o texto vem do currículo do dono do site
// e não pode voltar a dizer o que já foi corrigido. Se um teste daqui falhar, o erro
// está no conteúdo (content/descida.ts), não no teste.

const IDIOMAS = ["pt-BR", "en-US"] as const;

// Campos que não aparecem escritos na tela: identificadores, cores e endereços.
const CAMPOS_TECNICOS = new Set([
  "id",
  "ato",
  "tipo",
  "cor",
  "fundo",
  "animacao",
  "href",
  "email",
  "github",
  "linkedin",
  "whatsapp",
]);

const ehUrl = (s: string) => /^(https?:\/\/|mailto:)/i.test(s);
const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

interface Achado {
  caminho: string;
  valor: string;
}

// Todo objeto que tem cara de Texto (alguma das chaves de idioma), com o caminho até ele.
function textos(valor: unknown, caminho: string, saida: { caminho: string; texto: Record<string, unknown> }[] = []) {
  if (Array.isArray(valor)) {
    valor.forEach((v, i) => textos(v, `${caminho}[${i}]`, saida));
  } else if (ehObjeto(valor)) {
    if (IDIOMAS.some((idioma) => idioma in valor)) saida.push({ caminho, texto: valor });
    for (const [chave, v] of Object.entries(valor)) textos(v, `${caminho}.${chave}`, saida);
  }
  return saida;
}

// Toda string que o visitante lê: os dois idiomas de cada Texto e as tags.
// Ficam de fora os campos técnicos e qualquer URL (href, GitHub, LinkedIn...).
function visiveis(valor: unknown, caminho: string, saida: Achado[] = []) {
  if (typeof valor === "string") {
    if (!ehUrl(valor)) saida.push({ caminho, valor });
  } else if (Array.isArray(valor)) {
    valor.forEach((v, i) => visiveis(v, `${caminho}[${i}]`, saida));
  } else if (ehObjeto(valor)) {
    for (const [chave, v] of Object.entries(valor)) {
      if (!CAMPOS_TECNICOS.has(chave)) visiveis(v, `${caminho}.${chave}`, saida);
    }
  }
  return saida;
}

const FONTES: [string, unknown][] = [
  ["PESSOA", PESSOA],
  ["ATOS", ATOS],
  ["PARADAS", PARADAS],
  ["ROTULO_CURTO", ROTULO_CURTO],
];

const TEXTOS = FONTES.flatMap(([nome, valor]) => textos(valor, nome));
const VISIVEIS = FONTES.flatMap(([nome, valor]) => visiveis(valor, nome));

const mostrar = (achados: Achado[]) => achados.map((a) => `${a.caminho}: ${a.valor}`);

describe("conteúdo da descida: paridade pt-BR / en-US", () => {
  it("acha os textos de ATOS, PARADAS e ROTULO_CURTO (o teste não passa vazio)", () => {
    for (const nome of ["ATOS", "PARADAS", "ROTULO_CURTO"]) {
      expect(TEXTOS.filter((t) => t.caminho.startsWith(nome)).length, nome).toBeGreaterThan(0);
    }
    // rótulo e fala de cada ato, título e texto de cada parada, um rótulo curto por chave
    expect(TEXTOS.length).toBeGreaterThanOrEqual(
      ATOS.length * 2 + PARADAS.length * 2 + Object.keys(ROTULO_CURTO).length
    );
  });

  it("todo texto tem os dois idiomas, e nenhum vazio", () => {
    const quebrados = TEXTOS.flatMap(({ caminho, texto }) =>
      IDIOMAS.filter((idioma) => typeof texto[idioma] !== "string" || (texto[idioma] as string).trim() === "").map(
        (idioma) => `${caminho}: falta "${idioma}"`
      )
    );
    expect(quebrados).toEqual([]);
  });
});

describe("conteúdo da descida: regras de fato", () => {
  // Sem diferenciar maiúsculas, em pt e en. Nada de emprego "atual", SQS nunca como
  // AWS SQS, tempo de carreira sem número fixo, nada sobre vagas e o nome certo do projeto.
  const PROIBIDOS = [
    "atualmente",
    "hoje na",
    "currently at",
    "AWS SQS",
    "4 anos",
    "4 years",
    "candidaturas",
    "pretensão",
    "ScraperR",
  ];

  it.each(PROIBIDOS)('nenhum texto visível diz "%s"', (termo) => {
    const achados = VISIVEIS.filter((a) => a.valor.toLowerCase().includes(termo.toLowerCase()));
    expect(mostrar(achados)).toEqual([]);
  });

  it('a Condessa nunca chama o dono de "Pedro" (ela diz "Deilton")', () => {
    const falas = ATOS.flatMap((a) =>
      IDIOMAS.map((idioma) => ({ caminho: `ATOS[${a.id}].fala.${idioma}`, valor: a.fala[idioma] }))
    );
    expect(falas).toHaveLength(ATOS.length * IDIOMAS.length);
    expect(mostrar(falas.filter((f) => /pedro/i.test(f.valor)))).toEqual([]);
    // o nome completo continua permitido fora das falas
    expect(PESSOA.nome).toBe("Deilton Pedro Junior");
  });
});

describe("conteúdo da descida: ordem dos produtos", () => {
  it("a Magi abre a lista e o ReelForge fecha", () => {
    expect(PARADAS.filter((p) => p.ato === 3).map((p) => p.id)).toEqual([
      "produtos",
      "magi",
      "shapei",
      "learn",
      "tensura",
      "ledger",
      "reelforge",
    ]);
  });
});

describe("conteúdo da descida: nome próprio com maiúscula", () => {
  const TITULOS: [string, string][] = [
    ["shapei", "Shapei"],
    ["learn", "Assist-Learn"],
    ["reelforge", "ReelForge"],
    ["tensura", "Tensura SMP"],
    ["magi", "Magi"],
    ["ledger", "Ledger Distribuído"],
    ["ouri", "Ouri Joias"],
    ["multivideos", "MultiVideos"],
    ["wedding", "Wedding Platform"],
  ];

  it.each(TITULOS)('a parada "%s" tem o título "%s"', (id, titulo) => {
    const parada = PARADAS.find((p) => p.id === id);
    expect(parada, `não existe a parada "${id}"`).toBeDefined();
    expect(parada!.titulo["pt-BR"]).toBe(titulo);
  });

  it("nome de produto não se traduz: o título em inglês é o mesmo (menos o Ledger)", () => {
    for (const [id, titulo] of TITULOS.filter(([id]) => id !== "ledger")) {
      expect(PARADAS.find((p) => p.id === id)?.titulo["en-US"], id).toBe(titulo);
    }
  });

  // Aqui a caixa importa: "Dekasis" pode, "dekasis" não. URL fica de fora
  // (o repositório do Ledger é github.com/.../ledger-distribuido).
  it.each(["assist-learn", "ledger-distribuido", "dekasis"])(
    'nenhum texto visível escreve "%s" em minúscula',
    (forma) => {
      expect(mostrar(VISIVEIS.filter((a) => a.valor.includes(forma)))).toEqual([]);
    }
  );

  it("a exceção de URL não esconde texto: só href e contatos da pessoa são URL", () => {
    const urls = FONTES.flatMap(([nome, valor]) => todasAsStrings(valor, nome)).filter((a) => ehUrl(a.valor));
    for (const url of urls) {
      expect(url.caminho, url.valor).toMatch(/\.(href|github|linkedin|whatsapp)$/);
    }
  });
});

describe("conteúdo da descida: atos e paradas", () => {
  it("cada ato tem pelo menos uma parada", () => {
    expect(PARADAS_DO_ATO).toHaveLength(ATOS.length);
    for (const ato of ATOS) {
      expect(PARADAS.filter((p) => p.ato === ato.id).length, `ato ${ato.id}`).toBeGreaterThanOrEqual(1);
      expect(PARADAS_DO_ATO[ATOS.indexOf(ato)].length, `PARADAS_DO_ATO do ato ${ato.id}`).toBeGreaterThanOrEqual(1);
    }
  });

  it("toda parada pertence a um ato que existe", () => {
    const atos = new Set(ATOS.map((a) => a.id));
    expect(PARADAS.filter((p) => !atos.has(p.ato)).map((p) => p.id)).toEqual([]);
    expect(PARADAS_DO_ATO.flat()).toHaveLength(PARADAS.length);
  });

  it("os ids das paradas são únicos", () => {
    const ids = PARADAS.map((p) => p.id);
    const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(repetidos).toEqual([]);
  });
});

// Toda string, sem filtro nenhum: serve só para conferir a exceção de URL.
function todasAsStrings(valor: unknown, caminho: string, saida: Achado[] = []) {
  if (typeof valor === "string") saida.push({ caminho, valor });
  else if (Array.isArray(valor)) valor.forEach((v, i) => todasAsStrings(v, `${caminho}[${i}]`, saida));
  else if (ehObjeto(valor)) {
    for (const [chave, v] of Object.entries(valor)) todasAsStrings(v, `${caminho}.${chave}`, saida);
  }
  return saida;
}
