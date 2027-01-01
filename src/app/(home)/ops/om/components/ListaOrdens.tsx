import { memo } from "react";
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
import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { useLinhaLink } from "@/hooks/useLinhaLink";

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

/** Colunas da tabela, na ordem. `barra` é a largura do texto no esqueleto. */
const COLUNAS = [
   { titulo: "Número", barra: "w-8" },
   { titulo: "Status", barra: "w-14" },
   { titulo: "Etiquetas", barra: "w-20" },
   {
      titulo: "Documento",
      barra: "w-28",
      celula: "hidden xl:table-cell",
   },
   // Elástica: recebe a sobra da tabela e só trunca quando ela acaba.
   {
      titulo: "Descrição",
      barra: "w-40 max-w-full",
      celula: "hidden w-full max-w-0 lg:table-cell",
   },
   { titulo: "Rota", barra: "w-40", celula: "max-lg:w-full" },
];
const celula = (titulo: (typeof COLUNAS)[number]["titulo"]) =>
   COLUNAS.find((c) => c.titulo === titulo)?.celula;

const MOLDURA =
   "overflow-clip rounded border border-slate-200 bg-white shadow-sm";

function Tabela({ children }: { children: React.ReactNode }) {
   return (
      <div className={MOLDURA}>
         <Table
            className="[--cell-px:--spacing(2.5)] 2xl:[--cell-px:--spacing(4)]"
            containerClassName="overflow-x-visible"
         >
            <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
               <TableRow>
                  {COLUNAS.map((c) => (
                     <TableHead
                        key={c.titulo}
                        className={clsx("bg-slate-50", c.celula)}
                     >
                        {c.titulo}
                     </TableHead>
                  ))}
                  <TableHead className="bg-slate-50">
                     <span className="sr-only">Ações</span>
                  </TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>{children}</TableBody>
         </Table>
      </div>
   );
}

/** Um dia por linha: a data e os aeródromos, na ordem do voo. */
function Rota({ etapas }: { etapas: EtapaListItem[] }) {
   const dias = new Map<string, EtapaListItem[]>();
   for (const etapa of etapas ?? []) {
      if (!etapa.dt_dep) continue;
      const [, mes, dia] = extractDate(etapa.dt_dep).split("-");
      const data = `${dia}/${mes}`;
      dias.set(data, [...(dias.get(data) ?? []), etapa]);
   }
   return (
      <div className="space-y-0.5 font-mono text-xs">
         {[...dias].map(([data, doDia]) => (
            <p key={data} className="flex gap-2.5">
               <span className="shrink-0 text-slate-500 tabular-nums">
                  {data}
               </span>
               <span className="font-medium text-slate-800">
                  {doDia.map((e) => e.origem).join(" ")} {doDia.at(-1)?.dest}
               </span>
            </p>
         ))}
      </div>
   );
}

function Status({ status }: { status: string }) {
   const config = statusConfig[status as StatusType];
   return (
      <span
         className={clsx(
            "text-xs font-medium whitespace-nowrap",
            config?.text ?? "text-slate-600"
         )}
      >
         {config?.label ?? status}
      </span>
   );
}

const nomeDoLink = ({ numero, status }: OrdemMissaoList) =>
   `Abrir ordem de missão ${numero} — status ${statusConfig[status]?.label ?? status}`;

function Acoes({ ordem, onDeleteOrdem }: OrdemItemProps) {
   return (
      <div className="flex justify-end gap-1">
         <PermBased resource={"ops.ordem_missao"} requiredPerm={"create"}>
            <Tooltip content="Clonar missão">
               {/* Link real: prefetch do Next e abrir em nova aba */}
               <Link
                  href={`/ops/om/${ordem.id}/clonar`}
                  aria-label={`Clonar ordem ${ordem.numero}`}
                  className={buttonVariants({
                     variant: "ghost",
                     size: "icon",
                     className:
                        "size-7 text-slate-500 hover:bg-blue-50 hover:text-blue-600",
                  })}
               >
                  <HiDocumentDuplicate aria-hidden className="size-4" />
               </Link>
            </Tooltip>
         </PermBased>
         {ordem.status === "rascunho" && (
            <PermBased resource={"ops.ordem_missao"} requiredPerm={"delete"}>
               <Tooltip content="Excluir rascunho">
                  <Button
                     variant="ghost"
                     size="icon"
                     className="size-7 text-slate-500 hover:bg-red-50 hover:text-red-600"
                     onClick={() => onDeleteOrdem(ordem)}
                     aria-label={`Excluir rascunho ${ordem.numero}`}
                  >
                     <HiTrash aria-hidden className="size-4" />
                  </Button>
               </Tooltip>
            </PermBased>
         )}
      </div>
   );
}

const OrdemLinha = memo(function OrdemLinha({
   ordem,
   onDeleteOrdem,
}: OrdemItemProps) {
   const { linkRef, abrir } = useLinhaLink();

   return (
      <TableRow onClick={abrir} className="cursor-pointer hover:bg-slate-50">
         <TableCell className="whitespace-nowrap">
            <Link
               ref={linkRef}
               href={`/ops/om/${ordem.id}`}
               aria-label={nomeDoLink(ordem)}
               className="focus-visible:outline-primary-600 inline-flex min-h-6 scroll-mt-12 items-center rounded font-mono text-sm font-semibold text-slate-900 uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
            >
               {ordem.numero}
            </Link>
         </TableCell>
         <TableCell>
            <Status status={ordem.status} />
         </TableCell>
         <TableCell>
            {ordem.etiquetas?.length > 0 ? (
               <div className="flex w-max max-w-44 flex-wrap gap-1">
                  {ordem.etiquetas.map((et) => (
                     <EtiquetaChip key={et.id} etiqueta={et} size="sm" />
                  ))}
               </div>
            ) : (
               <Vazio />
            )}
         </TableCell>
         <TableCell className={celula("Documento")}>
            {ordem.doc_ref ? (
               <span
                  className="block max-w-44 truncate text-slate-600"
                  title={ordem.doc_ref}
               >
                  {ordem.doc_ref}
               </span>
            ) : (
               <Vazio />
            )}
         </TableCell>
         <TableCell className={celula("Descrição")}>
            {ordem.tipo ? (
               <span
                  className="block truncate text-slate-700"
                  title={ordem.tipo}
               >
                  {ordem.tipo}
               </span>
            ) : (
               <Vazio />
            )}
         </TableCell>
         <TableCell className={celula("Rota")}>
            {/* Dia de muitas pernas segue na linha de baixo: numa só, ele
                espremeria a descrição e, no tablet, cortaria os botões. */}
            <div className="w-max max-2xl:max-w-56">
               <Rota etapas={ordem.etapas} />
            </div>
         </TableCell>
         {/* Os botões têm ação própria: o clique não abre a ordem */}
         <TableCell className="w-px" onClick={(e) => e.stopPropagation()}>
            <Acoes ordem={ordem} onDeleteOrdem={onDeleteOrdem} />
         </TableCell>
      </TableRow>
   );
});

const Vazio = () => <span className="text-slate-400">—</span>;

/** Abaixo de `md`, a mesma ordem em bloco: a linha inteira é o alvo. */
const OrdemBloco = memo(function OrdemBloco({
   ordem,
   onDeleteOrdem,
}: OrdemItemProps) {
   return (
      <li className="relative px-3 py-2.5 active:bg-slate-50">
         <Link
            href={`/ops/om/${ordem.id}`}
            aria-label={nomeDoLink(ordem)}
            className="focus-visible:outline-primary-600 absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2"
         />
         <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-slate-900 uppercase">
               {ordem.numero}
            </span>
            <Status status={ordem.status} />
            <div className="relative z-10 -my-1 ml-auto">
               <Acoes ordem={ordem} onDeleteOrdem={onDeleteOrdem} />
            </div>
         </div>
         {ordem.tipo && (
            <p className="truncate text-xs text-slate-600" title={ordem.tipo}>
               {ordem.tipo}
            </p>
         )}
         <div className="mt-1 flex items-end justify-between gap-2">
            <Rota etapas={ordem.etapas} />
            <div className="flex min-w-0 flex-wrap justify-end gap-1">
               {ordem.etiquetas?.map((et) => (
                  <EtiquetaChip key={et.id} etiqueta={et} size="sm" />
               ))}
            </div>
         </div>
      </li>
   );
});

export const ListaOrdens = memo(function ListaOrdens({
   ordens,
   onDeleteOrdem,
   emptyTitle = "Nenhuma ordem de missão encontrada",
   onClearFiltros,
}: ListaOrdensProps) {
   const celular = useAbaixoDe("md");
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

   if (celular) {
      return (
         <ul className={clsx(MOLDURA, "divide-y divide-slate-200")}>
            {ordens.map((ordem) => (
               <OrdemBloco
                  key={ordem.id}
                  ordem={ordem}
                  onDeleteOrdem={onDeleteOrdem}
               />
            ))}
         </ul>
      );
   }

   return (
      <Tabela>
         {ordens.map((ordem) => (
            <OrdemLinha
               key={ordem.id}
               ordem={ordem}
               onDeleteOrdem={onDeleteOrdem}
            />
         ))}
      </Tabela>
   );
});

export function ListaOrdensSkeleton({ rows = 8 }: { rows?: number }) {
   const celular = useAbaixoDe("md");
   const linhas = Array.from({ length: rows }, (_, i) => i);

   return (
      <div role="status">
         <span className="sr-only">Carregando ordens de missão…</span>
         <div aria-hidden>
            {celular ? (
               <ul className={clsx(MOLDURA, "divide-y divide-slate-200")}>
                  {linhas.map((i) => (
                     <li key={i} className="space-y-2 px-3 py-3">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-48" />
                        <Skeleton className="h-3 w-36" />
                     </li>
                  ))}
               </ul>
            ) : (
               <Tabela>
                  {linhas.map((i) => (
                     <TableRow key={i}>
                        {COLUNAS.map((c) => (
                           <TableCell key={c.titulo} className={c.celula}>
                              <Skeleton className={clsx("h-3", c.barra)} />
                           </TableCell>
                        ))}
                        <TableCell className="w-px">
                           <Skeleton className="size-7" />
                        </TableCell>
                     </TableRow>
                  ))}
               </Tabela>
            )}
         </div>
      </div>
   );
}
