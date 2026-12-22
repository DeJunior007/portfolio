// Cenário em pixel art PROVISÓRIO, pintado por código só para a demo
// (decisão do Pedro em 2026-12-22: arte de verdade só depois de validar o caminho).
// Cada ato tem três camadas: fundo, meio e frente, que andam em velocidades diferentes.
// Quando o ato tem arte pintada de verdade (arte.ts), a imagem cobre a camada e este código fica de reserva.
import { ARTE_DO_CENARIO, ArteDoAto } from "./arte";

type Ctx = CanvasRenderingContext2D;

export interface Camadas {
  fundo: HTMLCanvasElement;
  meio: HTMLCanvasElement;
  frente: HTMLCanvasElement;
}

const nova = (w: number, h: number) => {
  const tela = document.createElement("canvas");
  tela.width = w;
  tela.height = h;
  return tela;
};

const sorteio = (semente: number) => {
  let s = semente >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const ret = (c: Ctx, x: number, y: number, w: number, h: number, cor: string) => {
  c.fillStyle = cor;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

const disco = (c: Ctx, cx: number, cy: number, raio: number, cor: string) => {
  c.fillStyle = cor;
  for (let y = -raio; y <= raio; y++) {
    const meia = Math.floor(Math.sqrt(raio * raio - y * y));
    c.fillRect(Math.round(cx - meia), Math.round(cy + y), meia * 2 + 1, 1);
  }
};

// Anel pontilhado (xadrez), para brilho e halo sem usar transparência suave.
const halo = (c: Ctx, cx: number, cy: number, de: number, ate: number, cor: string, passo = 2) => {
  c.fillStyle = cor;
  for (let y = -ate; y <= ate; y++) {
    for (let x = -ate; x <= ate; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d >= de && d <= ate && (Math.round(cx + x) + Math.round(cy + y)) % passo === 0) {
        c.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
      }
    }
  }
};

const listras = (c: Ctx, x: number, y: number, w: number, h: number) => {
  for (let i = 0; i < w; i += 4) ret(c, x + i, y, 4, h, (i / 4) % 2 === 0 ? "#f2c14e" : "#1a1206");
};

// Onde ficam, em fração da tela, o objeto principal e a boca do poço.
const FOCO_X = 0.67;
const POCO = [0.56, 0.8] as const;

// ---------- Ato 0: a superfície, de noite ----------
function superficie(w: number, h: number): Camadas {
  const fundo = nova(w, h);
  const meio = nova(w, h);
  const frente = nova(w, h);
  const f = fundo.getContext("2d")!;
  const m = meio.getContext("2d")!;
  const p = frente.getContext("2d")!;
  const rnd = sorteio(7);

  // céu em faixas, com pontilhado na emenda
  const faixas = ["#070512", "#0a0716", "#0f0a22", "#160e30", "#1e1340", "#281a52", "#33215f"];
  const horizonte = Math.round(h * 0.72);
  const alturaFaixa = Math.ceil(horizonte / faixas.length);
  faixas.forEach((cor, i) => {
    ret(f, 0, i * alturaFaixa, w, alturaFaixa + 1, cor);
    if (i > 0) for (let x = 0; x < w; x += 2) ret(f, x + (i % 2), i * alturaFaixa - 1, 1, 1, cor);
  });
  ret(f, 0, horizonte, w, h - horizonte, "#150e36");

  for (let i = 0; i < 150; i++) {
    const x = rnd() * w;
    const y = rnd() * h * 0.62;
    const cor = ["#ffffff", "#cfd6ff", "#8f7fd0", "#6a5aa8"][Math.floor(rnd() * 4)];
    ret(f, x, y, 1, 1, cor);
    if (rnd() < 0.07) {
      ret(f, x - 1, y, 3, 1, cor);
      ret(f, x, y - 1, 1, 3, cor);
    }
  }

  // lua
  const lx = w * 0.86;
  const ly = h * 0.19;
  const lr = Math.max(9, Math.round(h * 0.055));
  halo(f, lx, ly, lr + 2, lr + 9, "#3a2678");
  halo(f, lx, ly, lr + 1, lr + 4, "#5a44a8");
  disco(f, lx, ly, lr, "#ece2ff");
  disco(f, lx + lr * 0.28, ly + lr * 0.22, Math.round(lr * 0.72), "#d8caf8");
  disco(f, lx - lr * 0.35, ly - lr * 0.2, 2, "#c4b3ee");
  disco(f, lx + lr * 0.2, ly + lr * 0.4, 1, "#b9a7e6");

  // serra e cidade distante
  for (let x = 0; x < w; x++) {
    const alt = Math.round((Math.sin(x * 0.045) * 9 + Math.sin(x * 0.11 + 2) * 5 + Math.sin(x * 0.02 + 1) * 12) / 2) * 2;
    ret(f, x, h * 0.6 - alt, 1, h, "#1a1142");
  }
  for (let x = -4; x < w; ) {
    const larg = 5 + Math.floor(rnd() * 9);
    const alt = 8 + Math.floor(rnd() * 30);
    ret(f, x, horizonte - alt, larg, alt + 2, "#150e36");
    for (let wy = horizonte - alt + 2; wy < horizonte - 2; wy += 3) {
      for (let wx = x + 1; wx < x + larg - 1; wx += 2) if (rnd() < 0.16) ret(f, wx, wy, 1, 1, "#7a5fc8");
    }
    x += larg + Math.floor(rnd() * 3);
  }

  // prédios mais perto; baixos atrás do núcleo, para ele ter céu
  const base = Math.round(h * 0.885);
  for (let x = -6; x < w; ) {
    const larg = 14 + Math.floor(rnd() * 22);
    const centro = (x + larg / 2) / w;
    const baixo = centro > 0.5 && centro < 0.86;
    const alt = Math.round((22 + rnd() * 72) * (baixo ? 0.38 : 1));
    ret(m, x, base - alt, larg, alt + 4, "#0d0826");
    ret(m, x + larg - 2, base - alt, 2, alt, "#090520");
    ret(m, x, base - alt, larg, 1, "#231861");
    for (let wy = base - alt + 4; wy < base - 4; wy += 5) {
      for (let wx = x + 3; wx < x + larg - 4; wx += 5) {
        const s = rnd();
        if (s < 0.2) ret(m, wx, wy, 2, 2, rnd() < 0.5 ? "#ffd98a" : "#b794ff");
        else if (s < 0.32) ret(m, wx, wy, 2, 2, "#241a55");
      }
    }
    if (rnd() < 0.45) {
      const ax = x + 3 + Math.floor(rnd() * (larg - 6));
      const aa = 6 + Math.floor(rnd() * 10);
      ret(m, ax, base - alt - aa, 1, aa, "#231861");
      ret(m, ax, base - alt - aa - 1, 1, 1, "#ff5d73");
    } else if (rnd() < 0.5 && larg > 18) {
      ret(m, x + 4, base - alt - 6, 7, 5, "#0d0826");
      ret(m, x + 5, base - alt - 1, 1, 1, "#0d0826");
      ret(m, x + 9, base - alt - 1, 1, 1, "#0d0826");
    }
    x += larg + 1 + Math.floor(rnd() * 4);
  }
  ret(m, 0, base, w, h - base, "#0d0826");

  // frente: o chão e a boca do poço, por onde a gente desce
  const chao = Math.round(h * 0.915);
  const p0 = Math.round(w * POCO[0]);
  const p1 = Math.round(w * POCO[1]);
  ret(p, 0, chao, w, h - chao, "#06041a");
  ret(p, 0, chao, w, 1, "#3a2a78");
  ret(p, 0, chao + 1, w, 1, "#1a1244");
  ret(p, p0, chao, p1 - p0, h - chao, "#000000");
  listras(p, p0 - 8, chao - 3, p1 - p0 + 16, 3);
  for (const px of [p0 - 9, p1 + 7]) {
    ret(p, px, chao - 18, 2, 18, "#2a2060");
    halo(p, px + 1, chao - 20, 2, 8, "#f2c14e", 3);
    ret(p, px - 1, chao - 21, 4, 3, "#fff3c4");
  }
  for (let x = 4; x < w; x += 14) {
    if (x > p0 - 14 && x < p1 + 14) continue;
    ret(p, x, chao - 7, 1, 7, "#241a55");
  }
  ret(p, 0, chao - 7, p0 - 12, 1, "#241a55");
  ret(p, p1 + 12, chao - 7, w - p1, 1, "#241a55");
  ret(p, 0, chao - 4, p0 - 12, 1, "#1a1244");
  ret(p, p1 + 12, chao - 4, w - p1, 1, "#1a1244");
  // placa apontando para baixo
  const sx = Math.round(w * 0.045);
  ret(p, sx + 10, chao - 30, 2, 30, "#241a55");
  ret(p, sx, chao - 44, 22, 14, "#3a2a78");
  ret(p, sx + 1, chao - 43, 20, 12, "#120c30");
  for (let i = 0; i < 4; i++) ret(p, sx + 7 + i, chao - 40 + i, 8 - i * 2, 1, "#b794ff");
  // moita no canto
  for (let i = 0; i < 9; i++) disco(p, 2 + rnd() * 30, chao - 1 - rnd() * 4, 3 + Math.floor(rnd() * 3), "#080520");

  return { fundo, meio, frente };
}

// ---------- Ato 1: o primeiro subsolo, a oficina dele ----------
function oficina(w: number, h: number): Camadas {
  const fundo = nova(w, h);
  const meio = nova(w, h);
  const frente = nova(w, h);
  const f = fundo.getContext("2d")!;
  const m = meio.getContext("2d")!;
  const p = frente.getContext("2d")!;
  const rnd = sorteio(23);

  const faixas = ["#0b1028", "#0a0e24", "#090c20", "#080b1c", "#070918", "#060714"];
  const alturaFaixa = Math.ceil(h / faixas.length);
  faixas.forEach((cor, i) => ret(f, 0, i * alturaFaixa, w, alturaFaixa + 1, cor));

  // parede de painéis
  for (let x = 6; x < w; x += 26) ret(f, x, 0, 1, h, "#0e1430");
  for (let y = 10; y < h; y += 22) {
    ret(f, 0, y, w, 1, "#0e1430");
    for (let x = 6; x < w; x += 26) ret(f, x - 1, y - 1, 3, 3, "#161f48");
  }
  // canos
  for (const [fy, alt] of [[0.14, 4], [0.2, 2]] as const) {
    const y = Math.round(h * fy);
    ret(f, 0, y, w, alt, "#131b40");
    ret(f, 0, y, w, 1, "#22306a");
    for (let x = 18; x < w; x += 46) ret(f, x, y - 1, 4, alt + 2, "#1b2552");
  }
  // nicho redondo atrás do retrato
  const cx = Math.round(w * FOCO_X);
  const cy = Math.round(h * 0.5);
  const raio = Math.round(h * 0.31);
  halo(f, cx, cy, raio + 2, raio + 8, "#141c44");
  disco(f, cx, cy, raio + 2, "#1d2a60");
  disco(f, cx, cy, raio, "#0b1028");
  for (let g = 0; g < 360; g += 15) {
    const a = (g * Math.PI) / 180;
    const longo = g % 45 === 0 ? 5 : 2;
    for (let i = 0; i < longo; i++) {
      ret(f, cx + Math.cos(a) * (raio - 3 - i), cy + Math.sin(a) * (raio - 3 - i), 1, 1, "#2c3d85");
    }
  }
  // telas na parede, com linhas de código
  const tx = Math.round(w * 0.07);
  const ty = Math.round(h * 0.085);
  for (let lin = 0; lin < 2; lin++) {
    for (let col = 0; col < 5; col++) {
      const x = tx + col * 21;
      const y = ty + lin * 16;
      ret(f, x, y, 18, 13, "#1b2552");
      ret(f, x + 1, y + 1, 16, 11, "#080c22");
      for (let l = 0; l < 4; l++) {
        const cor = ["#2c4a8a", "#4c7be0", "#2c4a8a", "#3f9f78"][Math.floor(rnd() * 4)];
        ret(f, x + 2 + (rnd() < 0.4 ? 2 : 0), y + 2 + l * 2 + (l > 1 ? 1 : 0), 3 + Math.floor(rnd() * 9), 1, cor);
      }
    }
  }

  // meio: luminárias, estante, rack
  const piso = Math.round(h * 0.9);
  for (const fx of [0.31, 0.5, 0.9]) {
    const x = Math.round(w * fx);
    const y = Math.round(h * (0.1 + rnd() * 0.05));
    ret(m, x, 0, 1, y, "#141c44");
    ret(m, x - 4, y, 9, 2, "#1a2350");
    ret(m, x - 3, y + 2, 7, 1, "#1a2350");
    ret(m, x - 1, y + 3, 3, 1, "#dbe7ff");
    m.fillStyle = "#8fb4ff";
    for (let dy = 4; dy < h * 0.42; dy++) {
      const meia = 2 + Math.floor(dy * 0.42);
      for (let dx = -meia; dx <= meia; dx++) {
        if ((dx + dy) % 4 === 0 && dy % 2 === 0) {
          m.globalAlpha = 0.2 * (1 - dy / (h * 0.42));
          m.fillRect(x + dx, y + dy, 1, 1);
        }
      }
    }
    m.globalAlpha = 1;
  }
  const ex = Math.round(w * 0.86);
  const lombadas = ["#3f5fb0", "#7a4fa8", "#2f8f6b", "#b0703f", "#8fb4ff", "#444e80", "#c75a7a"];
  for (const fy of [0.3, 0.43, 0.56, 0.69]) {
    const y = Math.round(h * fy);
    ret(m, ex, y, w - ex, 2, "#1a2350");
    ret(m, ex, y, w - ex, 1, "#2c3d85");
    for (let x = ex + 2; x < w - 3; ) {
      const s = rnd();
      if (s < 0.72) {
        const larg = 2 + Math.floor(rnd() * 3);
        const alt = 6 + Math.floor(rnd() * 6);
        ret(m, x, y - alt, larg, alt, lombadas[Math.floor(rnd() * lombadas.length)]);
        ret(m, x, y - alt + 1, larg, 1, "#ffffff33");
        x += larg + (rnd() < 0.2 ? 1 : 0);
      } else if (s < 0.86) {
        ret(m, x, y - 5, 7, 5, "#3a2f24");
        ret(m, x, y - 5, 7, 1, "#5b4a38");
        x += 9;
      } else {
        ret(m, x + 1, y - 3, 4, 3, "#7a4a34");
        disco(m, x + 3, y - 6, 3, "#2f8f6b");
        ret(m, x + 3, y - 9, 1, 2, "#4cd6a0");
        x += 8;
      }
    }
  }
  ret(m, ex - 1, Math.round(h * 0.24), 1, piso - Math.round(h * 0.24), "#141c44");
  const rx = Math.round(w * 0.455);
  ret(m, rx, Math.round(h * 0.64), 20, piso - Math.round(h * 0.64), "#0c1230");
  ret(m, rx, Math.round(h * 0.64), 20, 1, "#2c3d85");
  for (let y = Math.round(h * 0.66); y < piso - 3; y += 4) {
    ret(m, rx + 2, y, 16, 2, "#111a3c");
    ret(m, rx + 3, y, 1, 1, rnd() < 0.5 ? "#7ee0a1" : "#f2c14e");
    if (rnd() < 0.4) ret(m, rx + 5, y, 1, 1, "#4c7be0");
  }
  ret(m, 0, piso, w, h - piso, "#060814");
  ret(m, 0, piso, w, 1, "#1b2552");
  for (let x = -10; x < w; x += 22) for (let i = 0; i < 10; i++) ret(m, x + i * 2, piso + 2 + i, 1, 1, "#0e1430");

  // frente: a borda do poço no teto, cabos, e a bancada
  const p0 = Math.round(w * POCO[0]);
  const p1 = Math.round(w * POCO[1]);
  const teto = Math.round(h * 0.05);
  ret(p, 0, 0, p0, teto, "#04050f");
  ret(p, p1, 0, w - p1, teto, "#04050f");
  ret(p, 0, teto, p0, 1, "#1b2552");
  ret(p, p1, teto, w - p1, 1, "#1b2552");
  listras(p, p0 - 8, teto - 3, 8, 3);
  listras(p, p1, teto - 3, 8, 3);
  for (const [x0, x1, barriga] of [[0.12, 0.34, 16], [0.3, 0.52, 10], [0.82, 0.98, 12]] as const) {
    const a = Math.round(w * x0);
    const b = Math.round(w * x1);
    for (let x = a; x <= b; x++) {
      const t = (x - a) / (b - a);
      ret(p, x, teto + Math.round(4 * t * (1 - t) * barriga), 1, 1, "#0d1330");
    }
  }
  const mesa = Math.round(h * 0.905);
  const fimDaMesa = Math.round(w * 0.5);
  ret(p, 0, mesa, fimDaMesa, h - mesa, "#04050f");
  ret(p, 0, mesa, fimDaMesa, 2, "#10173a");
  ret(p, 0, mesa, fimDaMesa, 1, "#2c3d85");
  // monitor de costas, com a luz da tela vazando
  const mx = Math.round(w * 0.07);
  ret(p, mx, mesa - 24, 34, 20, "#070a1c");
  ret(p, mx + 34, mesa - 24, 1, 20, "#4c7be0");
  halo(p, mx + 38, mesa - 14, 1, 7, "#4c7be0", 3);
  ret(p, mx + 14, mesa - 4, 6, 4, "#070a1c");
  ret(p, mx + 9, mesa - 1, 16, 1, "#0d1330");
  // teclado
  const kx = Math.round(w * 0.2);
  ret(p, kx, mesa - 3, 26, 3, "#1a2350");
  for (let i = 1; i < 25; i += 2) ret(p, kx + i, mesa - 2, 1, 1, "#4c5fa8");
  // caneca com fumaça
  const cx2 = Math.round(w * 0.31);
  ret(p, cx2, mesa - 7, 6, 7, "#c75a7a");
  ret(p, cx2 + 6, mesa - 5, 2, 3, "#c75a7a");
  ret(p, cx2 + 1, mesa - 7, 4, 1, "#3a1c1c");
  ret(p, cx2 + 2, mesa - 10, 1, 2, "#8fb4ff66");
  ret(p, cx2 + 3, mesa - 13, 1, 2, "#8fb4ff44");
  // plantinha
  const vx = Math.round(w * 0.4);
  ret(p, vx, mesa - 5, 7, 5, "#7a4a34");
  disco(p, vx + 3, mesa - 9, 4, "#2f8f6b");
  disco(p, vx + 1, mesa - 12, 2, "#3fae82");
  ret(p, vx + 5, mesa - 14, 1, 4, "#4cd6a0");

  return { fundo, meio, frente };
}

// Borda de rocha em degraus: preenche de `y` para baixo (ou para cima) com um contorno irregular.
const rocha = (c: Ctx, w: number, y: number, amp: number, cor: string, semente: number, paraCima = false, h = 400) => {
  for (let x = 0; x < w; x += 2) {
    const o = Math.round((Math.sin(x * 0.07 + semente) * 0.5 + Math.sin(x * 0.19 + semente * 2) * 0.3 + Math.sin(x * 0.031 + semente * 3) * 0.6) * amp);
    if (paraCima) ret(c, x, 0, 2, Math.max(1, y + o), cor);
    else ret(c, x, y + o, 2, h, cor);
  }
};

const tres = (w: number, h: number) => {
  const telas = [nova(w, h), nova(w, h), nova(w, h)];
  const [f, m, p] = telas.map((t) => t.getContext("2d")!);
  return { camadas: { fundo: telas[0], meio: telas[1], frente: telas[2] }, f, m, p };
};

// ---------- Ato 2: a galeria dourada, onde ficam os clientes ----------
function galeria(w: number, h: number): Camadas {
  const { camadas, f, m, p } = tres(w, h);
  const rnd = sorteio(41);
  ["#1a1208", "#17100a", "#140e07", "#110c06", "#0d0904"].forEach((cor, i, l) =>
    ret(f, 0, (i * h) / l.length, w, h / l.length + 1, cor),
  );
  for (let i = 0; i < 260; i++) ret(f, rnd() * w, rnd() * h, 2 + rnd() * 5, 1, rnd() < 0.5 ? "#1f160b" : "#0f0a05");
  // veios de ouro na rocha
  for (let v = 0; v < 11; v++) {
    let x = rnd() * w;
    let y = rnd() * h * 0.9;
    const dir = rnd() < 0.5 ? 1 : -1;
    for (let i = 0; i < 40 + rnd() * 50; i++) {
      ret(f, x, y, 1, 1, rnd() < 0.16 ? "#f2c14e" : "#6b4d17");
      if (rnd() < 0.3) ret(f, x + 1, y, 1, 1, "#4a3510");
      x += dir * (rnd() < 0.7 ? 1 : 0);
      y += rnd() < 0.55 ? 1 : 0;
    }
  }
  // arcadas, como vitrines na parede
  const larg = Math.round(w * 0.13);
  for (let k = 0; k < 6; k++) {
    const x = Math.round(w * (0.02 + k * 0.19));
    const topo = Math.round(h * 0.3);
    const base = Math.round(h * 0.8);
    disco(f, x + larg / 2, topo, Math.round(larg / 2) + 2, "#3a2a10");
    ret(f, x - 2, topo, larg + 4, base - topo, "#3a2a10");
    disco(f, x + larg / 2, topo, Math.round(larg / 2), "#1c1408");
    ret(f, x, topo, larg, base - topo, "#1c1408");
    halo(f, x + larg / 2, topo + 6, 2, Math.round(larg / 2) - 3, "#2a1d0e", 3);
    ret(f, x - 4, base, larg + 8, 3, "#4a3510");
  }
  // meio: colunas, lanternas, piso
  const piso = Math.round(h * 0.9);
  for (const fx of [0.005, 0.475, 0.975]) {
    const x = Math.round(w * fx);
    ret(m, x, Math.round(h * 0.06), 12, piso, "#241a0c");
    ret(m, x, Math.round(h * 0.06), 2, piso, "#3a2a10");
    ret(m, x + 10, Math.round(h * 0.06), 2, piso, "#160f07");
    ret(m, x - 3, Math.round(h * 0.06), 18, 5, "#3a2a10");
    ret(m, x - 3, piso - 5, 18, 5, "#3a2a10");
  }
  for (const fx of [0.3, 0.62, 0.86]) {
    const x = Math.round(w * fx);
    const y = Math.round(h * (0.14 + rnd() * 0.06));
    for (let i = 0; i < y; i += 2) ret(m, x, i, 1, 1, "#6b4d17");
    halo(m, x, y + 4, 4, 15, "#ffb347", 4);
    halo(m, x, y + 4, 3, 8, "#ffb347", 2);
    ret(m, x - 3, y, 7, 9, "#b8862b");
    ret(m, x - 2, y + 2, 5, 5, "#fff3c4");
    ret(m, x - 4, y - 1, 9, 1, "#6b4d17");
    ret(m, x - 4, y + 9, 9, 1, "#6b4d17");
  }
  ret(m, 0, piso, w, h - piso, "#0d0904");
  ret(m, 0, piso, w, 1, "#4a3510");
  for (let x = 0; x < w; x += 18) ret(m, x, piso + 1, 1, 3, "#241a0c");
  // frente: trilho com a vagoneta de ouro, caixotes, correntes e teto de pedra
  rocha(p, w, Math.round(h * 0.035), 4, "#080502", 3, true);
  for (const fx of [0.18, 0.72]) {
    const x = Math.round(w * fx);
    for (let i = 0; i < h * 0.16; i += 3) ret(p, x + (i % 6 === 0 ? 0 : 1), i, 2, 2, "#3a2a10");
  }
  const t1 = Math.round(h * 0.94);
  for (let x = 0; x < w * 0.52; x += 9) ret(p, x, t1 - 1, 3, h * 0.05, "#2a1d0e");
  ret(p, 0, t1, w * 0.52, 2, "#6b4d17");
  ret(p, 0, t1 + Math.round(h * 0.03), w * 0.52, 2, "#6b4d17");
  const vx = Math.round(w * 0.1);
  ret(p, vx, t1 - 17, 34, 13, "#3a2a10");
  ret(p, vx + 3, t1 - 4, 28, 3, "#2a1d0e");
  ret(p, vx, t1 - 17, 34, 2, "#6b4d17");
  for (let i = 0; i < 22; i++) {
    const dx = rnd() * 28;
    ret(p, vx + 3 + dx, t1 - 19 - Math.max(0, 6 - Math.abs(dx - 14) * 0.45) * rnd(), 2, 2, rnd() < 0.3 ? "#ffe6a3" : "#f2c14e");
  }
  disco(p, vx + 7, t1 - 1, 3, "#160f07");
  disco(p, vx + 27, t1 - 1, 3, "#160f07");
  ret(p, vx + 6, t1 - 2, 3, 3, "#6b4d17");
  ret(p, vx + 26, t1 - 2, 3, 3, "#6b4d17");
  for (const [fx, tam] of [[0.33, 14], [0.4, 10]] as const) {
    const x = Math.round(w * fx);
    ret(p, x, t1 - tam, tam + 2, tam, "#2a1d0e");
    ret(p, x, t1 - tam, tam + 2, 1, "#6b4d17");
    for (let i = 2; i < tam; i += 4) ret(p, x + 1, t1 - tam + i, tam, 1, "#1f160b");
  }
  return camadas;
}

// ---------- Ato 3: o laboratório dos produtos ----------
function laboratorio(w: number, h: number): Camadas {
  const { camadas, f, m, p } = tres(w, h);
  const rnd = sorteio(57);
  ["#071922", "#06151d", "#05121a", "#040f15", "#030b10"].forEach((cor, i, l) =>
    ret(f, 0, (i * h) / l.length, w, h / l.length + 1, cor),
  );
  // janelão em grade, com tanques distantes atrás
  const jx = Math.round(w * 0.08);
  const jy = Math.round(h * 0.1);
  const jw = Math.round(w * 0.86);
  const jh = Math.round(h * 0.62);
  ret(f, jx, jy, jw, jh, "#07202b");
  for (let i = 0; i < 9; i++) {
    const x = jx + rnd() * jw;
    const alt = jh * (0.25 + rnd() * 0.5);
    ret(f, x, jy + jh - alt, 10 + rnd() * 16, alt, "#092a36");
    ret(f, x, jy + jh - alt, 10, 1, "#0f3d4c");
  }
  for (let i = 0; i < 40; i++) ret(f, jx + rnd() * jw, jy + rnd() * jh, 1, 1, "#2a9d92");
  for (let x = jx; x <= jx + jw; x += 30) ret(f, x, jy, 2, jh, "#0e2a38");
  for (let y = jy; y <= jy + jh; y += 22) ret(f, jx, y, jw, 2, "#0e2a38");
  ret(f, jx - 2, jy - 2, jw + 4, 2, "#16404f");
  ret(f, jx - 2, jy + jh, jw + 6, 3, "#16404f");
  // meio: tanques de vidro, bancada ao fundo, piso
  const piso = Math.round(h * 0.9);
  for (const [fx, larg, cheio] of [[0.47, 16, 0.55], [0.87, 20, 0.7], [0.955, 14, 0.4]] as const) {
    const x = Math.round(w * fx);
    const topo = Math.round(h * 0.36);
    ret(m, x - 2, topo - 4, larg + 4, 4, "#16404f");
    ret(m, x - 2, piso - 5, larg + 4, 5, "#16404f");
    ret(m, x, topo, larg, piso - 5 - topo, "#0b3440");
    const nivel = topo + (piso - 5 - topo) * (1 - cheio);
    ret(m, x, nivel, larg, piso - 5 - nivel, "#17695f");
    for (let i = 0; i < larg; i += 2) ret(m, x + i, nivel + ((i / 2) % 2), 1, 1, "#4cd6c9");
    for (let i = 0; i < 9; i++) ret(m, x + 2 + rnd() * (larg - 4), nivel + 3 + rnd() * (piso - 10 - nivel), 1, 1, "#9ff0e8");
    ret(m, x, topo, 1, piso - 5 - topo, "#2a9d92");
    ret(m, x + 2, topo + 2, 1, piso - 12 - topo, "#9ff0e844");
    ret(m, x + larg - 1, topo, 1, piso - 5 - topo, "#16404f");
  }
  for (const [x0, x1, barriga] of [[0.02, 0.44, 22], [0.5, 0.86, 14], [0.6, 1.02, 26]] as const) {
    const a = Math.round(w * x0);
    const b = Math.round(w * x1);
    for (let x = a; x <= b; x++) {
      const t = (x - a) / (b - a);
      ret(m, x, Math.round(h * 0.03 + 4 * t * (1 - t) * barriga), 1, 2, "#0e2a38");
    }
  }
  ret(m, 0, piso, w, h - piso, "#030b10");
  ret(m, 0, piso, w, 1, "#16404f");
  for (let x = 6; x < w; x += 16) ret(m, x, piso + 2, 8, 1, "#0a1f2b");
  // frente: canos com registro em cima, bancada com vidraria embaixo
  const cano = Math.round(h * 0.045);
  ret(p, 0, cano - 6, w, 7, "#0a1f2b");
  ret(p, 0, cano - 6, w, 1, "#16404f");
  ret(p, 0, cano, w, 1, "#040f15");
  for (let x = 30; x < w; x += 70) {
    ret(p, x, cano - 8, 5, 11, "#16404f");
    if ((x / 70) % 2 < 1) {
      ret(p, x + 2, cano + 3, 1, 6, "#16404f");
      disco(p, x + 2, cano + 11, 3, "#2a9d92");
      disco(p, x + 2, cano + 11, 1, "#0a1f2b");
    }
  }
  const mesa = Math.round(h * 0.905);
  const fim = Math.round(w * 0.5);
  ret(p, 0, mesa, fim, h - mesa, "#020a0e");
  ret(p, 0, mesa, fim, 2, "#0e2a38");
  ret(p, 0, mesa, fim, 1, "#2a9d92");
  const bx = Math.round(w * 0.06); // erlenmeyer
  for (let i = 0; i < 12; i++) ret(p, bx + 6 - i / 2, mesa - 1 - (12 - i), i + 2, 1, i > 5 ? "#17695f" : "#0b3440");
  ret(p, bx + 5, mesa - 19, 3, 7, "#0b3440");
  ret(p, bx + 4, mesa - 20, 5, 1, "#9ff0e8");
  ret(p, bx + 6, mesa - 23, 1, 1, "#9ff0e8");
  ret(p, bx + 8, mesa - 26, 1, 1, "#9ff0e888");
  const px2 = Math.round(w * 0.16); // planta do projeto
  ret(p, px2, mesa - 15, 30, 14, "#0e2a38");
  ret(p, px2, mesa - 15, 30, 1, "#2a9d92");
  for (let i = 0; i < 4; i++) ret(p, px2 + 3, mesa - 12 + i * 3, 8 + rnd() * 16, 1, "#4cd6c9");
  disco(p, px2 + 24, mesa - 6, 3, "#16404f");
  const ex = Math.round(w * 0.31); // engrenagem
  disco(p, ex, mesa - 7, 6, "#16404f");
  disco(p, ex, mesa - 7, 2, "#020a0e");
  for (let g = 0; g < 8; g++) ret(p, ex + Math.cos((g * Math.PI) / 4) * 7 - 1, mesa - 7 + Math.sin((g * Math.PI) / 4) * 7 - 1, 2, 2, "#16404f");
  const tx = Math.round(w * 0.4); // tubos de ensaio
  for (let i = 0; i < 4; i++) {
    ret(p, tx + i * 5, mesa - 12, 3, 11, "#0b3440");
    ret(p, tx + i * 5, mesa - 4 - i * 2, 3, 3 + i * 2, ["#4cd6c9", "#b794ff", "#f2c14e", "#ff9bd0"][i]);
  }
  ret(p, tx - 2, mesa - 5, 23, 1, "#16404f");
  return camadas;
}

// ---------- Ato 4: a sala de máquinas ----------
function maquinas(w: number, h: number): Camadas {
  const { camadas, f, m, p } = tres(w, h);
  const rnd = sorteio(71);
  ["#170926", "#130720", "#10061a", "#0c0414", "#08030e"].forEach((cor, i, l) =>
    ret(f, 0, (i * h) / l.length, w, h / l.length + 1, cor),
  );
  for (let x = 0; x < w; x += 34) ret(f, x, 0, 1, h, "#1a0b2b");
  // exaustor
  const vx = Math.round(w * 0.2);
  const vy = Math.round(h * 0.24);
  const vr = Math.round(h * 0.13);
  disco(f, vx, vy, vr + 3, "#251040");
  disco(f, vx, vy, vr, "#0c0414");
  for (let g = 0; g < 4; g++) {
    const a = (g * Math.PI) / 2 + 0.4;
    for (let i = 3; i < vr - 1; i++) {
      ret(f, vx + Math.cos(a) * i, vy + Math.sin(a) * i, 3, 3, "#251040");
    }
  }
  disco(f, vx, vy, 3, "#3a1c5a");
  // fileira de racks ao fundo
  const base = Math.round(h * 0.66);
  for (let x = 4; x < w; x += 15) {
    const alt = 30 + Math.floor(rnd() * 10);
    ret(f, x, base - alt, 12, alt, "#160a26");
    ret(f, x, base - alt, 12, 1, "#2a1245");
    for (let y = base - alt + 3; y < base - 2; y += 3) {
      if (rnd() < 0.6) ret(f, x + 2, y, 1, 1, ["#e06bd0", "#7ee0a1", "#f2c14e", "#7fd1ff"][Math.floor(rnd() * 4)]);
      if (rnd() < 0.3) ret(f, x + 4 + Math.floor(rnd() * 5), y, 2, 1, "#3a1c5a");
    }
  }
  ret(f, 0, base, w, h - base, "#0c0414");
  // meio: racks altos nas bordas, feixes de cabo, passarela
  const piso = Math.round(h * 0.9);
  for (const [x0, larg] of [[0, Math.round(w * 0.05)], [Math.round(w * 0.945), Math.round(w * 0.06)]] as const) {
    ret(m, x0, Math.round(h * 0.16), larg, piso, "#0d0516");
    ret(m, x0, Math.round(h * 0.16), larg, 1, "#3a1c5a");
    for (let y = Math.round(h * 0.18); y < piso - 3; y += 5) {
      ret(m, x0 + 2, y, larg - 4, 3, "#160a26");
      ret(m, x0 + 3, y + 1, 1, 1, rnd() < 0.5 ? "#e06bd0" : "#7ee0a1");
      if (rnd() < 0.5) ret(m, x0 + 6, y + 1, 1, 1, "#f2c14e");
    }
  }
  for (const [x0, x1, barriga, cor] of [
    [0.03, 0.5, 30, "#251040"],
    [0.1, 0.62, 20, "#3a1c5a"],
    [0.44, 0.97, 34, "#251040"],
    [0.52, 0.9, 16, "#1a0b2b"],
  ] as const) {
    const a = Math.round(w * x0);
    const b = Math.round(w * x1);
    for (let x = a; x <= b; x++) {
      const t = (x - a) / (b - a);
      ret(m, x, Math.round(h * 0.02 + 4 * t * (1 - t) * barriga), 1, 2, cor);
    }
  }
  const corr = Math.round(h * 0.83);
  ret(m, 0, corr, w, 1, "#3a1c5a");
  ret(m, 0, corr + 4, w, 1, "#251040");
  for (let x = 8; x < w; x += 20) ret(m, x, corr, 1, piso - corr, "#251040");
  ret(m, 0, piso, w, h - piso, "#08030e");
  ret(m, 0, piso, w, 1, "#e06bd0");
  // frente: duto no teto, piso em grade, placa de aviso
  const duto = Math.round(h * 0.05);
  ret(p, 0, 0, w, duto, "#0a0412");
  ret(p, 0, duto, w, 1, "#3a1c5a");
  for (let x = 10; x < w; x += 24) {
    ret(p, x, 2, 1, duto - 3, "#1a0b2b");
    ret(p, x + 3, duto - 3, 1, 1, "#3a1c5a");
  }
  const grade = Math.round(h * 0.925);
  ret(p, 0, grade, w * 0.54, h - grade, "#06020a");
  ret(p, 0, grade, w * 0.54, 1, "#3a1c5a");
  for (let x = 0; x < w * 0.54; x += 4) for (let y = grade + 3; y < h; y += 4) ret(p, x + ((y / 4) % 2) * 2, y, 2, 1, "#1a0b2b");
  listras(p, 0, grade - 3, Math.round(w * 0.2), 3);
  const sx = Math.round(w * 0.26);
  for (let i = 0; i < 12; i++) ret(p, sx + 12 - i, grade - 16 + i, i * 2 + 1, 1, "#f2c14e");
  ret(p, sx + 12, grade - 12, 1, 5, "#1a1206");
  ret(p, sx + 12, grade - 6, 1, 1, "#1a1206");
  ret(p, sx + 11, grade - 4, 3, 4, "#251040");
  return camadas;
}

// ---------- Ato 5: as camadas do tempo ----------
function estratos(w: number, h: number): Camadas {
  const { camadas, f, m, p } = tres(w, h);
  const rnd = sorteio(89);
  const cores = ["#0f1e36", "#0d1a30", "#0b1629", "#091222", "#080f1c", "#070c16", "#050911"];
  ret(f, 0, 0, w, h, cores[0]);
  cores.forEach((cor, i) => {
    if (i > 0) rocha(f, w, (i * h) / cores.length, 3, cor, i * 1.7);
  });
  for (let i = 0; i < 300; i++) ret(f, rnd() * w, rnd() * h, 1 + rnd() * 3, 1, rnd() < 0.5 ? "#12233d" : "#060a13");
  // relíquias enterradas: disquete, monitor antigo, chaves de código, ossinho
  const reliquia = "#1c3557";
  for (let i = 0; i < 16; i++) {
    const x = Math.round(rnd() * (w - 16));
    const y = Math.round(h * (0.08 + rnd() * 0.8));
    const tipo = Math.floor(rnd() * 4);
    if (tipo === 0) {
      ret(f, x, y, 9, 9, reliquia);
      ret(f, x + 2, y, 5, 3, "#0b1629");
      ret(f, x + 2, y + 5, 5, 4, "#274a78");
    } else if (tipo === 1) {
      ret(f, x, y, 13, 10, reliquia);
      ret(f, x + 2, y + 2, 9, 6, "#0b1629");
      ret(f, x + 4, y + 10, 5, 2, reliquia);
      ret(f, x + 3, y + 4, 4, 1, "#274a78");
    } else if (tipo === 2) {
      for (let k = 0; k < 4; k++) {
        ret(f, x + 3 - k + (k > 1 ? (k - 1) * 2 - 1 : 0), y + k * 2, 1, 2, reliquia);
        ret(f, x + 8 + k - (k > 1 ? (k - 1) * 2 - 1 : 0), y + k * 2, 1, 2, reliquia);
      }
    } else {
      ret(f, x, y + 1, 10, 2, reliquia);
      disco(f, x, y + 2, 2, reliquia);
      disco(f, x + 10, y + 2, 2, reliquia);
    }
  }
  // meio: estalactites, estalagmites, escada de corda
  for (let x = 2; x < w; ) {
    const larg = 6 + Math.floor(rnd() * 12);
    const centro = (x + larg / 2) / w;
    const alt = Math.round((10 + rnd() * 36) * (centro > 0.5 && centro < 0.84 ? 0.35 : 1));
    for (let i = 0; i < alt; i++) {
      const meia = Math.max(1, Math.round((larg / 2) * (1 - i / alt)));
      ret(m, x + larg / 2 - meia, i, meia * 2, 1, "#060a13");
      ret(m, x + larg / 2 - meia, i, 1, 1, "#12233d");
    }
    x += larg + Math.floor(rnd() * 14);
  }
  const piso = Math.round(h * 0.91);
  for (let x = 4; x < w; ) {
    const larg = 6 + Math.floor(rnd() * 10);
    const centro = (x + larg / 2) / w;
    const alt = Math.round((8 + rnd() * 26) * (centro > 0.5 && centro < 0.84 ? 0.4 : 1));
    for (let i = 0; i < alt; i++) {
      const meia = Math.max(1, Math.round((larg / 2) * (1 - i / alt)));
      ret(m, x + larg / 2 - meia, piso - i, meia * 2, 1, "#060a13");
      ret(m, x + larg / 2 - meia, piso - i, 1, 1, "#12233d");
    }
    x += larg + 4 + Math.floor(rnd() * 22);
  }
  const ex = Math.round(w * 0.9);
  ret(m, ex, 0, 1, piso, "#3a2f24");
  ret(m, ex + 9, 0, 1, piso, "#3a2f24");
  for (let y = 6; y < piso; y += 7) ret(m, ex, y, 10, 1, "#5b4a38");
  rocha(m, w, piso, 2, "#050911", 5);
  // frente: moldura de caverna e cristais
  for (let y = 0; y < h; y += 2) {
    const e = Math.round(w * 0.022 + (Math.sin(y * 0.09) + Math.sin(y * 0.23 + 1)) * 5);
    const d = Math.round(w * 0.018 + (Math.sin(y * 0.11 + 2) + Math.sin(y * 0.27)) * 4);
    ret(p, 0, y, Math.max(1, e), 2, "#03060c");
    ret(p, w - Math.max(1, d), y, Math.max(1, d), 2, "#03060c");
  }
  rocha(p, w, Math.round(h * 0.03), 4, "#03060c", 9, true);
  for (const [fx, n] of [[0.05, 5], [0.34, 3], [0.46, 4]] as const) {
    const bx = Math.round(w * fx);
    halo(p, bx + n * 3, h * 0.93, 4, 16, "#7fd1ff", 4);
    for (let k = 0; k < n; k++) {
      const alt = 8 + Math.floor(rnd() * 14);
      const x = bx + k * 6 + Math.floor(rnd() * 3);
      for (let i = 0; i < alt; i++) {
        const meia = i < 3 ? i + 1 : 3;
        ret(p, x - meia + 3, h * 0.965 - alt + i, meia * 2 - 1, 1, i % 5 === 0 ? "#cdeeff" : k % 2 ? "#7fd1ff" : "#4a9fd0");
      }
    }
  }
  rocha(p, w * 0.52, Math.round(h * 0.955), 2, "#03060c", 13);
  return camadas;
}

// ---------- Ato 6: o fundo, com o núcleo aceso e um jardim ----------
function jardim(w: number, h: number): Camadas {
  const { camadas, f, m, p } = tres(w, h);
  const rnd = sorteio(101);
  ["#0d060b", "#130a10", "#1a0d14", "#24111a", "#301620"].forEach((cor, i, l) =>
    ret(f, 0, (i * h) / l.length, w, h / l.length + 1, cor),
  );
  // o núcleo, nascendo atrás do horizonte
  const sx = Math.round(w * 0.6);
  const sy = Math.round(h * 0.96);
  const sr = Math.round(h * 0.4);
  halo(f, sx, sy, sr + 2, sr + 26, "#5a2a2a", 4);
  halo(f, sx, sy, sr + 1, sr + 12, "#8a4636", 2);
  disco(f, sx, sy, sr, "#c7684f");
  disco(f, sx, sy, Math.round(sr * 0.8), "#e58a66");
  disco(f, sx, sy, Math.round(sr * 0.58), "#ffb38a");
  disco(f, sx, sy, Math.round(sr * 0.32), "#ffd9c2");
  for (let g = 200; g < 340; g += 10) {
    const a = (g * Math.PI) / 180;
    for (let i = sr + 30; i < sr + 60 + rnd() * 40; i += 3) ret(f, sx + Math.cos(a) * i, sy + Math.sin(a) * i, 1, 1, "#5a2a2a");
  }
  rocha(f, w, Math.round(h * 0.07), 6, "#0a0508", 2, true);
  rocha(f, w, Math.round(h * 0.8), 8, "#1f0f18", 4);
  // meio: árvores, casinha com a janela acesa, caixa de correio
  const chao = Math.round(h * 0.885);
  const arvore = (x: number, alt: number, copa: number) => {
    ret(m, x, chao - alt, 3, alt, "#1a0a12");
    disco(m, x + 1, chao - alt, copa, "#2a1420");
    disco(m, x - copa * 0.5, chao - alt + copa * 0.5, Math.round(copa * 0.7), "#2a1420");
    disco(m, x + copa * 0.7, chao - alt + copa * 0.4, Math.round(copa * 0.75), "#241019");
    for (let i = 0; i < 6; i++) ret(m, x - copa + rnd() * copa * 2, chao - alt - copa + rnd() * copa * 1.6, 1, 1, "#ffb38a");
  };
  arvore(Math.round(w * 0.03), 44, 15);
  arvore(Math.round(w * 0.46), 34, 12);
  arvore(Math.round(w * 0.53), 22, 8);
  arvore(Math.round(w * 0.965), 50, 17);
  const cx = Math.round(w * 0.12);
  ret(m, cx, chao - 22, 36, 22, "#2a1420");
  for (let i = 0; i < 12; i++) ret(m, cx - 4 + i * 2, chao - 22 - i, 44 - i * 4, 1, "#3a1c28");
  ret(m, cx + 6, chao - 15, 8, 8, "#ffd9c2");
  ret(m, cx + 9, chao - 15, 1, 8, "#3a1c28");
  ret(m, cx + 6, chao - 12, 8, 1, "#3a1c28");
  halo(m, cx + 10, chao - 11, 5, 11, "#ffb38a", 4);
  ret(m, cx + 22, chao - 13, 7, 13, "#1a0a12");
  ret(m, cx + 27, chao - 7, 1, 1, "#ffb38a");
  ret(m, cx + 26, chao - 36, 4, 7, "#3a1c28");
  ret(m, cx + 27, chao - 40, 1, 2, "#ffd9c244");
  ret(m, cx + 29, chao - 44, 1, 2, "#ffd9c233");
  const mx = Math.round(w * 0.39);
  ret(m, mx + 4, chao - 14, 2, 14, "#3a1c28");
  ret(m, mx, chao - 21, 11, 7, "#ff8f6b");
  ret(m, mx, chao - 21, 11, 1, "#ffd9c2");
  ret(m, mx + 11, chao - 24, 1, 6, "#3a1c28");
  ret(m, mx + 12, chao - 24, 3, 2, "#ffd9c2");
  ret(m, 0, chao, w, h - chao, "#1a0d14");
  ret(m, 0, chao, w, 1, "#5a2a3a");
  // frente: capim, flores, placa com envelope
  const base = Math.round(h * 0.95);
  ret(p, 0, base, w * 0.55, h - base, "#0a0508");
  for (let x = 0; x < w * 0.55; x += 2) {
    const alt = 2 + Math.floor(rnd() * 7);
    ret(p, x, base - alt, 1, alt, "#0a0508");
    if (rnd() < 0.07) ret(p, x, base - alt - 1, 2, 2, rnd() < 0.5 ? "#ffb38a" : "#ffd9c2");
  }
  for (let x = Math.round(w * 0.82); x < w; x += 2) {
    const alt = 2 + Math.floor(rnd() * 6);
    ret(p, x, h - alt - 2, 1, alt + 2, "#0a0508");
  }
  const px3 = Math.round(w * 0.045);
  ret(p, px3 + 12, base - 28, 2, 28, "#3a1c28");
  ret(p, px3, base - 44, 26, 17, "#5a2a3a");
  ret(p, px3 + 1, base - 43, 24, 15, "#1a0d14");
  ret(p, px3 + 5, base - 40, 16, 9, "#ffd9c2");
  for (let i = 0; i < 5; i++) {
    ret(p, px3 + 5 + i * 2, base - 40 + i, 1, 1, "#c7684f");
    ret(p, px3 + 20 - i * 2, base - 40 + i, 1, 1, "#c7684f");
  }
  return camadas;
}

// `semCodigo` poupa a pintura do ato cujas três camadas já vêm de imagem: ele recebe telas em branco.
export function pintarCenarios(
  w: number,
  h: number,
  semCodigo: (ato: number) => boolean = () => false
): Record<number, Camadas> {
  const pintar = (ato: number, pintor: (w: number, h: number) => Camadas): Camadas =>
    semCodigo(ato) ? { fundo: nova(w, h), meio: nova(w, h), frente: nova(w, h) } : pintor(w, h);
  return {
    0: pintar(0, superficie),
    1: pintar(1, oficina),
    2: pintar(2, galeria),
    3: pintar(3, laboratorio),
    4: pintar(4, maquinas),
    5: pintar(5, estratos),
    6: pintar(6, jardim),
  };
}

// --- arte pintada de verdade (arte.ts), com o código acima de reserva ---

export type NomeDaCamada = keyof Camadas;
export const NOMES_DAS_CAMADAS = ["fundo", "meio", "frente"] as const;
export type FonteDaCamada = { tipo: "imagem"; url: string } | { tipo: "codigo" };

// De onde vem a camada de um ato: do PNG do registro ou, sem registro, do código.
export function fonteDaCamada(
  ato: number,
  camada: NomeDaCamada,
  registro: Partial<Record<number, ArteDoAto>> = ARTE_DO_CENARIO
): FonteDaCamada {
  const url = registro[ato]?.[camada];
  return url ? { tipo: "imagem", url } : { tipo: "codigo" };
}

// Onde a imagem cai numa tela de w x h: cobre tudo sem deformar (como `object-fit: cover`),
// centrada na largura e ancorada embaixo; o que sobra é cortado dos lados ou de cima.
export function encaixeDaImagem(larguraDaImagem: number, alturaDaImagem: number, w: number, h: number) {
  const escala = Math.max(w / larguraDaImagem, h / alturaDaImagem);
  const largura = Math.max(w, Math.round(larguraDaImagem * escala));
  const altura = Math.max(h, Math.round(alturaDaImagem * escala));
  return { x: Math.floor((w - largura) / 2), y: h - altura, largura, altura };
}

// Troca o que há na tela da camada pela imagem, sem suavizar. Devolve false (e não toca na tela)
// se a imagem ainda não carregou ou veio quebrada: aí fica a versão em código.
export function pintarImagem(tela: HTMLCanvasElement, imagem: HTMLImageElement): boolean {
  if (!imagem.complete || !imagem.naturalWidth || !imagem.naturalHeight) return false;
  const c = tela.getContext("2d");
  if (!c) return false;
  const e = encaixeDaImagem(imagem.naturalWidth, imagem.naturalHeight, tela.width, tela.height);
  c.clearRect(0, 0, tela.width, tela.height);
  c.imageSmoothingEnabled = false;
  c.drawImage(imagem, e.x, e.y, e.largura, e.altura);
  return true;
}
