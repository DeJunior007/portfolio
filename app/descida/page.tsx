import type { Metadata } from "next";
import { DotGothic16 } from "next/font/google";
import { Descida } from "@/components/descida/descida";

// A mesma fonte pixel do HUD do Magi.
const fontePixel = DotGothic16({ weight: "400", subsets: ["latin"], variable: "--fonte-pixel" });

export const metadata: Metadata = {
  title: "Deilton Pedro Junior | A descida",
  description:
    "Portfólio de Deilton Pedro Junior, desenvolvedor Full Stack: clientes em produção, produtos próprios e a infraestrutura por baixo.",
};

export default function PaginaDescida() {
  return (
    <div className={fontePixel.variable}>
      <Descida />
    </div>
  );
}
