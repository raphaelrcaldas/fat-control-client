import { isoDateToShort } from "utils/dateHandler";
import { diasFora, faixasPresenca } from "./pessoalAgrupado";
import type { OperacaoPessoalOut } from "services/routes/ops/operacoes";

/**
 * Presença de um militar no período da operação, com uma faixa por período:
 * o vão entre duas, hachurado, é a ausência (diferente de "a operação ainda
 * não começou", que é o fundo).
 */
export function BarraPresenca({
   periodos,
   opInicio,
   opFim,
}: {
   periodos: OperacaoPessoalOut[];
   opInicio: string;
   opFim: string;
}) {
   const faixas = faixasPresenca(periodos, opInicio, opFim);
   if (faixas.length === 0) return null;

   const ausencia = diasFora(periodos).reduce((a, b) => a + b, 0);
   const datas = periodos
      .map(
         (p) =>
            `${isoDateToShort(p.data_ingresso)} a ${isoDateToShort(p.data_regresso)}`
      )
      .join(" · ");
   const descricao =
      ausencia > 0
         ? `${datas}, ${ausencia} ${ausencia === 1 ? "dia fora" : "dias fora"}`
         : datas;

   return (
      <span
         title={descricao}
         className="relative block h-2 w-full overflow-hidden rounded-sm bg-slate-200"
      >
         <span className="sr-only">{descricao}</span>
         {faixas.slice(0, -1).map((f, i) => {
            const inicio = f.leftPct + f.widthPct;
            const largura = faixas[i + 1].leftPct - inicio;
            if (largura <= 0) return null;
            return (
               <span
                  key={`vao-${i}`}
                  aria-hidden
                  className="absolute inset-y-0 bg-[repeating-linear-gradient(45deg,var(--color-amber-500)_0_2px,transparent_2px_5px)]"
                  style={{ left: `${inicio}%`, width: `${largura}%` }}
               />
            );
         })}
         {faixas.map((f, i) => (
            <span
               key={i}
               aria-hidden
               className="absolute inset-y-0 bg-slate-500"
               style={{ left: `${f.leftPct}%`, width: `${f.widthPct}%` }}
            />
         ))}
      </span>
   );
}
