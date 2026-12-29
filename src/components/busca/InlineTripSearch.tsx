"use client";

import { useEffect, useRef, useState } from "react";
import { HiPlus, HiSearch } from "react-icons/hi";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CampoBusca } from "@/components/busca/CampoBusca";
import { Badge } from "@/components/ui/badge";
import type { FuncType } from "@/constants/tripulantes/funcoes";
import { tripListOptions } from "@/hooks/queries/useTrips";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import type { CrewMember, GetTripsParams } from "services/routes/trips";

import { HighlightMatch } from "./HighlightMatch";

// Botão "Adicionar" que vira campo de busca, com a lista fora do fluxo do card.
// Usado pela etapa de voo e pela tripulação da Ordem de Missão.
export function InlineTripSearch({
   func,
   funcLabel,
   trigClass,
   assignedIds,
   onAdd,
   filtros = { per_page: 5, active: true },
   onde = "nesta etapa",
   dica = "Digite pelo menos 2 caracteres para buscar",
   className,
   botaoClassName,
}: {
   func: FuncType;
   funcLabel: string;
   trigClass: string;
   assignedIds: Set<number>;
   onAdd: (trip: CrewMember) => void;
   /** O que vai na consulta além do termo. */
   filtros?: GetTripsParams;
   /** Completa "Já atribuído …". */
   onde?: string;
   /** Texto da lista antes do mínimo de letras. */
   dica?: string;
   /** Vai na caixa do campo de busca. */
   className?: string;
   botaoClassName?: string;
}) {
   const [query, setQuery] = useState("");
   const [showSearch, setShowSearch] = useState(false);
   const addButtonRef = useRef<HTMLButtonElement>(null);
   // Fechar pelo teclado devolve o foco ao "Adicionar"; sem isso o campo
   // desmonta e o foco cai no <body>. Clique fora nao rouba.
   const returnFocusRef = useRef(false);
   const campoId = `trip-search-${func}`;

   const digitado = query.trim();
   const buscado = useDebouncedValue(digitado, 300);
   const canSearch = showSearch && digitado.length >= 2 && buscado.length >= 2;
   const { data, isFetching, isError, isPlaceholderData, refetch } = useQuery({
      ...tripListOptions({ ...filtros, search: buscado }),
      enabled: canSearch,
      // Sem a lista anterior entre termos, o Base UI perde o destaque e o Enter
      // fecha sem escolher
      placeholderData: keepPreviousData,
   });
   const jaEsta = (trip: CrewMember) =>
      trip.id == null || assignedIds.has(trip.id);
   // Quem já está vai para o fim: o Enter escolhe o primeiro da lista, mesmo
   // desabilitado
   const results: CrewMember[] = canSearch
      ? [...(data?.items ?? [])].sort(
           (a, b) => Number(jaEsta(a)) - Number(jaEsta(b))
        )
      : [];

   useEffect(() => {
      if (showSearch) {
         document.getElementById(campoId)?.focus();
      } else if (returnFocusRef.current) {
         returnFocusRef.current = false;
         addButtonRef.current?.focus();
      }
   }, [showSearch, campoId]);

   function fechar(devolverFoco: boolean) {
      returnFocusRef.current = devolverFoco;
      setShowSearch(false);
      setQuery("");
   }

   if (!showSearch) {
      return (
         <button
            ref={addButtonRef}
            type="button"
            onClick={() => setShowSearch(true)}
            aria-label={`Adicionar tripulante como ${funcLabel}`}
            className={cn(
               "flex min-h-[26px] w-full items-center justify-center gap-1 border border-dashed border-gray-300 bg-white/50 py-1 text-xs font-medium text-gray-500 transition-colors hover:border-gray-400 hover:bg-white hover:text-gray-600",
               botaoClassName
            )}
         >
            <HiPlus className="h-3.5 w-3.5" />
            Adicionar
         </button>
      );
   }

   return (
      <CampoBusca<CrewMember>
         id={campoId}
         aria-label={`Buscar tripulante por trigrama, nome ou identidade para ${funcLabel}`}
         placeholder="Trig., nome ou ID"
         icon={HiSearch}
         className={className}
         value={null}
         onChange={(trip) => {
            onAdd(trip);
            fechar(true);
         }}
         aberto
         onOpenChange={(aberto, { reason }) => {
            // Apagar o texto não é sair da busca; escolher já fecha no `onChange`
            if (!aberto && reason !== "input-clear" && reason !== "item-press")
               fechar(reason === "escape-key");
         }}
         onTermoChange={setQuery}
         grupos={results.length ? [{ rotulo: "", items: results }] : []}
         nomeDoItem={(trip) => trip.trig}
         chaveDoItem={(trip) => trip.id!}
         itemDesabilitado={jaEsta}
         classeDoItem={(trip) =>
            jaEsta(trip)
               ? "cursor-not-allowed bg-gray-50 opacity-60"
               : undefined
         }
         classeDaLista="min-w-60"
         isError={canSearch && isError}
         isFetching={canSearch && isFetching}
         desatualizada={
            digitado.length >= 2 && (buscado !== digitado || isPlaceholderData)
         }
         onRetry={refetch}
         textoFalha="Não foi possível buscar os tripulantes"
         textoDesatualizado="Não foi possível atualizar a busca"
         textoVazio={canSearch ? "Nenhum tripulante encontrado" : dica}
         renderItem={(trip) => (
            <>
               <span
                  className={cn(
                     "w-9 shrink-0 font-mono font-bold uppercase",
                     trigClass
                  )}
               >
                  <HighlightMatch text={trip.trig} term={buscado} />
               </span>
               <span
                  className="min-w-0 flex-1"
                  title={
                     jaEsta(trip)
                        ? `Já atribuído ${onde}`
                        : `Adicionar ${trip.trig} como ${funcLabel}`
                  }
               >
                  <span className="block truncate text-gray-600 uppercase">
                     {trip.user.p_g}{" "}
                     <HighlightMatch
                        text={trip.user.nome_guerra ?? ""}
                        term={buscado}
                     />
                  </span>
                  {trip.user.id_fab && (
                     <span className="block text-gray-600 tabular-nums">
                        {/* a identidade é buscada sem os separadores */}
                        <HighlightMatch
                           text={trip.user.id_fab}
                           term={buscado.replace(/[\s.-]/g, "")}
                        />
                     </span>
                  )}
               </span>
               {jaEsta(trip) && (
                  <Badge className="bg-gray-200 text-[11px] text-gray-600">
                     Adicionado
                  </Badge>
               )}
            </>
         )}
      />
   );
}
