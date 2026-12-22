import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { LanguageProvider } from '@/components/language-provider';

const inter = Inter({ subsets: ['latin'] });

const titulo = 'Deilton Pedro Junior | Desenvolvedor Full Stack';
const descricao =
  'Portfólio de Deilton Pedro Junior, desenvolvedor Full Stack: clientes em produção, produtos próprios e a infraestrutura por baixo.';

export const metadata: Metadata = {
  metadataBase: new URL('https://deilton.portfolio.dekasis.com.br'),
  title: titulo,
  description: descricao,
  // Sem imagem por enquanto: a arte de compartilhamento é uma tarefa posterior.
  openGraph: {
    title: titulo,
    description: descricao,
    type: 'website',
    locale: 'pt_BR',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // A experiência é só escura: a classe já vem no HTML estático e o provider trava o tema.
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" enableSystem={false}>
          <LanguageProvider defaultLanguage="pt-BR">
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
