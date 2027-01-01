import { memo } from "react";
import Link from "next/link";
import clsx from "clsx";
import { HiDocumentText } from "react-icons/hi2";
import { Missao } from "services/routes/cegep/missoes";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { formatNaiveDateTime, formatDayMonthShort } from "utils/dateHandler";
import { MissionMilitar } from "./missionDetail/militar/missionMilitar";
import { useLinhaLink } from "@/hooks/useLinhaLink";
import { SeloPendente } from "./SeloPendente";

export const CardMission = memo(function CardMission({
   missao,
}: {
   missao: Missao;
}) {
   const { linkRef, abrir } = useLinhaLink();
   const etiquetas = missao.etiquetas || [];
   const om = missao.tipo_doc === "om";
   const pendente = missao.status === "pendente";

   return (
      // Abaixo de `lg` (uma coluna) o cartão usa a largura toda, e uma faixa
      // separa um do outro.
      <article className="min-w-0 bg-white p-3 max-lg:border-b-8 max-lg:border-slate-100 lg:rounded lg:border lg:border-slate-200">
         {(pendente || etiquetas.length > 0) && (
            <div className="mb-2 flex flex-wrap gap-1.5">
               {pendente && <SeloPendente />}
               {etiquetas.map((etiqueta) => (
                  <EtiquetaChip
                     key={etiqueta.id}
                     etiqueta={etiqueta}
                     size="sm"
                     className="h-5 text-xs!"
                  />
               ))}
            </div>
         )}

         <div
            className="-m-1 flex cursor-pointer items-center gap-3 rounded p-1 hover:bg-slate-50"
            onClick={abrir}
         >
            <span
               className={clsx(
                  "grid size-9 shrink-0 place-items-center rounded-md text-white",
                  om ? "bg-blue-600" : "bg-orange-600"
               )}
            >
               <HiDocumentText aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
               <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 uppercase">
                     <Link
                        ref={linkRef}
                        href={`/cegep/missoes/${missao.id}`}
                        className="focus-visible:outline-primary-600 inline-flex min-h-6 items-center rounded uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
                     >
                        {missao.tipo_doc} {missao.n_doc}
                     </Link>
                  </h3>
                  {missao.internacional && (
                     <span
                        role="img"
                        aria-label="Internacional"
                        title="Internacional"
                        className="text-sm"
                     >
                        🌎
                     </span>
                  )}
               </div>
               {missao.desc && (
                  <p className="text-xs font-medium wrap-anywhere text-slate-600 uppercase">
                     {missao.desc}
                  </p>
               )}
            </div>
         </div>

         {missao.obs && (
            <p
               className={clsx(
                  "mt-2 border-l-2 pl-2 text-xs wrap-anywhere text-slate-700 uppercase",
                  om ? "border-blue-500" : "border-orange-500"
               )}
            >
               {missao.obs}
            </p>
         )}

         <div className="mt-2 flex items-center justify-between gap-2 border-y border-slate-100 py-1.5">
            <Data rotulo="Afastamento" valor={missao.afast} />
            <span aria-hidden className="text-slate-400">
               &rarr;
            </span>
            <Data rotulo="Regresso" valor={missao.regres} fim />
         </div>

         {missao.pernoites.length > 0 && (
            <ul className="divide-y divide-slate-100 border-b border-slate-100">
               {missao.pernoites.map((pnt) => (
                  <li key={pnt.id} className="flex items-center gap-3 py-1">
                     <span className="shrink-0 font-mono text-xs text-slate-600 tabular-nums">
                        {formatDayMonthShort(pnt.data_ini)} &rarr;{" "}
                        {formatDayMonthShort(pnt.data_fim)}
                     </span>
                     <span
                        className="min-w-0 truncate text-xs font-medium text-slate-800 uppercase"
                        title={`${pnt.cidade.nome}-${pnt.cidade.uf}`}
                     >
                        {pnt.cidade.nome}-{pnt.cidade.uf}
                     </span>
                  </li>
               ))}
            </ul>
         )}

         {missao.users.length > 0 && (
            <ul className="mt-2 grid grid-cols-2 gap-1">
               {missao.users.map((user) => (
                  <li key={user.id} className="grid min-w-0 grid-cols-1">
                     <MissionMilitar userMis={user} simple />
                  </li>
               ))}
            </ul>
         )}
      </article>
   );
});

function Data({
   rotulo,
   valor,
   fim = false,
}: {
   rotulo: string;
   valor: string;
   fim?: boolean;
}) {
   return (
      <div className={clsx(fim && "text-right")}>
         <span className="block text-xs font-medium text-slate-500 uppercase">
            {rotulo}
         </span>
         <span className="font-mono text-xs text-slate-900 tabular-nums">
            {formatNaiveDateTime(valor)}
         </span>
      </div>
   );
}
