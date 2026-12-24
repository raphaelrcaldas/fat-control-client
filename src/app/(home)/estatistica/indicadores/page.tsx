"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState } from "react";
import { Select, Label } from "flowbite-react";
import { MdInsights } from "react-icons/md";
import clsx from "clsx";
import { useIndicadores } from "@/hooks/queries";
import { useOrgProjetos } from "@/hooks/queries/useAeronaves";
import { getYearOptions } from "@/../utils/years";
import { IndicadoresKpis } from "./components/IndicadoresKpis";
import { IndicadoresMatriz } from "./components/IndicadoresMatriz";
import { IndicadoresQuebras } from "./components/IndicadoresQuebras";
import { IndicadoresFrota } from "./components/IndicadoresFrota";
import { IndicadoresSkeleton } from "./components/IndicadoresSkeleton";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

export default function IndicadoresPage() {
   const [anoRef, setAnoRef] = useState(() => new Date().getFullYear());
   // "" = todos os projetos operados pela org ativa.
   const [projeto, setProjeto] = useState("");

   const { data: projetos } = useOrgProjetos();
   const { data, isLoading, isFetching, error, refetch } = useIndicadores(
      anoRef,
      projeto || undefined
   );

   const showSkeleton = isLoading || (isFetching && !data);
   const isRefetching = !showSkeleton && isFetching;
   const semDados = !!data && data.totais.etapas === 0;

   return (
      <div className="flex flex-col space-y-2">
         <PageHeader
            icon={MdInsights}
            section="Estatística"
            title="Indicadores"
         >
            {/* No celular só o Ano: o Projeto sai para o header caber numa
                   linha (ver `docs/ai/rules/frontend.md`). */}
            <div className="hidden items-center gap-2 sm:flex">
               <Label
                  htmlFor="projeto"
                  className="font-mono text-[11px] font-bold tracking-wider text-slate-500 uppercase"
               >
                  Projeto
               </Label>
               <Select
                  id="projeto"
                  value={projeto}
                  onChange={(e) => setProjeto(e.target.value)}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
                  className="w-36"
               >
                  <option value="">Todos</option>
                  {(projetos ?? []).map((p) => (
                     <option key={p.id_projeto} value={p.id_projeto}>
                        {p.modelo}
                     </option>
                  ))}
               </Select>
            </div>

            <div className="flex items-center gap-2">
               <Label
                  htmlFor="anoRef"
                  className="sr-only font-mono text-[11px] font-bold tracking-wider text-slate-500 uppercase sm:not-sr-only"
               >
                  Ano
               </Label>
               <Select
                  id="anoRef"
                  value={anoRef}
                  onChange={(e) => setAnoRef(Number(e.target.value))}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
                  className="w-20 sm:w-24"
               >
                  {getYearOptions().map((year) => (
                     <option key={year} value={year}>
                        {year}
                     </option>
                  ))}
               </Select>
            </div>
         </PageHeader>

         {/* Falha de carga nunca pode ser exibida como painel vazio. */}
         {error &&
            (data ? (
               <StaleNotice
                  message="Não foi possível atualizar os indicadores"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <ErrorState
                  title="Não foi possível carregar os indicadores"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ))}

         {showSkeleton ? (
            <IndicadoresSkeleton />
         ) : !data ? null : semDados ? (
            <div className="rounded border border-dashed border-slate-300 bg-slate-50 px-4 py-16 text-center">
               <p className="text-xs font-semibold text-slate-600">
                  Nenhum voo registrado em {anoRef}
               </p>
               <p className="mt-1 text-xs text-slate-500">
                  {projeto
                     ? "Nenhuma etapa deste projeto no período. Tente outro projeto ou ano."
                     : "Selecione outro ano de referência."}
               </p>
            </div>
         ) : (
            <div
               className={clsx(
                  "space-y-2 transition-opacity duration-200",
                  isRefetching && "pointer-events-none opacity-50"
               )}
            >
               <IndicadoresKpis
                  totais={data.totais}
                  pqdPorTipo={data.pqd_por_tipo}
                  lancamentos={data.lancamentos}
               />
               <IndicadoresMatriz
                  mensal={data.mensal}
                  totais={data.totais}
                  anoRef={data.ano_ref}
               />
               <IndicadoresQuebras
                  porRegime={data.por_regime}
                  porTipoMissao={data.por_tipo_missao}
               />
               <IndicadoresFrota porAeronave={data.por_aeronave} />
            </div>
         )}
      </div>
   );
}
