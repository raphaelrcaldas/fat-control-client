import { Fragment, useRef, useState, type ReactNode } from "react";
import type { IconType } from "react-icons";
import Link from "next/link";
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
import { Tabs } from "@/components/ui/tabs";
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

const TOQUE =
   "focus-visible:after:outline-primary-600 flex min-h-8 min-w-0 flex-1 items-center gap-2.5 text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-[2px] focus-visible:after:-outline-offset-2 focus-visible:after:[outline-style:solid]";

/**
 * Página de um cadastro do Sistema: lista em que a linha abre a janela de edição
 * (`JanelaCadastro`) ou, com `href`, a página do item. Em linhas no celular e em
 * tabela a partir de `md`.
 * Referência: `admin/tipos-missao`; com filtro e grupos, `admin/diarias`.
 */
export function ListaCadastro<T, G extends string | number = number>({
   tone = "system",
   section = "Administração",
   icon,
   title,
   nota,
   abas,
   nome,
   termo,
   consulta,
   filtros,
   grupos,
   chave,
   rotulo,
   fixo,
   href,
   colunas,
   linha,
   linhasNoCelular = 1,
   novo,
   novoEmDestaque = false,
   podeAbrirNovo,
   vazio,
   janela,
   children,
}: {
   /** `system`: só o administrador do Sistema abre. */
   tone?: "brand" | "system";
   section?: string;
   icon: IconType;
   title: string;
   /** No cabeçalho, no lugar da contagem; vazia, tira a contagem. */
   nota?: string;
   /** Listas irmãs na mesma tela. Quem usa troca as demais props pela aba. */
   abas?: {
      label: string;
      value: string;
      onChange: (aba: string) => void;
      tabs: { key: string; label: string; total?: number }[];
   };
   /** Do que é a lista, com artigo: "os projetos". */
   nome: string;
   termo: Termo;
   consulta: Pick<
      UseQueryResult<T[]>,
      "data" | "isError" | "isFetching" | "isPlaceholderData" | "error"
   > & { refetch: () => unknown };
   /** Faixa acima da lista. */
   filtros?: ReactNode;
   /** Separa a lista por grupo, cada um com o seu título. */
   grupos?: {
      de: (item: T) => G;
      titulo: (grupo: G) => ReactNode;
      /** Grupos que aparecem mesmo sem item. */
      todos?: G[];
      vazio?: string;
   };
   chave: (item: T) => string | number;
   /** Como o item é chamado para leitor de tela. */
   rotulo: (item: T) => string;
   /** Item que não abre. */
   fixo?: (item: T) => boolean;
   /** A linha leva a outra página, em vez de abrir a janela. */
   href?: (item: T) => string;
   colunas: ColunaCadastro<T>[];
   /** Conteúdo da linha no celular. */
   linha: (item: T) => ReactNode;
   linhasNoCelular?: 1 | 2;
   /** Texto do botão de cadastrar; ausente para quem não pode. */
   novo?: string;
   /** Botão cheio, nas telas de trabalho da organização. */
   novoEmDestaque?: boolean;
   /** Quando a janela do novo não usa a lista; sem ela, espera a lista. */
   podeAbrirNovo?: boolean;
   vazio: { title: string; description: string; action?: ReactNode };
   /** Janela do cadastro; sem item, um novo. */
   janela: (item: T | null, onClose: () => void) => ReactNode;
   /** Outras janelas da tela. */
   children?: ReactNode;
}) {
   const { isError, isFetching, isPlaceholderData, error, refetch } = consulta;
   // A lista vazia do filtro anterior não diz nada sobre o filtro novo.
   const data =
      isPlaceholderData && consulta.data?.length === 0
         ? undefined
         : consulta.data;
   const [aberta, setAberta] = useState<{ item: T | null } | null>(null);
   const abrir = (item: T | null) => setAberta({ item });
   const raizRef = useRef<HTMLDivElement>(null);
   const fechar = () => {
      setAberta(null);
      // A gravação pode ter mudado a linha de lugar ou tirado ela da lista: sem
      // quem abriu a janela, o foco cairia no `body`. Vai para a linha ou, sem
      // ela, para o começo da tela. O que está oculto não aceita o foco.
      setTimeout(() => {
         if (document.activeElement !== document.body) return;
         const alvos = [
            ...(raizRef.current?.querySelectorAll<HTMLElement>(
               "button, input, select"
            ) ?? []),
         ];
         const { item } = aberta ?? {};
         const daLinha = alvos.filter(
            (alvo) =>
               item &&
               alvo.matches("[aria-haspopup=dialog]") &&
               alvo.closest<HTMLElement>("[data-chave]")?.dataset.chave ===
                  String(chave(item))
         );
         for (const alvo of [...daLinha, ...alvos]) {
            // Sem a linha, a página fica onde estava: quem exclui vários em
            // seguida não perde o lugar.
            alvo.focus({ preventScroll: !daLinha.includes(alvo) });
            if (document.activeElement === alvo) return;
         }
      });
   };
   const sistema = useIsSystemAdmin();
   if (tone === "system" && !sistema) return <PermDenied />;

   const blocos: { grupo?: G; titulo?: ReactNode; itens: T[] }[] = grupos
      ? [...new Set([...(grupos.todos ?? []), ...(data ?? []).map(grupos.de)])]
           .sort((a, b) => (a < b ? -1 : 1))
           .map((g) => ({
              grupo: g,
              titulo: grupos.titulo(g),
              itens: (data ?? []).filter((item) => grupos.de(item) === g),
           }))
      : [{ itens: data ?? [] }];

   const tabela = (carregada: boolean) => (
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
         {carregada ? (
            blocos.map(({ grupo, titulo, itens }) => (
               <TableBody
                  key={grupo ?? ""}
                  className="border-border not-first-of-type:border-t"
               >
                  {titulo && (
                     <TableRow>
                        <TableHead
                           scope="rowgroup"
                           colSpan={colunas.length + 1}
                           className="font-semibold text-slate-700"
                        >
                           {titulo}
                        </TableHead>
                     </TableRow>
                  )}
                  {itens.map((item) => (
                     <LinhaLista
                        key={chave(item)}
                        chave={chave(item)}
                        nome={rotulo(item)}
                        href={fixo?.(item) ? undefined : href?.(item)}
                        onOpen={
                           fixo?.(item) || href ? undefined : () => abrir(item)
                        }
                     >
                        {colunas.map(({ label, className, celula }) => (
                           <TableCell key={label} className={className}>
                              {celula(item)}
                           </TableCell>
                        ))}
                     </LinhaLista>
                  ))}
                  {itens.length === 0 && (
                     <TableRow>
                        <TableCell colSpan={colunas.length + 1}>
                           {grupos?.vazio}
                        </TableCell>
                     </TableRow>
                  )}
               </TableBody>
            ))
         ) : (
            <TableBody>
               {Array.from({ length: 8 }, (_, i) => (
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
         )}
      </Table>
   );

   const corpo = (
      <>
         {isError && data && (
            <StaleNotice onRetry={refetch} retrying={isFetching} />
         )}

         {filtros}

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
            <div
               // Troca de filtro: a lista do filtro anterior espera a nova.
               inert={data && isPlaceholderData}
               className={cn(
                  "overflow-clip rounded border border-slate-200 bg-white shadow-sm transition-opacity",
                  data && isPlaceholderData && "opacity-50"
               )}
            >
               {data ? (
                  <>
                     <ul className="divide-y divide-slate-100 md:hidden">
                        {blocos.map(({ grupo, titulo, itens }) => (
                           <Fragment key={grupo ?? ""}>
                              {titulo && (
                                 <li className="bg-gray-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                                    {titulo}
                                 </li>
                              )}
                              {itens.map((item) => (
                                 <li
                                    key={chave(item)}
                                    data-chave={chave(item)}
                                    className="relative flex items-center gap-2 px-3.5 py-2 active:bg-slate-50"
                                 >
                                    {/* O `after` estende o toque à linha inteira; o que
                                  é clicável à direita fica por cima dele. */}
                                    {fixo?.(item) ? (
                                       <div className="flex min-h-8 min-w-0 flex-1 items-center gap-2.5">
                                          {linha(item)}
                                       </div>
                                    ) : href ? (
                                       <Link
                                          href={href(item)}
                                          className={TOQUE}
                                       >
                                          {linha(item)}
                                       </Link>
                                    ) : (
                                       <button
                                          type="button"
                                          aria-haspopup="dialog"
                                          onClick={() => abrir(item)}
                                          className={TOQUE}
                                       >
                                          {linha(item)}
                                       </button>
                                    )}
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
                                       className={cn(
                                          "size-4 shrink-0 text-slate-400",
                                          fixo?.(item) && "invisible"
                                       )}
                                    />
                                 </li>
                              ))}
                              {itens.length === 0 && (
                                 <li className="px-3.5 py-2 text-xs text-slate-600">
                                    {grupos?.vazio}
                                 </li>
                              )}
                           </Fragment>
                        ))}
                     </ul>
                     <div className="hidden md:block">{tabela(true)}</div>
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
                        <div className="hidden md:block">{tabela(false)}</div>
                     </div>
                  </div>
               )}
            </div>
         )}
      </>
   );

   const contagem = nota ?? (data && contar(data.length, termo));

   return (
      <div ref={raizRef} className="space-y-2">
         <PageHeader tone={tone} icon={icon} section={section} title={title}>
            {contagem && (
               <span className="text-xs text-slate-600 max-sm:hidden">
                  {contagem}
               </span>
            )}
            {novo && (
               <HeaderAction
                  icon={FaPlus}
                  label={novo}
                  variant={novoEmDestaque ? undefined : "outline"}
                  // A janela usa os dados da lista.
                  disabled={!(podeAbrirNovo ?? data)}
                  onClick={() => abrir(null)}
               />
            )}
         </PageHeader>

         {abas ? (
            <Tabs
               label={abas.label}
               value={abas.value}
               onChange={abas.onChange}
               tabs={abas.tabs.map(({ key, label, total }) => ({
                  key,
                  label: (
                     <>
                        {label}{" "}
                        {total !== undefined && (
                           <span className="ml-0.5 font-normal text-slate-600">
                              {total}
                           </span>
                        )}
                     </>
                  ),
                  content: <div className="space-y-2 pt-2">{corpo}</div>,
               }))}
            />
         ) : (
            corpo
         )}

         {aberta && janela(aberta.item, fechar)}
         {children}
      </div>
   );
}
