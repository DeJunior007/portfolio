"use client";

// O balão de fala: uma caixa em pixel com rabicho, lida em voz alta quando a fala muda.
// Não é um Card (não tem título nem ação) nem um Tooltip (não depende de foco).
import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { PIXEL } from "./cartao";

export interface PropsDoBalao {
  quem: string;
  children: ReactNode;
  // false enquanto a troca de ato roda: o balão some e só volta na chegada.
  visivel?: boolean;
  className?: string;
}

export function BalaoDeFala({ quem, children, visivel = true, className }: PropsDoBalao) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 8, scale: 0.9 }}
      animate={visivel ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0 }}
      transition={{ duration: 0.18, delay: visivel ? 0.35 : 0 }}
      aria-live="polite"
      className={cn(
        "relative w-64 border-[3px] border-white bg-[color:var(--pixel-fundo)] px-3 py-2 text-base leading-snug text-white",
        className,
      )}
      style={{ ...PIXEL, boxShadow: "var(--pixel-sombra) var(--pixel-rosa)" }}
    >
      <span className="block text-pink-300">{quem}</span>
      {children}
      {/* rabicho, apontando para quem fala */}
      <span aria-hidden className="absolute -bottom-[11px] right-8 h-2 w-4 bg-white" />
      <span aria-hidden className="absolute -bottom-[19px] right-8 h-2 w-2 bg-white" />
    </motion.p>
  );
}
