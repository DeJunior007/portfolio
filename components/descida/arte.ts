// Cenário pintado de verdade (pixel art, 640x360). Ato sem registro aqui usa pintarCenarios (código).
export interface ArteDoAto {
  fundo: string; // "/descida/cenario/<ato>-fundo.png"
  meio: string; // "/descida/cenario/<ato>-meio.png", fundo transparente
  frente: string; // "/descida/cenario/<ato>-frente.png", fundo transparente
}

export const ARTE_DO_CENARIO: Partial<Record<number, ArteDoAto>> = {};
