"use client";

import { useState } from "react";
import { HiOutlineSearch } from "react-icons/hi";
import { CampoBusca } from "@/components/busca/CampoBusca";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useTrips } from "@/hooks/queries/useTrips";
import type { RelatorioAnual } from "services/routes/estatistica/relatorioAnual";

export type Tripulante = Omit<RelatorioAnual["tripulante"], "user_id">;
type Resultado = Tripulante & { ativo?: boolean };

/** Num input não há `uppercase`/`capitalize`, e o banco guarda em minúsculas. */
function nomeCurto({ p_g, nome_guerra }: Tripulante) {
   const nome = nome_guerra.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
   return `${p_g.toUpperCase()} ${nome}`;
}

export function BuscaTripulante({
   value,
   tripId,
   onChange,
   className,
}: {
   value: Tripulante | null;
   /** O selecionado, mesmo antes de o nome dele chegar. */
   tripId: number | null;
   onChange: (tripulante: Tripulante) => void;
   className?: string;
}) {
   const [aberto, setAberto] = useState(false);
   const [termo, setTermo] = useState("");
   const digitado = termo.trim();
   const term = useDebouncedValue(digitado, 300);
   const curto = digitado.length < 2;
   const canSearch = aberto && !curto && term.length >= 2;
   const query = useTrips(
      { search: term, page: 1, per_page: 100, include_inactive: true },
      canSearch
   );
   // Mantém a lista entre termos, mas evita dados de outro termo após erro.
   const placeholderAposErro =
      query.isPlaceholderData && query.errorUpdateCount > 0;
   const items =
      canSearch && !placeholderAposErro ? (query.data?.items ?? []) : [];

   // A API já ordena por situação e antiguidade: só separar.
   const grupos = [true, false]
      .map((ativo) => ({
         rotulo: ativo ? "Ativos" : "Inativos",
         items: items
            .filter((t) => (t.active && t.user.active) === ativo)
            .map((t): Resultado => ({
               id: t.id!,
               trig: t.trig,
               p_g: t.user.posto.short,
               nome_guerra: t.user.nome_guerra,
               nome_completo: t.user.nome_completo ?? null,
               ativo,
            })),
      }))
      .filter((grupo) => grupo.items.length > 0);

   return (
      <CampoBusca<Resultado>
         aria-label="Buscar tripulante"
         placeholder="Nome ou trigrama"
         icon={HiOutlineSearch}
         className={className}
         value={value}
         onChange={onChange}
         aberto={aberto}
         onOpenChange={setAberto}
         onTermoChange={setTermo}
         grupos={grupos}
         nomeDoItem={nomeCurto}
         chaveDoItem={(t) => t.id}
         classeDoItem={(t) => (t.id === tripId ? "bg-primary-50" : undefined)}
         isError={query.isError && canSearch && term === digitado}
         isFetching={query.isFetching && canSearch}
         desatualizada={
            aberto &&
            !curto &&
            (term !== digitado || (canSearch && query.isPlaceholderData))
         }
         onRetry={() => void query.refetch()}
         textoFalha="Não foi possível buscar os tripulantes"
         textoDesatualizado="Não foi possível atualizar os tripulantes"
         textoVazio={
            curto
               ? "Digite ao menos dois caracteres"
               : "Nenhum tripulante encontrado"
         }
         renderItem={(t) => (
            <>
               <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-900">
                     <span className="uppercase">{t.p_g}</span>{" "}
                     <span className="capitalize">{t.nome_guerra}</span>
                  </span>
                  {t.nome_completo && (
                     <span
                        className="block truncate text-slate-600 capitalize"
                        title={t.nome_completo}
                     >
                        {t.nome_completo}
                     </span>
                  )}
               </span>
               <span className="shrink-0 font-semibold text-slate-600 uppercase">
                  {t.trig}
               </span>
            </>
         )}
      />
   );
}
