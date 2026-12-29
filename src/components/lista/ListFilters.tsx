"use client";

import { useRef, useState, type ReactNode, type MouseEvent } from "react";
import { HiFilter, HiSearch, HiX } from "react-icons/hi";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAbaixoDe, type Breakpoint } from "@/hooks/useAbaixoDe";
import { cn } from "@/lib/utils";

type ListFiltersProps = {
   busca?: {
      label: string;
      placeholder: string;
      value: string;
      onChange: (value: string) => void;
   };
   /** No lugar da busca, em tela sem ela: o filtro que fica sempre à vista. */
   antes?: ReactNode;
   className?: string;
   /** Recorte Ativos/Inativos. */
   situacao?: {
      label: string;
      ativos: boolean;
      onChange: (ativos: boolean) => void;
   };
   /** Botão da lista, depois dos filtros; no celular continua à vista. */
   acao?: ReactNode;
   /** Seletores da tela. */
   children: ReactNode;
   /** Com ele, os `children` vão para o painel em qualquer largura, e isto é o
    *  que fica na linha; abaixo de `painelAbaixoDe`, vai para o painel também. */
   naLinha?: ReactNode;
   /** Uma etiqueta por escolha dos seletores. */
   chips: { key: string; label: string; onRemove: () => void }[];
   onClear: () => void;
   /** Botão que fecha o painel do celular: "Ver 23 tripulantes". */
   resultado: string;
   /** No botão do celular, no lugar de "Filtros": o recorte fora do padrão. */
   resumo?: string;
   /** Habilita o "Limpar" do painel em tela sem busca nem etiquetas, quando o
    *  recorte está fora do padrão. */
   podeLimpar?: boolean;
   /** Largura abaixo da qual os seletores vão para o painel. */
   painelAbaixoDe?: Breakpoint;
};

/**
 * Busca e filtros de uma lista: numa linha a partir de `md`, com as escolhas em
 * etiquetas abaixo; no celular, busca e um botão que abre os filtros em painel.
 * Recebe os valores EXIBIDOS (rascunho e escolhas ainda não gravadas na URL).
 */
export function ListFilters({
   busca,
   antes,
   className,
   situacao,
   acao,
   children,
   naLinha,
   chips,
   onClear,
   resultado,
   resumo,
   podeLimpar,
   painelAbaixoDe = "md",
}: ListFiltersProps) {
   const compacto = useAbaixoDe(painelAbaixoDe);
   const comPainel = compacto || naLinha !== undefined;
   const verRef = useRef<HTMLButtonElement>(null);
   const raizRef = useRef<HTMLDivElement>(null);
   const [painelAberto, setPainelAberto] = useState(false);
   const mudarPainel = (aberto: boolean) => {
      // Desmontado sem `blur`, o campo perderia a data ainda em pausa.
      const foco = document.activeElement as HTMLInputElement | null;
      if (!aberto && foco?.type === "date") foco.blur();
      setPainelAberto(aberto);
   };

   // O recorte Ativos/Inativos entra na conta: fechado o painel, o número é a
   // única pista de que a lista não está no padrão.
   const escolhas = chips.length + (situacao && !situacao.ativos ? 1 : 0);
   const temFiltro = escolhas > 0 || !!busca?.value;

   // Pelo teclado (`detail` 0), a etiqueta que some levaria o foco com ela: vai
   // para a seguinte ou, sem nenhuma, para o primeiro campo. Data não serve: ela
   // guarda os limites de antes enquanto tem o foco.
   const passarFoco = (
      e: MouseEvent<HTMLButtonElement>,
      somemTodas: boolean
   ) => {
      if (e.detail !== 0) return;
      const campo = raizRef.current?.querySelector<HTMLElement>(
         "input:not([type=date]), select"
      );
      const seguinte = e.currentTarget.nextElementSibling as HTMLElement | null;
      (somemTodas ? campo : seguinte)?.focus();
      // A seguinte pode sumir junto (as duas datas de um período).
      setTimeout(() => {
         if (document.activeElement === document.body) campo?.focus();
      });
   };

   const campos = (
      <>
         {children}
         {situacao && (
            <SegmentedControl
               sizing="sm"
               options={[
                  { label: "Ativos", value: "true" },
                  { label: "Inativos", value: "false" },
               ]}
               value={String(situacao.ativos) as "true" | "false"}
               onChange={(value) => situacao.onChange(value === "true")}
               ariaLabel={situacao.label}
               className="w-full md:w-auto"
            />
         )}
      </>
   );

   return (
      <div
         ref={raizRef}
         className={cn("space-y-3 border-b border-slate-200 p-3", className)}
      >
         <div className="flex items-center gap-3">
            {busca ? (
               <div className="min-w-0 flex-1">
                  <Input
                     icon={HiSearch}
                     type="search"
                     aria-label={busca.label}
                     placeholder={busca.placeholder}
                     value={busca.value}
                     onChange={(e) => busca.onChange(e.target.value)}
                  />
               </div>
            ) : (
               <div className="min-w-0 max-md:flex-1">{antes}</div>
            )}
            {!compacto && naLinha}
            {comPainel ? (
               <Button
                  variant="outline"
                  className="h-[34px] gap-1 text-xs"
                  onClick={() => setPainelAberto(true)}
               >
                  <HiFilter />
                  {resumo ? (
                     <>
                        <span className="sr-only">Filtros: </span>
                        <span className="max-w-24 truncate">{resumo}</span>
                     </>
                  ) : (
                     "Filtros"
                  )}
                  {escolhas > 0 && <Badge>{escolhas}</Badge>}
               </Button>
            ) : (
               campos
            )}
            {acao}
         </div>

         <Dialog
            open={comPainel && painelAberto}
            onOpenChange={(aberto) => mudarPainel(aberto)}
         >
            <DialogContent>
               <DialogHeader>
                  <DialogTitle>Filtros</DialogTitle>
               </DialogHeader>
               <DialogBody className="space-y-3">
                  {compacto && naLinha}
                  {campos}
               </DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     onClick={() => {
                        onClear();
                        // O botão se desabilita: sem isto o foco cairia fora.
                        verRef.current?.focus();
                     }}
                     disabled={!(podeLimpar ?? temFiltro)}
                  >
                     Limpar
                  </Button>
                  <Button
                     ref={verRef}
                     size="sm"
                     onClick={() => mudarPainel(false)}
                  >
                     {resultado}
                  </Button>
               </DialogFooter>
            </DialogContent>
         </Dialog>

         {!compacto && temFiltro && (
            <div className="flex flex-wrap items-center gap-1.5">
               {chips.map(({ key, label, onRemove }) => (
                  <button
                     key={key}
                     type="button"
                     onClick={(e) => {
                        passarFoco(e, escolhas === 1 && !busca?.value);
                        onRemove();
                     }}
                     aria-label={`Remover filtro ${label}`}
                     title={`Remover filtro ${label}`}
                     className="focus-visible:outline-primary-600 group inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 py-1 pr-1.5 pl-2 text-xs leading-5 font-medium text-slate-700 transition-colors outline-none hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
                  >
                     {label}
                     <HiX className="h-3 w-3 text-slate-400 group-hover:text-slate-700" />
                  </button>
               ))}
               <button
                  type="button"
                  onClick={(e) => {
                     passarFoco(e, true);
                     onClear();
                  }}
                  className="focus-visible:outline-primary-600 rounded px-2 py-1 text-xs leading-5 font-medium text-slate-500 underline-offset-2 outline-none hover:text-slate-800 hover:underline focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
               >
                  Limpar filtros
               </button>
            </div>
         )}
      </div>
   );
}
