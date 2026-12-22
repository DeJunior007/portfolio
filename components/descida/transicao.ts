// A troca de ato é uma sequência com tempo marcado, não um deslize preso ao scroll.
// O scroll só dispara; quem conduz é a Condessa:
//   gesto e carga da magia -> disparo -> mergulho (mosaico, riscos, cortina em pixels) -> chegada ("tcham").
// A cena 3D e as camadas do navegador leem o mesmo relógio por esta função.
import type { Estado } from "./mapa";

export const DURACAO = 2800;

// Marcos da sequência, em fração do tempo total.
export const MARCO = {
  disparo: 0.22, // a magia sai da mão dela
  impacto: 0.29, // acerta o centro da cena; a câmera larga
  cobre: [0.36, 0.52] as const, // a cortina de pixels fecha
  limpa: [0.6, 0.8] as const, // e abre no ato novo
  chegada: 0.83, // o "tcham"
};

const rampa = (u: number, a: number, b: number) => Math.min(1, Math.max(0, (u - a) / (b - a)));

// Caminho da câmera: recua um pouco (antecipação), mergulha e passa do ponto antes de assentar.
const curso = (u: number) => {
  if (u < 0.28) return -0.06 * Math.sin((u / 0.28) * (Math.PI / 2));
  if (u < 0.8) {
    const v = (u - 0.28) / 0.52;
    const e = v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
    return -0.06 + 1.11 * e;
  }
  const v = (u - 0.8) / 0.2;
  return 1 + 0.05 * Math.cos(v * Math.PI * 1.5) * (1 - v) * (1 - v);
};

export interface Instante {
  ativa: boolean;
  u: number; // 0 a 1 dentro da troca; 1 quando parado
  pa: number; // posição da câmera em atos, com fração
  dir: number; // 1 descendo, -1 subindo
  vel: number; // velocidade da câmera, 0 a 1
  cobre: number; // quanto a cortina fechou
  limpa: number; // quanto já abriu
  mosaico: number; // multiplicador do tamanho do pixel do 3D (1 a 4)
  tremor: number; // 0 a 1, na chegada
  clarao: number; // 0 a 1
  desde: number; // ms desde a chegada (ou desde sempre, se parado)
}

export function instante(estado: Estado, agora: number): Instante {
  const { de, para, inicio, dur } = estado.trans;
  const bruto = (agora - inicio) / dur;
  const ativa = bruto < 1 && de !== para;
  if (!ativa) {
    return {
      ativa: false,
      u: 1,
      pa: para,
      dir: 1,
      vel: 0,
      cobre: 0,
      limpa: 1,
      mosaico: 1,
      tremor: 0,
      clarao: 0,
      desde: agora - inicio - dur * MARCO.chegada,
    };
  }
  const u = Math.max(0, bruto);
  const vel = Math.min(1, Math.abs(curso(u + 0.012) - curso(u - 0.012)) / 0.024 / 3.2);
  const pico = Math.max(0, 1 - Math.abs(u - 0.56) / 0.3);
  const aposImpacto = u - MARCO.impacto;
  const aposChegada = u - MARCO.chegada;
  const clarao = Math.max(
    aposImpacto >= 0 ? 0.45 * Math.exp(-aposImpacto * 40) : 0,
    aposChegada >= 0 ? 0.8 * Math.exp(-aposChegada * 26) : 0,
  );
  return {
    ativa: true,
    u,
    pa: de + (para - de) * curso(u),
    dir: para > de ? 1 : -1,
    vel,
    cobre: rampa(u, MARCO.cobre[0], MARCO.cobre[1]),
    limpa: rampa(u, MARCO.limpa[0], MARCO.limpa[1]),
    mosaico: 1 + Math.round(pico * 3),
    tremor: aposChegada >= 0 ? Math.pow(1 - aposChegada / (1 - MARCO.chegada), 2) : 0,
    clarao,
    desde: aposChegada >= 0 ? aposChegada * dur : -1,
  };
}

export function dispararTroca(estado: Estado, para: number, agora: number) {
  const atual = instante(estado, agora).pa;
  if (Math.abs(atual - para) < 0.001) return false;
  estado.trans = { de: atual, para, inicio: agora, dur: DURACAO };
  return true;
}
