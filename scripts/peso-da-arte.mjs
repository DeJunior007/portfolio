#!/usr/bin/env node
// Confere o peso e o formato da arte da descida antes de ela ir para o repositório.
// Uso: node scripts/peso-da-arte.mjs [pasta-base]   (padrão: public/descida)
// Sai com 1 e uma linha por problema, ou com 0 e um resumo curto.
// Só a biblioteca padrão do Node: o áudio é conferido lendo as caixas do
// MP4 (ISO BMFF) e os elementos do WebM (EBML/Matroska) direto do arquivo.

import { closeSync, fstatSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KB = 1024;
const MB = 1024 * 1024;

const TETO_DO_MODELO = 600 * KB;
const TETO_DA_SOMA_DOS_MODELOS = 6 * MB;
const TETO_DO_VIDEO = 1.5 * MB;
const TETO_DO_PRINT = 150 * KB;

const EXT_DE_MODELO = [".glb"];
const EXT_DE_VIDEO = [".webm", ".mp4"];
const EXT_DE_PRINT = [".webp", ".png", ".jpg"];
const EXT_DE_CENARIO = [".png"];

// Material de teste: fica fora de todas as regras.
const PREFIXO_IGNORADO = "_exemplo-";

// Teto do que vai para a memória de uma vez (o `moov` e o `Tracks` são pequenos).
const TETO_DE_LEITURA = 32 * MB;

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ? resolve(process.argv[2]) : join(raiz, "public", "descida");

const problemas = [];

function mostra(caminho) {
  const curto = relative(process.cwd(), caminho);
  return curto && !curto.startsWith("..") ? curto : caminho;
}

function peso(bytes) {
  if (bytes >= MB) return `${(bytes / MB).toFixed(2)} MB`;
  return `${(bytes / KB).toFixed(1)} KB`;
}

// Arquivos da pasta com uma das extensões. Pasta que não existe conta como vazia.
function lista(pasta, extensoes) {
  let nomes;
  try {
    nomes = readdirSync(pasta);
  } catch (erro) {
    if (erro.code === "ENOENT") return [];
    problemas.push(`não consegui ler a pasta ${mostra(pasta)} (${erro.code ?? erro.message})`);
    return [];
  }
  const achados = [];
  for (const nome of nomes.sort()) {
    if (nome.startsWith(PREFIXO_IGNORADO)) continue;
    const ext = extname(nome).toLowerCase();
    if (!extensoes.includes(ext)) continue;
    const caminho = join(pasta, nome);
    let info;
    try {
      info = statSync(caminho);
    } catch (erro) {
      problemas.push(`não consegui ler ${mostra(caminho)} (${erro.code ?? erro.message})`);
      continue;
    }
    if (!info.isFile()) continue;
    achados.push({ nome, ext, caminho, bytes: info.size, semExt: nome.slice(0, -ext.length) });
  }
  return achados;
}

function soma(arquivos) {
  return arquivos.reduce((total, arquivo) => total + arquivo.bytes, 0);
}

function confereTeto(arquivos, teto, oQue) {
  for (const arquivo of arquivos) {
    if (arquivo.bytes > teto) {
      problemas.push(
        `${oQue} acima do teto: ${mostra(arquivo.caminho)} tem ${peso(arquivo.bytes)} (máximo ${peso(teto)})`,
      );
    }
  }
}

// ---------- leitura de arquivo ----------

function leTrecho(fd, posicao, tamanho) {
  if (tamanho > TETO_DE_LEITURA) throw new Error("trecho grande demais");
  const trecho = Buffer.alloc(tamanho);
  let lido = 0;
  while (lido < tamanho) {
    const n = readSync(fd, trecho, lido, tamanho - lido, posicao + lido);
    if (n === 0) break;
    lido += n;
  }
  return trecho.subarray(0, lido);
}

function leTrechoInteiro(fd, posicao, tamanho) {
  const trecho = leTrecho(fd, posicao, tamanho);
  if (trecho.length !== tamanho) throw new Error("arquivo cortado");
  return trecho;
}

// ---------- MP4 (ISO BMFF) ----------

// Cabeçalho de uma caixa: 4 bytes de tamanho + 4 de tipo; tamanho 1 = tamanho
// de 64 bits logo depois; tamanho 0 = vai até o fim de quem a contém.
function cabecalhoDeCaixa(trecho, sobra) {
  if (trecho.length < 8) throw new Error("caixa cortada");
  let tamanho = trecho.readUInt32BE(0);
  const tipo = trecho.toString("latin1", 4, 8);
  let cabecalho = 8;
  if (tamanho === 1) {
    if (trecho.length < 16) throw new Error("caixa cortada");
    tamanho = Number(trecho.readBigUInt64BE(8));
    cabecalho = 16;
  } else if (tamanho === 0) {
    tamanho = sobra;
  }
  if (tamanho < cabecalho || tamanho > sobra) throw new Error("tamanho de caixa inválido");
  return { tipo, tamanho, cabecalho };
}

// Caixas filhas dentro de um pedaço já carregado na memória.
function caixas(dados, inicio, fim) {
  const filhas = [];
  let posicao = inicio;
  while (posicao < fim) {
    const { tipo, tamanho, cabecalho } = cabecalhoDeCaixa(dados.subarray(posicao, fim), fim - posicao);
    filhas.push({ tipo, inicio: posicao + cabecalho, fim: posicao + tamanho });
    posicao += tamanho;
  }
  return filhas;
}

// Devolve os handler types das trilhas (`vide`, `soun`…). Lança se não der para ler.
function trilhasDoMp4(fd, total) {
  const tipos = [];
  let achouMoov = false;
  let posicao = 0;
  while (posicao < total) {
    const { tipo, tamanho, cabecalho } = cabecalhoDeCaixa(leTrecho(fd, posicao, 16), total - posicao);
    if (tipo === "moov") {
      achouMoov = true;
      const moov = leTrechoInteiro(fd, posicao + cabecalho, tamanho - cabecalho);
      for (const trak of caixas(moov, 0, moov.length)) {
        if (trak.tipo !== "trak") continue;
        const mdia = caixas(moov, trak.inicio, trak.fim).find((caixa) => caixa.tipo === "mdia");
        if (!mdia) throw new Error("trak sem mdia");
        const hdlr = caixas(moov, mdia.inicio, mdia.fim).find((caixa) => caixa.tipo === "hdlr");
        // hdlr: versão e flags (4) + pre_defined (4) + handler_type (4).
        if (!hdlr || hdlr.fim - hdlr.inicio < 12) throw new Error("mdia sem hdlr");
        tipos.push(moov.toString("latin1", hdlr.inicio + 8, hdlr.inicio + 12));
      }
    }
    posicao += tamanho;
  }
  if (!achouMoov || tipos.length === 0) throw new Error("nenhuma trilha encontrada");
  return tipos;
}

// ---------- WebM (EBML/Matroska) ----------

const ID_EBML = 0x1a45dfa3;
const ID_SEGMENT = 0x18538067;
const ID_TRACKS = 0x1654ae6b;
const ID_TRACK_ENTRY = 0xae;
const ID_TRACK_TYPE = 0x83;
const TRILHA_DE_AUDIO = 2;

// Cabeçalho de um elemento: ID (1 a 4 bytes, com o marcador) + tamanho (1 a 8
// bytes, sem o marcador). Tamanho com todos os bits ligados = desconhecido (null).
function cabecalhoDeElemento(trecho) {
  if (trecho.length < 1) throw new Error("elemento cortado");
  const largId = Math.clz32(trecho[0]) - 24 + 1;
  if (largId > 4 || trecho.length < largId + 1) throw new Error("ID inválido");
  let id = 0;
  for (let i = 0; i < largId; i += 1) id = id * 256 + trecho[i];

  const primeiro = trecho[largId];
  const largTam = Math.clz32(primeiro) - 24 + 1;
  if (largTam > 8 || trecho.length < largId + largTam) throw new Error("tamanho inválido");
  let tamanho = primeiro & (0xff >> largTam);
  let tudoLigado = tamanho === 0xff >> largTam;
  for (let i = 1; i < largTam; i += 1) {
    const byte = trecho[largId + i];
    if (byte !== 0xff) tudoLigado = false;
    tamanho = tamanho * 256 + byte;
  }
  return { id, tamanho: tudoLigado ? null : tamanho, cabecalho: largId + largTam };
}

// Elementos filhos dentro de um pedaço já carregado na memória.
function elementos(dados, inicio, fim) {
  const filhos = [];
  let posicao = inicio;
  while (posicao < fim) {
    const { id, tamanho, cabecalho } = cabecalhoDeElemento(dados.subarray(posicao, fim));
    if (tamanho === null || posicao + cabecalho + tamanho > fim) throw new Error("elemento inválido");
    filhos.push({ id, inicio: posicao + cabecalho, fim: posicao + cabecalho + tamanho });
    posicao += cabecalho + tamanho;
  }
  return filhos;
}

// Devolve o TrackType de cada trilha (1 = vídeo, 2 = áudio…). Lança se não der para ler.
function trilhasDoWebm(fd, total) {
  const tipos = [];
  let achouTracks = false;

  const ebml = cabecalhoDeElemento(leTrecho(fd, 0, 12));
  if (ebml.id !== ID_EBML || ebml.tamanho === null) throw new Error("não é EBML");
  let posicao = ebml.cabecalho + ebml.tamanho;

  // Nível de cima: pula o que não for o Segment.
  let fimDoSegment = -1;
  while (posicao < total) {
    const { id, tamanho, cabecalho } = cabecalhoDeElemento(leTrecho(fd, posicao, 12));
    posicao += cabecalho;
    if (id === ID_SEGMENT) {
      fimDoSegment = tamanho === null ? total : posicao + tamanho;
      break;
    }
    if (tamanho === null) throw new Error("elemento sem tamanho fora do Segment");
    posicao += tamanho;
  }
  if (fimDoSegment < 0 || fimDoSegment > total) throw new Error("Segment ausente ou cortado");

  while (posicao < fimDoSegment) {
    const { id, tamanho, cabecalho } = cabecalhoDeElemento(leTrecho(fd, posicao, 12));
    posicao += cabecalho;
    if (tamanho === null) {
      // Cluster de tamanho desconhecido (gravação ao vivo): só serve se o Tracks já passou.
      if (achouTracks) break;
      throw new Error("elemento sem tamanho antes do Tracks");
    }
    if (posicao + tamanho > fimDoSegment) throw new Error("elemento passa do fim do Segment");
    if (id === ID_TRACKS) {
      achouTracks = true;
      const tracks = leTrechoInteiro(fd, posicao, tamanho);
      for (const entrada of elementos(tracks, 0, tracks.length)) {
        if (entrada.id !== ID_TRACK_ENTRY) continue;
        const tipo = elementos(tracks, entrada.inicio, entrada.fim).find((filho) => filho.id === ID_TRACK_TYPE);
        const largura = tipo ? tipo.fim - tipo.inicio : 0;
        if (largura < 1 || largura > 6) throw new Error("TrackEntry sem TrackType");
        tipos.push(tracks.readUIntBE(tipo.inicio, largura));
      }
    }
    posicao += tamanho;
  }
  if (!achouTracks || tipos.length === 0) throw new Error("nenhuma trilha encontrada");
  return tipos;
}

// ---------- regra do áudio ----------

function confereAudio(video) {
  let fd;
  try {
    fd = openSync(video.caminho, "r");
    const total = fstatSync(fd).size;
    const temAudio =
      video.ext === ".mp4"
        ? trilhasDoMp4(fd, total).includes("soun")
        : trilhasDoWebm(fd, total).includes(TRILHA_DE_AUDIO);
    if (temAudio) problemas.push(`vídeo com faixa de áudio: ${mostra(video.caminho)} (exporte sem som)`);
  } catch {
    problemas.push(`não consegui conferir o áudio de ${mostra(video.caminho)}`);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

// ---------- as regras ----------

const modelos = lista(join(base, "modelos"), EXT_DE_MODELO);
const videos = lista(join(base, "telas"), EXT_DE_VIDEO);
const prints = lista(join(base, "telas"), EXT_DE_PRINT);
const cenario = lista(join(base, "cenario"), EXT_DE_CENARIO); // sem teto: entra só no resumo

// 1. Peças 3D: teto por arquivo e teto da soma.
confereTeto(modelos, TETO_DO_MODELO, "modelo");
if (soma(modelos) > TETO_DA_SOMA_DOS_MODELOS) {
  problemas.push(
    `soma dos modelos acima do teto: ${modelos.length} arquivos em ${mostra(join(base, "modelos"))} somam ${peso(soma(modelos))} (máximo ${peso(TETO_DA_SOMA_DOS_MODELOS)})`,
  );
}

// 2 e 3. Vídeos e prints: teto por arquivo.
confereTeto(videos, TETO_DO_VIDEO, "vídeo");
confereTeto(prints, TETO_DO_PRINT, "print");

// 4. Nenhum vídeo com faixa de áudio.
for (const video of videos) confereAudio(video);

// 5. Todo .webm tem o .mp4 de mesmo nome ao lado, e vice-versa.
const nomesDe = (ext) => new Set(videos.filter((video) => video.ext === ext).map((video) => video.semExt));
const parDe = { ".webm": ".mp4", ".mp4": ".webm" };
for (const video of videos) {
  const par = parDe[video.ext];
  if (!nomesDe(par).has(video.semExt)) {
    problemas.push(`vídeo sem par: ${mostra(video.caminho)} não tem o ${video.semExt}${par} ao lado`);
  }
}

if (problemas.length > 0) {
  for (const problema of problemas) console.error(`✗ ${problema}`);
  console.error(`peso da arte: ${problemas.length} problema(s) em ${mostra(base)}`);
  process.exitCode = 1;
} else {
  const linha = (rotulo, arquivos) => `${rotulo} ${arquivos.length} (${peso(soma(arquivos))})`;
  console.log(
    `peso da arte ok em ${mostra(base)}: ${[
      linha("modelos", modelos),
      linha("vídeos", videos),
      linha("prints", prints),
      linha("cenário", cenario),
    ].join(" · ")}`,
  );
}
