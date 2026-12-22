// Peças do AMBIENTE que vêm do Tripo. Peça sem registro aqui usa o componente em código de objetos.tsx.
export type Peca = "nucleo" | "servico" | "coracao" | "torre" | "marco";

export interface Modelo {
  arquivo: string; // "/descida/modelos/<peca>.glb"
  escala: number; // para caber na mesma caixa da peça em código
  giro?: [number, number, number];
  brilho?: number; // brilho próprio; baixo deixa a luz em degraus desenhar o relevo
  frente?: number; // distância do centro até a face da frente, já na escala, para o que vai por cima
}

export const MODELOS: Partial<Record<Peca, Modelo>> = {
  // 1 unidade de altura no arquivo; 3.4 é a altura da torre em código. A frente do rack vem para +x: o giro a põe para a câmera.
  torre: { arquivo: "/descida/modelos/torre.glb", escala: 3.4, giro: [0, -Math.PI / 2, 0], brilho: 0.12, frente: 1.32 },
};

// Em que ato cada peça aparece: o arquivo só é pedido quando a câmera chega perto dele.
export const ATO_DA_PECA: Record<Peca, number> = { nucleo: 0, servico: 4, coracao: 4, torre: 4, marco: 5 };
