import { useState, type ReactNode } from "react";
import type { IconType } from "react-icons";
import type { UseQueryResult } from "@tanstack/react-query";
import { FaPlus } from "react-icons/fa6";
import { HiChevronRight } from "react-icons/hi";
import PermDenied from "@/app/components/permDenied";
import { useIsSystemAdmin } from "@/app/(home)/hooks/useSystemAdmin";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { contar, type Termo } from "utils/plural";
import { LinhaLista } from "./MilitarRow";

export type ColunaCadastro<T> = {
   label: string;
   /** O título é só para leitor de tela. */
   oculto?: boolean;
   className?: string;
   /** Tamanho do dado no esqueleto. */
   esqueleto: string;
   celula: (item: T) => ReactNode;
   /** Aparece também à direita da linha no celular. */
   noCelular?: boolean;
};

/**
 * Página de um cadastro do Sistema: lista sem filtro em que a linha abre a janela
 * de edição (`JanelaCadastro`). Em linhas no celular e em tabela a partir de `md`.
 * Referência: `admin/tipos-missao`.
 */
export function ListaCadastro<T>({
   icon,
   title,
   nome,
   termo,
   consulta: { data, isError, isFetching, error, refetch },
   chave,
   rotulo,
   colunas,
   linha,
   linhasNoCelular = 1,
   novo,
   vazio,
   janela,
   children,
}: {
   icon: IconType;
   title: string;
   /** Do que é a lista, com artigo: "os projetos". */
   nome: string;
   termo: Termo;
   consulta: UseQueryResult<T[]>;
   chave: (item: T) => string | number;
   /** Como o item é chamado para leitor de tela. */
   rotulo: (item: T) => string;
   colunas: ColunaCadastro<T>[];
   /** Conteúdo da linha no celular. */
   linha: (item: T) => ReactNode;
   linhasNoCelular?: 1 | 2;
   /** Texto do botão de cadastrar. */
   novo: string;
   vazio: { title: string; description: string };
   /** Janela do cadastro; sem item, um novo. */
   janela: (item: T | null, onClose: () => void) => ReactNode;
   /** Outras janelas da tela. */
   children?: ReactNode;
}) {
   const [aberta, setAberta] = useState<{ item: T | null } | null>(null);
   const abrir = (item: T | null) => setAberta({ item });
   if (!useIsSystemAdmin()) return <PermDenied />;

   const tabela = (itens?: T[]) => (
      <Table
         className="[--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(3)] [&_tr>:first-child]:pl-3 xl:[&_tr>:first-child]:pl-5"
         containerClassName="overflow-x-visible"
      >
         <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
            <TableRow>
               {colunas.map(({ label, oculto, className }) => (
                  <TableHead key={label} className={className}>
                     <span className={cn(oculto && "sr-only")}>{label}</span>
                  </TableHead>
               ))}
               <TableHead className="w-16">
                  <span className="sr-only">Detalhes</span>
               </TableHead>
            </TableRow>
         </TableHeader>
         <TableBody>
            {itens
               ? itens.map((item) => (
                    <LinhaLista
                       key={chave(item)}
                       nome={rotulo(item)}
                       onOpen={() => abrir(item)}
                    >
                       {colunas.map(({ label, className, celula }) => (
                          <TableCell key={label} className={className}>
                             {celula(item)}
                          </TableCell>
                       ))}
                    </LinhaLista>
                 ))
               : Array.from({ length: 8 }, (_, i) => (
                    <TableRow key={i}>
                       {colunas.map(({ label, className, esqueleto }) => (
                          <TableCell key={label} className={className}>
                             <Skeleton className={cn("h-3", esqueleto)} />
                          </TableCell>
                       ))}
                       <TableCell>
                          <Skeleton className="ml-auto size-[26px]" />
                       </TableCell>
                    </TableRow>
                 ))}
         </TableBody>
      </Table>
   );

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={icon}
            section="Administração"
            title={title}
         >
            {data && (
               <span className="text-xs text-slate-600 max-sm:hidden">
                  {contar(data.length, termo)}
               </span>
            )}
            <HeaderAction
               icon={FaPlus}
               label={novo}
               variant="outline"
               onClick={() => abrir(null)}
            />
         </PageHeader>

         {isError && data && (
            <StaleNotice onRetry={refetch} retrying={isFetching} />
         )}

         {isError && !data ? (
            <ErrorState
               title={`Não foi possível carregar ${nome}`}
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : data?.length === 0 ? (
            <EmptyState icon={icon} titleAs="h2" {...vazio} />
         ) : (
            <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
               {data ? (
                  <>
                     <ul className="divide-y divide-slate-100 md:hidden">
                        {data.map((item) => (
                           <li
                              key={chave(item)}
                              className="relative flex items-center gap-2 px-3.5 py-2 active:bg-slate-50"
                           >
                              {/* O `after` estende o toque à linha inteira; o que
                                  é clicável à direita fica por cima dele. */}
                              <button
                                 type="button"
                                 aria-haspopup="dialog"
                                 onClick={() => abrir(item)}
                                 className="focus-visible:after:outline-primary-600 flex min-h-8 min-w-0 flex-1 items-center gap-2.5 text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-[2px] focus-visible:after:-outline-offset-2 focus-visible:after:[outline-style:solid]"
                              >
                                 {linha(item)}
                              </button>
                              <span className="pointer-events-none relative z-1 flex shrink-0 items-center gap-1 text-xs text-slate-600 [&_button]:pointer-events-auto">
                                 {colunas.map(
                                    ({ label, noCelular, celula }) =>
                                       noCelular && (
                                          <span key={label}>
                                             {celula(item)}
                                          </span>
                                       )
                                 )}
                              </span>
                              <HiChevronRight
                                 aria-hidden
                                 className="size-4 shrink-0 text-slate-400"
                              />
                           </li>
                        ))}
                     </ul>
                     <div className="hidden md:block">{tabela(data)}</div>
                  </>
               ) : (
                  <div role="status">
                     <span className="sr-only">Carregando {nome}…</span>
                     <div inert>
                        <ul className="divide-y divide-slate-100 md:hidden">
                           {Array.from({ length: 8 }, (_, i) => (
                              <li
                                 key={i}
                                 className="flex items-center gap-2.5 px-3.5 py-2"
                              >
                                 <Skeleton className="size-8 shrink-0" />
                                 <div
                                    className={cn(
                                       "flex-1",
                                       linhasNoCelular === 2 &&
                                          "flex h-9 flex-col justify-between py-0.5"
                                    )}
                                 >
                                    <Skeleton className="h-3.5 w-28" />
                                    {linhasNoCelular === 2 && (
                                       <Skeleton className="h-3.5 w-44" />
                                    )}
                                 </div>
                                 <Skeleton className="size-4" />
                              </li>
                           ))}
                        </ul>
                        <div className="hidden md:block">{tabela()}</div>
                     </div>
                  </div>
               )}
            </div>
         )}

         {aberta && janela(aberta.item, () => setAberta(null))}
         {children}
      </div>
   );
}
