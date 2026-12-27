import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { FaMapMarkerAlt } from "react-icons/fa";
import { IoMdSearch } from "react-icons/io";
import { MdLocationCity } from "react-icons/md";
import { CityResultRow } from "./CityResultRow";
import { CityResultSkeleton } from "./CityResultSkeleton";
import { type CityFetcher, useCitySearch } from "./useCitySearch";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";

interface Local {
   codigo: number;
   nome: string;
   uf: string;
}

interface SearchLocalProps {
   show: boolean;
   setShow: (show: boolean) => void;
   setLocal: (local: Local) => void;
   /** Fonte de dados; default = busca genérica. Pernoite injeta a ranqueada. */
   fetcher?: CityFetcher;
   queryKey?: (term: string) => readonly unknown[];
   /** Busca já ao abrir, com termo vazio (mostra as mais usadas no topo). */
   allowEmpty?: boolean;
}

export function SearchLocal({
   show,
   setShow,
   setLocal,
   fetcher,
   queryKey,
   allowEmpty = false,
}: SearchLocalProps) {
   const [searchCity, setSearchCity] = useState("");
   const inputRef = useRef<HTMLInputElement>(null);

   const {
      maisUsadas,
      demais,
      total,
      hasRanking,
      isFetching,
      isError,
      refetch,
      canSearch,
   } = useCitySearch(searchCity, {
      fetcher,
      queryKey,
      allowEmpty,
      enabled: show,
   });

   useEffect(() => {
      if (!show) {
         const t = setTimeout(() => setSearchCity(""), 200);
         return () => clearTimeout(t);
      }
   }, [show]);

   function onSetLocal(local: Local) {
      setLocal(local);
      setShow(false);
   }

   return (
      <Dialog open={show} onOpenChange={setShow}>
         <DialogContent size="2xl" initialFocus={inputRef}>
            <DialogHeader>
               <DialogTitle className="flex items-center gap-2">
                  <MdLocationCity
                     aria-hidden
                     className="text-primary-600 size-5"
                  />
                  Buscar Cidade
               </DialogTitle>
            </DialogHeader>
            <DialogBody className="space-y-3.5 p-5">
               <Input
                  ref={inputRef}
                  icon={IoMdSearch}
                  aria-label="Nome da cidade"
                  placeholder="Digite o nome da cidade..."
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
               />

               <div className="overflow-hidden rounded border border-slate-200 shadow-sm">
                  {total === 0 ? (
                     isFetching ? (
                        <CityResultSkeleton />
                     ) : isError ? (
                        <ErrorState
                           embedded
                           compact
                           title="Não foi possível buscar as cidades"
                           onRetry={refetch}
                        />
                     ) : (
                        <EmptyState canSearch={canSearch} />
                     )
                  ) : (
                     <div
                        className={clsx(
                           "max-h-96 divide-y divide-slate-200 overflow-y-auto transition-opacity",
                           isFetching && "opacity-50"
                        )}
                     >
                        {hasRanking && (
                           <GroupHeader tone="amber">Mais usadas</GroupHeader>
                        )}
                        {maisUsadas.map((c) => (
                           <CityResultRow
                              key={c.codigo}
                              cidade={c}
                              onSelect={() => onSetLocal(c)}
                           />
                        ))}
                        {hasRanking && demais.length > 0 && (
                           <GroupHeader tone="slate">
                              Demais cidades
                           </GroupHeader>
                        )}
                        {demais.map((c) => (
                           <CityResultRow
                              key={c.codigo}
                              cidade={c}
                              onSelect={() => onSetLocal(c)}
                           />
                        ))}
                     </div>
                  )}
               </div>

               {total > 0 && (
                  <p className="text-center text-xs text-gray-500">
                     <span className="text-primary-600 font-semibold">
                        {total}
                     </span>
                     {total === 1
                        ? " cidade encontrada"
                        : " cidades encontradas"}
                  </p>
               )}
            </DialogBody>
         </DialogContent>
      </Dialog>
   );
}

function GroupHeader({
   tone,
   children,
}: {
   tone: "amber" | "slate";
   children: React.ReactNode;
}) {
   return (
      <div
         className={clsx(
            "px-4 py-1.5 text-xs font-bold tracking-wide uppercase",
            tone === "amber"
               ? "bg-amber-100/60 text-amber-700"
               : "bg-slate-100 text-slate-500"
         )}
      >
         {children}
      </div>
   );
}

function EmptyState({ canSearch }: { canSearch: boolean }) {
   return (
      <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
         <div className="mb-4 rounded-full bg-slate-100 p-4">
            <FaMapMarkerAlt className="size-10 text-slate-400" />
         </div>
         {canSearch ? (
            <>
               <p className="text-base font-semibold text-slate-700">
                  Nenhuma cidade encontrada
               </p>
               <p className="mt-2 max-w-xs text-xs text-slate-500">
                  Tente buscar com um nome diferente
               </p>
            </>
         ) : (
            <>
               <p className="text-base font-semibold text-slate-700">
                  Pronto para buscar
               </p>
               <p className="mt-2 max-w-xs text-xs text-slate-500">
                  Digite o nome de uma cidade
               </p>
            </>
         )}
      </div>
   );
}
