// A tela de verdade de cada projeto (print ou vídeo do produto), mostrada numa moldura em pixel.
// Projeto sem registro aqui mostra só o objeto 3D e o texto.
import { Texto } from "@/content/descida";

export interface Tela {
  moldura: "monitor" | "celular";
  video?: string; // "/descida/telas/<id>.webm", com "<id>.mp4" de reserva ao lado
  prints: string[]; // "/descida/telas/<id>-1.webp"...; o primeiro é o cartaz do vídeo
  alt: Texto; // descrição da tela, pt e en
}

// chave = id da parada do projeto (ouri, multivideos, wedding, shapei, learn, reelforge, tensura, magi, ledger)
export const TELAS: Partial<Record<string, Tela>> = {
  tensura: {
    moldura: "monitor",
    video: "/descida/telas/tensura.webm",
    prints: ["/descida/telas/tensura-1.webp", "/descida/telas/tensura-2.webp"],
    alt: {
      "pt-BR": "Site do Tensura SMP: a capa com o slime e a página de raças, com filtros e curvas de evolução",
      "en-US": "Tensura SMP website: the cover with the slime and the races page, with filters and evolution curves",
    },
  },
};
