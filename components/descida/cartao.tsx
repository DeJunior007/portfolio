"use client";

// O cartão de texto de uma parada. Usado pela versão 3D (um por vez) e pela versão leve (todos).
import { CSSProperties } from "react";
import { ExternalLink, FileText, Github, Linkedin, Mail, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Ato, Idioma, PESSOA, Parada } from "@/content/descida";

export const PIXEL: CSSProperties = { fontFamily: "var(--fonte-pixel), ui-monospace, monospace" };

// O ícone segue o destino: GitHub, arquivo do próprio site (o certificado) ou link de fora.
function IconeDoLink({ href }: { href: string }) {
  const Icone = href.includes("github.com") ? Github : href.startsWith("/") ? FileText : ExternalLink;
  return <Icone className="h-4 w-4" aria-hidden />;
}

export function Cartao({ parada, ato, idioma }: { parada: Parada; ato: Ato; idioma: Idioma }) {
  if (parada.tipo === "capa") {
    return (
      <div className="max-w-xl">
        <p className="text-base uppercase tracking-[0.2em]" style={{ ...PIXEL, color: ato.cor }}>
          {PESSOA.papel[idioma]}
        </p>
        <h1
          className="mt-4 text-[48px] leading-[1.05] text-white md:text-[64px]"
          style={{ ...PIXEL, textShadow: `4px 4px 0 ${ato.cor}88` }}
        >
          {parada.titulo[idioma]}
        </h1>
        <p className="mt-6 max-w-md text-lg text-slate-300">{parada.texto[idioma]}</p>
      </div>
    );
  }
  // O cartão leva a cor do próprio ato (na versão leve todos os atos estão na tela ao mesmo tempo).
  // É a caixa mais pesada da interface: borda e sombra maiores que o padrão da pixel-caixa, postas
  // no próprio elemento para não descerem para os botões de dentro.
  const caixa = {
    "--cor-ato": ato.cor,
    borderWidth: 3,
    boxShadow: `6px 6px 0 0 ${ato.cor}55`,
  } as CSSProperties;
  return (
    <article className="w-full max-w-[460px]">
      <Card className="pixel-caixa rounded-none p-6 text-slate-100" style={caixa}>
        <p className="text-base uppercase tracking-[0.12em]" style={{ ...PIXEL, color: ato.cor }}>
          {idioma === "pt-BR" ? "Ato" : "Act"} {ato.id} · {ato.rotulo[idioma]}
        </p>
        <h2 className="mt-2 text-[32px] leading-tight text-white" style={PIXEL}>
          {parada.titulo[idioma]}
        </h2>
        {parada.periodo ? (
          <p className="mt-1 text-base text-slate-400" style={PIXEL}>
            {parada.periodo[idioma]}
          </p>
        ) : null}
        <p className="mt-3 text-[15px] leading-relaxed text-slate-300">{parada.texto[idioma]}</p>
        {parada.itens ? (
          <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
            {parada.itens.map((item) => (
              <li key={item["pt-BR"]} className="flex gap-2">
                <span aria-hidden className="mt-[7px] h-[6px] w-[6px] shrink-0" style={{ background: ato.cor }} />
                {item[idioma]}
              </li>
            ))}
          </ul>
        ) : null}
        {parada.destaque ? (
          <p
            className="mt-4 border-l-[6px] px-3 py-2 text-sm font-semibold"
            style={{ borderColor: ato.cor, color: ato.cor, background: `${ato.cor}14` }}
          >
            {parada.destaque[idioma]}
          </p>
        ) : null}
        {parada.tags ? (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {parada.tags.map((tag) => (
              <li key={tag} className="flex">
                <Badge variant="outline" className="rounded-none border-white/20 bg-white/5 px-2 font-normal text-slate-300">
                  {tag}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
        {parada.link ? (
          <a
            href={parada.link.href}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-base underline-offset-4 hover:underline"
            style={{ ...PIXEL, color: ato.cor }}
          >
            <IconeDoLink href={parada.link.href} />
            {parada.link.rotulo[idioma]}
          </a>
        ) : null}
        {parada.tipo === "fim" ? (
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              { href: `mailto:${PESSOA.email}`, rotulo: "E-mail", icone: Mail },
              { href: PESSOA.whatsapp, rotulo: "WhatsApp", icone: MessageCircle },
              { href: PESSOA.linkedin, rotulo: "LinkedIn", icone: Linkedin },
              { href: PESSOA.github, rotulo: "GitHub", icone: Github },
            ].map(({ href, rotulo, icone: Icone }) => (
              <Button key={rotulo} asChild variant="pixel" className="gap-2 border-white/30 bg-white/5 px-3 py-2.5">
                <a href={href} target="_blank" rel="noreferrer">
                  <Icone className="h-4 w-4" aria-hidden />
                  {rotulo}
                </a>
              </Button>
            ))}
          </div>
        ) : null}
      </Card>
    </article>
  );
}
