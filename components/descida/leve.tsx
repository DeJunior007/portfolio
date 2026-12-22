"use client";

// Versão leve (celular, "reduzir movimento", sem WebGL): o conteúdo de um ato, sem 3D.
// Também é o que o servidor entrega antes de a página decidir o modo (vivo = false):
// nesse caso sai o texto, a Condessa com a fala e a foto, e nada que dependa do navegador
// (o fundo pintado só entra com vivo = true).
import { useEffect, useLayoutEffect, useRef } from "react";
import { Ato, Idioma, PESSOA, Parada } from "@/content/descida";
import { ARTE_DO_CENARIO } from "./arte";
import { BalaoDeFala } from "./balao";
import { Cartao } from "./cartao";
import { Camadas, pintarCenarios } from "./cenario";
import { Condessa, PropsDaCondessa } from "./condessa";
import { TELAS, Tela } from "./telas";

export interface PropsDaSecaoLeve {
  ato: Ato;
  paradas: Parada[];
  idioma: Idioma;
  vivo: boolean; // false no servidor e na primeira pintura: nada que dependa do navegador
}

// Medidas dos prints (tabela de arte do design): reservam o espaço antes de a imagem chegar.
const MEDIDA_DO_PRINT: Record<Tela["moldura"], { w: number; h: number }> = {
  monitor: { w: 1280, h: 720 },
  celular: { w: 390, h: 844 },
};

const BORDA = "#07050d"; // todo ato começa e termina nesta cor: a troca de cenário não aparece
const ESPERA_DO_AJUSTE = 150; // ms sem redimensionar antes de pintar de novo

// A Condessa da versão leve fica parada no primeiro quadro da folha, que é o de "idle".
const POSE: PropsDaCondessa["gesto"] = { tag: "idle", n: 0 };
// O desenho tem grão de 1 px: 1 é a menor escala inteira (158 × 260 px) e cabe ao lado do balão em 320 px.
const ESCALA = 1;

// pintarCenarios pinta os 7 atos de uma vez: as seções pedem o mesmo tamanho e dividem o resultado.
// A falha também fica guardada (sem canvas 2D não adianta tentar sete vezes).
let guardado: { w: number; h: number; cenarios: Record<number, Camadas> | null } | null = null;

function cenariosDe(w: number, h: number): Record<number, Camadas> | null {
  if (guardado && guardado.w === w && guardado.h === h) return guardado.cenarios;
  let cenarios: Record<number, Camadas> | null = null;
  try {
    cenarios = pintarCenarios(w, h);
  } catch {
    cenarios = null; // navegador sem canvas 2D: a seção fica só com o escurecido
  }
  guardado = { w, h, cenarios };
  return cenarios;
}

// O fundo do ato, parado: cobre a seção inteira e o cenário fica preso na altura da janela
// enquanto a lista rola por cima. Só existe com vivo = true (nunca roda no servidor).
function Fundo({ ato }: { ato: Ato }) {
  const moldura = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const arte = ARTE_DO_CENARIO[ato.id];

  // A seção (da página) tem a folga; a moldura cresce até a borda dela, seja qual for a folga.
  useLayoutEffect(() => {
    const el = moldura.current;
    const raiz = el?.parentElement;
    const secao = raiz?.closest("section") ?? raiz;
    if (!el || !raiz || !secao) return;
    const medir = () => {
      const fora = secao.getBoundingClientRect();
      const dentro = raiz.getBoundingClientRect();
      el.style.top = `${fora.top - dentro.top}px`;
      el.style.left = `${fora.left - dentro.left}px`;
      el.style.right = `${dentro.right - fora.right}px`;
      el.style.bottom = `${dentro.bottom - fora.bottom}px`;
    };
    medir();
    window.addEventListener("resize", medir);
    const olheiro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    olheiro?.observe(secao);
    olheiro?.observe(raiz);
    return () => {
      window.removeEventListener("resize", medir);
      olheiro?.disconnect();
    };
  }, []);

  // Ato sem arte pintada: a camada "fundo" do cenário em código, uma vez (e ao redimensionar).
  useEffect(() => {
    if (arte) return;
    const area = moldura.current;
    const janela = caixa.current;
    const alvo = tela.current;
    if (!area || !janela || !alvo) return;

    let visivel = typeof IntersectionObserver === "undefined";
    let pintado = "";
    let espera = 0;
    let usado: typeof guardado = null; // de onde saiu a última pintura
    let quadro = 0;

    const pintar = () => {
      if (!visivel) return;
      const pixel = window.innerWidth > 1700 ? 4 : 3; // a mesma grade da versão 3D
      const w = Math.ceil((janela.clientWidth || window.innerWidth) / pixel);
      const h = Math.ceil((janela.clientHeight || window.innerHeight) / pixel);
      const chave = `${w}x${h}`;
      if (w < 1 || h < 1 || chave === pintado) return;
      const origem = cenariosDe(w, h)?.[ato.id]?.fundo;
      if (!origem) return;
      alvo.width = w;
      alvo.height = h;
      alvo.style.width = `${w * pixel}px`;
      alvo.style.height = `${h * pixel}px`;
      const c = alvo.getContext("2d");
      if (!c) return;
      c.imageSmoothingEnabled = false;
      c.drawImage(origem, 0, 0);
      pintado = chave;
      usado = guardado;
    };

    // O processo gráfico caiu e o canvas voltou vazio: esquece a pintura e refaz, uma vez por quadro.
    // Só joga fora o cenário que esta seção usou: se outra já refez o dela, as demais aproveitam.
    const aoRestaurar = () => {
      if (quadro) return;
      quadro = window.requestAnimationFrame(() => {
        quadro = 0;
        pintado = "";
        if (guardado === usado) guardado = null;
        pintar();
      });
    };

    const aoRedimensionar = () => {
      window.clearTimeout(espera);
      espera = window.setTimeout(pintar, ESPERA_DO_AJUSTE);
    };

    // só pinta quando a seção chega perto da tela
    const vigia = visivel
      ? null
      : new IntersectionObserver(
          (entradas, eu) => {
            if (!entradas.some((e) => e.isIntersecting)) return;
            visivel = true;
            eu.disconnect();
            pintar();
          },
          { rootMargin: "50% 0px" },
        );
    vigia?.observe(area);
    pintar();
    window.addEventListener("resize", aoRedimensionar);
    alvo.addEventListener("contextrestored", aoRestaurar);
    return () => {
      vigia?.disconnect();
      window.clearTimeout(espera);
      window.removeEventListener("resize", aoRedimensionar);
      alvo.removeEventListener("contextrestored", aoRestaurar);
      window.cancelAnimationFrame(quadro);
    };
  }, [arte, ato.id]);

  return (
    <div ref={moldura} aria-hidden data-fundo-do-ato={ato.id} className="pointer-events-none absolute inset-0 -z-10">
      <div ref={caixa} className="sticky top-0 h-screen w-full overflow-hidden" style={{ maxHeight: "100%" }}>
        {arte ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={arte.fundo}
            alt=""
            decoding="async"
            className="h-full w-full object-cover"
            style={{ imageRendering: "pixelated" }}
          />
        ) : (
          <canvas ref={tela} className="absolute left-0 top-0" style={{ imageRendering: "pixelated" }} />
        )}
      </div>
      {/* escurece o cenário para o texto continuar legível e apaga as emendas entre os atos */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, ${BORDA} 0, ${ato.fundo}c4 140px, ${ato.fundo}c4 calc(100% - 140px), ${BORDA} 100%)`,
        }}
      />
    </div>
  );
}

// A Condessa apresenta o ato: parada, dentro do fluxo da seção, com a fala num balão ao lado.
// No 3D ela é uma camada fixa no canto (descida.tsx); aqui nada é fixo nem passa por cima de cartão.
function Apresentacao({ ato, idioma }: { ato: Ato; idioma: Idioma }) {
  const corpo = useRef<HTMLDivElement>(null);
  return (
    <div data-fala-do-ato={ato.id} className="flex w-full max-w-[460px] items-start">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-4 pt-6">
        {/* o rabicho do balão aponta para baixo (canto fixo do 3D): aqui ele sai e entra o do lado */}
        <BalaoDeFala quem="Condessa" className="w-full px-2 min-[380px]:px-3 [&>span[aria-hidden]]:hidden">
          {ato.fala[idioma]}
        </BalaoDeFala>
        {ato.id === 1 ? (
          // a foto do Deilton: imagem do navegador, nítida, nunca pixelada nem por canvas
          // eslint-disable-next-line @next/next/no-img-element
          <img
            data-foto
            src="/deilton.jpg"
            alt={PESSOA.nome}
            loading="lazy"
            decoding="async"
            width={128}
            height={128}
            className="m-[3px] aspect-square w-28 rounded-full object-cover min-[380px]:w-32"
            style={{ imageRendering: "auto", boxShadow: `0 0 0 3px ${ato.cor}` }}
          />
        ) : null}
      </div>
      {/* rabicho, apontando para ela, na altura do rosto */}
      <span aria-hidden className="relative z-10 mt-[52px] flex shrink-0 items-end">
        <span className="h-4 w-2 bg-white" />
        <span className="h-2 w-2 bg-white" />
      </span>
      {/* o quadro tem 13 px vazios de cada lado: 8 deles voltam para o balão */}
      <div className="-mx-2 shrink-0">
        <Condessa gesto={POSE} escala={ESCALA} cor={ato.cor} parada corpo={corpo} />
      </div>
    </div>
  );
}

export function SecaoLeve({ ato, paradas, idioma, vivo }: PropsDaSecaoLeve) {
  // A seção não tem cabeçalho próprio: todo cartão já traz "Ato n · rótulo", e o título do ato
  // é o do primeiro cartão. Na abertura o nome (h1) vem primeiro e a Condessa convida a descer.
  const capa = paradas[0]?.tipo === "capa";
  const apresentacao = <Apresentacao ato={ato} idioma={idioma} />;
  return (
    <div className="relative isolate flex w-full min-w-0 flex-col gap-6 break-words">
      {vivo ? <Fundo ato={ato} /> : null}

      {capa ? null : apresentacao}

      <ul className="flex min-w-0 flex-col gap-6">
        {paradas.map((p) => {
          const tela = TELAS[p.id];
          const print = tela?.prints[0];
          const medida = tela ? MEDIDA_DO_PRINT[tela.moldura] : null;
          return (
            <li key={p.id} className="min-w-0">
              <Cartao parada={p} ato={ato} idioma={idioma} />
              {tela && print && medida ? (
                // a tela do projeto: sempre print, nunca vídeo, e sem pixelar
                <figure
                  data-tela={p.id}
                  data-midia="print"
                  className={`mt-3 w-full border-[3px] bg-[#0c0916] ${
                    tela.moldura === "celular" ? "max-w-[240px]" : "max-w-[460px]"
                  }`}
                  style={{ borderColor: ato.cor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={print}
                    alt={tela.alt[idioma]}
                    loading="lazy"
                    decoding="async"
                    width={medida.w}
                    height={medida.h}
                    className="block h-auto w-full"
                  />
                </figure>
              ) : null}
            </li>
          );
        })}
      </ul>

      {capa ? apresentacao : null}
    </div>
  );
}
