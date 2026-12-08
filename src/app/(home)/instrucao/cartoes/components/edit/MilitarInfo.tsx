import { formatSaram } from "@/constants/formats/saram";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";

/**
 * Faixa de identificação em duas linhas, no lugar do bloco cinza alto: o que
 * se edita são as datas, e no Galaxy S25 a primeira delas precisa aparecer
 * sem rolar. A segunda linha trunca com `title` em vez de quebrar.
 */
export default function MilitarInfo({ item }: { item: TripCartoesOut }) {
   const identificacao = `${item.p_g} ${item.nome_guerra}`;
   const saram = item.saram ? `SARAM ${formatSaram(item.saram)}` : null;
   const detalhes = [item.nome_completo, saram].filter(Boolean).join(" · ");

   return (
      <div className="min-w-0">
         <p
            className="truncate text-base font-semibold text-gray-900 uppercase dark:text-white"
            title={identificacao.toUpperCase()}
         >
            {identificacao}
         </p>
         {detalhes && (
            <p
               className="truncate text-xs text-gray-500 dark:text-gray-400"
               title={detalhes}
            >
               {item.nome_completo && (
                  <span className="capitalize">{item.nome_completo}</span>
               )}
               {item.nome_completo && saram && " · "}
               {saram}
            </p>
         )}
      </div>
   );
}
