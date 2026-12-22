"use client";

// Trava de abertura da descida: a tela de carregamento só sai quando a página está pronta para ser vista.
// Cada etapa fecha uma vez e não reabre; a porta abre com todas fechadas ou quando o teto estoura
// (ninguém fica preso) e, depois de aberta, não fecha mais.
import { RefObject, useCallback, useEffect, useState } from "react";

export const MINIMO_DA_ABERTURA = 700; // ms: abaixo disso a tela só piscaria
export const TETO_DA_ABERTURA = 8000; // ms: passou disso, abre de qualquer jeito
export const SPRITE_DA_CONDESSA = "/descida/condessa.png";

export type ModoDaDescida = "3d" | "leve" | null;

export interface Abertura {
  pronto: boolean;
  progresso: number; // de 0 a 1
  aoFicarPronta: () => void; // a cena 3D avisa que já desenhou
}

type Etapa = "fontes" | "sprite" | "cena" | "minimo" | "estourou";

const NADA_CARREGADO: Record<Etapa, boolean> = { fontes: false, sprite: false, cena: false, minimo: false, estourou: false };

export function useAbertura({ modo, raiz }: { modo: ModoDaDescida; raiz: RefObject<HTMLElement> }): Abertura {
  const [carga, setCarga] = useState(NADA_CARREGADO);
  const marcar = useCallback((etapa: Etapa) => {
    setCarga((atual) => (atual[etapa] ? atual : { ...atual, [etapa]: true }));
  }, []);
  const aoFicarPronta = useCallback(() => marcar("cena"), [marcar]);

  useEffect(() => {
    const fechar = (etapa: Etapa) => () => marcar(etapa);
    const familia = raiz.current ? getComputedStyle(raiz.current).getPropertyValue("--fonte-pixel").trim() : "";
    const fontes = !document.fonts
      ? Promise.resolve()
      : familia
        ? document.fonts.load(`16px ${familia}`).then(() => document.fonts.ready)
        : document.fonts.ready;
    fontes.then(fechar("fontes"), fechar("fontes")); // fonte que falhou não segura a abertura
    const sprite = new Image();
    sprite.onload = sprite.onerror = fechar("sprite");
    sprite.src = SPRITE_DA_CONDESSA;
    const minimo = window.setTimeout(fechar("minimo"), MINIMO_DA_ABERTURA);
    const limite = window.setTimeout(fechar("estourou"), TETO_DA_ABERTURA);
    // a promessa das fontes não tem como ser cancelada; depois de desmontar o React 18 ignora o que ela marcar
    return () => {
      sprite.onload = sprite.onerror = null;
      window.clearTimeout(minimo);
      window.clearTimeout(limite);
    };
  }, [marcar, raiz]);

  // "modo decidido" também é etapa que não reabre: guardada no estado, acertada durante a renderização
  const [decidido, setDecidido] = useState(modo !== null);
  const modoDecidido = decidido || modo !== null;
  if (modoDecidido && !decidido) setDecidido(true);

  // a cena só é esperada fora da versão leve
  const etapas = [modoDecidido, carga.fontes, carga.sprite, carga.minimo].concat(modo === "leve" ? [] : [carga.cena]);
  const completo = carga.estourou || etapas.every(Boolean);

  // a trava: uma vez aberta, trocar de modo (leve para 3D passa a esperar a cena) não fecha de novo
  const [aberta, setAberta] = useState(false);
  const pronto = aberta || completo;
  if (pronto && !aberta) setAberta(true);

  const progresso = pronto ? 1 : etapas.filter(Boolean).length / etapas.length;
  return { pronto, progresso, aoFicarPronta };
}
