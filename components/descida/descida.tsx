"use client";

import dynamic from "next/dynamic";
import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Monitor } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ATOS,
  AnimacaoCondessa,
  Idioma,
  PARADAS_DO_ATO,
  PESSOA,
  ROTULO_CURTO,
} from "@/content/descida";
import { useAbertura } from "./abertura";
import { BalaoDeFala } from "./balao";
import { Camadas } from "./camadas";
import { TelaDeCarregamento } from "./carregando";
import { Cartao, PIXEL } from "./cartao";
import { Condessa } from "./condessa";
import { GuardaDaCena } from "./guarda-da-cena";
import { SecaoLeve } from "./leve";
import { CamadaDeTelas } from "./telas-camada";
import { estadoInicial, ORBITAS, ROTULOS } from "./mapa";
import { DURACAO, dispararTroca, instante, MARCO } from "./transicao";

const Cena = dynamic(() => import("./cena"), { ssr: false });

const TEMPO_GERAL = 3600;
const TEMPO_ITEM = 7500;
const PROFUNDIDADE_TOTAL = 122;

// A pele em pixel de uma aba de item: borda e texto na cor do ato; a escolhida inverte.
const CLASSE_DA_ABA =
  "relative overflow-hidden rounded-none border-[length:var(--pixel-borda)] border-[color:var(--cor-ato)] bg-[color:var(--pixel-fundo)] px-2 py-0.5 text-base font-normal text-[color:var(--cor-ato)] transition-none data-[state=active]:bg-[color:var(--cor-ato)] data-[state=active]:text-[color:var(--pixel-tinta)] data-[state=active]:shadow-none";

const temWebGL = () => {
  try {
    const tela = document.createElement("canvas");
    return Boolean(tela.getContext("webgl2") || tela.getContext("webgl"));
  } catch {
    return false;
  }
};

export function Descida() {
  const { language, setLanguage } = useLanguage();
  const idioma = language as Idioma;
  const estado = useRef(estadoInicial());
  const rotulos = useRef<Record<string, HTMLElement | null>>({});
  const profundidade = useRef<HTMLSpanElement>(null);
  const [atoAtual, setAtoAtual] = useState(0);
  const [indices, setIndices] = useState<number[]>(() => ATOS.map(() => 0));
  const [pausado, setPausado] = useState(false);
  // chegou = a troca de ato terminou; só então o cartão e a fala aparecem.
  const [chegou, setChegou] = useState(true);
  const [gesto, setGesto] = useState<{ tag: AnimacaoCondessa; n: number }>({ tag: "acenar", n: 0 });
  const condessa = useRef<HTMLDivElement>(null);
  const idiomaAtual = useRef<Idioma>("pt-BR");
  const primeiraVez = useRef(true);
  // Enquanto a troca roda, o scroll fica travado: um gesto, um ato, e só o próximo
  // quando o ato novo já apareceu inteiro. "livre" também liga o aviso de que pode rolar.
  const [livre, setLivre] = useState(true);
  const travado = useRef(false);
  // data-travado na raiz mostra a trava para os testes. O ref não redesenha a tela,
  // então o atributo é escrito direto no DOM toda vez que a trava muda.
  const raiz = useRef<HTMLElement>(null);
  const marcarTrava = useCallback((valor: boolean) => {
    travado.current = valor;
    raiz.current?.setAttribute("data-travado", String(valor));
  }, []);
  const atoNoMomento = useRef(0);
  // null = servidor e primeira pintura: todo o conteúdo em HTML, sem 3D.
  const [modo, setModo] = useState<"3d" | "leve" | null>(null);
  // Cada vez que o navegador derruba o contexto de vídeo, a cena 3D é montada de novo.
  const [vida3d, setVida3d] = useState(0);
  const perdas = useRef<number[]>([]);
  const semVideo = useRef(false);
  const remontarAoVoltar = useRef(false);
  const aoPerderContexto = useCallback(() => {
    const agora = performance.now();
    perdas.current = perdas.current.filter((t) => agora - t < 20000).concat(agora);
    if (perdas.current.length > 3) {
      // perdeu várias vezes seguidas: a máquina não está segurando o 3D, fica a versão leve
      semVideo.current = true;
      setModo("leve");
      return;
    }
    if (document.hidden) remontarAoVoltar.current = true;
    else window.setTimeout(() => setVida3d((v) => v + 1), 300);
  }, []);
  useEffect(() => {
    const aoVoltar = () => {
      if (document.hidden || !remontarAoVoltar.current) return;
      remontarAoVoltar.current = false;
      setVida3d((v) => v + 1);
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, []);
  const [tela, setTela] = useState({ pixel: 3, escala: 1 });
  // estreito = a versão leve entrou por causa da largura (celular): mostra o aviso do computador.
  const [estreito, setEstreito] = useState(false);
  // A tela de carregamento espera a fonte pixel, o sprite da Condessa, um tempo mínimo (para não piscar)
  // e, no 3D, a cena desenhada; passou do teto, abre de qualquer jeito. A espera mora no useAbertura.
  const { pronto, progresso, aoFicarPronta } = useAbertura({ modo, raiz });
  const prontoAgora = useRef(false);
  prontoAgora.current = pronto;
  // A Condessa acena quando a tela abre, não escondida atrás do carregamento.
  useEffect(() => {
    if (pronto) setGesto((g) => ({ tag: "acenar", n: g.n + 1 }));
  }, [pronto]);

  estado.current.selecao = indices.map((n, i) => PARADAS_DO_ATO[i][n].id);
  idiomaAtual.current = idioma;
  atoNoMomento.current = atoAtual;

  useEffect(() => {
    const decidir = () => {
      const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const estreito = window.innerWidth < 900;
      setModo(reduzido || estreito || semVideo.current || !temWebGL() ? "leve" : "3d");
      setEstreito(estreito);
      setTela({ pixel: window.innerWidth > 1700 ? 4 : 3, escala: window.innerHeight >= 1150 ? 2 : 1 });
    };
    decidir();
    window.addEventListener("resize", decidir);
    return () => window.removeEventListener("resize", decidir);
  }, []);

  // A altura dos atos muda ao cair do 3D para a leve: quem estava num ato continua nele.
  // Vem antes do efeito que mede os atos, que já leria a posição errada.
  const modoAntes = useRef(modo);
  useEffect(() => {
    const caiu = modoAntes.current === "3d" && modo === "leve";
    modoAntes.current = modo;
    if (!caiu || atoNoMomento.current === 0) return;
    document.querySelector(`[data-ato="${atoNoMomento.current}"]`)?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [modo]);

  useEffect(() => {
    let limites: Array<{ topo: number; altura: number }> = [];
    let pedido = 0;
    const ler = () => {
      const centro = window.scrollY + window.innerHeight / 2;
      let p = 0;
      for (let i = 0; i < limites.length; i++) {
        const { topo, altura } = limites[i];
        if (centro >= topo) p = i + (centro - topo) / altura - 0.5;
      }
      p = Math.min(limites.length - 1, Math.max(0, p));
      setAtoAtual(Math.round(p));
      if (profundidade.current) {
        const metros = Math.round((p / (ATOS.length - 1)) * PROFUNDIDADE_TOTAL);
        profundidade.current.textContent = String(metros).padStart(3, "0");
      }
    };
    const medir = () => {
      const blocos = Array.from(document.querySelectorAll<HTMLElement>("[data-ato]"));
      limites = blocos.map((b) => ({ topo: b.offsetTop, altura: b.offsetHeight }));
      ler();
    };
    const aoRolar = () => {
      cancelAnimationFrame(pedido);
      pedido = requestAnimationFrame(ler);
    };
    medir();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", medir);
    const observador = new ResizeObserver(medir);
    observador.observe(document.body);
    return () => {
      cancelAnimationFrame(pedido);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", medir);
      observador.disconnect();
    };
  }, [modo]);

  // Ao mudar de ato: todo ato volta para a visão geral e a Condessa conduz a troca.
  // Ela faz o gesto, a magia leva uns 2,8 s, e na chegada vem o pulinho e o cartão.
  useEffect(() => {
    setIndices(ATOS.map(() => 0));
    setPausado(false);
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    const agora = performance.now();
    if (modo !== "3d") {
      estado.current.trans = { de: atoAtual, para: atoAtual, inicio: agora, dur: 1 };
      setChegou(true);
      return;
    }
    if (!dispararTroca(estado.current, atoAtual, agora)) {
      marcarTrava(false);
      setLivre(true);
      return;
    }
    marcarTrava(true);
    setLivre(false);
    setChegou(false);
    setGesto((g) => ({ tag: "acenar", n: g.n + 1 }));
    const t = window.setTimeout(() => {
      setChegou(true);
      setGesto((g) => ({ tag: "pulinho", n: g.n + 1 }));
    }, DURACAO * MARCO.chegada);
    const solta = window.setTimeout(() => {
      marcarTrava(false);
      setLivre(true);
    }, DURACAO + 250);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(solta);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atoAtual]);

  // A trava nunca pode ficar presa: se a troca não começar, ou os temporizadores dela se perderem,
  // ela se solta sozinha depois do tempo de uma troca.
  const travar = useCallback(() => {
    marcarTrava(true);
    window.setTimeout(() => {
      if (!travado.current || instante(estado.current, performance.now()).ativa) return;
      marcarTrava(false);
      setLivre(true);
      setChegou(true);
    }, DURACAO + 700);
  }, [marcarTrava]);

  // No modo 3D cada gesto de scroll para num ato (uma tela por ato).
  useEffect(() => {
    if (modo !== "3d") return;
    const pagina = document.documentElement;
    const antes = { tipo: pagina.style.scrollSnapType, folga: pagina.style.scrollPaddingTop };
    pagina.style.scrollSnapType = "y mandatory";
    pagina.style.scrollPaddingTop = "0px";

    // Roda, teclado e toque não rolam a página: pedem o ato vizinho, se não estiver travado.
    const passo = (dir: number) => {
      if (travado.current || !prontoAgora.current) return;
      const alvo = Math.min(ATOS.length - 1, Math.max(0, atoNoMomento.current + dir));
      if (alvo === atoNoMomento.current) return;
      travar();
      const secao = document.querySelector<HTMLElement>(`[data-ato="${alvo}"]`);
      if (secao) window.scrollTo({ top: secao.offsetTop, behavior: "instant" as ScrollBehavior });
    };
    const aoGirar = (e: WheelEvent) => {
      e.preventDefault();
      if (Math.abs(e.deltaY) >= 4) passo(e.deltaY > 0 ? 1 : -1);
    };
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName)) return;
      const desce = ["ArrowDown", "PageDown", " "].includes(e.key) && !e.shiftKey;
      const sobe = ["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
      if (!desce && !sobe) return;
      e.preventDefault();
      passo(desce ? 1 : -1);
    };
    let toqueY: number | null = null;
    const aoTocar = (e: TouchEvent) => {
      toqueY = e.touches[0].clientY;
    };
    const aoArrastar = (e: TouchEvent) => {
      e.preventDefault();
      if (toqueY === null) return;
      const dy = toqueY - e.touches[0].clientY;
      if (Math.abs(dy) > 40) {
        passo(dy > 0 ? 1 : -1);
        toqueY = null;
      }
    };
    window.addEventListener("wheel", aoGirar, { passive: false });
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("touchstart", aoTocar, { passive: true });
    window.addEventListener("touchmove", aoArrastar, { passive: false });
    return () => {
      pagina.style.scrollSnapType = antes.tipo;
      pagina.style.scrollPaddingTop = antes.folga;
      window.removeEventListener("wheel", aoGirar);
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("touchstart", aoTocar);
      window.removeEventListener("touchmove", aoArrastar);
    };
  }, [modo, travar]);

  // Dentro do ato, os itens passam sozinhos até alguém clicar ou parar o mouse no cartão.
  const indiceAtual = indices[atoAtual];
  const totalDoAto = PARADAS_DO_ATO[atoAtual].length;
  useEffect(() => {
    if (modo !== "3d" || pausado || !chegou || totalDoAto < 2) return;
    const espera = indiceAtual === 0 ? TEMPO_GERAL : TEMPO_ITEM;
    const t = window.setTimeout(() => {
      setIndices((atual) => atual.map((n, i) => (i === atoAtual ? (n + 1) % totalDoAto : n)));
    }, espera);
    return () => window.clearTimeout(t);
  }, [modo, pausado, chegou, atoAtual, indiceAtual, totalDoAto]);

  const ato = ATOS[atoAtual];
  const em3d = modo === "3d";
  const irParaAto = (i: number) => {
    const secao = document.querySelector<HTMLElement>(`[data-ato="${i}"]`);
    if (!secao) return;
    if (!em3d) {
      secao.scrollIntoView({ behavior: "auto", block: "start" });
      return;
    }
    if (travado.current || i === atoAtual) return;
    travar();
    window.scrollTo({ top: secao.offsetTop, behavior: "instant" as ScrollBehavior });
  };
  const escolher = (i: number, n: number) => {
    setIndices((atual) => atual.map((v, k) => (k === i ? n : v)));
    setPausado(true);
  };

  return (
    <main
      ref={raiz}
      className="descida relative min-h-screen text-slate-100"
      style={
        {
          "--cor-ato": ato.cor,
          "--fundo-ato": ato.fundo,
          background: em3d ? "transparent" : `linear-gradient(180deg, ${ATOS[0].fundo}, var(--fundo-ato))`,
        } as CSSProperties
      }
      data-modo={modo ?? "carregando"}
      data-ato-atual={atoAtual}
      data-travado="false"
      data-pronto={pronto}
    >
      <style>{`
        @keyframes descida-barra { from { width: 0 } to { width: 100% } }
        @keyframes descida-pisca { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0.15 } }
        .descida-pisca { animation: descida-pisca 1s steps(1) infinite; }
      `}</style>

      <TelaDeCarregamento pronto={pronto} progresso={progresso} idioma={idioma} />

      {em3d ? (
        <>
          <Camadas estado={estado} pixel={tela.pixel} condessa={condessa} idioma={idiomaAtual} />
          <div className="fixed inset-0 z-[3]" aria-hidden>
            {/* cena que nem consegue nascer conta como mais uma perda: tenta de novo ou cai para a leve */}
            <GuardaDaCena key={vida3d} aoFalhar={aoPerderContexto}>
              <Cena estado={estado} rotulos={rotulos} pixel={tela.pixel} aoPerderContexto={aoPerderContexto} aoFicarPronta={aoFicarPronta} />
            </GuardaDaCena>
          </div>
          {/* varredura na grade dos pixels do 3D */}
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 z-[5]"
            style={{
              background: `repeating-linear-gradient(to bottom, rgba(0,0,0,0.2) 0, rgba(0,0,0,0.2) 1px, transparent 1px, transparent ${tela.pixel}px), radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)`,
            }}
          />
          {/* rótulos dos objetos, posicionados pela cena */}
          <div aria-hidden className="pointer-events-none fixed inset-0 z-[6] overflow-hidden">
            {ROTULOS.map((r) => (
              <span
                key={r.id}
                ref={(el) => {
                  rotulos.current[r.id] = el;
                }}
                className="absolute left-0 top-0 whitespace-nowrap px-1.5 text-base"
                style={{
                  ...PIXEL,
                  color: r.cor,
                  opacity: 0,
                  background: "var(--pixel-fundo-rotulo)",
                  boxShadow: `0 0 0 2px ${r.cor}`,
                  transition: "opacity 0.25s steps(4)",
                }}
              >
                {r.texto}
              </span>
            ))}
            {/* a foto nunca passa pelo 3D pixelado: é imagem do navegador, nítida */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/deilton.jpg"
              alt=""
              ref={(el) => {
                rotulos.current.foto = el;
              }}
              className="absolute left-0 top-0 rounded-full object-cover"
              style={{ opacity: 0, width: 0, height: 0, willChange: "transform" }}
            />
            {ORBITAS.map((o) => (
              <span
                key={o.id}
                ref={(el) => {
                  rotulos.current[o.id] = el;
                }}
                className="absolute left-0 top-0 whitespace-nowrap px-1.5 text-base text-black"
                style={{ ...PIXEL, opacity: 0, background: ATOS[1].cor, boxShadow: "3px 3px 0 0 var(--pixel-tinta)" }}
              >
                {o.texto}
              </span>
            ))}
          </div>
          {/* a tela de verdade do projeto escolhido, posicionada pela cena */}
          <CamadaDeTelas estado={estado} idioma={idioma} />
        </>
      ) : null}

      <header
        className={cn(
          "fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-5 py-4 md:px-[4vw]",
          // na versão leve o texto rola por baixo: sem fundo, um fica em cima do outro
          modo === "leve" && "border-b-[3px] border-[color:var(--cor-ato)] bg-[color:var(--pixel-tinta)] py-3",
        )}
      >
        <Button
          type="button"
          variant="pixel"
          onClick={() => irParaAto(0)}
          className="border-0 bg-transparent p-0 hover:bg-transparent"
        >
          {PESSOA.nome}
        </Button>
        <div className="flex items-center gap-3 text-base" style={PIXEL}>
          <span className="hidden text-slate-400 md:inline">
            {idioma === "pt-BR" ? "PROF." : "DEPTH"} <span ref={profundidade}>000</span> m
          </span>
          <Button
            type="button"
            variant="pixel"
            onClick={() => setLanguage(idioma === "pt-BR" ? "en-US" : "pt-BR")}
            aria-label={idioma === "pt-BR" ? "Switch to English" : "Mudar para português"}
            className="border-white/40 bg-black/50"
          >
            {idioma === "pt-BR" ? "EN" : "PT"}
          </Button>
          {/* o atalho é a única ação cheia: fundo na cor do ato, tinta preta e sombra dura */}
          <Button
            type="button"
            variant="pixel"
            onClick={() => irParaAto(ATOS.length - 1)}
            className="whitespace-normal border-[color:var(--pixel-tinta)] bg-[color:var(--cor-ato)] text-[color:var(--pixel-tinta)] shadow-[3px_3px_0_0_var(--pixel-tinta)] hover:bg-[color:var(--cor-ato)]"
          >
            {idioma === "pt-BR" ? "Pular para o contato" : "Skip to contact"}
          </Button>
        </div>
      </header>

      <nav
        aria-label={idioma === "pt-BR" ? "Atos" : "Acts"}
        className="fixed left-[1.4vw] top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2.5 md:flex"
      >
        {ATOS.map((a) => {
          const ativo = a.id === ato.id;
          return (
            <Button
              key={a.id}
              type="button"
              variant="pixel"
              onClick={() => irParaAto(a.id)}
              aria-label={`${idioma === "pt-BR" ? "Ir para o ato" : "Go to act"} ${a.id}: ${a.rotulo[idioma]}`}
              aria-current={ativo ? "step" : undefined}
              className="group justify-start gap-2 border-0 bg-transparent p-0 hover:bg-transparent"
            >
              <span
                className="block h-3 w-3 border-2"
                style={{ borderColor: a.cor, background: ativo ? a.cor : "transparent" }}
              />
              <span
                className="bg-[color:var(--pixel-fundo)] px-1 opacity-0 group-hover:opacity-100"
                style={{ color: a.cor }}
              >
                {a.rotulo[idioma]}
              </span>
            </Button>
          );
        })}
      </nav>

      {/* A Condessa e a fala dela: fixa no canto só no 3D. Na versão leve ela entra no fluxo de cada ato (leve.tsx). */}
      {em3d ? (
        <aside className="pointer-events-none fixed bottom-[2vh] right-[2.5vw] z-20 hidden flex-col items-end md:flex">
          <BalaoDeFala key={`${ato.id}-${idioma}-${chegou}`} quem="Condessa" visivel={chegou} className="mb-3 mr-10">
            {ato.fala[idioma]}
          </BalaoDeFala>
          <Condessa gesto={gesto} escala={tela.escala} cor={ato.cor} parada={false} corpo={condessa} />
        </aside>
      ) : null}

      {em3d && livre && chegou && atoAtual < ATOS.length - 1 ? (
        <p
          className="pointer-events-none fixed bottom-[3vh] left-1/2 z-20 -translate-x-1/2 border-[length:var(--pixel-borda)] border-[color:var(--cor-ato)] bg-[color:var(--pixel-fundo)] px-3 py-1 text-base text-[color:var(--cor-ato)]"
          style={PIXEL}
        >
          <span className="descida-pisca" aria-hidden>
            ▼
          </span>{" "}
          {idioma === "pt-BR" ? "role para descer" : "scroll to descend"}
        </p>
      ) : null}

      <div className="relative z-10">
        {PARADAS_DO_ATO.map((paradas, i) => {
          const a = ATOS[i];
          const escolhida = paradas[indices[i]];
          return (
            <section
              key={a.id}
              id={`ato-${a.id}`}
              data-ato={a.id}
              style={em3d ? { scrollSnapAlign: "start", scrollSnapStop: "always" } : undefined}
              className={
                em3d
                  ? "flex h-screen items-start px-5 pt-[30vh] md:pl-[8vw] md:pr-[50vw]"
                  : "flex min-h-screen flex-col justify-center gap-6 px-5 pb-20 pt-28 md:pl-[8vw] md:pr-[30vw]"
              }
            >
              {em3d ? (
                <motion.div
                  className="w-full"
                  initial={false}
                  animate={
                    i === atoAtual && chegou
                      ? { opacity: 1, scale: 1, y: 0 }
                      : { opacity: 0, scale: 0.92, y: 18 }
                  }
                  transition={{ duration: 0.22, ease: [0.2, 1.6, 0.4, 1] }}
                  style={{ pointerEvents: i === atoAtual && chegou ? "auto" : "none" }}
                  onMouseEnter={() => i === atoAtual && setPausado(true)}
                  onMouseLeave={() => setPausado(false)}
                >
                  {paradas.length > 1 ? (
                    // Abas do Radix em modo controlado: seta para a esquerda e para a direita troca de
                    // item (cima, baixo e espaço continuam com a troca de ato). Cada lista leva a cor
                    // do próprio ato, porque todas as seções ficam montadas ao mesmo tempo.
                    <Tabs
                      value={escolhida.id}
                      onValueChange={(id) => escolher(i, paradas.findIndex((p) => p.id === id))}
                      style={{ "--cor-ato": a.cor } as CSSProperties}
                    >
                      <TabsList className="mb-3 flex h-auto max-w-[460px] flex-wrap items-stretch justify-start gap-1.5 rounded-none bg-transparent p-0">
                        {paradas.map((p, n) => {
                          const ativa = n === indices[i];
                          return (
                            <TabsTrigger
                              key={p.id}
                              value={p.id}
                              // o cartão não é um TabsContent (ele anima a saída), então não há painel para apontar
                              aria-controls={undefined}
                              onClick={() => escolher(i, n)}
                              className={CLASSE_DA_ABA}
                              style={PIXEL}
                            >
                              {(ROTULO_CURTO[p.id] ?? p.titulo)[idioma]}
                              {ativa && i === atoAtual && !pausado ? (
                                <span
                                  key={`${p.id}-${n}`}
                                  aria-hidden
                                  className="absolute bottom-0 left-0 h-[3px] bg-black/60"
                                  style={{
                                    animation: `descida-barra ${n === 0 ? TEMPO_GERAL : TEMPO_ITEM}ms linear forwards`,
                                  }}
                                />
                              ) : null}
                            </TabsTrigger>
                          );
                        })}
                      </TabsList>
                    </Tabs>
                  ) : null}
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={escolhida.id}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.16 }}
                    >
                      <Cartao parada={escolhida} ato={a} idioma={idioma} />
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              ) : (
                <SecaoLeve ato={a} paradas={paradas} idioma={idioma} vivo={modo === "leve"} />
              )}
              {a.id === 0 && modo === "leve" && estreito ? (
                <p data-aviso-celular className="relative z-10 flex items-center gap-2 text-sm text-[color:var(--pixel-texto-fraco)]" style={PIXEL}>
                  <Monitor className="h-4 w-4 shrink-0" aria-hidden />
                  {idioma === "pt-BR"
                    ? "Versão resumida para tela pequena. No computador a descida é animada em 3D."
                    : "Simplified version for small screens. On a computer, the descent is animated in 3D."}
                </p>
              ) : null}
            </section>
          );
        })}
      </div>
    </main>
  );
}
