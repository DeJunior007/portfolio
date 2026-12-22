// A tela de verdade de cada projeto (print ou vídeo do produto), mostrada numa moldura em pixel.
// Projeto sem registro aqui mostra só o objeto 3D e o texto.
import { Texto } from "@/content/descida";

export interface Tela {
  moldura: "monitor" | "celular";
  video?: string; // "/descida/telas/<id>.webm", com "<id>.mp4" de reserva ao lado
  prints: string[]; // "/descida/telas/<id>-1.webp"...; o primeiro é o cartaz do vídeo
  alt: Texto; // descrição da tela, pt e en
}

// chave = id da parada do projeto (ouri, multivideos, wedding, shapei, learn, reelforge, tensura, magi, ledger)
export const TELAS: Partial<Record<string, Tela>> = {
  tensura: {
    moldura: "monitor",
    video: "/descida/telas/tensura.webm",
    prints: ["/descida/telas/tensura-1.webp", "/descida/telas/tensura-2.webp"],
    alt: {
      "pt-BR": "Site do Tensura SMP: a capa com o slime e a página de raças, com filtros e curvas de evolução",
      "en-US": "Tensura SMP website: the cover with the slime and the races page, with filters and evolution curves",
    },
  },
  ouri: {
    moldura: "monitor",
    video: "/descida/telas/ouri.webm",
    prints: ["/descida/telas/ouri-1.webp", "/descida/telas/ouri-2.webp"],
    alt: {
      "pt-BR": "Sistema da Ouri Joias com dados de demonstração: entregas da semana, ficha da cliente com ouro guardado, mostruário e fechamento do mês",
      "en-US": "Ouri Joias system with demo data: weekly deliveries, customer card with stored gold, showcase and monthly closing",
    },
  },
  multivideos: {
    moldura: "monitor",
    video: "/descida/telas/multivideos.webm",
    prints: ["/descida/telas/multivideos-1.webp", "/descida/telas/multivideos-2.webp"],
    alt: {
      "pt-BR": "Painel do MultiVideos com dados de demonstração: publicações do dia, grade de vídeos e calendário de posts",
      "en-US": "MultiVideos dashboard with demo data: posts of the day, video grid and post calendar",
    },
  },
  wedding: {
    moldura: "celular",
    video: "/descida/telas/wedding.webm",
    prints: ["/descida/telas/wedding-1.webp", "/descida/telas/wedding-2.webp"],
    alt: {
      "pt-BR": "Site de casamento no celular com um casal fictício: convite, confirmação de presença e escolha do presente em dinheiro",
      "en-US": "Wedding website on mobile with a fictional couple: invitation, RSVP and choosing a cash gift",
    },
  },
  shapei: {
    moldura: "celular",
    video: "/descida/telas/shapei.webm",
    prints: ["/descida/telas/shapei-1.webp", "/descida/telas/shapei-2.webp"],
    alt: {
      "pt-BR": "Shapei no celular: séries do treino marcadas com descanso contando e o almoço registrado a partir de uma frase",
      "en-US": "Shapei on mobile: workout sets checked with the rest timer running and lunch logged from a sentence",
    },
  },
  learn: {
    moldura: "monitor",
    video: "/descida/telas/learn.webm",
    prints: ["/descida/telas/learn-1.webp", "/descida/telas/learn-2.webp"],
    alt: {
      "pt-BR": "Assist-Learn: tarefas do dia com pontos, simulado de certo ou errado com placar e redação corrigida com comentários",
      "en-US": "Assist-Learn: daily tasks with points, a true or false mock test with a scoreboard and a graded essay with comments",
    },
  },
  magi: {
    moldura: "monitor",
    video: "/descida/telas/magi.webm",
    prints: ["/descida/telas/magi-1.webp", "/descida/telas/magi-2.webp"],
    alt: {
      "pt-BR": "HUD da Magi em pixel art: a Condessa anda pelo santuário, entre painéis do sistema, e responde num balão de fala",
      "en-US": "Magi HUD in pixel art: Condessa walks around the sanctuary, among system panels, and answers in a speech bubble",
    },
  },
  ledger: {
    moldura: "monitor",
    video: "/descida/telas/ledger.webm",
    prints: ["/descida/telas/ledger-1.webp", "/descida/telas/ledger-2.webp"],
    alt: {
      "pt-BR": "Painel do Ledger Distribuído no Grafana com carga de teste: transações por status, latência e fila de saída",
      "en-US": "Distributed Ledger dashboard in Grafana under test load: transactions by status, latency and outbox queue",
    },
  },
  reelforge: {
    moldura: "monitor",
    video: "/descida/telas/reelforge.webm",
    prints: ["/descida/telas/reelforge-1.webp", "/descida/telas/reelforge-2.webp"],
    alt: {
      "pt-BR": "Painel do ReelForge com dados de demonstração: a esteira do robô em seis etapas, temas aprovados e reprovados, o roteiro e o vídeo pronto",
      "en-US": "ReelForge dashboard with demo data: the bot's six-step assembly line, approved and rejected themes, the script and the finished video",
    },
  },
};
