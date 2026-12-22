"use client";

// Camadas do navegador em volta do 3D:
//   atrás: cor do ato, cenário de fundo e de meio; na frente: cenário de frente,
//   partículas, a magia da Condessa, a cortina de pixels e o título do ato.
// Tudo desenhado na mesma grade de pixels do 3D e movido por um relógio só (transicao.ts).
import { MutableRefObject, RefObject, useEffect, useRef } from "react";
import { ATOS, Idioma } from "@/content/descida";
import { Camadas as CamadasDoAto, fonteDaCamada, NOMES_DAS_CAMADAS, pintarCenarios, pintarImagem } from "./cenario";
import { acaso, RefEstado } from "./mapa";
import { instante, MARCO } from "./transicao";

const MARGEM = 12; // sobra do cenário, em pixels lógicos, para a paralaxe não mostrar a borda
const PROFUNDIDADE = { fundo: 0.28, meio: 0.62, frente: 1.25 } as const;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16);
const ROSA = ["#ff7ac8", "#ffd1ec", "#ffffff"];

interface Particula {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vida: number;
  total: number;
  cor: string;
  tam: number;
  estrela?: boolean;
  peso?: number;
  larg?: number;
  frente: boolean;
}

const hex = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
const misturar = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
};

export function Camadas({
  estado,
  pixel,
  condessa,
  idioma,
}: {
  estado: RefEstado;
  pixel: number;
  condessa: RefObject<HTMLElement>;
  idioma: MutableRefObject<Idioma>;
}) {
  const cor = useRef<HTMLDivElement>(null);
  const fundo = useRef<HTMLDivElement>(null);
  const meio = useRef<HTMLDivElement>(null);
  const frente = useRef<HTMLDivElement>(null);
  const fxAtras = useRef<HTMLCanvasElement>(null);
  const fxFrente = useRef<HTMLCanvasElement>(null);
  const capitulo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let W = 0;
    let H = 0;
    let cenarios: Record<number, CamadasDoAto> = {};
    // arte pintada de verdade (arte.ts): o que já carregou e o que já foi pedido, por URL
    const imagens = new Map<string, HTMLImageElement>();
    const pedidas = new Set<string>();
    let vivo = true;
    const partes: Particula[] = [];
    const ondas: Array<{ x: number; y: number; nasce: number; cor: string; tam?: number }> = [];
    let selecaoVista = "";
    let pulsoEm = 0;
    const rastro: Array<{ x: number; y: number }> = [];
    const poeira = Array.from({ length: 90 }, (_, i) => ({
      x: acaso(i + 1),
      y: acaso(i + 31),
      z: 0.25 + acaso(i + 61) * 0.75,
    }));
    const mouse = { x: -99, y: -99, ax: -99, ay: -99 };
    let trocaVista = 0;
    let disparou = false;
    let impactou = false;
    let chegou = false;
    let antes = performance.now();
    let pedido = 0;
    let repintar = false;

    // O navegador perdeu os canvas 2D (queda do processo gráfico) e devolveu vazios. São 21 avisos
    // quase juntos: aqui só marca, e o próximo quadro repinta tudo uma vez.
    const aoRestaurar = () => {
      repintar = true;
    };
    const telasDoCenario = () =>
      Object.values(cenarios).flatMap((camadas) => NOMES_DAS_CAMADAS.map((nome) => camadas[nome]));
    const largarTelas = () => {
      for (const tela of telasDoCenario()) tela.removeEventListener("contextrestored", aoRestaurar);
    };

    const montar = () => {
      W = Math.ceil(window.innerWidth / pixel);
      H = Math.ceil(window.innerHeight / pixel);
      for (const tela of [fxAtras.current, fxFrente.current]) {
        if (!tela) continue;
        tela.width = W;
        tela.height = H;
        tela.style.width = `${W * pixel}px`;
        tela.style.height = `${H * pixel}px`;
      }
      const carregada = (ato: number, nome: (typeof NOMES_DAS_CAMADAS)[number]) => {
        const fonte = fonteDaCamada(ato, nome);
        return fonte.tipo === "imagem" ? imagens.get(fonte.url) : undefined;
      };
      largarTelas(); // as de antes saem da página: aviso atrasado delas não vale mais
      cenarios = pintarCenarios(W + MARGEM * 2, H + MARGEM * 2, (ato) =>
        NOMES_DAS_CAMADAS.every((nome) => carregada(ato, nome))
      );
      for (const tela of telasDoCenario()) tela.addEventListener("contextrestored", aoRestaurar);
      // camada com arte: a imagem cobre a tela inteira (com a sobra da paralaxe); enquanto ela
      // não chega, e se falhar, fica a versão em código que acabou de ser pintada
      for (const [ato, camadas] of Object.entries(cenarios)) {
        const n = Number(ato);
        for (const nome of NOMES_DAS_CAMADAS) {
          const fonte = fonteDaCamada(n, nome);
          if (fonte.tipo !== "imagem") continue;
          const pronta = imagens.get(fonte.url);
          if (pronta) {
            pintarImagem(camadas[nome], pronta);
            continue;
          }
          if (pedidas.has(fonte.url)) continue;
          pedidas.add(fonte.url);
          const imagem = new Image();
          imagem.onload = () => {
            if (!vivo || !imagem.naturalWidth || !imagem.naturalHeight) return;
            imagens.set(fonte.url, imagem);
            // a janela pode ter mudado de tamanho no caminho: pinta na tela que vale agora
            const tela = cenarios[n]?.[nome];
            if (tela) pintarImagem(tela, imagem);
          };
          imagem.onerror = () => {}; // falhou: segue a versão em código, sem barulho
          imagem.src = fonte.url;
        }
      }
      for (const [nome, alvo] of [
        ["fundo", fundo.current],
        ["meio", meio.current],
        ["frente", frente.current],
      ] as const) {
        if (!alvo) continue;
        const telas = Object.values(cenarios).map((c) => c[nome]);
        for (const tela of telas) {
          tela.style.cssText = `position:absolute;left:${-MARGEM * pixel}px;top:${-MARGEM * pixel}px;width:${
            (W + MARGEM * 2) * pixel
          }px;height:${(H + MARGEM * 2) * pixel}px;image-rendering:pixelated;will-change:transform;visibility:hidden`;
        }
        alvo.replaceChildren(...telas);
      }
    };

    const aoMover = (e: MouseEvent) => {
      estado.current.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      estado.current.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
      mouse.x = e.clientX / pixel;
      mouse.y = e.clientY / pixel;
    };

    const soltar = (p: Partial<Particula> & { x: number; y: number }) => {
      if (partes.length > 600) return;
      const total = p.total ?? 500;
      partes.push({ vx: 0, vy: 0, cor: "#ffffff", tam: 1, frente: true, ...p, total, vida: total });
    };
    const explosao = (x: number, y: number, n: number, cores: string[], forca: number) => {
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const v = forca * (0.25 + Math.random() * 0.9);
        soltar({
          x,
          y,
          vx: Math.cos(ang) * v,
          vy: Math.sin(ang) * v * 0.8,
          total: 450 + Math.random() * 550,
          cor: cores[i % cores.length],
          tam: Math.random() < 0.3 ? 2 : 1,
          estrela: Math.random() < 0.25,
          peso: 60,
        });
      }
    };

    const quadro = (agora: number) => {
      const dt = Math.min(50, agora - antes);
      antes = agora;
      // antes de desenhar: as telas novas nascem escondidas e ganham lugar neste mesmo quadro
      if (repintar) {
        repintar = false;
        montar();
      }
      const s = dt / 1000;
      const t = instante(estado.current, agora);
      const { para } = estado.current.trans;
      const atoPerto = Math.min(ATOS.length - 1, Math.max(0, Math.round(t.pa)));
      const corDoAto = ATOS[atoPerto].cor;
      const a = fxAtras.current?.getContext("2d");
      const f = fxFrente.current?.getContext("2d");
      if (!a || !f) {
        pedido = requestAnimationFrame(quadro);
        return;
      }
      a.clearRect(0, 0, W, H);
      f.clearRect(0, 0, W, H);

      // cor do ato atrás de tudo
      if (cor.current) {
        const i = Math.min(ATOS.length - 2, Math.max(0, Math.floor(t.pa)));
        cor.current.style.backgroundColor = misturar(ATOS[i].fundo, ATOS[i + 1].fundo, Math.min(1, Math.max(0, t.pa - i)));
      }

      // cenário em camadas: cada uma anda numa velocidade; treme junto na chegada
      const tremeX = Math.round(Math.sin(agora * 0.09) * t.tremor * 3);
      const tremeY = Math.round(Math.cos(agora * 0.13) * t.tremor * 4);
      for (const [ato, camadas] of Object.entries(cenarios)) {
        const n = Number(ato);
        const visivel = Math.abs(t.pa - n) < 0.5;
        for (const nome of ["fundo", "meio", "frente"] as const) {
          const tela = camadas[nome];
          tela.style.visibility = visivel ? "visible" : "hidden";
          if (!visivel) continue;
          const prof = PROFUNDIDADE[nome];
          const dx = Math.round(-estado.current.mouse.x * 5 * prof) + tremeX;
          const dy = Math.round(-(t.pa - n) * H * prof * 1.5 - estado.current.mouse.y * 3 * prof) + tremeY;
          tela.style.transform = `translate3d(${dx * pixel}px, ${dy * pixel}px, 0)`;
        }
      }

      // poeira: sobe devagar, foge do mouse e vira risco quando a câmera mergulha
      for (const p of poeira) {
        p.y -= ((5 + 22 * p.z) * s) / H + (t.dir * t.vel * 2.6 * p.z * s);
        if (p.y < -0.05) p.y += 1.1;
        if (p.y > 1.05) p.y -= 1.1;
        let x = p.x * W;
        let y = p.y * H;
        const ddx = x - mouse.x;
        const ddy = y - mouse.y;
        const dist = Math.hypot(ddx, ddy);
        if (dist < 30 && dist > 0.01) {
          const empurra = ((30 - dist) / 30) * 9 * p.z;
          x += (ddx / dist) * empurra;
          y += (ddy / dist) * empurra;
        }
        a.globalAlpha = 0.25 + 0.6 * p.z;
        a.fillStyle = p.z > 0.72 ? "#ffffff" : corDoAto;
        const tam = p.z > 0.6 ? 2 : 1;
        a.fillRect(Math.round(x), Math.round(y), tam, tam + Math.round(t.vel * p.z * 46));
      }
      a.globalAlpha = 1;

      // riscos de velocidade por cima de tudo, no mergulho
      if (t.vel > 0.12) {
        f.fillStyle = ATOS[para].cor;
        for (let i = 0; i < 46; i++) {
          const x = Math.round(acaso(i + 5) * W);
          const comprimento = Math.round(t.vel * (14 + acaso(i + 2) * 60));
          const y = (((acaso(i + 9) * H - t.dir * agora * (0.5 + acaso(i) * 0.9)) % H) + H) % H;
          f.globalAlpha = 0.25 + 0.5 * acaso(i + 3) * t.vel;
          f.fillRect(x, Math.round(y), 1, comprimento);
        }
        f.globalAlpha = 1;
      }

      // vida própria de cada ato, atrás dos cartões
      if (!t.ativa) {
        const sorte = Math.random();
        const x = Math.random() * W;
        const y = Math.random() * H;
        if (atoPerto === 0 && sorte < 0.06) {
          soltar({ x, y: y * 0.55, total: 600, cor: "#ffffff", estrela: true, frente: false }); // estrelas piscando
        } else if (atoPerto === 1 && sorte < 0.04) {
          soltar({ x, y: y * 0.5, vy: 7, vx: 2, total: 2600, cor: "#8fb4ff", frente: false }); // pó na luz
        } else if (atoPerto === 2 && sorte < 0.07) {
          soltar({ x, y, total: 520, cor: sorte < 0.03 ? "#ffe6a3" : "#f2c14e", estrela: true, frente: false }); // brilho de ouro
        } else if (atoPerto === 3 && sorte < 0.1) {
          soltar({ x, y: H * (0.55 + Math.random() * 0.4), vy: -16 - Math.random() * 20, total: 1900, cor: "#9ff0e8", tam: sorte < 0.03 ? 2 : 1, frente: false }); // bolhas
        } else if (atoPerto === 4 && sorte < 0.14) {
          const paraDireita = sorte < 0.07;
          soltar({ x: paraDireita ? 0 : W, y, vx: (paraDireita ? 1 : -1) * (120 + Math.random() * 160), total: 2400, cor: sorte < 0.02 ? "#ffffff" : "#e06bd0", larg: 3 + Math.floor(Math.random() * 6), frente: false }); // dados correndo
        } else if (atoPerto === 5 && sorte < 0.07) {
          soltar({ x, y: 0, vy: 9 + Math.random() * 10, total: 4200, cor: "#7fd1ff", frente: false }); // pó caindo
        } else if (atoPerto === 6 && sorte < 0.07) {
          soltar({ x, y: H * (0.35 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 14, vy: -3 - Math.random() * 8, total: 2600, cor: sorte < 0.03 ? "#ffd9c2" : "#ffb38a", tam: sorte < 0.02 ? 2 : 1, frente: false }); // vaga-lumes
        }
        // faíscas em volta do objeto selecionado, e um pulso quando a seleção muda
        const foco = estado.current.foco;
        const escolhida = estado.current.selecao[atoPerto];
        if (escolhida !== selecaoVista) {
          selecaoVista = escolhida;
          pulsoEm = agora + 520;
        }
        if (foco.ok) {
          const fx = foco.x / pixel;
          const fy = foco.y / pixel;
          if (Math.random() < 0.12) {
            const ang = Math.random() * Math.PI * 2;
            const raio = 22 + Math.random() * 26;
            soltar({ x: fx + Math.cos(ang) * raio, y: fy + Math.sin(ang) * raio * 0.8, vy: -6, total: 650, cor: corDoAto, estrela: Math.random() < 0.4, frente: false });
          }
          if (pulsoEm && agora >= pulsoEm) {
            pulsoEm = 0;
            explosao(fx, fy, 22, ["#ffffff", corDoAto], 85);
            ondas.push({ x: fx, y: fy, nasce: agora, cor: corDoAto, tam: 0.24 });
          }
        } else if (pulsoEm && agora >= pulsoEm) {
          pulsoEm = 0;
        }
      } else {
        selecaoVista = estado.current.selecao[para];
        pulsoEm = 0;
      }
      // rastro do mouse
      if (mouse.ax > -90 && Math.hypot(mouse.x - mouse.ax, mouse.y - mouse.ay) > 1.5) {
        soltar({
          x: mouse.x,
          y: mouse.y,
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 14,
          total: 380,
          cor: Math.random() < 0.5 ? corDoAto : "#ffffff",
          peso: 30,
          frente: false,
        });
      }
      mouse.ax = mouse.x;
      mouse.ay = mouse.y;

      // ---- a magia da Condessa ----
      const caixa = condessa.current?.getBoundingClientRect();
      const mao = caixa
        ? { x: (caixa.left + caixa.width * 0.2) / pixel, y: (caixa.top + caixa.height * 0.34) / pixel }
        : { x: W * 0.9, y: H * 0.7 };
      const pes = caixa
        ? { x: (caixa.left + caixa.width / 2) / pixel, y: (caixa.bottom - 22) / pixel }
        : { x: W * 0.9, y: H * 0.95 };
      const alvo = { x: W * 0.67, y: H * 0.48 };

      if (t.ativa) {
        if (estado.current.trans.inicio !== trocaVista) {
          trocaVista = estado.current.trans.inicio;
          disparou = impactou = chegou = false;
          rastro.length = 0;
        }
        const destino = ATOS[para].cor;
        if (t.u < MARCO.disparo) {
          // carga: faíscas em espiral para a mão e um círculo abrindo no chão
          const carga = t.u / MARCO.disparo;
          for (let i = 0; i < 2; i++) {
            const ang = Math.random() * Math.PI * 2;
            const raio = 18 + Math.random() * 16;
            soltar({
              x: mao.x + Math.cos(ang) * raio,
              y: mao.y + Math.sin(ang) * raio,
              vx: -Math.cos(ang) * raio * 3.2 - Math.sin(ang) * 30,
              vy: -Math.sin(ang) * raio * 3.2 + Math.cos(ang) * 30,
              total: 300,
              cor: ROSA[Math.floor(Math.random() * 3)],
            });
          }
          f.fillStyle = "#ffffff";
          const brilho = 1 + Math.round(carga * 3);
          f.fillRect(Math.round(mao.x - brilho / 2), Math.round(mao.y - brilho / 2), brilho, brilho);
          for (const [raio, giro, corAnel] of [
            [10 + 38 * carga, agora * 0.004, "#ff7ac8"],
            [6 + 24 * carga, -agora * 0.006, destino],
          ] as const) {
            f.fillStyle = corAnel;
            for (let g = 0; g < 40; g++) {
              if (g % 4 === 3) continue;
              const ang = giro + (g / 40) * Math.PI * 2;
              f.fillRect(Math.round(pes.x + Math.cos(ang) * raio), Math.round(pes.y + Math.sin(ang) * raio * 0.26), 1, 1);
            }
          }
        } else if (t.u < MARCO.impacto) {
          // disparo: a magia cruza a tela até o centro da cena
          if (!disparou) {
            disparou = true;
            explosao(mao.x, mao.y, 14, ROSA, 70);
          }
          const v = (t.u - MARCO.disparo) / (MARCO.impacto - MARCO.disparo);
          const e = v * v;
          const meioX = (mao.x + alvo.x) / 2;
          const meioY = Math.min(mao.y, alvo.y) - H * 0.22;
          const x = (1 - e) * (1 - e) * mao.x + 2 * (1 - e) * e * meioX + e * e * alvo.x;
          const y = (1 - e) * (1 - e) * mao.y + 2 * (1 - e) * e * meioY + e * e * alvo.y;
          rastro.push({ x, y });
          if (rastro.length > 16) rastro.shift();
          rastro.forEach((r, i) => {
            f.globalAlpha = (i + 1) / rastro.length;
            f.fillStyle = i > rastro.length - 4 ? "#ffffff" : "#ff7ac8";
            const tam = i > rastro.length - 3 ? 3 : i > rastro.length - 8 ? 2 : 1;
            f.fillRect(Math.round(r.x - tam / 2), Math.round(r.y - tam / 2), tam, tam);
          });
          f.globalAlpha = 1;
          soltar({ x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, total: 320, cor: ROSA[0] });
        } else if (!impactou) {
          impactou = true;
          explosao(alvo.x, alvo.y, 50, ["#ffffff", destino, "#ff7ac8"], 150);
          ondas.push({ x: alvo.x, y: alvo.y, nasce: agora, cor: "#ff7ac8" });
        }
        if (t.u >= MARCO.chegada && !chegou) {
          // o "tcham"
          chegou = true;
          explosao(alvo.x, alvo.y, 70, ["#ffffff", destino, destino], 190);
          ondas.push({ x: alvo.x, y: alvo.y, nasce: agora, cor: destino });
          ondas.push({ x: alvo.x, y: alvo.y, nasce: agora + 110, cor: "#ffffff" });
          for (let i = 0; i < 26; i++) {
            soltar({
              x: pes.x + (Math.random() - 0.5) * 60,
              y: pes.y - 70 - Math.random() * 40,
              vy: 20 + Math.random() * 50,
              total: 900 + Math.random() * 500,
              cor: ROSA[i % 3],
              estrela: i % 3 === 0,
            });
          }
        }
      }

      // ondas de choque
      for (let i = ondas.length - 1; i >= 0; i--) {
        const o = ondas[i];
        const idade = (agora - o.nasce) / 650;
        if (idade < 0) continue;
        if (idade >= 1) {
          ondas.splice(i, 1);
          continue;
        }
        const raio = (1 - Math.pow(1 - idade, 3)) * H * 0.62 * (o.tam ?? 1);
        const pontos = Math.max(24, Math.round(raio * 3));
        f.fillStyle = o.cor;
        f.globalAlpha = 1 - idade;
        for (let g = 0; g < pontos; g++) {
          if (idade > 0.5 && g % 3 === 0) continue;
          const ang = (g / pontos) * Math.PI * 2;
          f.fillRect(Math.round(o.x + Math.cos(ang) * raio), Math.round(o.y + Math.sin(ang) * raio), 2, 2);
        }
        f.globalAlpha = 1;
      }

      // partículas
      for (let i = partes.length - 1; i >= 0; i--) {
        const p = partes[i];
        p.vida -= dt;
        if (p.vida <= 0) {
          partes.splice(i, 1);
          continue;
        }
        p.vy += (p.peso ?? 0) * s;
        p.x += p.vx * s;
        p.y += p.vy * s;
        const c = p.frente ? f : a;
        const resta = p.vida / p.total;
        c.globalAlpha = resta < 0.35 ? (Math.floor(agora / 60) % 2 ? 0.9 : 0.25) : 1;
        c.fillStyle = p.cor;
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        c.fillRect(x, y, p.larg ?? p.tam, p.tam);
        if (p.estrela && resta > 0.3) {
          c.fillRect(x - 1, y, 3, 1);
          c.fillRect(x, y - 1, 1, 3);
        }
        c.globalAlpha = 1;
      }

      // cortina de pixels: fecha na direção do mergulho e abre no ato novo
      if (t.ativa && t.cobre > 0 && t.limpa < 1) {
        const cel = 6;
        const colunas = Math.ceil(W / cel);
        const linhas = Math.ceil(H / cel);
        const chao = ATOS[para].fundo;
        const borda = ATOS[para].cor;
        for (let cy = 0; cy < linhas; cy++) {
          const fracao = t.dir > 0 ? 1 - (cy + 0.5) / linhas : (cy + 0.5) / linhas;
          for (let cx = 0; cx < colunas; cx++) {
            const limiar = 0.74 * fracao + 0.26 * BAYER[(cx & 3) + (cy & 3) * 4];
            const fechando = (t.cobre * 1.03 - limiar) / 0.1;
            const abrindo = (limiar - t.limpa * 1.03) / 0.1;
            const k = Math.min(1, fechando, t.limpa > 0 ? abrindo : 1);
            if (k <= 0) continue;
            const tam = Math.max(1, Math.round(cel * k));
            const folga = (cel - tam) >> 1;
            f.fillStyle = k < 1 ? borda : chao;
            f.fillRect(cx * cel + folga, cy * cel + folga, tam, tam);
          }
        }
      }

      // clarão
      if (t.clarao > 0.03) {
        f.globalAlpha = Math.round(t.clarao * 8) / 8;
        f.fillStyle = t.u >= MARCO.chegada ? "#ffffff" : "#ffd1ec";
        f.fillRect(0, 0, W, H);
        f.globalAlpha = 1;
      }

      // título do ato, enquanto a cortina está fechada
      if (capitulo.current) {
        const mostra = t.ativa && t.u > 0.47 && t.u < 0.69;
        capitulo.current.style.opacity = mostra ? "1" : "0";
        if (mostra) {
          const ato = ATOS[para];
          const texto = `${idioma.current === "pt-BR" ? "ATO" : "ACT"} ${ato.id}`;
          if (capitulo.current.dataset.ato !== `${ato.id}-${idioma.current}`) {
            capitulo.current.dataset.ato = `${ato.id}-${idioma.current}`;
            capitulo.current.innerHTML = "";
            const cima = document.createElement("span");
            cima.textContent = texto;
            cima.style.cssText = `display:block;font-size:48px;letter-spacing:0.3em;color:${ato.cor}`;
            const baixo = document.createElement("span");
            baixo.textContent = ato.rotulo[idioma.current];
            baixo.style.cssText = `display:block;font-size:112px;line-height:1.1;color:#fff;text-shadow:6px 6px 0 ${ato.cor}`;
            capitulo.current.append(cima, baixo);
          }
          const entra = Math.min(1, (t.u - 0.47) / 0.04);
          capitulo.current.style.transform = `translate3d(0, ${Math.round((1 - entra) * 6) * pixel * t.dir}px, 0)`;
        }
      }

      pedido = requestAnimationFrame(quadro);
    };

    montar();
    window.addEventListener("resize", montar);
    window.addEventListener("mousemove", aoMover);
    pedido = requestAnimationFrame(quadro);
    return () => {
      vivo = false;
      cancelAnimationFrame(pedido);
      largarTelas();
      window.removeEventListener("resize", montar);
      window.removeEventListener("mousemove", aoMover);
    };
  }, [estado, pixel, condessa, idioma]);

  const camada = "pointer-events-none fixed inset-0 overflow-hidden";
  return (
    <>
      <div ref={cor} aria-hidden className={`${camada} z-0`} />
      <div ref={fundo} aria-hidden className={`${camada} z-[1]`} />
      <div ref={meio} aria-hidden className={`${camada} z-[2]`} />
      <div ref={frente} aria-hidden className={`${camada} z-[4]`} />
      <canvas ref={fxAtras} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[7]" style={{ imageRendering: "pixelated" }} />
      <canvas ref={fxFrente} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[25]" style={{ imageRendering: "pixelated" }} />
      <div
        ref={capitulo}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[27] flex flex-col items-center justify-center text-center"
        style={{ fontFamily: "var(--fonte-pixel), monospace", opacity: 0 }}
      />
    </>
  );
}
