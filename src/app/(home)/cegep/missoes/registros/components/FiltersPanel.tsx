"use client";

import { useRef, type ReactNode } from "react";
import clsx from "clsx";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { DateFilterInput } from "@/components/DateFilterInput";
import { MultiSelect } from "@/components/MultiSelect";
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
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import {
   FiltroInternacional,
   RegistrosFilters,
} from "../hooks/useRegistrosFilters";

/** `id` do painel: o botão que o abre e fecha aponta para ele (`aria-controls`). */
export const PAINEL_FILTROS_ID = "registros-filtros-painel";

type Props = {
   filters: RegistrosFilters;
   /** Painel recolhível aberto (telas largas). */
   show: boolean;
   /** Com ela (abaixo de `lg`), os campos vão para uma janela. */
   janela?: {
      aberta: boolean;
      fechar: () => void;
      /** Botão que a fecha: "Ver 37 missões". */
      resultado: string;
   };
};

const ROTULO = "block text-xs font-medium text-slate-700";

function Campo({
   rotulo,
   htmlFor,
   className,
   children,
}: {
   rotulo: ReactNode;
   /** Sem ele o controle não é campo nativo e leva o próprio nome. */
   htmlFor?: string;
   className?: string;
   children: ReactNode;
}) {
   const Rotulo = htmlFor ? "label" : "span";
   return (
      <div className={clsx("min-w-0 space-y-1", className)}>
         <Rotulo
            htmlFor={htmlFor}
            aria-hidden={htmlFor ? undefined : true}
            className={ROTULO}
         >
            {rotulo}
         </Rotulo>
         {children}
      </div>
   );
}

export function FiltersPanel({ filters, show, janela }: Props) {
   const {
      data: etiquetasDisponiveis = [],
      isError: erroEtiquetas,
      isFetching: buscandoEtiquetas,
      refetch: recarregarEtiquetas,
   } = useEtiquetasMissoes();
   const {
      tipoDocExibido,
      tipoExibido,
      dataInicioExibida,
      dataFimExibida,
      etiquetasExibidas,
      internacionalExibido,
      setInternacional,
      localNDoc,
      localUserSearch,
      localCitySearch,
      setTipoDoc,
      setSelectedTipo,
      handleNDocChange,
      handleUserSearchChange,
      handleCitySearchChange,
      commitDataInicio,
      commitDataFim,
      toggleEtiqueta,
      hasActiveFilters,
      clearFilters,
   } = filters;
   const verRef = useRef<HTMLButtonElement>(null);
   // Na janela, de duas colunas, estes dois tomam a linha toda.
   const linhaToda = janela ? "col-span-2" : undefined;

   const campos = (
      <>
         <div
            className={clsx(
               "grid gap-3",
               janela ? "grid-cols-2" : "grid-cols-4 xl:grid-cols-8"
            )}
         >
            <Campo rotulo="Tipo da Ordem">
               <MultiSelect
                  ariaLabel="Tipo da Ordem"
                  options={[
                     { value: "om", label: "Missão" },
                     { value: "os", label: "Serviço" },
                  ]}
                  selected={tipoDocExibido}
                  onChange={setTipoDoc}
                  placeholder="Todos"
                  sizing="sm"
               />
            </Campo>
            <Campo rotulo="Nº da Ordem" htmlFor="reg-n-ordem">
               <Input
                  id="reg-n-ordem"
                  inputMode="numeric"
                  value={localNDoc}
                  // Filtra o valor, e não a tecla: colar, atalhos e navegação
                  // seguem funcionando.
                  onChange={(e) => {
                     const campo = e.target;
                     const digitado = campo.value;
                     const digitos = digitado.replace(/\D/g, "");
                     if (digitos !== digitado) {
                        // Reescrito aqui, com o cursor no lugar: deixado para o
                        // React, ele iria para o fim.
                        const cursor = digitado
                           .slice(0, campo.selectionStart ?? digitado.length)
                           .replace(/\D/g, "").length;
                        campo.value = digitos;
                        campo.setSelectionRange(cursor, cursor);
                     }
                     handleNDocChange(digitos);
                  }}
                  placeholder="Número"
               />
            </Campo>
            <Campo rotulo="Tipo de Missão">
               <MultiSelect
                  ariaLabel="Tipo de Missão"
                  options={[
                     { value: "tal", label: "TAL" },
                     { value: "adm", label: "ADM" },
                     { value: "opr", label: "OPR" },
                  ]}
                  selected={tipoExibido}
                  onChange={setSelectedTipo}
                  placeholder="Todos"
                  sizing="sm"
               />
            </Campo>
            <Campo rotulo="Militar" htmlFor="reg-militar">
               <Input
                  id="reg-militar"
                  value={localUserSearch}
                  onChange={(e) => handleUserSearchChange(e.target.value)}
                  placeholder="Nome de guerra"
               />
            </Campo>
            <Campo rotulo="Cidade" htmlFor="reg-cidade" className={linhaToda}>
               <Input
                  id="reg-cidade"
                  value={localCitySearch}
                  onChange={(e) => handleCitySearchChange(e.target.value)}
                  placeholder="Município"
               />
            </Campo>
            <Campo rotulo="Afastamento" htmlFor="reg-afastamento">
               <DateFilterInput
                  id="reg-afastamento"
                  value={dataInicioExibida}
                  onCommit={commitDataInicio}
               />
            </Campo>
            <Campo rotulo="Regresso" htmlFor="reg-regresso">
               <DateFilterInput
                  id="reg-regresso"
                  value={dataFimExibida}
                  onCommit={commitDataFim}
               />
            </Campo>
            <Campo
               rotulo={
                  <>
                     <span aria-hidden>🌎</span> Internacional
                  </>
               }
               htmlFor="reg-internacional"
               className={linhaToda}
            >
               <NativeSelect
                  id="reg-internacional"
                  value={internacionalExibido}
                  onChange={(e) =>
                     setInternacional(e.target.value as FiltroInternacional)
                  }
               >
                  <option value="">Todas</option>
                  <option value="sim">Sim</option>
                  <option value="nao">Não</option>
               </NativeSelect>
            </Campo>
         </div>

         {/* Sem a lista por falha de carga, diz por quê em vez de sumir como se
             não houvesse etiquetas. */}
         {erroEtiquetas && etiquetasDisponiveis.length === 0 && (
            <StaleNotice
               role="alert"
               className="mt-3"
               message="Não foi possível carregar as etiquetas"
               onRetry={() => recarregarEtiquetas()}
               retrying={buscandoEtiquetas}
            />
         )}
         {etiquetasDisponiveis.length > 0 && (
            <div
               role="group"
               aria-label="Filtrar por etiquetas"
               className="mt-3 flex flex-wrap items-center gap-2"
            >
               <span aria-hidden className={ROTULO}>
                  Etiquetas
               </span>
               {etiquetasDisponiveis.map((etiqueta, index) => (
                  <EtiquetaChip
                     key={etiqueta.id ?? `etiqueta-${index}`}
                     etiqueta={etiqueta}
                     selected={etiquetasExibidas.includes(etiqueta.id!)}
                     onToggle={() => toggleEtiqueta(etiqueta.id!)}
                  />
               ))}
            </div>
         )}
      </>
   );

   if (janela) {
      return (
         <Dialog
            open={janela.aberta}
            onOpenChange={(aberta) => !aberta && janela.fechar()}
         >
            <DialogContent>
               <DialogHeader>
                  <DialogTitle>Filtros</DialogTitle>
               </DialogHeader>
               <DialogBody>{campos}</DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     disabled={!hasActiveFilters}
                     onClick={() => {
                        clearFilters();
                        // O botão se desabilita: sem isto o foco cairia fora.
                        verRef.current?.focus();
                     }}
                  >
                     Limpar
                  </Button>
                  <Button ref={verRef} size="sm" onClick={janela.fechar}>
                     {janela.resultado}
                  </Button>
               </DialogFooter>
            </DialogContent>
         </Dialog>
      );
   }

   return (
      // Painel colapsável (transição grid-rows, igual Pagamentos).
      <section
         id={PAINEL_FILTROS_ID}
         inert={!show}
         className={clsx(
            "grid shrink-0 transition-[grid-template-rows] duration-300 ease-in-out",
            show ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
         )}
      >
         <div className="overflow-hidden">
            <div className="px-3 pt-3 pb-1">{campos}</div>
         </div>
      </section>
   );
}
