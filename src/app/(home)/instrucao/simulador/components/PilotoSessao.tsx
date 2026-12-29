"use client";

import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { HiSearch, HiX } from "react-icons/hi";

import { CampoBusca } from "@/components/busca/CampoBusca";
import { tripListOptions } from "@/hooks/queries/useTrips";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { HighlightMatch } from "@/app/(home)/estatistica/etapas/missao/components/funcGroup/HighlightMatch";
import type { CrewMember } from "services/routes/trips";
import { sortPilotos } from "../helpers/sessoes";
import { MAX_PILOTOS, type CrewSearchResult, type DuplaPilot } from "../types";

const CAMPO_ID = "ses-piloto";
const ERRO_ID = "ses-piloto-erro";

interface PilotoSessaoProps {
   pilots: DuplaPilot[];
   onAdd: (crew: CrewSearchResult) => void;
   onRemove: (tripId: number) => void;
   /** Um salvar recusado apontou o piloto. */
   erro: boolean;
}

/** O piloto da sessão: o cartão dele ou, sem ninguém, a busca. */
export function PilotoSessao({
   pilots,
   onAdd,
   onRemove,
   erro,
}: PilotoSessaoProps) {
   const removerRef = useRef<HTMLButtonElement>(null);
   // Escolher tira o campo da tela e remover tira o cartão: sem levar o foco
   // junto, ele cairia no <body>.
   const focar = useRef<"cartao" | "campo" | null>(null);
   useEffect(() => {
      if (focar.current === "cartao") removerRef.current?.focus();
      if (focar.current === "campo") document.getElementById(CAMPO_ID)?.focus();
      focar.current = null;
   }, [pilots.length]);

   return (
      <div className="space-y-2">
         {pilots.length < MAX_PILOTOS && (
            <>
               <BuscaPiloto
                  erro={erro}
                  onSelect={(crew) => {
                     focar.current = "cartao";
                     onAdd(crew);
                  }}
               />
               <p
                  id={ERRO_ID}
                  className={cn(
                     "flex items-center justify-center rounded border-2 border-dashed px-4 py-4 text-xs",
                     erro
                        ? "border-red-300 bg-red-50 text-red-700"
                        : "border-slate-200 text-slate-500"
                  )}
               >
                  Busque e adicione um piloto
               </p>
            </>
         )}

         {sortPilotos(pilots).map((p) => (
            <div
               key={p.trip_id}
               className="border-primary-200 bg-primary-50/60 flex items-center gap-3 rounded border px-3 py-2"
            >
               <p className="min-w-0 flex-1 text-xs font-semibold text-gray-900 uppercase">
                  {p.p_g} {p.nome_guerra}
               </p>
               <span className="border-primary-200 text-primary-700 rounded border bg-white px-1.5 py-0.5 text-xs font-semibold">
                  1P
               </span>
               <button
                  ref={removerRef}
                  type="button"
                  onClick={() => {
                     focar.current = "campo";
                     onRemove(p.trip_id);
                  }}
                  aria-label={`Remover ${`${p.p_g} ${p.nome_guerra}`.toUpperCase()}`}
                  className="focus-visible:outline-primary-500 min-h-[24px] min-w-[24px] rounded p-1 text-gray-400 hover:bg-red-100 hover:text-red-500 focus-visible:outline-2"
               >
                  <HiX aria-hidden className="size-4" />
               </button>
            </div>
         ))}

         {erro && pilots.length > MAX_PILOTOS && (
            <p className="text-xs font-medium text-red-600">
               A sessão admite um piloto só
            </p>
         )}
      </div>
   );
}

function BuscaPiloto({
   onSelect,
   erro,
}: {
   onSelect: (crew: CrewSearchResult) => void;
   erro: boolean;
}) {
   const [query, setQuery] = useState("");
   const [aberto, setAberto] = useState(false);

   const digitado = query.trim();
   const buscado = useDebouncedValue(digitado, 300);
   const canSearch = digitado.length >= 2 && buscado.length >= 2;
   const { data, isFetching, isError, isPlaceholderData, refetch } = useQuery({
      ...tripListOptions({
         search: buscado,
         func: ["pil"],
         per_page: 10,
         active: true,
      }),
      enabled: canSearch,
      // Sem a lista anterior entre termos, o Base UI perde o destaque e o
      // Enter não escolhe
      placeholderData: keepPreviousData,
   });
   const resultados = canSearch
      ? (data?.items ?? []).filter((t) => t.id != null)
      : [];

   return (
      <CampoBusca<CrewMember>
         id={CAMPO_ID}
         aria-label="Buscar piloto"
         aria-invalid={erro || undefined}
         aria-describedby={erro ? ERRO_ID : undefined}
         placeholder="Trigrama, nome ou identidade"
         icon={HiSearch}
         value={null}
         onChange={(t) =>
            onSelect({
               id: t.id!,
               trig: t.trig,
               nome_guerra: t.user.nome_guerra,
               p_g: t.user.p_g,
               ant: t.user.posto?.ant,
               ult_promo: t.user.ult_promo,
               ant_rel: t.user.ant_rel,
            })
         }
         aberto={aberto}
         onOpenChange={setAberto}
         onTermoChange={setQuery}
         grupos={resultados.length ? [{ rotulo: "", items: resultados }] : []}
         nomeDoItem={(t) => t.trig}
         chaveDoItem={(t) => t.id!}
         isError={canSearch && isError}
         isFetching={canSearch && isFetching}
         desatualizada={
            digitado.length >= 2 && (buscado !== digitado || isPlaceholderData)
         }
         onRetry={refetch}
         textoFalha="Não foi possível buscar os pilotos"
         textoDesatualizado="Não foi possível atualizar a busca"
         textoVazio={
            canSearch
               ? "Nenhum piloto encontrado"
               : "Digite pelo menos 2 caracteres para buscar"
         }
         renderItem={(t) => (
            <>
               <span className="w-9 shrink-0 font-mono font-bold text-gray-700 uppercase">
                  <HighlightMatch text={t.trig} term={buscado} />
               </span>
               <span className="min-w-0 flex-1">
                  <span className="block truncate text-gray-600 uppercase">
                     {t.user.p_g}{" "}
                     <HighlightMatch
                        text={t.user.nome_guerra ?? ""}
                        term={buscado}
                     />
                  </span>
                  {t.user.id_fab && (
                     <span className="block text-gray-600 tabular-nums">
                        {/* a identidade é buscada sem os separadores */}
                        <HighlightMatch
                           text={t.user.id_fab}
                           term={buscado.replace(/[\s.-]/g, "")}
                        />
                     </span>
                  )}
               </span>
            </>
         )}
      />
   );
}
