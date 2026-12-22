"use client";

// Tela de carregamento da descida. Já vem no HTML do servidor, cobrindo a página, e só sai quando
// a fonte pixel, o sprite da Condessa e (no 3D) a cena estão prontos: ninguém vê a montagem.
import { useEffect, useState } from "react";
import { Idioma, PESSOA } from "@/content/descida";
import { Progress } from "@/components/ui/progress";
import { PIXEL } from "./cartao";

export const SAIDA_DO_CARREGAMENTO = 420; // ms do apagar, em degraus

export interface PropsDoCarregamento {
  pronto: boolean;
  progresso: number; // de 0 a 1
  idioma: Idioma;
}

export function TelaDeCarregamento({ pronto, progresso, idioma }: PropsDoCarregamento) {
  const [fora, setFora] = useState(false);
  useEffect(() => {
    if (!pronto) return;
    const espera = window.setTimeout(() => setFora(true), SAIDA_DO_CARREGAMENTO);
    return () => window.clearTimeout(espera);
  }, [pronto]);
  if (fora) return null;

  return (
    <div
      data-carregando
      role="status"
      aria-live="polite"
      className="descida-carregando fixed inset-0 z-[60] flex flex-col items-center justify-center gap-5 bg-[color:var(--pixel-fundo)] px-6 text-center"
      style={{
        ...PIXEL,
        opacity: pronto ? 0 : 1,
        pointerEvents: pronto ? "none" : "auto",
        transition: `opacity ${SAIDA_DO_CARREGAMENTO}ms steps(4)`,
      }}
    >
      {/* sem JavaScript a tela nunca sairia: nesse caso ela nem aparece e fica o HTML dos atos */}
      <noscript>
        <style>{`.descida-carregando{display:none}`}</style>
      </noscript>
      <p className="text-sm uppercase tracking-[0.3em] text-[color:var(--cor-ato)]">{PESSOA.nome}</p>
      <Progress
        variant="pixel"
        value={Math.round(Math.max(0, Math.min(1, progresso)) * 100)}
        aria-label={idioma === "pt-BR" ? "Carregando a descida" : "Loading the descent"}
        className="w-[200px] max-w-full"
      />
      <p className="text-base text-[color:var(--pixel-texto)]">
        {idioma === "pt-BR" ? "preparando a descida" : "preparing the descent"}{" "}
        <span className="descida-pisca" aria-hidden>
          ▼
        </span>
      </p>
    </div>
  );
}
