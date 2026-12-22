"use client";

// A Condessa como camada do navegador: o sprite fica nítido, em pixels inteiros,
// por cima do 3D. Ao descer, ela atrasa um pouco e depois assenta.
import { RefObject, useEffect, useRef } from "react";
import { AnimacaoCondessa } from "@/content/descida";
import folha from "./condessa-folha.json";

export interface PropsDaCondessa {
  gesto: { tag: AnimacaoCondessa; n: number };
  escala: number;
  cor: string;
  parada: boolean;
  corpo: RefObject<HTMLDivElement>;
}

export function Condessa({ gesto, escala, cor, parada, corpo }: PropsDaCondessa) {
  const sprite = useRef<HTMLDivElement>(null);
  const tag = useRef<AnimacaoCondessa>(gesto.tag);
  const quadro = useRef(0);

  // data-condessa diz qual animação está tocando. A tag muda fora do React (o gesto acaba
  // e volta para "idle" no meio do laço), então o atributo é escrito direto no DOM.
  useEffect(() => {
    tag.current = gesto.tag;
    quadro.current = 0;
    sprite.current?.setAttribute("data-condessa", gesto.tag);
  }, [gesto]);

  useEffect(() => {
    if (parada) return;
    const tags = folha.tags as Record<string, { de: number; ate: number; ms: number[] }>;
    let pedido = 0;
    let antes = performance.now();
    let resto = 0;
    let ultimoY = window.scrollY;
    let y = 0;
    const passo = (agora: number) => {
      const dt = Math.min(100, agora - antes);
      antes = agora;
      resto += dt;
      let atual = tags[tag.current];
      while (resto >= atual.ms[quadro.current]) {
        resto -= atual.ms[quadro.current];
        quadro.current += 1;
        if (quadro.current >= atual.ms.length) {
          quadro.current = 0;
          if (tag.current !== "idle") {
            tag.current = "idle";
            sprite.current?.setAttribute("data-condessa", "idle");
          }
          atual = tags[tag.current];
        }
      }
      const n = atual.de + quadro.current;
      if (sprite.current) {
        const x = (n % folha.colunas) * folha.w * escala;
        const yy = Math.floor(n / folha.colunas) * folha.h * escala;
        sprite.current.style.backgroundPosition = `-${x}px -${yy}px`;
      }
      const velocidade = window.scrollY - ultimoY;
      ultimoY = window.scrollY;
      const alvo = Math.max(-110, Math.min(40, -velocidade * 1.6));
      y += (alvo - y) * Math.min(1, dt / 180);
      const flutua = Math.round(Math.sin(agora / 620) * 2) * escala;
      if (corpo.current) corpo.current.style.transform = `translate3d(0, ${Math.round(y) + flutua}px, 0)`;
      pedido = requestAnimationFrame(passo);
    };
    pedido = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(pedido);
  }, [escala, parada, corpo]);

  return (
    <div ref={corpo} className="relative" style={{ width: folha.w * escala }}>
      <div
        ref={sprite}
        aria-hidden
        data-condessa={gesto.tag}
        style={{
          width: folha.w * escala,
          height: folha.h * escala,
          backgroundImage: "url(/descida/condessa.png)",
          backgroundSize: `${folha.colunas * folha.w * escala}px auto`,
          backgroundPosition: "0 0",
          imageRendering: "pixelated",
        }}
      />
      {/* plataforma em pixel */}
      <div aria-hidden className="mx-auto -mt-2" style={{ width: 96 * escala }}>
        <div style={{ height: 4 * escala, background: cor }} />
        <div style={{ height: 4 * escala, margin: `0 ${4 * escala}px`, background: `${cor}88` }} />
        <div
          className="descida-pisca"
          style={{ height: 4 * escala, margin: `0 ${28 * escala}px`, background: "var(--pixel-brilho)" }}
        />
      </div>
    </div>
  );
}
