// Mapa do mundo 3D: onde fica cada objeto e de onde a câmera olha.
// Uma tela de scroll por ato; dentro do ato, a câmera vai para a parada selecionada.
import { MutableRefObject } from "react";
import { PARADAS_DO_ATO } from "@/content/descida";

export type V3 = [number, number, number];

export interface Pose {
  cam: V3;
  olha: V3;
}

// Estado compartilhado entre a página (DOM) e a cena (3D), fora do React.
export interface Estado {
  p: number; // posição do scroll em atos, com fração (0 a 6); só dispara a troca
  selecao: string[]; // id da parada selecionada em cada ato
  trans: { de: number; para: number; inicio: number; dur: number }; // troca de ato em curso
  mouse: { x: number; y: number }; // -1 a 1
  foco: { x: number; y: number; ok: boolean }; // onde está, na tela, o objeto selecionado
  // onde fica, em pixels da janela, a moldura com a tela do projeto escolhido (canto superior esquerdo)
  tela: { id: string | null; x: number; y: number; w: number; h: number; ok: boolean };
}
export type RefEstado = MutableRefObject<Estado>;

export const estadoInicial = (): Estado => ({
  p: 0,
  selecao: PARADAS_DO_ATO.map((paradas) => paradas[0].id),
  trans: { de: 0, para: 0, inicio: -1e9, dur: 1 },
  mouse: { x: 0, y: 0 },
  foco: { x: 0, y: 0, ok: false },
  tela: { id: null, x: 0, y: 0, w: 0, h: 0, ok: false },
});

// Tamanho da moldura no mundo 3D (a parte da tela, sem a carcaça) e quanto ela sobe do centro do objeto.
export const MEDIDA_DA_TELA = {
  monitor: { larg: 4.98, alt: 2.8 },
  celular: { larg: 1.94, alt: 4.2 },
} as const;
// Centro da moldura em relação ao objeto do projeto. O monitor sobe para a fala da Condessa não cobrir
// a tela; o celular vai um pouco para a esquerda pelo mesmo motivo.
export const DESVIO_DA_TELA = {
  monitor: { x: 0, y: 1.05 },
  celular: { x: -0.4, y: 0.35 },
} as const;
// Onde o objeto 3D do projeto se encosta, em relação ao centro da moldura: embaixo do monitor
// (ao lado dele ficaria atrás do cartão) e ao lado do celular.
export const OBJETO_NA_TELA = {
  monitor: { x: -MEDIDA_DA_TELA.monitor.larg / 2 + 0.6, y: -MEDIDA_DA_TELA.monitor.alt / 2 - 0.8 },
  celular: { x: -(MEDIDA_DA_TELA.celular.larg / 2 + 0.55), y: -MEDIDA_DA_TELA.celular.alt / 2 + 0.45 },
} as const;

// Paradas que não têm um objeto só: qual objeto serve de foco.
export const FOCO_DE: Record<string, string> = { servicos: "ia", bastidor: "harness" };

// Etiquetas que orbitam o retrato no ato 1 (camada do navegador, posicionada pela cena).
export const ORBITAS = [
  { id: "orb-2022", texto: "desde 2022" },
  { id: "orb-aws", texto: "AWS AI" },
  { id: "orb-ads", texto: "ADS 2027" },
  { id: "orb-en", texto: "PT · EN" },
];

// O cartão de texto fica à esquerda; o objeto aparece à direita do centro.
const perto = (alvo: V3, dist = 7.6, alt = 0.35): Pose => {
  const desloc = (1.75 * dist) / 6.5;
  return {
    cam: [alvo[0] - desloc, alvo[1] + alt, alvo[2] + dist],
    olha: [alvo[0] - desloc, alvo[1], alvo[2]],
  };
};

export const LUGAR: Record<string, V3> = {
  capa: [0, 0, 0],
  quem: [0, -12, 0],
  ouri: [1.5, -26, 0],
  multivideos: [4.4, -30.5, -1],
  wedding: [1.5, -35, 0],
  shapei: [1.2, -50, 0],
  learn: [4.4, -54, -1.5],
  reelforge: [1.2, -58, 0],
  tensura: [4.4, -62, -1.5],
  magi: [1.2, -66, 0],
  ledger: [4.4, -70, -1.5],
  contas: [-1.4, -85.4, 0],
  ia: [1.2, -85.4, 0],
  alimentos: [3.8, -85.4, 0],
  borda: [6.4, -85.4, 0],
  harness: [2.5, -84.2, -7],
  vpsClientes: [0.4, -84.3, -7.8],
  vpsProdutos: [4.6, -84.3, -7.8],
  sume: [2, -98, 0],
  ng: [2, -100.8, 0],
  msi: [2, -103.6, 0],
  assert: [2, -106.4, 0],
  compass: [2, -109.2, 0],
  fim: [1.5, -122, 0],
};

export const CHAO_DA_MAQUINA = -86;

export const POSE: Record<string, Pose> = {
  capa: perto(LUGAR.capa, 8.5, 0.2),
  quem: perto(LUGAR.quem, 6.6, 0.1),
  clientes: { cam: [-0.9, -30.3, 15.5], olha: [-0.9, -30.5, 0] },
  ouri: perto(LUGAR.ouri),
  multivideos: perto(LUGAR.multivideos),
  wedding: perto(LUGAR.wedding),
  produtos: { cam: [-2.6, -46, 13], olha: [1.6, -58.5, 0] },
  shapei: perto(LUGAR.shapei),
  learn: perto(LUGAR.learn),
  reelforge: perto(LUGAR.reelforge),
  tensura: perto(LUGAR.tensura),
  magi: perto(LUGAR.magi),
  ledger: perto(LUGAR.ledger),
  maquina: { cam: [-1.5, -82.5, 13], olha: [1.2, -76, 0] },
  servicos: { cam: [-1.5, -82.4, 15], olha: [-1.5, -84.6, 0] },
  bastidor: { cam: [-0.3, -82.4, 3.5], olha: [-0.3, -84, -7] },
  trajetoria: { cam: [-2.2, -103.2, 15], olha: [-2.2, -103.6, 0] },
  sume: perto(LUGAR.sume, 6.4),
  ng: perto(LUGAR.ng, 6.4),
  msi: perto(LUGAR.msi, 6.4),
  assert: perto(LUGAR.assert, 6.4),
  compass: perto(LUGAR.compass, 6.4),
  fim: { cam: [-1.6, -118.6, 11.5], olha: [-1.6, -120.6, 0] },
};

// Quem usa o quê: serviço dekasis -> produto ou outro serviço.
export const LIGACOES: Array<[string, string]> = [
  ["contas", "shapei"],
  ["contas", "learn"],
  ["ia", "shapei"],
  ["ia", "alimentos"],
  ["alimentos", "shapei"],
  ["borda", "shapei"],
  ["borda", "learn"],
];

// Rótulos que ficam por cima do 3D, como camada do navegador.
export interface RotuloDoMundo {
  id: string;
  texto: string;
  ato: number;
  quando: string; // parada que o destaca
  sobe: number;
  cor: string;
}

export const ROTULOS: RotuloDoMundo[] = [
  { id: "ouri", texto: "Ouri Joias", ato: 2, quando: "ouri", sobe: 1.5, cor: "#f2c14e" },
  { id: "multivideos", texto: "MultiVideos", ato: 2, quando: "multivideos", sobe: 1.5, cor: "#f2c14e" },
  { id: "wedding", texto: "Wedding Platform", ato: 2, quando: "wedding", sobe: 1.5, cor: "#f2c14e" },
  { id: "shapei", texto: "Shapei", ato: 3, quando: "shapei", sobe: 1.4, cor: "#4cd6c9" },
  { id: "learn", texto: "Assist-Learn", ato: 3, quando: "learn", sobe: 1.3, cor: "#4cd6c9" },
  { id: "reelforge", texto: "ReelForge", ato: 3, quando: "reelforge", sobe: 1.3, cor: "#4cd6c9" },
  { id: "tensura", texto: "Tensura SMP", ato: 3, quando: "tensura", sobe: 1.3, cor: "#4cd6c9" },
  { id: "magi", texto: "Magi", ato: 3, quando: "magi", sobe: 1.5, cor: "#4cd6c9" },
  { id: "ledger", texto: "Ledger", ato: 3, quando: "ledger", sobe: 1.4, cor: "#4cd6c9" },
  { id: "contas", texto: "Contas", ato: 4, quando: "servicos", sobe: 1.1, cor: "#ff9bd0" },
  { id: "ia", texto: "IA", ato: 4, quando: "servicos", sobe: 1.1, cor: "#b794ff" },
  { id: "alimentos", texto: "Alimentos", ato: 4, quando: "servicos", sobe: 1.1, cor: "#7ee0a1" },
  { id: "borda", texto: "Borda", ato: 4, quando: "servicos", sobe: 1.1, cor: "#7fd1ff" },
  { id: "harness", texto: "Ayanami", ato: 4, quando: "bastidor", sobe: 1.9, cor: "#b9c9ee" },
  { id: "vpsClientes", texto: "VPS clientes", ato: 4, quando: "bastidor", sobe: 2.3, cor: "#f2c14e" },
  { id: "vpsProdutos", texto: "VPS produtos", ato: 4, quando: "bastidor", sobe: 2.3, cor: "#4cd6c9" },
  { id: "sume", texto: "Sumé 2026", ato: 5, quando: "sume", sobe: 0.9, cor: "#7fd1ff" },
  { id: "ng", texto: "NG 2024–25", ato: 5, quando: "ng", sobe: 0.9, cor: "#7fd1ff" },
  { id: "msi", texto: "MSI 2024", ato: 5, quando: "msi", sobe: 0.9, cor: "#7fd1ff" },
  { id: "assert", texto: "Assert 2023", ato: 5, quando: "assert", sobe: 0.9, cor: "#7fd1ff" },
  { id: "compass", texto: "Compass 2022", ato: 5, quando: "compass", sobe: 0.9, cor: "#7fd1ff" },
];

export const suave = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const acaso = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
