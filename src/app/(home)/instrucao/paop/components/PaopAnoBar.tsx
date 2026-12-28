import { HiPencil } from "react-icons/hi";
import { FaListCheck } from "react-icons/fa6";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import type { PaopResumo } from "services/routes/instrucao/paops";
import { formatDateFull } from "utils/dateHandler";
import { contar } from "utils/plural";
import { STATUS_META } from "./paopUi";

/** O ano em tela, o que se sabe dele e as ações do plano. */
export function PaopAnoBar({
   paops,
   selecionado,
   anoExibido,
   onAno,
   onEditar,
   onMontar,
   montarTravado,
}: {
   paops: PaopResumo[];
   selecionado: PaopResumo;
   /** O escolhido, antes de a URL mudar. */
   anoExibido: number;
   onAno: (ano: number) => void;
   /** Ausentes para quem não pode. */
   onEditar?: () => void;
   onMontar?: () => void;
   montarTravado: boolean;
}) {
   const status = STATUS_META[selecionado.status];

   return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded border border-slate-200 bg-white p-3 text-xs shadow-sm">
         <label className="flex items-center gap-2 font-semibold text-slate-700">
            <span className="max-sm:sr-only">Ano</span>
            <span className="w-24">
               <NativeSelect
                  value={anoExibido}
                  onChange={(e) => onAno(Number(e.target.value))}
               >
                  {paops.map((p) => (
                     <option key={p.id} value={p.ano}>
                        {p.ano}
                     </option>
                  ))}
               </NativeSelect>
            </span>
         </label>

         <span
            className={cn(
               "inline-flex items-center rounded border px-2 py-0.5 font-semibold",
               status.badge
            )}
         >
            {status.label}
         </span>

         <span className="flex flex-wrap gap-x-1.5 text-slate-600 tabular-nums max-sm:order-last max-sm:w-full sm:gap-x-3">
            <span>
               {formatDateFull(selecionado.data_ini)} a{" "}
               {formatDateFull(selecionado.data_fim)}
            </span>
            <span aria-hidden className="sm:hidden">
               ·
            </span>
            <span>
               {contar(selecionado.total_matriculas, [
                  "matrícula",
                  "matrículas",
               ])}
            </span>
         </span>

         <div className="ml-auto flex items-center gap-2">
            {onEditar && (
               <Button
                  variant="outline"
                  size="sm"
                  title="Editar plano"
                  onClick={onEditar}
               >
                  <HiPencil aria-hidden />
                  <span className="max-sm:sr-only">Editar plano</span>
               </Button>
            )}
            {onMontar && (
               <Button
                  variant="outline"
                  size="sm"
                  disabled={montarTravado}
                  onClick={onMontar}
               >
                  <FaListCheck aria-hidden />
                  <span>
                     Montar <span className="max-sm:sr-only">plano</span>
                  </span>
               </Button>
            )}
         </div>
      </div>
   );
}
