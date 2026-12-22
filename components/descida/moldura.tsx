"use client";

// A moldura em pixel (monitor ou celular) com a tela de verdade de um projeto dentro.
// A carcaça é desenhada em CSS, com borda dura; a mídia fica nítida, sem pixelar.
// A raiz tem o tamanho exato da ÁREA DA TELA: a carcaça e o pé transbordam para fora dela,
// então quem posiciona a moldura só precisa saber onde a tela fica.
import { CSSProperties, SyntheticEvent, useEffect, useRef, useState } from "react";
import { Idioma } from "@/content/descida";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Tela } from "./telas";

// Proporção da área da tela: as mesmas medidas dos arquivos de arte (1280×720 e 390×844).
export const PROPORCAO_DA_TELA = { monitor: 1280 / 720, celular: 390 / 844 } as const;

// Quanto a carcaça passa da área da tela, em pixels da janela (múltiplos do traço de 3 px).
// `pe` é a altura do pé do monitor, abaixo da carcaça.
export const CARCACA = {
  monitor: { cima: 12, lado: 12, baixo: 24, pe: 24 },
  celular: { cima: 27, lado: 9, baixo: 30, pe: 0 },
} as const;

// De quanto em quanto tempo os prints passam sozinhos.
export const TROCA_DE_PRINT_MS = 3500;

const TRACO = "#000";
const CORPO = "#2b2545";
const LUZ = "#4d4478";
const SOMBRA = "#171226";
const NITIDA: CSSProperties = { imageRendering: "auto" };

// o vídeo tem um .mp4 de mesmo nome ao lado, de reserva
export const reservaEmMp4 = (video: string) => video.replace(/\.webm$/i, ".mp4");

// MediaError.MEDIA_ERR_DECODE: o navegador baixou o vídeo, mas não conseguiu decodificar
const ERRO_DE_DECODIFICACAO = 3;

// Se a máquina falhou ao decodificar um vídeo, falharia nos outros também (e pode derrubar a placa
// de novo): vale para a página toda, até recarregar.
let semDecodificar = false;

// só para os testes: esquece a falha de decodificação
export const esquecerFalhaDeVideo = () => {
  semDecodificar = false;
};

export interface PropsDaMoldura {
  id: string; // id da parada do projeto (a chave em TELAS)
  tela: Tela;
  idioma: Idioma;
  tocando: boolean; // é a vez dela: o vídeo toca (ou os prints passam); senão fica parada
}

export function Moldura({ id, tela, idioma, tocando }: PropsDaMoldura) {
  const video = useRef<HTMLVideoElement>(null);
  const [indice, setIndice] = useState(0);
  const [falhou, setFalhou] = useState<string | null>(null); // o vídeo que não deu para mostrar
  // o vídeo que vai para a página; se falhou, os prints entram no lugar
  const filme = semDecodificar || falhou === tela.video ? undefined : tela.video;
  const temVideo = Boolean(filme);
  const carcaca = CARCACA[tela.moldura];
  const alt = tela.alt[idioma];

  // o vídeo só toca quando é a vez dele; nunca sozinho
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (tocando) {
      v.muted = true;
      void v.play()?.catch(() => {}); // se o navegador barrar, fica o cartaz
    } else {
      v.pause();
    }
  }, [tocando, filme]);

  // o vídeo parou com erro depois de carregado
  const aoFalharOVideo = (e: SyntheticEvent<HTMLVideoElement>) => {
    // no React, o erro de cada <source> também sobe até aqui: esse é tratado na última <source>
    if (e.target !== e.currentTarget) return;
    if (e.currentTarget.error?.code === ERRO_DE_DECODIFICACAO) semDecodificar = true;
    setFalhou(filme ?? null);
  };

  // sem vídeo, os prints passam sozinhos enquanto é a vez dela
  const quantos = tela.prints.length;
  useEffect(() => {
    if (temVideo || !tocando || quantos < 2) return;
    const relogio = window.setInterval(() => setIndice((i) => (i + 1) % quantos), TROCA_DE_PRINT_MS);
    return () => window.clearInterval(relogio);
  }, [temVideo, tocando, quantos]);

  const atual = quantos ? indice % quantos : 0;
  // os outros prints só entram na página quando vão passar
  const montados = tocando || atual > 0 ? tela.prints : tela.prints.slice(0, 1);

  return (
    <div
      data-tela={id}
      data-midia={temVideo ? "video" : "print"}
      data-moldura={tela.moldura}
      className="relative w-full"
    >
      {tela.moldura === "monitor" ? (
        // o pé do monitor: haste e base
        <div
          aria-hidden
          className="absolute left-0 right-0 flex flex-col items-center"
          style={{ top: `calc(100% + ${carcaca.baixo - 3}px)`, height: carcaca.pe }}
        >
          <div
            className="w-[16%] flex-1 border-x-[3px]"
            style={{ background: SOMBRA, borderColor: TRACO }}
          />
          <div
            className="h-[12px] w-[42%] border-[3px]"
            style={{ background: CORPO, borderColor: TRACO, boxShadow: `inset 3px 3px 0 0 ${LUZ}, 6px 6px 0 0 ${TRACO}` }}
          />
        </div>
      ) : null}

      {/* a carcaça, em volta da área da tela */}
      <div
        aria-hidden
        className="absolute border-[3px]"
        style={{
          top: -carcaca.cima,
          right: -carcaca.lado,
          bottom: -carcaca.baixo,
          left: -carcaca.lado,
          background: CORPO,
          borderColor: TRACO,
          boxShadow: `inset 3px 3px 0 0 ${LUZ}, inset -3px -3px 0 0 ${SOMBRA}, 6px 6px 0 0 ${TRACO}`,
        }}
      >
        {tela.moldura === "monitor" ? (
          // a luz de ligado, no queixo
          <span
            className="absolute bottom-[6px] right-[12px] h-[6px] w-[6px]"
            style={{ background: tocando ? "#7dffb0" : LUZ, boxShadow: `0 0 0 3px ${TRACO}` }}
          />
        ) : (
          <>
            {/* o alto-falante, em cima, e o botão, embaixo */}
            <span
              className="absolute left-1/2 top-[9px] h-[6px] w-[30%] -translate-x-1/2"
              style={{ background: SOMBRA, boxShadow: `0 0 0 3px ${TRACO}` }}
            />
            <span
              className="absolute bottom-[6px] left-1/2 h-[12px] w-[12px] -translate-x-1/2"
              style={{ background: LUZ, boxShadow: `0 0 0 3px ${TRACO}` }}
            />
          </>
        )}
      </div>

      {/* a área da tela: é aqui que a mídia aparece, nítida */}
      <div className="relative overflow-hidden bg-black" style={{ boxShadow: `0 0 0 3px ${TRACO}` }}>
        <AspectRatio ratio={PROPORCAO_DA_TELA[tela.moldura]}>
          {filme ? (
            <video
              ref={video}
              className="absolute inset-0 h-full w-full object-cover"
              style={NITIDA}
              preload="none"
              muted
              loop
              playsInline
              poster={tela.prints[0]}
              aria-label={alt}
              tabIndex={-1}
              onError={aoFalharOVideo}
            >
              <source src={filme} type="video/webm" />
              {/* o navegador tenta em ordem: se a última falhou, nenhuma serviu */}
              <source src={reservaEmMp4(filme)} type="video/mp4" onError={() => setFalhou(filme)} />
            </video>
          ) : (
            montados.map((print, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={print}
                src={print}
                alt={i === atual ? alt : ""}
                aria-hidden={i === atual ? undefined : true}
                draggable={false}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
                style={{ ...NITIDA, opacity: i === atual ? 1 : 0 }}
              />
            ))
          )}
        </AspectRatio>
      </div>
    </div>
  );
}
