'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

// Barra pixel da experiência "A descida": sempre 12 blocos com 4px de vão; a largura de cada bloco
// sai da largura da barra (em 200px dá blocos de 12px). Os tokens vivem no escopo .descida de app/globals.css.
const BLOCOS_PIXEL = 12;
const VAO_PIXEL = '4px';

// Sem o @radix-ui/react-progress: o minificador do Next 13.5.1 quebra as mensagens de erro dele
// (crases escapadas dentro de template string) e o build de produção morre com erro de sintaxe.
// O que o Radix dava aqui era só o papel e os atributos de acessibilidade, que seguem abaixo.
type PropsDoProgress = React.HTMLAttributes<HTMLDivElement> & {
  value?: number | null;
  max?: number;
  variant?: 'default' | 'pixel';
};

const Progress = React.forwardRef<HTMLDivElement, PropsDoProgress>(
  ({ className, value, max = 100, variant = 'default', children: _filhos, ...props }, ref) => {
  const pixel = variant === 'pixel';
  const valido = typeof value === 'number' && value >= 0 && value <= max;
  const estado = !valido ? 'indeterminate' : value === max ? 'complete' : 'loading';
  // Avanço em degraus: a barra pixel só mostra blocos inteiros.
  const cheios = Math.max(0, Math.min(BLOCOS_PIXEL, Math.round(((value || 0) / 100) * BLOCOS_PIXEL)));
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={valido ? (value as number) : undefined}
      aria-valuetext={valido ? `${Math.round(((value as number) / max) * 100)}%` : undefined}
      data-state={estado}
      data-value={valido ? (value as number) : undefined}
      data-max={max}
      data-variant={variant}
      className={cn(
        pixel
          ? 'relative w-full overflow-hidden rounded-none border-[length:var(--pixel-borda)] border-[color:var(--cor-ato)] bg-[color:var(--pixel-fundo)] p-1'
          : 'relative h-4 w-full overflow-hidden rounded-full bg-secondary',
        className
      )}
      {...props}
    >
      {pixel ? (
        <div
          data-state={estado}
          // A máscara corta a faixa cheia em blocos; o recorte mostra só os blocos já cheios, sem transição.
          className="h-3 w-full bg-[color:var(--cor-ato)] transition-none [mask-image:linear-gradient(to_right,black_calc(100%_-_var(--vao)),transparent_calc(100%_-_var(--vao)))] [mask-repeat:repeat-x] [mask-size:calc((100%_+_var(--vao))_/_var(--blocos))_100%]"
          style={
            {
              '--blocos': BLOCOS_PIXEL,
              '--vao': VAO_PIXEL,
              clipPath: `inset(0 calc(100% - (100% + ${VAO_PIXEL}) * ${cheios} / ${BLOCOS_PIXEL}) 0 0)`,
            } as React.CSSProperties
          }
        />
      ) : (
        <div
          data-state={estado}
          className="h-full w-full flex-1 bg-primary transition-all"
          style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
        />
      )}
    </div>
  );
  }
);
Progress.displayName = 'Progress';

export { Progress };
