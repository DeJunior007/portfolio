// Conteúdo da experiência "A descida". Fonte: vault (projetos/), fatos do currículo
// (decisoes/2026-12-11-fatos-do-curriculo.md) e o inventário de projetos.
// Regra: nada de emprego "atual", RAG só como projeto pessoal, SQS nunca como AWS SQS.

export type Idioma = "pt-BR" | "en-US";
export type Texto = Record<Idioma, string>;

export type AnimacaoCondessa =
  | "idle"
  | "acenar"
  | "happy"
  | "thinking"
  | "orgulhosa"
  | "alert"
  | "pulinho"
  | "listening";

export interface Ato {
  id: number;
  rotulo: Texto;
  cor: string;
  fundo: string;
  fala: Texto;
  animacao: AnimacaoCondessa;
}

export interface Parada {
  id: string;
  ato: number;
  tipo: "capa" | "cartao" | "fim";
  titulo: Texto;
  texto: Texto;
  itens?: Texto[];
  tags?: string[];
  destaque?: Texto;
  periodo?: Texto;
  link?: { href: string; rotulo: Texto };
}

export const PESSOA = {
  nome: "Deilton Pedro Junior",
  papel: { "pt-BR": "Desenvolvedor Full Stack", "en-US": "Full Stack Developer" } as Texto,
  email: "deiltonp74@gmail.com",
  github: "https://github.com/DeJunior007",
  linkedin: "https://www.linkedin.com/in/deilton-pedro/",
  whatsapp: "https://wa.me/5514982280039",
};

export const ATOS: Ato[] = [
  {
    id: 0,
    rotulo: { "pt-BR": "Abertura", "en-US": "Opening" },
    cor: "#b794ff",
    fundo: "#0a0716",
    fala: {
      "pt-BR": "Oi! Eu sou a Condessa. Desce comigo que eu te mostro o que o Deilton construiu.",
      "en-US": "Hi! I'm Condessa. Come down with me and I'll show you what Deilton has built.",
    },
    animacao: "acenar",
  },
  {
    id: 1,
    rotulo: { "pt-BR": "Quem", "en-US": "Who" },
    cor: "#8fb4ff",
    fundo: "#080b1c",
    fala: {
      "pt-BR": "Esse é o Deilton. Começou em 2022 e não parou mais.",
      "en-US": "This is Deilton. He started in 2022 and never stopped.",
    },
    animacao: "listening",
  },
  {
    id: 2,
    rotulo: { "pt-BR": "Clientes em produção", "en-US": "Clients in production" },
    cor: "#f2c14e",
    fundo: "#140e07",
    fala: {
      "pt-BR": "Isso aqui roda de verdade, com gente usando todo dia.",
      "en-US": "All of this is live, with people using it every day.",
    },
    animacao: "orgulhosa",
  },
  {
    id: 3,
    rotulo: { "pt-BR": "Produtos próprios", "en-US": "Own products" },
    cor: "#4cd6c9",
    fundo: "#05121a",
    fala: {
      "pt-BR": "Agora os produtos dele. O meu favorito sou eu, claro.",
      "en-US": "Now his own products. My favorite one is me, obviously.",
    },
    animacao: "happy",
  },
  {
    id: 4,
    rotulo: { "pt-BR": "A máquina", "en-US": "The machine" },
    cor: "#e06bd0",
    fundo: "#10061a",
    fala: {
      "pt-BR": "Aqui embaixo fica a máquina. A Ayanami trabalha aqui; eu só apareço na frente.",
      "en-US": "The machine lives down here. Ayanami works here; I'm just the face.",
    },
    animacao: "thinking",
  },
  {
    id: 5,
    rotulo: { "pt-BR": "Trajetória", "en-US": "Journey" },
    cor: "#7fd1ff",
    fundo: "#070c16",
    fala: {
      "pt-BR": "Quanto mais fundo, mais antigo. Foi assim que ele chegou até aqui.",
      "en-US": "The deeper we go, the older it gets. This is how he got here.",
    },
    animacao: "alert",
  },
  {
    id: 6,
    rotulo: { "pt-BR": "Contato", "en-US": "Contact" },
    cor: "#ffb38a",
    fundo: "#130a10",
    fala: {
      "pt-BR": "Chegamos! Gostou do passeio? Chama ele.",
      "en-US": "We made it! Enjoyed the ride? Get in touch with him.",
    },
    animacao: "pulinho",
  },
];

export const PARADAS: Parada[] = [
  {
    id: "capa",
    ato: 0,
    tipo: "capa",
    titulo: { "pt-BR": PESSOA.nome, "en-US": PESSOA.nome },
    texto: {
      "pt-BR": "Construo o produto, os serviços que ele usa e a infraestrutura por baixo.",
      "en-US": "I build the product, the services it depends on and the infrastructure underneath.",
    },
  },
  {
    id: "quem",
    ato: 1,
    tipo: "cartao",
    titulo: { "pt-BR": "Em tecnologia desde 2022", "en-US": "In tech since 2022" },
    texto: {
      "pt-BR":
        "Full stack com foco em arquitetura de serviços, processamento assíncrono e automação com IA. Do banco e da fila até a tela.",
      "en-US":
        "Full stack with a focus on service architecture, async processing and AI automation. From the database and the queue all the way to the UI.",
    },
    itens: [
      {
        "pt-BR": "Análise e Desenvolvimento de Sistemas · UniCesumar (previsão 02/2027)",
        "en-US": "Systems Analysis and Development · UniCesumar (expected 02/2027)",
      },
      { "pt-BR": "AWS Certified AI Practitioner (AIF-C01)", "en-US": "AWS Certified AI Practitioner (AIF-C01)" },
      { "pt-BR": "Português nativo · Inglês avançado", "en-US": "Native Portuguese · Advanced English" },
    ],
    tags: ["TypeScript", "React", "Next.js", "Node.js", "PHP/Laravel", "Python", "RabbitMQ", "Redis", "Docker"],
    link: {
      href: "/certificates/aws-ai-practitioner.pdf",
      rotulo: { "pt-BR": "Ver o certificado AWS", "en-US": "View the AWS certificate" },
    },
  },
  {
    id: "clientes",
    ato: 2,
    tipo: "cartao",
    titulo: { "pt-BR": "Clientes em produção", "en-US": "Clients in production" },
    texto: {
      "pt-BR": "Sistemas que empresas usam para trabalhar e para vender. Cada objeto aqui é um deles.",
      "en-US": "Systems that businesses rely on to operate and to sell. Each object here is one of them.",
    },
  },
  {
    id: "ouri",
    ato: 2,
    tipo: "cartao",
    titulo: { "pt-BR": "Ouri Joias", "en-US": "Ouri Joias" },
    texto: {
      "pt-BR":
        "Gestão interna de uma fábrica de joias: clientes, pedidos com ouro do cliente (falha, sobra e dívida em gramas), pagamentos em reais ou em ouro, mostruário, notas, despesas e fechamento do mês.",
      "en-US":
        "Internal management for a jewelry factory: customers, orders using the customer's own gold (loss, surplus and debt in grams), payments in cash or gold, showcase, invoices, expenses and monthly closing.",
    },
    tags: ["PHP", "MySQL", "RabbitMQ", "Redis", "Next.js", "Storybook"],
    destaque: {
      "pt-BR": "Dois serviços (auth e API) com fila e cache, no ar todo dia",
      "en-US": "Two services (auth and API) with queue and cache, live every day",
    },
  },
  {
    id: "multivideos",
    ato: 2,
    tipo: "cartao",
    titulo: { "pt-BR": "MultiVideos", "en-US": "MultiVideos" },
    texto: {
      "pt-BR":
        "Centraliza vídeos, processa com ffmpeg e publica sozinho, como Reels, em dezenas de páginas do Facebook, num pool em que cada vídeo sai uma vez só. Também vende assinatura, com checkout no Stripe.",
      "en-US":
        "Centralizes videos, processes them with ffmpeg and auto-publishes them as Reels across dozens of Facebook pages, from a pool where each video goes out exactly once. Also sells subscriptions with Stripe checkout.",
    },
    tags: ["Laravel", "PostgreSQL", "RabbitMQ", "Redis", "Next.js", "Graph API", "Stripe"],
    destaque: {
      "pt-BR": "Publicação automática em dezenas de páginas, sem repetir vídeo",
      "en-US": "Automatic publishing across dozens of pages, never repeating a video",
    },
  },
  {
    id: "wedding",
    ato: 2,
    tipo: "cartao",
    titulo: { "pt-BR": "Wedding Platform", "en-US": "Wedding Platform" },
    texto: {
      "pt-BR":
        "Plataforma de casamento multi-tenant feita para um cliente: confirmação de presença, lista de presentes com pagamento pelo Mercado Pago e atualização em tempo real por WebSocket.",
      "en-US":
        "Multi-tenant wedding platform built for a client: RSVP, gift registry with Mercado Pago payments and real-time updates over WebSocket.",
    },
    tags: ["Next.js", "Supabase", "WebSocket", "Mercado Pago"],
    destaque: {
      "pt-BR": "Mais de R$ 3 mil arrecadados pelo site",
      "en-US": "Over R$ 3,000 raised through the site",
    },
  },
  {
    id: "produtos",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "Produtos próprios", "en-US": "Own products" },
    texto: {
      "pt-BR": "O que eu construo para mim e mantenho no ar: da ideia ao deploy, passando por login, IA e dados.",
      "en-US": "What I build for myself and keep running: from idea to deploy, including auth, AI and data.",
    },
  },
  {
    id: "magi",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "Magi", "en-US": "Magi" },
    texto: {
      "pt-BR":
        "Assistente pessoal em duas partes. A Condessa é a cara e a voz, num HUD em pixel art. A Ayanami é o cérebro, na VPS: agente em LangGraph, memória com busca por similaridade (pgvector) e app Android em Kotlin.",
      "en-US":
        "Personal assistant in two parts. Condessa is the face and the voice, in a pixel-art HUD. Ayanami is the brain, on a VPS: a LangGraph agent, memory with similarity search (pgvector) and an Android app in Kotlin.",
    },
    tags: ["Python", "LangGraph", "pgvector", "Kotlin / Jetpack Compose"],
  },
  {
    id: "shapei",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "Shapei", "en-US": "Shapei" },
    texto: {
      "pt-BR":
        "Treino no celular, gamificado, com dieta, cardio e mercado. Nasceu do SmartCal: a ideia de registrar comida conversando com uma IA hoje vive aqui dentro, como o diário por frase (\"2 ovos, 1 concha de feijão, 150 g de arroz\").",
      "en-US":
        "Gamified workout app for the phone, with diet, cardio and groceries. It grew out of SmartCal: the idea of logging food by talking to an AI now lives here, as a one-sentence food diary (\"2 eggs, a scoop of beans, 150 g of rice\").",
    },
    tags: ["Fastify", "Drizzle", "Zod", "PWA offline-first", "Web Push"],
    destaque: {
      "pt-BR": "O SmartCal virou uma função dentro de um produto maior",
      "en-US": "SmartCal became a feature inside a bigger product",
    },
  },
  {
    id: "learn",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "Assist-Learn", "en-US": "Assist-Learn" },
    texto: {
      "pt-BR":
        "Site de estudos multiusuário: plano gerado no onboarding, simulados do banco de questões ou criados por IA, redação com correção e leitura por OCR, caderno de erros, liga semanal e uma trilha de comunicação com gravação e transcrição.",
      "en-US":
        "Multi-user study site: a plan generated at onboarding, mock exams from a question bank or AI-generated, essays with grading and OCR scanning, an error notebook, a weekly league and a communication track with recording and transcription.",
    },
    tags: ["Fastify", "FastAPI", "OCR (Tesseract, OpenCV)", "Telegram Bot"],
  },
  {
    id: "tensura",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "Tensura SMP", "en-US": "Tensura SMP" },
    texto: {
      "pt-BR":
        "Servidor de Minecraft com modpack próprio, do pack ao site: quase 200 mods versionados com packwiz e publicados por script, servidor em Docker com backup, e um site com status ao vivo e uma wiki dos mods (itens, receitas e tutoriais).",
      "en-US":
        "A Minecraft server with its own modpack, from the pack to the site: nearly 200 mods versioned with packwiz and released by script, a Dockerized server with backups, and a site with live status and a wiki of the mods (items, recipes and tutorials).",
    },
    tags: ["Next.js", "Supabase", "Docker", "packwiz"],
  },
  {
    id: "ledger",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "Ledger Distribuído", "en-US": "Distributed Ledger" },
    texto: {
      "pt-BR":
        "Desafio técnico de um processador distribuído de apostas, entregue em três dias com observabilidade completa: métricas, painéis e rastreamento.",
      "en-US":
        "Technical challenge for a distributed wagering processor, delivered in three days with full observability: metrics, dashboards and tracing.",
    },
    tags: ["TypeScript", "Bun", "Prometheus", "Grafana", "OpenTelemetry"],
    link: {
      href: "https://github.com/DeJunior007/ledger-distribuido",
      rotulo: { "pt-BR": "Ver no GitHub", "en-US": "View on GitHub" },
    },
  },
  {
    id: "reelforge",
    ato: 3,
    tipo: "cartao",
    titulo: { "pt-BR": "ReelForge", "en-US": "ReelForge" },
    texto: {
      "pt-BR":
        "Robô que gera vídeos curtos sem humano no meio: a IA inventa os temas, um revisor filtra, a IA escreve o roteiro e o robô gera o vídeo controlando um Chrome logado. O resultado é entregue ao MultiVideos pela API.",
      "en-US":
        "A bot that produces short videos with no human in the loop: AI comes up with themes, a reviewer filters them, AI writes the script and the bot generates the video by driving a logged-in Chrome. The result is delivered to MultiVideos through its API.",
    },
    tags: ["Python", "RPA (CDP)", "OpenAI", "Leonardo AI"],
  },
  {
    id: "maquina",
    ato: 4,
    tipo: "cartao",
    titulo: { "pt-BR": "A máquina por baixo", "en-US": "The machine underneath" },
    texto: {
      "pt-BR":
        "Olhe para cima: as linhas ligam cada produto ao que ele usa aqui embaixo. Não são projetos soltos, é uma plataforma.",
      "en-US":
        "Look up: the lines connect each product to what it uses down here. These are not isolated projects, it is a platform.",
    },
  },
  {
    id: "servicos",
    ato: 4,
    tipo: "cartao",
    titulo: { "pt-BR": "Serviços Dekasis", "en-US": "Dekasis services" },
    texto: {
      "pt-BR": "Um serviço por capacidade, genérico; quem consome traz o domínio.",
      "en-US": "One service per capability, kept generic; the consumer brings the domain.",
    },
    itens: [
      {
        "pt-BR": "Contas: login único para todos os sites, cadastro por convite",
        "en-US": "Contas: single sign-on for every site, invite-only signup",
      },
      {
        "pt-BR": "IA: revezamento de chaves de LLM atrás de uma API interna, com teto diário por app",
        "en-US": "IA: LLM key rotation behind an internal API, with a daily cap per app",
      },
      {
        "pt-BR": "Alimentos: base de alimentos e macros, diário e registro por frase com IA",
        "en-US": "Alimentos: food and macro database, diary and one-sentence logging with AI",
      },
      {
        "pt-BR": "Borda: um Traefik só, dono das portas 80 e 443, uma rota por serviço",
        "en-US": "Borda: a single Traefik owning ports 80 and 443, one route per service",
      },
    ],
    tags: ["Docker", "Traefik", "Fastify", "Zod", "DuckDB"],
  },
  {
    id: "bastidor",
    ato: 4,
    tipo: "cartao",
    titulo: { "pt-BR": "O agente e as VPS", "en-US": "The agent and the servers" },
    texto: {
      "pt-BR":
        "Duas VPS Linux: uma só para clientes, outra para os meus produtos. No meio, a Ayanami: o harness que guarda regras, decisões e chaves, e que me avisa pelo Telegram quando algo sai do lugar.",
      "en-US":
        "Two Linux servers: one only for clients, one for my own products. In the middle, Ayanami: the harness that holds rules, decisions and keys, and pings me on Telegram when something drifts.",
    },
    tags: ["Linux", "Docker", "ufw", "CI/CD", "Telegram Bot"],
  },
  {
    id: "trajetoria",
    ato: 5,
    tipo: "cartao",
    titulo: { "pt-BR": "De 2022 até aqui", "en-US": "From 2022 to here" },
    texto: {
      "pt-BR": "Cinco paradas, da mais recente à primeira. Quanto mais fundo, mais antigo.",
      "en-US": "Five stops, from the most recent to the first. The deeper, the older.",
    },
    itens: [
      { "pt-BR": "Sumé Tecnologia · 2026", "en-US": "Sumé Tecnologia · 2026" },
      { "pt-BR": "NG Promotora · 2024 a 2025", "en-US": "NG Promotora · 2024 to 2025" },
      { "pt-BR": "MSI Soluções · 2024", "en-US": "MSI Soluções · 2024" },
      { "pt-BR": "Assert Tech · 2023", "en-US": "Assert Tech · 2023" },
      { "pt-BR": "Compass.uol · 2022", "en-US": "Compass.uol · 2022" },
    ],
  },
  {
    id: "sume",
    ato: 5,
    tipo: "cartao",
    titulo: { "pt-BR": "Sumé Tecnologia", "en-US": "Sumé Tecnologia" },
    periodo: { "pt-BR": "Mar 2026 – Nov 2026 · Full Stack", "en-US": "Mar 2026 – Nov 2026 · Full Stack" },
    texto: {
      "pt-BR":
        "E-commerce em microsserviços com mensageria e pagamentos, upload em lote sem estouro de memória, testes E2E com Playwright e deploy com Kubernetes e ArgoCD.",
      "en-US":
        "Microservices e-commerce with messaging and payments, batch upload without memory overflows, E2E tests with Playwright and deploys with Kubernetes and ArgoCD.",
    },
    destaque: {
      "pt-BR": "Processamento de imagens em Python 6,9× mais rápido",
      "en-US": "Python image processing 6.9× faster",
    },
  },
  {
    id: "ng",
    ato: 5,
    tipo: "cartao",
    titulo: { "pt-BR": "NG Promotora", "en-US": "NG Promotora" },
    periodo: { "pt-BR": "Set 2024 – Dez 2025 · Full Stack", "en-US": "Sep 2024 – Dec 2025 · Full Stack" },
    texto: {
      "pt-BR":
        "API central com filas paralelas e resultado em tempo real por WebSocket para simulações em 8 bancos, mais automação do atendimento no WhatsApp.",
      "en-US":
        "Central API with parallel queues and real-time results over WebSocket for simulations across 8 banks, plus WhatsApp support automation.",
    },
    destaque: {
      "pt-BR": "Simulações de 5–16 min para cerca de 2 min",
      "en-US": "Simulations from 5–16 min down to about 2 min",
    },
  },
  {
    id: "msi",
    ato: 5,
    tipo: "cartao",
    titulo: { "pt-BR": "MSI Soluções", "en-US": "MSI Soluções" },
    periodo: { "pt-BR": "Mar 2024 – Set 2024 · Back-End (estágio)", "en-US": "Mar 2024 – Sep 2024 · Backend (intern)" },
    texto: {
      "pt-BR": "Integrações de plataformas externas com o ERP em Laravel e rotinas em PL/pgSQL para regras de negócio críticas.",
      "en-US": "Integrations between external platforms and the ERP in Laravel, and PL/pgSQL routines for critical business rules.",
    },
  },
  {
    id: "assert",
    ato: 5,
    tipo: "cartao",
    titulo: { "pt-BR": "Assert Tech", "en-US": "Assert Tech" },
    periodo: { "pt-BR": "Fev 2023 – Ago 2023 · Front-End (estágio)", "en-US": "Feb 2023 – Aug 2023 · Frontend (intern)" },
    texto: {
      "pt-BR": "Sites e landing pages em Next.js com foco em SEO e conversão, com envio automático de leads para CRMs.",
      "en-US": "Websites and landing pages in Next.js focused on SEO and conversion, with automatic lead delivery to CRMs.",
    },
    destaque: { "pt-BR": "Mais de 15 sites entregues", "en-US": "15+ websites shipped" },
  },
  {
    id: "compass",
    ato: 5,
    tipo: "cartao",
    titulo: { "pt-BR": "Compass.uol", "en-US": "Compass.uol" },
    periodo: { "pt-BR": "Nov 2022 – Abr 2023 · Front-End (estágio)", "en-US": "Nov 2022 – Apr 2023 · Frontend (intern)" },
    texto: {
      "pt-BR": "Onde começou: interfaces em React e TypeScript no ecossistema AWS, em time ágil.",
      "en-US": "Where it started: React and TypeScript interfaces in the AWS ecosystem, in an agile team.",
    },
  },
  {
    id: "fim",
    ato: 6,
    tipo: "fim",
    titulo: { "pt-BR": "Vamos conversar", "en-US": "Let's talk" },
    texto: {
      "pt-BR": "Você desceu até o fundo. Tudo o que passou por você está aí em cima, funcionando.",
      "en-US": "You made it to the bottom. Everything you passed is up there, running.",
    },
  },
];

// Cada ato ocupa uma tela de scroll. A primeira parada do ato é a visão geral;
// as outras são os itens, que passam sozinhos ou pelo clique nas abas.
export const PARADAS_DO_ATO: Parada[][] = ATOS.map((a) => PARADAS.filter((p) => p.ato === a.id));

export const ROTULO_CURTO: Record<string, Texto> = {
  clientes: { "pt-BR": "Geral", "en-US": "Overview" },
  produtos: { "pt-BR": "Geral", "en-US": "Overview" },
  maquina: { "pt-BR": "Geral", "en-US": "Overview" },
  trajetoria: { "pt-BR": "Geral", "en-US": "Overview" },
  servicos: { "pt-BR": "Serviços", "en-US": "Services" },
  bastidor: { "pt-BR": "Agente e VPS", "en-US": "Agent & servers" },
  tensura: { "pt-BR": "Tensura", "en-US": "Tensura" },
  ledger: { "pt-BR": "Ledger", "en-US": "Ledger" },
  sume: { "pt-BR": "Sumé", "en-US": "Sumé" },
  ng: { "pt-BR": "NG", "en-US": "NG" },
  msi: { "pt-BR": "MSI", "en-US": "MSI" },
  assert: { "pt-BR": "Assert", "en-US": "Assert" },
  compass: { "pt-BR": "Compass", "en-US": "Compass" },
};
