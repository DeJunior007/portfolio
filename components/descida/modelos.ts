// Peças do AMBIENTE que vêm do Tripo. Peça sem registro aqui usa o componente em código de objetos.tsx.
export type Peca = "nucleo" | "servico" | "coracao" | "torre" | "marco";

export interface Modelo {
  arquivo: string; // "/descida/modelos/<peca>.glb"
  escala: number; // para caber na mesma caixa da peça em código
  giro?: [number, number, number];
}

export const MODELOS: Partial<Record<Peca, Modelo>> = {};
