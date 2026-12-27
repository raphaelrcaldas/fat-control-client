"use client";

import { useState, type AriaAttributes } from "react";
import { FaMapMarkerAlt } from "react-icons/fa";
import { TbMapPin } from "react-icons/tb";

import { CampoBusca } from "@/components/busca/CampoBusca";
import { cn } from "@/lib/utils";
import type { Cidade } from "services/routes/cities";
import {
   useCitySearch,
   type CityFetcher,
   type RankedCidade,
} from "./useCitySearch";

type CampoCidadeProps = AriaAttributes & {
   id?: string;
   value: Cidade | null;
   /** Só com uma cidade escolhida: sair sem escolher mantém a atual. */
   onChange: (cidade: RankedCidade) => void;
   /** Fonte de dados; default = busca genérica. Pernoite usa a ranqueada. */
   fetcher?: CityFetcher;
   queryKey?: (term: string) => readonly unknown[];
   /** Busca já ao abrir, com termo vazio (mostra as mais usadas no topo). */
   allowEmpty?: boolean;
   placeholder?: string;
   /** Vai na caixa do campo; é por aqui que se dá a largura. */
   className?: string;
   /** Para a janela em volta saber que o Esc e o toque são da lista. */
   onOpenChange?: (aberto: boolean) => void;
};

/** Escolha de cidade: a busca é no próprio campo e o filtro, do servidor. */
export function CampoCidade({
   fetcher,
   queryKey,
   allowEmpty,
   placeholder = "Buscar cidade…",
   onOpenChange,
   ...props
}: CampoCidadeProps) {
   const [aberto, setAberto] = useState(false);
   const [termo, setTermo] = useState("");

   const {
      maisUsadas,
      demais,
      hasRanking,
      isFetching,
      isError,
      refetch,
      canSearch,
      desatualizada,
   } = useCitySearch(termo, {
      fetcher,
      queryKey,
      allowEmpty,
      enabled: aberto,
   });

   return (
      <CampoBusca<RankedCidade>
         {...props}
         placeholder={placeholder}
         icon={TbMapPin}
         aberto={aberto}
         onOpenChange={(abrir) => {
            setAberto(abrir);
            onOpenChange?.(abrir);
         }}
         onTermoChange={setTermo}
         grupos={[
            { rotulo: "Mais usadas", items: maisUsadas },
            { rotulo: hasRanking ? "Demais cidades" : "", items: demais },
         ].filter((grupo) => grupo.items.length > 0)}
         nomeDoItem={(c) => `${c.nome} - ${c.uf}`}
         chaveDoItem={(c) => c.codigo}
         isError={isError}
         isFetching={isFetching}
         desatualizada={desatualizada}
         onRetry={refetch}
         textoFalha="Não foi possível buscar as cidades"
         textoDesatualizado="Não foi possível atualizar as cidades"
         textoVazio={
            canSearch ? "Nenhuma cidade encontrada" : "Digite para buscar"
         }
         classeDoItem={(c) => (c.mais_usada ? "bg-amber-50" : undefined)}
         renderItem={(cidade) => (
            <>
               <FaMapMarkerAlt
                  aria-hidden
                  className={cn(
                     "size-3 shrink-0",
                     cidade.mais_usada ? "text-amber-500" : "text-slate-400"
                  )}
               />
               <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                  {cidade.nome}
               </span>
               {cidade.mais_usada && cidade.usos != null && (
                  <span className="text-amber-800">{cidade.usos}× usada</span>
               )}
               <span className="rounded bg-slate-200 px-1.5 font-medium text-slate-700">
                  {cidade.uf}
               </span>
            </>
         )}
      />
   );
}
