import { memo, useMemo } from "react";
import Link from "next/link";
import {
   HiDocumentDuplicate,
   HiOutlineClipboardList,
   HiPlus,
   HiTrash,
} from "react-icons/hi";
import clsx from "clsx";
import type { OrdemMissaoList, EtapaListItem } from "services/routes/om/ordens";
import { extractDate } from "utils/dateHandler";
import {
   STATUS_CONFIG as statusConfig,
   type StatusType,
} from "@/constants/ops/ordens-missao/status";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Tooltip } from "@/components/ui/tooltip";

interface ListaOrdensProps {
   ordens: OrdemMissaoList[];
   onDeleteOrdem: (ordem: OrdemMissaoList) => void;
   emptyTitle?: string;
   /** Só com filtros ativos: o vazio passa a oferecer limpá-los. */
   onClearFiltros?: () => void;
}

interface OrdemItemProps {
   ordem: OrdemMissaoList;
   onDeleteOrdem: (ordem: OrdemMissaoList) => void;
}

function gerarResumoRota(
   ordem: OrdemMissaoList
): Record<string, EtapaListItem[]> {
   if (!ordem.etapas || ordem.etapas.length === 0) return {};

   // Agrupar etapas por data
   const etapasPorData = ordem.etapas.reduce(
      (acc, etapa) => {
         if (!etapa.dt_dep) return acc;
         const dateStr = extractDate(etapa.dt_dep);
         const [, month, day] = dateStr.split("-");
         const data = `${day}/${month}`;
         if (!acc[data]) acc[data] = [];
         acc[data].push(etapa);

         return acc;
      },
      {} as Record<string, EtapaListItem[]>
   );

   return etapasPorData;
}

// O stretched link cobre o card e engoliria o `title`: com valor, o texto sobe
// para cima dele e é ele mesmo um link (fora do Tab), para o clique continuar
// abrindo a ordem.
function CampoTruncado({
   ordemId,
   valor,
   vazio,
   className = "w-48",
}: {
   ordemId: number;
   valor?: string | null;
   vazio?: string;
   className?: string;
}) {
   return (
      <p className={clsx("truncate text-xs", className)}>
         {valor ? (
            <Link
               href={`/ops/om/${ordemId}`}
               tabIndex={-1}
               title={valor}
               className="relative z-10 block truncate text-gray-600"
            >
               {valor}
            </Link>
         ) : (
            <span className="pointer-events-none text-gray-400">{vazio}</span>
         )}
      </p>
   );
}

// Componente memoizado para cada item da lista
const OrdemItem = memo(function OrdemItem({
   ordem,
   onDeleteOrdem,
}: OrdemItemProps) {
   const resumoRota = useMemo(() => gerarResumoRota(ordem), [ordem]);

   const status = statusConfig[ordem.status as StatusType];

   return (
      <div className="focus-within:border-primary-400 hover:border-primary-300 relative overflow-hidden rounded border-y border-r border-gray-200 bg-white py-2.5 pr-3 pl-4 shadow transition-all focus-within:shadow-md hover:shadow-md">
         {/* Faixa lateral de status (cor = estado da OM) */}
         <span
            aria-hidden
            title={status?.label ?? ordem.status}
            className={clsx(
               "absolute inset-y-0 left-0 w-1.5",
               status?.accent ?? "bg-gray-300"
            )}
         />
         {/* Stretched link: o card inteiro é um link real (prefetch, abrir em
             nova aba, navegação por teclado); as ações ficam acima com z-10 */}
         <Link
            href={`/ops/om/${ordem.id}`}
            aria-label={`Abrir ordem de missão ${ordem.numero} — status ${status?.label ?? ordem.status}`}
            className="focus-visible:ring-primary-400/50 absolute inset-0 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
         />
         <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
               <div className="flex flex-col gap-1 text-center">
                  <span className="pointer-events-none hidden text-start text-xs text-gray-500 md:block">
                     Número
                  </span>
                  <div className="pointer-events-none font-mono text-base font-semibold text-gray-900">
                     {ordem.numero}
                  </div>
               </div>
               <div className="hidden h-9 w-px bg-gray-200 md:block" />
               <div className="hidden w-24 flex-col gap-1 text-center md:flex">
                  <span className="pointer-events-none block text-xs text-gray-500">
                     Status
                  </span>
                  <span
                     className={clsx(
                        "pointer-events-none text-xs font-bold uppercase",
                        status?.text ?? "text-gray-500"
                     )}
                  >
                     {status?.label ?? ordem.status}
                  </span>
               </div>
               <div className="hidden h-9 w-px bg-gray-200 md:block" />
               <div className="hidden w-32 flex-col gap-1 text-center md:flex">
                  <span className="pointer-events-none block text-xs text-gray-500">
                     Etiquetas
                  </span>
                  {ordem.etiquetas && ordem.etiquetas.length > 0 ? (
                     ordem.etiquetas.map((et) => (
                        // Link pelo mesmo motivo do `CampoTruncado`
                        <Link
                           key={et.id}
                           href={`/ops/om/${ordem.id}`}
                           tabIndex={-1}
                           className="relative z-10 flex"
                        >
                           <EtiquetaChip
                              etiqueta={et}
                              size="sm"
                              className="w-full justify-center"
                           />
                        </Link>
                     ))
                  ) : (
                     <span className="pointer-events-none text-xs text-gray-400">
                        Nenhuma etiqueta
                     </span>
                  )}
               </div>
               <div className="hidden h-9 w-px bg-gray-200 xl:block" />
               <div className="hidden flex-col gap-1 xl:flex">
                  <span className="pointer-events-none block text-xs text-gray-500">
                     Documento Referência
                  </span>
                  <CampoTruncado
                     ordemId={ordem.id}
                     valor={ordem.doc_ref}
                     vazio="Sem documento"
                  />
               </div>
               <div className="hidden h-9 w-px bg-gray-200 lg:block" />
               <div className="hidden flex-col gap-1 lg:flex">
                  <span className="pointer-events-none block text-xs text-gray-500">
                     Descrição
                  </span>
                  <CampoTruncado
                     ordemId={ordem.id}
                     valor={ordem.tipo}
                     vazio="Sem descrição"
                  />
               </div>
               <div className="hidden h-9 w-px bg-gray-200 md:block" />

               <div className="flex flex-col gap-1">
                  {Object.keys(resumoRota).length > 0 && (
                     <div className="flex flex-col gap-2">
                        {Object.entries(resumoRota).map(([data, etapas]) => (
                           <div key={data} className="text-xs font-medium">
                              <span className="mr-2 rounded border border-slate-400 bg-gray-200 px-1 py-0.5 font-mono text-gray-700">
                                 {data}
                              </span>
                              <span className="font-mono">
                                 <span className="sm:hidden">
                                    {etapas
                                       .map((e) => e.origem.slice(-2))
                                       .join(" ")}{" "}
                                    {etapas[etapas.length - 1].dest.slice(-2)}
                                 </span>
                                 <span className="hidden sm:inline">
                                    {etapas.map((e) => e.origem).join(" ")}{" "}
                                    {etapas[etapas.length - 1].dest}
                                 </span>
                              </span>
                           </div>
                        ))}
                     </div>
                  )}
               </div>
            </div>
            <div className="relative z-10 flex shrink-0 items-center gap-1">
               <PermBased resource={"ops.ordem_missao"} requiredPerm={"create"}>
                  <Tooltip content="Clonar missão">
                     {/* Link real: prefetch do Next e abrir em nova aba */}
                     <Link
                        href={`/ops/om/${ordem.id}/clonar`}
                        aria-label={`Clonar ordem ${ordem.numero}`}
                        className={buttonVariants({
                           variant: "ghost",
                           size: "icon",
                           // 32px: com os 36px do `icon` a rota quebrava
                           className:
                              "size-8 text-gray-400 hover:bg-blue-50 hover:text-blue-500",
                        })}
                     >
                        <HiDocumentDuplicate aria-hidden className="size-5" />
                     </Link>
                  </Tooltip>
               </PermBased>
               {ordem.status === "rascunho" && (
                  <PermBased
                     resource={"ops.ordem_missao"}
                     requiredPerm={"delete"}
                  >
                     <Tooltip content="Excluir rascunho">
                        <Button
                           variant="ghost"
                           size="icon"
                           className="size-8 text-gray-400 hover:bg-red-50 hover:text-red-500"
                           onClick={() => onDeleteOrdem(ordem)}
                           aria-label={`Excluir rascunho ${ordem.numero}`}
                        >
                           <HiTrash aria-hidden className="size-5" />
                        </Button>
                     </Tooltip>
                  </PermBased>
               )}
            </div>
         </div>
         {/* No celular as colunas somem: descrição e etiquetas descem */}
         {(ordem.tipo || ordem.etiquetas?.length > 0) && (
            <div className="mt-1.5 flex items-center gap-1.5 md:hidden">
               {ordem.tipo && (
                  <CampoTruncado
                     ordemId={ordem.id}
                     valor={ordem.tipo}
                     className="min-w-24 flex-1"
                  />
               )}
               <div className="ml-auto flex min-w-0 flex-wrap justify-end gap-1">
                  {ordem.etiquetas?.map((et) => (
                     <EtiquetaChip key={et.id} etiqueta={et} size="sm" />
                  ))}
               </div>
            </div>
         )}
      </div>
   );
});

export const ListaOrdens = memo(function ListaOrdens({
   ordens,
   onDeleteOrdem,
   emptyTitle = "Nenhuma ordem de missão encontrada",
   onClearFiltros,
}: ListaOrdensProps) {
   // A ordem vem do servidor (`ordem` em `OrdemFilters`): reordenar aqui
   // acertaria a ordem dentro da página e erraria quais OMs caem em cada
   // uma, já que o recorte do `per_page` é feito no banco.
   if (ordens.length === 0) {
      return (
         <EmptyState
            icon={HiOutlineClipboardList}
            title={
               onClearFiltros
                  ? "Nenhum resultado para os filtros aplicados"
                  : emptyTitle
            }
            action={
               onClearFiltros ? (
                  <Button variant="outline" size="sm" onClick={onClearFiltros}>
                     Limpar filtros
                  </Button>
               ) : (
                  <PermBased
                     resource={"ops.ordem_missao"}
                     requiredPerm={"create"}
                  >
                     <Link
                        href="/ops/om/nova"
                        className={buttonVariants({ size: "sm" })}
                     >
                        <HiPlus aria-hidden />
                        Nova Ordem de Missão
                     </Link>
                  </PermBased>
               )
            }
         />
      );
   }

   return (
      <div className="space-y-2">
         {ordens.map((ordem) => (
            <OrdemItem
               key={ordem.id}
               ordem={ordem}
               onDeleteOrdem={onDeleteOrdem}
            />
         ))}
      </div>
   );
});
