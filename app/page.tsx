import { DotGothic16 } from "next/font/google";
import { Descida } from "@/components/descida/descida";

// A mesma fonte pixel do HUD do Magi.
const fontePixel = DotGothic16({ weight: "400", subsets: ["latin"], variable: "--fonte-pixel" });

// A experiência é a home. Título e descrição ficam em app/layout.tsx.
export default function Home() {
  return (
    <div className={fontePixel.variable}>
      <Descida />
    </div>
  );
}
