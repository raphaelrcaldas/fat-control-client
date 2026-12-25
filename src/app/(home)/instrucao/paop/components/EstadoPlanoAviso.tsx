import { useEffect, useRef, useState } from "react";

export interface EstadoPlano {
   /** Só com o plano relido dá para salvar: a gravação substitui o conjunto. */
   atualizado: boolean;
   falhou: boolean;
   buscando: boolean;
   tentar: () => void;
}

/** Releitura mais curta que isto não chega a mostrar aviso. */
const ATRASO_MS = 400;

/**
 * Por que o Salvar está desabilitado. Vive no rodapé, ao lado dos botões, em
 * até duas linhas da altura deles: o `StaleNotice` cortaria o texto em 360px e
 * uma faixa no corpo empurraria a lista.
 */
export function EstadoPlanoAviso({ plano }: { plano: EstadoPlano }) {
   const esperando = !plano.atualizado && !plano.falhou;
   const [demorou, setDemorou] = useState(false);
   const caixaRef = useRef<HTMLDivElement>(null);

   useEffect(() => {
      if (!esperando) return;
      const timer = setTimeout(() => setDemorou(true), ATRASO_MS);
      return () => {
         clearTimeout(timer);
         setDemorou(false);
      };
   }, [esperando]);

   return (
      // Sempre montado: o leitor de tela só anuncia o que muda dentro dele.
      <div
         ref={caixaRef}
         // O botão some quando a releitura dá certo: o foco fica na caixa, que
         // permanece, em vez de cair no `body`
         tabIndex={-1}
         role="status"
         className="ml-auto min-w-0 text-right text-xs leading-4 text-slate-500"
      >
         {plano.falhou ? (
            <button
               type="button"
               // `aria-disabled`, e não `disabled`, que tiraria o foco
               onClick={() => {
                  if (plano.buscando) return;
                  caixaRef.current?.focus();
                  plano.tentar();
               }}
               aria-disabled={plano.buscando}
               className="min-h-[24px] text-right aria-disabled:opacity-50"
            >
               <span className="block">Plano desatualizado</span>
               <span className="block font-semibold text-slate-900 underline underline-offset-2">
                  Tentar novamente
               </span>
            </button>
         ) : esperando && demorou ? (
            "Atualizando o plano…"
         ) : null}
      </div>
   );
}
