"use client";

// Camada do navegador com a tela de verdade do projeto escolhido (print ou vídeo, nítidos).
// A cena 3D escreve em estado.current.tela onde a moldura fica a cada quadro.
import { useEffect, useRef, useState } from "react";
import { Idioma } from "@/content/descida";
import { RefEstado } from "./mapa";
import { Moldura } from "./moldura";
import { TELAS } from "./telas";

export interface PropsDaCamadaDeTelas {
  estado: RefEstado;
  idioma: Idioma;
}

// quanto dura a entrada (e a saída) da moldura
export const ENTRADA_DA_TELA_MS = 220;

const REDUZIR = "(prefers-reduced-motion: reduce)";

export function CamadaDeTelas({ estado, idioma }: PropsDaCamadaDeTelas) {
  const caixa = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<string | null>(null); // o projeto que está montado na moldura
  const [visivel, setVisivel] = useState(false);
  const [reduzido, setReduzido] = useState(false);

  // com "reduzir movimento" o vídeo nunca toca: fica só o print
  useEffect(() => {
    const consulta = window.matchMedia(REDUZIR);
    const ler = () => setReduzido(consulta.matches);
    ler();
    consulta.addEventListener?.("change", ler);
    return () => consulta.removeEventListener?.("change", ler);
  }, []);

  // a cada quadro: lê onde a cena pôs a tela e escreve direto no DOM (o React só entra quando muda o projeto)
  useEffect(() => {
    let quadro = 0;
    let saida = 0;
    let idAgora: string | null = null;
    let visivelAgora = false;
    const passo = () => {
      const tela = estado.current.tela;
      const mostra = tela.ok && tela.id !== null && Boolean(TELAS[tela.id]);
      if (mostra) {
        const el = caixa.current;
        if (el) {
          el.style.width = `${Math.round(tela.w)}px`;
          el.style.height = `${Math.round(tela.h)}px`;
          el.style.transform = `translate3d(${Math.round(tela.x)}px, ${Math.round(tela.y)}px, 0)`;
        }
        if (tela.id !== idAgora) {
          idAgora = tela.id;
          setId(idAgora);
        }
        if (!visivelAgora) {
          visivelAgora = true;
          window.clearTimeout(saida);
          setVisivel(true);
        }
      } else if (visivelAgora) {
        // esconde e pausa já; tira a moldura da página quando a saída termina
        visivelAgora = false;
        setVisivel(false);
        window.clearTimeout(saida);
        saida = window.setTimeout(() => {
          idAgora = null;
          setId(null);
        }, ENTRADA_DA_TELA_MS);
      }
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      window.clearTimeout(saida);
    };
  }, [estado]);

  const registro = id ? TELAS[id] : undefined;
  // sem vídeo no registro que vai para a moldura, ela mostra o primeiro print
  const tela = registro && reduzido && registro.video ? { ...registro, video: undefined } : registro;

  return (
    <div className="pointer-events-none fixed inset-0 z-[6] overflow-hidden">
      <div
        ref={caixa}
        className="absolute left-0 top-0 transition-opacity ease-out"
        style={{ opacity: visivel ? 1 : 0, transitionDuration: `${ENTRADA_DA_TELA_MS}ms`, willChange: "transform, opacity" }}
      >
        {id && tela ? <Moldura key={id} id={id} tela={tela} idioma={idioma} tocando={visivel && !reduzido} /> : null}
      </div>
    </div>
  );
}
