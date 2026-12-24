import clsx from "clsx";
import { HiChevronRight } from "react-icons/hi";
import type { MilitarCusto } from "./custosMissao";

interface CustoMilitarLinhaProps {
   militar: MilitarCusto;
   /** Com `onSelect`, a linha vira `button`; sem ele, é estática. */
   onSelect?: (userId: number) => void;
   /** Linha aberta no painel (`aria-current`). Só vale para a clicável. */
   selecionado?: boolean;
   className?: string;
}

/**
 * Linha de um militar no custo da missão, compartilhada pela prévia e pelo
 * painel: posto/graduação + nome de guerra (caixa alta, truncado com
 * `title`) e o valor apurado alinhado à direita, em algarismos tabulares.
 *
 * Botão nativo: o `ListGroupItem` do Flowbite 0.12.17 força `<li>` dentro de
 * `<ListGroup>` e sempre renderiza `button`, o que não serve à linha estática.
 */
export function CustoMilitarLinha({
   militar,
   onSelect,
   selecionado = false,
   className,
}: CustoMilitarLinhaProps) {
   const conteudo = (
      <>
         <span
            title={militar.identificacao}
            className="min-w-0 flex-1 truncate text-slate-700 uppercase"
         >
            <span className="font-semibold">{militar.posto}</span>{" "}
            {militar.nomeGuerra}
         </span>
         <span className="shrink-0 font-medium whitespace-nowrap text-slate-900 tabular-nums">
            {militar.totalTexto}
         </span>
      </>
   );

   const base =
      "flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs";

   if (!onSelect) {
      return <div className={clsx(base, className)}>{conteudo}</div>;
   }

   return (
      <button
         type="button"
         onClick={() => onSelect(militar.userId)}
         aria-current={selecionado ? "true" : undefined}
         className={clsx(
            base,
            "focus-visible:outline-primary-500 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2",
            selecionado && "bg-primary-50 hover:bg-primary-50",
            className
         )}
      >
         {conteudo}
         <HiChevronRight
            aria-hidden
            className="h-4 w-4 shrink-0 text-slate-400"
         />
      </button>
   );
}
