import { useRef, type ReactNode } from "react";
import Link from "next/link";
import { HiChevronRight } from "react-icons/hi";
import { Checkbox } from "@/components/ui/checkbox";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import { THEME_META, type OrgTheme } from "@/lib/orgTheme";
import { cn } from "@/lib/utils";

const SETA =
   "hover:border-primary-300 hover:text-primary-700 focus-visible:outline-primary-600 inline-flex items-center justify-center rounded border border-slate-200 p-1 text-slate-500 transition-colors outline-none focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]";

/** Caixa que marca a página. Sem `selection` (esqueleto), só o espaço dela. */
export function SelectAllHead({
   selection,
   onde = "desta página",
}: {
   /** O que a caixa marca: a lista sem paginação diz "da lista". */
   onde?: string;
   selection?: { selected: number; total: number; onToggleAll: () => void };
}) {
   const all =
      !!selection &&
      selection.total > 0 &&
      selection.selected === selection.total;
   return (
      // `w-10` e `pr-0`: o checkbox tem 20px, e o recuo da tabela afastaria
      // demais a coluna seguinte.
      <TableHead className="w-10 pr-0 pl-3 2xl:pl-5">
         {selection ? (
            <Checkbox
               checked={all}
               // Parte da página marcada.
               indeterminate={selection.selected > 0 && !all}
               onCheckedChange={selection.onToggleAll}
               aria-label={
                  all ? `Desmarcar todos ${onde}` : `Selecionar todos ${onde}`
               }
            />
         ) : (
            <div className="size-5 animate-pulse rounded bg-slate-200" />
         )}
      </TableHead>
   );
}

/**
 * Linha de tabela que abre o item inteiro: as células da tela e a seta. Clicar em
 * qualquer ponto aciona a seta, que segue sendo o único ponto de teclado e leitor
 * de tela.
 */
export function LinhaLista({
   nome,
   title = `Detalhes de ${nome}`,
   href,
   onOpen,
   chave,
   className = "hover:bg-gray-50",
   children,
}: {
   /** De quem são os detalhes, para o leitor de tela. */
   nome: string;
   title?: string;
   href?: string | null;
   /** No lugar do `href`: os detalhes abrem numa janela da própria tela. */
   onOpen?: () => void;
   /** Para a lista achar a linha de novo depois de gravar. */
   chave?: string | number;
   className?: string;
   children: ReactNode;
}) {
   const linkRef = useRef<HTMLAnchorElement>(null);
   const botaoRef = useRef<HTMLButtonElement>(null);
   return (
      <TableRow
         data-chave={chave}
         onClick={(e) => {
            const alvo = e.target as Element;
            if (alvo.closest("a, button, label")) return;
            if (window.getSelection()?.toString()) return;
            if (onOpen) {
               // É para onde a janela devolve o foco ao fechar.
               botaoRef.current?.focus({ preventScroll: true });
               onOpen();
               return;
            }
            const { ctrlKey, metaKey, shiftKey } = e;
            linkRef.current?.dispatchEvent(
               new MouseEvent("click", {
                  bubbles: true,
                  cancelable: true,
                  ctrlKey,
                  metaKey,
                  shiftKey,
               })
            );
         }}
         className={cn(className, (href || onOpen) && "cursor-pointer")}
      >
         {children}
         <TableCell className="text-right">
            {href && (
               <Link
                  ref={linkRef}
                  href={href}
                  aria-label={`Detalhes de ${nome}`}
                  title={title}
                  className={SETA}
               >
                  <HiChevronRight className="h-4 w-4" />
               </Link>
            )}
            {onOpen && (
               <button
                  ref={botaoRef}
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Detalhes de ${nome}`}
                  title={title}
                  onClick={onOpen}
                  className={SETA}
               >
                  <HiChevronRight className="h-4 w-4" />
               </button>
            )}
         </TableCell>
      </TableRow>
   );
}

/** Linha de militar numa lista: caixa de seleção e as células da tela. */
export function MilitarRow({
   militar,
   href,
   onOpen,
   checked,
   onToggle,
   children,
}: {
   militar: { posto: { short: string }; nome_guerra: string };
   href?: string | null;
   onOpen?: () => void;
   checked?: boolean;
   /** Sem ele, a lista não tem caixas de seleção. */
   onToggle?: () => void;
   children: ReactNode;
}) {
   return (
      <LinhaLista
         nome={militar.nome_guerra}
         title={`Detalhes de ${militar.nome_guerra.toUpperCase()}`}
         href={href}
         onOpen={onOpen}
         // Marcada, a linha escurece no próprio tom sob o mouse.
         className={
            checked ? "bg-primary-50/60 hover:bg-primary-50" : undefined
         }
      >
         {/* A `<label>` ocupa a célula inteira, para a sobra em volta do
             quadrinho também marcar em vez de ser área morta. */}
         {onToggle && (
            <TableCell className="w-10 p-0">
               <label className="flex cursor-pointer items-center py-2 pl-3 2xl:pl-5">
                  <Checkbox
                     checked={checked}
                     onCheckedChange={onToggle}
                     aria-label={`Selecionar ${militar.posto.short} ${militar.nome_guerra}`}
                  />
               </label>
            </TableCell>
         )}
         {children}
      </LinhaLista>
   );
}

/** Posto e nome de guerra numa linha; o nome completo aparece sob o mouse. */
export function MilitarCell({
   pg,
   nome,
   nomeCompleto,
}: {
   pg: string;
   nome: string;
   nomeCompleto?: string | null;
}) {
   return (
      <TableCell>
         <span
            className="flex max-w-40 gap-2 xl:max-w-56"
            title={nomeCompleto ?? undefined}
         >
            <span className="w-6 shrink-0 font-medium text-slate-600 uppercase">
               {pg}
            </span>
            <span className="truncate font-medium text-slate-800 capitalize">
               {nome}
            </span>
         </span>
      </TableCell>
   );
}

/** Ponto e palavra: a cor nunca é a única pista. */
export function Situacao({ ativo }: { ativo: boolean }) {
   return (
      <span className="inline-flex items-center gap-1.5 text-slate-600">
         <span
            aria-hidden
            className={cn(
               "size-1.5 rounded-full",
               ativo ? "bg-emerald-500" : "bg-slate-400"
            )}
         />
         {ativo ? "Ativo" : "Inativo"}
      </span>
   );
}

/** Diz o que está marcado fora da vista; sem isso, o contador da barra parece não
 *  bater com a lista. Fica sempre montado: leitor de tela não anuncia
 *  `role="status"` que já nasce com o texto. */
export function OffPageNotice({
   quantidade,
   fora = "desta página",
   className,
}: {
   quantidade: number;
   /** Fora de quê: a lista sem paginação diz "do filtro atual". */
   fora?: string;
   className?: string;
}) {
   return (
      <div role="status" className={className}>
         {quantidade > 0 && (
            <p className="px-3.5 py-2 text-xs text-slate-500">
               {quantidade} {quantidade === 1 ? "selecionado" : "selecionados"}{" "}
               fora {fora}
            </p>
         )}
      </div>
   );
}

/** Posto em caixa alta e nome de guerra com iniciais: "2S Fulano". */
export function Militar({
   user,
}: {
   user: { p_g: string; nome_guerra: string };
}) {
   return (
      <>
         <span className="uppercase">{user.p_g}</span>{" "}
         <span className="capitalize">{user.nome_guerra}</span>
      </>
   );
}

/** Ponto na cor da organização e a sigla, que é quem informa. */
export function Unidade({ sigla, tema }: { sigla: string; tema?: OrgTheme }) {
   return (
      <span className="inline-flex shrink-0 items-center gap-1.5">
         <span
            aria-hidden
            className={cn(
               "size-2 shrink-0 rounded-full",
               tema ? THEME_META[tema].swatch : "bg-slate-300"
            )}
         />
         <span className="uppercase">{sigla}</span>
      </span>
   );
}
