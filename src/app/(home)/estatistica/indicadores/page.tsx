"use client";

import { useState } from "react";
import { MdInsights } from "react-icons/md";
import { PageHeader } from "@/components/header/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useIndicadores } from "@/hooks/queries";
import { useOrgProjetos } from "@/hooks/queries/useAeronaves";
import { cn } from "@/lib/utils";
import { getYearOptions } from "@/../utils/years";
import { Resumo } from "../components/Resumo";
import { Esqueleto } from "./components/Esqueleto";
import { MesAMes } from "./components/MesAMes";
import { Producao } from "./components/Producao";
import { totaisDoAno } from "./components/totais";

export default function IndicadoresPage() {
   const [ano, setAno] = useState(() => new Date().getFullYear());
   // "" = todos os projetos operados pela org ativa.
   const [projeto, setProjeto] = useState("");

   const projetos = useOrgProjetos();
   // O painel não conta simulador: escolhê-lo daria sempre vazio.
   const reais = projetos.data?.filter((p) => !p.is_sim) ?? [];
   const { data, isPending, isFetching, error, refetch } = useIndicadores(
      ano,
      projeto || undefined
   );

   return (
      <div className="space-y-2">
         <PageHeader
            icon={MdInsights}
            section="Estatística"
            title="Indicadores"
         >
            {/* No celular só o ano, para o cabeçalho caber numa linha. */}
            {reais.length > 1 && (
               <div className="flex items-center gap-2 max-sm:hidden">
                  <Label htmlFor="projeto">Projeto</Label>
                  <div className="w-36">
                     <NativeSelect
                        id="projeto"
                        value={projeto}
                        onChange={(e) => setProjeto(e.target.value)}
                     >
                        <option value="">Todos</option>
                        {reais.map((p) => (
                           <option key={p.id_projeto} value={p.id_projeto}>
                              {p.modelo}
                           </option>
                        ))}
                     </NativeSelect>
                  </div>
               </div>
            )}
            <div className="flex items-center gap-2">
               <Label htmlFor="ano" className="max-sm:sr-only">
                  Ano
               </Label>
               <div className="w-20 sm:w-24">
                  <NativeSelect
                     id="ano"
                     value={ano}
                     onChange={(e) => setAno(Number(e.target.value))}
                  >
                     {getYearOptions().map((a) => (
                        <option key={a} value={a}>
                           {a}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         </PageHeader>

         {projetos.isError && (
            <StaleNotice
               className="max-sm:hidden"
               message="Não foi possível carregar o filtro de projeto"
               onRetry={projetos.refetch}
               retrying={projetos.isFetching}
            />
         )}
         {error && data && (
            <StaleNotice
               message="Não foi possível atualizar os indicadores"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {isPending ? (
            <Esqueleto />
         ) : !data ? (
            <ErrorState
               title="Não foi possível carregar os indicadores"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <div
               aria-busy={isFetching}
               className={cn(
                  "space-y-2 transition-opacity",
                  isFetching && "opacity-50"
               )}
            >
               {data.totais.etapas === 0 ? (
                  // Na troca de ano, `data` ainda é a do anterior.
                  <EmptyState
                     icon={MdInsights}
                     title={`Nenhum voo registrado em ${data.ano_ref}`}
                     description={
                        projeto
                           ? "Escolha outro ano ou projeto."
                           : "Escolha outro ano."
                     }
                  />
               ) : (
                  <>
                     <Resumo itens={totaisDoAno(data.totais)} />
                     <MesAMes dados={data} />
                     <Producao dados={data} />
                  </>
               )}
            </div>
         )}
      </div>
   );
}
