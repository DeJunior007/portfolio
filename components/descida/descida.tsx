"use client";

import dynamic from "next/dynamic";
import { CSSProperties, RefObject, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Github, Linkedin, Mail, MessageCircle } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import {
  ATOS,
  AnimacaoCondessa,
  Ato,
  Idioma,
  PARADAS_DO_ATO,
  PESSOA,
  Parada,
  ROTULO_CURTO,
} from "@/content/descida";
import folha from "./condessa-folha.json";
import { Camadas } from "./camadas";
import { estadoInicial, ORBITAS, ROTULOS } from "./mapa";
import { DURACAO, dispararTroca, instante, MARCO } from "./transicao";

const Cena = dynamic(() => import("./cena"), { ssr: false });

const PIXEL: CSSProperties = { fontFamily: "var(--fonte-pixel), ui-monospace, monospace" };
const TEMPO_GERAL = 3600;
const TEMPO_ITEM = 7500;
const PROFUNDIDADE_TOTAL = 122;

const temWebGL = () => {
  try {
    const tela = document.createElement("canvas");
    return Boolean(tela.getContext("webgl2") || tela.getContext("webgl"));
  } catch {
    return false;
  }
};

function Cartao({ parada, ato, idioma }: { parada: Parada; ato: Ato; idioma: Idioma }) {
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
  return (
    <article
      className="w-full max-w-[460px] border-[3px] bg-[#0c0916] p-6"
      style={{ borderColor: ato.cor, boxShadow: `6px 6px 0 0 ${ato.cor}55` }}
    >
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
            <li key={tag} className="border border-white/20 bg-white/5 px-2 py-0.5 text-xs text-slate-300">
              {tag}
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
          <Github className="h-4 w-4" aria-hidden />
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
            <a
              key={rotulo}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 border-2 border-white/30 bg-white/5 px-3 py-2.5 text-base text-white hover:bg-white/15"
              style={PIXEL}
            >
              <Icone className="h-4 w-4" aria-hidden />
              {rotulo}
            </a>
          ))}
        </div>
      ) : null}
    </article>
  );
}

// A Condessa como camada do navegador: o sprite fica nítido, em pixels inteiros,
// por cima do 3D. Ao descer, ela atrasa um pouco e depois assenta.
function Condessa({
  gesto,
  escala,
  cor,
  parada,
  corpo,
}: {
  gesto: { tag: AnimacaoCondessa; n: number };
  escala: number;
  cor: string;
  parada: boolean;
  corpo: RefObject<HTMLDivElement>;
}) {
  const sprite = useRef<HTMLDivElement>(null);
  const tag = useRef<AnimacaoCondessa>(gesto.tag);
  const quadro = useRef(0);

  useEffect(() => {
    tag.current = gesto.tag;
    quadro.current = 0;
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
          if (tag.current !== "idle") tag.current = "idle";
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
          style={{ height: 4 * escala, margin: `0 ${28 * escala}px`, background: "#ffffffcc" }}
        />
      </div>
    </div>
  );
}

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

  estado.current.selecao = indices.map((n, i) => PARADAS_DO_ATO[i][n].id);
  idiomaAtual.current = idioma;
  atoNoMomento.current = atoAtual;

  useEffect(() => {
    const decidir = () => {
      const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const estreito = window.innerWidth < 900;
      setModo(reduzido || estreito || semVideo.current || !temWebGL() ? "leve" : "3d");
      setTela({ pixel: window.innerWidth > 1700 ? 4 : 3, escala: window.innerHeight >= 1150 ? 2 : 1 });
    };
    decidir();
    window.addEventListener("resize", decidir);
    return () => window.removeEventListener("resize", decidir);
  }, []);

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
      travado.current = false;
      setLivre(true);
      return;
    }
    travado.current = true;
    setLivre(false);
    setChegou(false);
    setGesto((g) => ({ tag: "acenar", n: g.n + 1 }));
    const t = window.setTimeout(() => {
      setChegou(true);
      setGesto((g) => ({ tag: "pulinho", n: g.n + 1 }));
    }, DURACAO * MARCO.chegada);
    const solta = window.setTimeout(() => {
      travado.current = false;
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
    travado.current = true;
    window.setTimeout(() => {
      if (!travado.current || instante(estado.current, performance.now()).ativa) return;
      travado.current = false;
      setLivre(true);
      setChegou(true);
    }, DURACAO + 700);
  }, []);

  // No modo 3D cada gesto de scroll para num ato (uma tela por ato).
  useEffect(() => {
    if (modo !== "3d") return;
    const raiz = document.documentElement;
    const antes = { tipo: raiz.style.scrollSnapType, folga: raiz.style.scrollPaddingTop };
    raiz.style.scrollSnapType = "y mandatory";
    raiz.style.scrollPaddingTop = "0px";

    // Roda, teclado e toque não rolam a página: pedem o ato vizinho, se não estiver travado.
    const passo = (dir: number) => {
      if (travado.current) return;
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
      raiz.style.scrollSnapType = antes.tipo;
      raiz.style.scrollPaddingTop = antes.folga;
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
      className="relative min-h-screen text-slate-100"
      style={{ background: em3d ? "transparent" : `linear-gradient(180deg, #0a0716, ${ato.fundo})` }}
      data-modo={modo ?? "carregando"}
    >
      <style>{`
        @keyframes descida-barra { from { width: 0 } to { width: 100% } }
        @keyframes descida-pisca { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0.15 } }
        .descida-pisca { animation: descida-pisca 1s steps(1) infinite; }
      `}</style>

      {em3d ? (
        <>
          <Camadas estado={estado} pixel={tela.pixel} condessa={condessa} idioma={idiomaAtual} />
          <div className="fixed inset-0 z-[3]" aria-hidden>
            <Cena key={vida3d} estado={estado} rotulos={rotulos} pixel={tela.pixel} aoPerderContexto={aoPerderContexto} />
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
                  background: "#07050dcc",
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
                style={{ ...PIXEL, opacity: 0, background: "#8fb4ff", boxShadow: "3px 3px 0 0 #000" }}
              >
                {o.texto}
              </span>
            ))}
          </div>
        </>
      ) : null}

      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-4 md:px-[4vw]">
        <button type="button" onClick={() => irParaAto(0)} className="text-base text-white" style={PIXEL}>
          {PESSOA.nome}
        </button>
        <div className="flex items-center gap-3 text-base" style={PIXEL}>
          <span className="hidden text-slate-400 md:inline">
            {idioma === "pt-BR" ? "PROF." : "DEPTH"} <span ref={profundidade}>000</span> m
          </span>
          <button
            type="button"
            onClick={() => setLanguage(idioma === "pt-BR" ? "en-US" : "pt-BR")}
            aria-label={idioma === "pt-BR" ? "Switch to English" : "Mudar para português"}
            className="border-2 border-white/40 bg-black/50 px-2.5 py-0.5 text-white hover:bg-white/15"
          >
            {idioma === "pt-BR" ? "EN" : "PT"}
          </button>
          <button
            type="button"
            onClick={() => irParaAto(ATOS.length - 1)}
            className="border-2 border-black px-2.5 py-0.5 text-black"
            style={{ background: ato.cor, boxShadow: "3px 3px 0 0 #000" }}
          >
            {idioma === "pt-BR" ? "Pular para o contato" : "Skip to contact"}
          </button>
        </div>
      </header>

      <nav
        aria-label={idioma === "pt-BR" ? "Atos" : "Acts"}
        className="fixed left-[1.4vw] top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2.5 md:flex"
      >
        {ATOS.map((a) => {
          const ativo = a.id === ato.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => irParaAto(a.id)}
              aria-label={`${idioma === "pt-BR" ? "Ir para o ato" : "Go to act"} ${a.id}: ${a.rotulo[idioma]}`}
              aria-current={ativo ? "step" : undefined}
              className="group flex items-center gap-2"
            >
              <span
                className="block h-3 w-3 border-2"
                style={{ borderColor: a.cor, background: ativo ? a.cor : "transparent" }}
              />
              <span
                className="bg-[#0c0916] px-1 text-base opacity-0 group-hover:opacity-100"
                style={{ ...PIXEL, color: a.cor }}
              >
                {a.rotulo[idioma]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* A Condessa e a fala dela */}
      <aside className="pointer-events-none fixed bottom-[2vh] right-[2.5vw] z-20 hidden flex-col items-end md:flex">
        <motion.p
          key={`${ato.id}-${idioma}-${chegou}`}
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={chegou ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0 }}
          transition={{ duration: 0.18, delay: chegou ? 0.35 : 0 }}
          aria-live="polite"
          className="relative mb-3 mr-10 w-64 border-[3px] border-white bg-[#0c0916] px-3 py-2 text-base leading-snug text-white"
          style={{ ...PIXEL, boxShadow: "4px 4px 0 0 #ff7ac8" }}
        >
          <span className="block text-pink-300">Condessa</span>
          {ato.fala[idioma]}
          <span aria-hidden className="absolute -bottom-[11px] right-8 h-2 w-4 bg-white" />
          <span aria-hidden className="absolute -bottom-[19px] right-8 h-2 w-2 bg-white" />
        </motion.p>
        <Condessa gesto={gesto} escala={tela.escala} cor={ato.cor} parada={!em3d} corpo={condessa} />
      </aside>

      {em3d && livre && chegou && atoAtual < ATOS.length - 1 ? (
        <p
          className="pointer-events-none fixed bottom-[3vh] left-1/2 z-20 -translate-x-1/2 border-2 bg-[#0c0916] px-3 py-1 text-base"
          style={{ ...PIXEL, color: ato.cor, borderColor: ato.cor }}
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
                  : "flex min-h-screen flex-col justify-center gap-6 px-5 py-20 md:pl-[8vw] md:pr-[30vw]"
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
                    <div className="mb-3 flex max-w-[460px] flex-wrap gap-1.5" role="tablist">
                      {paradas.map((p, n) => {
                        const ativa = n === indices[i];
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="tab"
                            aria-selected={ativa}
                            onClick={() => escolher(i, n)}
                            className="relative overflow-hidden border-2 px-2 py-0.5 text-base"
                            style={{
                              ...PIXEL,
                              borderColor: a.cor,
                              background: ativa ? a.cor : "#0c0916",
                              color: ativa ? "#000" : a.cor,
                            }}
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
                          </button>
                        );
                      })}
                    </div>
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
                paradas.map((p) => <Cartao key={p.id} parada={p} ato={a} idioma={idioma} />)
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
