import { memo, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Missao } from "services/routes/cegep/missoes";
import clsx from "clsx";
import { formatNaiveDateTime, formatDayMonthShort } from "utils/dateHandler";
import { MdDescription } from "react-icons/md";
import { HiDocumentText, HiTag } from "react-icons/hi2";
import { MissionMilitar } from "./missionDetail/militar/missionMilitar";

export const CardMission = memo(function CardMission({
   missao,
}: {
   missao: Missao;
}) {
   const router = useRouter();

   const etiquetas = missao.etiquetas || [];

   const { ini, fim } = useMemo(
      () => ({
         ini: formatNaiveDateTime(missao.afast),
         fim: formatNaiveDateTime(missao.regres),
      }),
      [missao.afast, missao.regres]
   );

   return (
      <div className="relative w-full rounded border border-slate-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow">
         {/* Etiquetas no topo do card (somente exibição) */}
         {etiquetas.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
               {etiquetas.map((etiqueta) => (
                  <span
                     key={etiqueta.id}
                     className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-white"
                     style={{ backgroundColor: etiqueta.cor }}
                     title={etiqueta.descricao}
                  >
                     <HiTag className="h-2.5 w-2.5" />
                     {etiqueta.nome}
                  </span>
               ))}
            </div>
         )}

         {/* Header com documento - CLICÁVEL */}
         <div
            className="-m-2 mb-1 flex cursor-pointer items-center gap-3 rounded p-2 transition-colors hover:bg-gray-100"
            onClick={() => router.push(`/cegep/missoes/${missao.id}`)}
            title="Clique para ver detalhes da missão"
         >
            <div
               className={clsx("rounded-md p-2", {
                  "bg-blue-600": missao.tipo_doc == "om",
                  "bg-orange-600": missao.tipo_doc == "os",
               })}
            >
               <HiDocumentText className="text-base text-white" />
            </div>
            <div className="min-w-0 flex-1">
               <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-gray-800 uppercase">
                     {missao.tipo_doc} {missao.n_doc}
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
                  <p className="text-xs font-medium text-gray-600 uppercase">
                     {missao.desc}
                  </p>
               )}
            </div>
         </div>

         <div className="flex h-full flex-col gap-3">
            {/* Observações */}
            {missao.obs && (
               <div
                  className={clsx("flex items-start gap-2 rounded border p-3", {
                     "border-blue-200 bg-blue-50": missao.tipo_doc == "om",
                     "border-orange-200 bg-orange-50": missao.tipo_doc == "os",
                  })}
               >
                  <MdDescription
                     className={clsx("mt-0.5 shrink-0 text-sm", {
                        "text-blue-600": missao.tipo_doc == "om",
                        "text-orange-600": missao.tipo_doc == "os",
                     })}
                  />
                  <p className="text-xs text-gray-700 uppercase">
                     {missao.obs}
                  </p>
               </div>
            )}

            {/* Datas de afastamento e regresso */}
            <div className="flex flex-col gap-2">
               <div className="flex items-center justify-between rounded border border-slate-200 bg-white p-2 shadow-sm">
                  <div className="flex items-center gap-3">
                     <div className="flex flex-col">
                        <span className="text-xs font-medium text-gray-500 uppercase">
                           Afastamento
                        </span>
                        <span className="font-mono text-xs text-gray-800">
                           {ini}
                        </span>
                     </div>
                  </div>

                  <div className="flex items-center gap-2">
                     <span className="text-base text-gray-400">&rarr;</span>
                  </div>

                  <div className="flex items-center gap-3">
                     <div className="flex flex-col items-end">
                        <span className="text-xs font-medium text-gray-500 uppercase">
                           Regresso
                        </span>
                        <span className="font-mono text-xs text-gray-800">
                           {fim}
                        </span>
                     </div>
                  </div>
               </div>
            </div>

            {/* Pernoites */}
            {missao.pernoites.length > 0 && (
               <div className="flex flex-col gap-1.5">
                  {missao.pernoites.map((pnt) => (
                     <PernoiteCardMis key={pnt.id} pnt={pnt} />
                  ))}
               </div>
            )}

            {/* Militares */}
            {missao.users.length > 0 && (
               <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                     {missao.users.map((user) => (
                        <MissionMilitar
                           key={user.id}
                           userMis={user}
                           simple={true}
                        />
                     ))}
                  </div>
               </div>
            )}
         </div>
      </div>
   );
});

const PernoiteCardMis = memo(function PernoiteCardMis({ pnt }: { pnt: any }) {
   const { dataIni, dataFim } = useMemo(
      () => ({
         dataIni: formatDayMonthShort(pnt.data_ini),
         dataFim: formatDayMonthShort(pnt.data_fim),
      }),
      [pnt.data_ini, pnt.data_fim]
   );

   return (
      <div className="flex items-center gap-3 rounded border border-slate-200 bg-white p-1">
         {/* Datas */}
         <div className="flex items-center gap-2 truncate pl-1">
            <div className="flex items-center gap-1.5">
               <span className="font-mono text-xs text-gray-700">
                  {dataIni}
               </span>
               <span className="text-xs text-gray-400">&rarr;</span>
               <span className="font-mono text-xs text-gray-700">
                  {dataFim}
               </span>
            </div>
         </div>

         {/* Localização */}
         <div className="flex flex-1 items-center gap-1.5 truncate">
            <span
               className="truncate text-xs font-medium text-gray-800 uppercase"
               title={`${pnt.cidade.nome}-${pnt.cidade.uf}`}
            >
               {pnt.cidade.nome}-{pnt.cidade.uf}
            </span>
         </div>
      </div>
   );
});
