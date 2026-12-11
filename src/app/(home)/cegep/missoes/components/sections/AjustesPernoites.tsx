import { Button } from "flowbite-react";
import { HiExclamation } from "react-icons/hi";
import { Pernoite } from "services/routes/cegep/missoes";
import type { Ajuste } from "../../encadeamentoPernoites";

interface Props {
   ajustes: Ajuste<Pernoite>[];
   /** Em edição, o ajuste com correção única ganha o botão que a aplica. */
   onAplicar?: (ajuste: Ajuste<Pernoite>) => void;
   onDestacar: (pnts: Pernoite[]) => void;
   onSoltar: () => void;
}

/**
 * Os ajustes que bloqueiam o envio, logo abaixo da faixa. Cada um diz qual
 * pernoite ("Pelotas, RS (14 nov → 15 nov)"); passar o mouse ou focar
 * destaca esse pernoite na faixa e na lista.
 */
export function AjustesPernoites({
   ajustes,
   onAplicar,
   onDestacar,
   onSoltar,
}: Props) {
   if (ajustes.length === 0) return null;
   return (
      <ul
         aria-label="Ajustes nos pernoites"
         className="space-y-1.5 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-snug text-amber-900"
         onMouseLeave={onSoltar}
      >
         {ajustes.map((a, i) => (
            <li
               key={`${i}-${a.texto}`}
               className="flex flex-wrap items-start gap-x-2 gap-y-1"
               onMouseEnter={() => onDestacar(a.pernoites)}
            >
               <HiExclamation
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden
               />
               <span className="min-w-0 flex-1">{a.texto}</span>
               {onAplicar && a.acao && (
                  <Button
                     size="xs"
                     color="alternative"
                     className="ml-6 shrink-0 sm:ml-0"
                     onFocus={() => onDestacar(a.pernoites)}
                     onBlur={onSoltar}
                     onClick={() => onAplicar(a)}
                  >
                     {a.acao.rotulo}
                  </Button>
               )}
            </li>
         ))}
      </ul>
   );
}
