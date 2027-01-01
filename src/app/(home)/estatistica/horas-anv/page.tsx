"use client";

import { useState } from "react";
import {
   TbCalendarStats,
   TbClockHour4,
   TbPlane,
   TbPlaneArrival,
   TbPlaneInflight,
} from "react-icons/tb";
import { PageHeader } from "@/components/header/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useHorasAnv } from "@/hooks/queries";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { cn } from "@/lib/utils";
import { MESES_ABREV, minutesToTime } from "@/../utils/dateHandler";
import { anoZulu, getYearOptions } from "@/../utils/years";
import type { AnvHorasResponse } from "services/routes/estatistica/horasAnv";
import { Resumo, type Total } from "../components/Resumo";
import { num } from "../utils";
import { Esqueleto } from "./components/Esqueleto";
import { MesAMes } from "./components/MesAMes";

/** Totais do ano. Sem `dados`, os itens esperam a carga. */
function totaisDoAno(dados?: AnvHorasResponse, anoAnterior = false): Total[] {
   const tvoos = dados?.total_meses.map((m) => m.tvoo) ?? [];
   const maior = Math.max(...tvoos, 0);
   const pico = maior ? MESES_ABREV[tvoos.indexOf(maior)] : "";
   const voaram = dados?.items.filter(
      (a) => a.total_tvoo > 0 || a.total_pousos > 0
   );

   return [
      {
         icon: TbClockHour4,
         label: "Horas voadas",
         valor: dados && minutesToTime(dados.total_tvoo),
      },
      {
         icon: TbPlaneArrival,
         label: "Pousos",
         valor: dados && num(dados.total_pousos),
      },
      {
         icon: TbPlane,
         label: "Aeronaves",
         valor: voaram && num(voaram.length),
         // Num ano anterior a lista só tem quem voou: "de N" repetiria o número.
         unidade:
            dados &&
            (anoAnterior
               ? voaram?.length === 1
                  ? "voou"
                  : "voaram"
               : `de ${dados.items.length} voaram`),
      },
      {
         icon: TbCalendarStats,
         label: "Mês de pico",
         valor: dados && (pico ? pico[0].toUpperCase() + pico.slice(1) : "–"),
         unidade: maior ? minutesToTime(maior) : undefined,
      },
   ];
}

export default function HorasAnvPage() {
   const [ano, setAno] = useState(anoZulu);
   const { data, isPending, isFetching, error, refetch } = useHorasAnv(ano);
   const celular = useAbaixoDe("sm");
   // Segue o ano dos dados EXIBIDOS, não o do seletor.
   const anoAnterior = (data?.ano_ref ?? ano) < anoZulu();

   return (
      <div className="space-y-2">
         <PageHeader
            icon={TbPlaneInflight}
            section="Estatística"
            title={celular ? "Horas por ANV" : "Horas por Aeronave"}
         >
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
                     {getYearOptions({ anoAtual: anoZulu() }).map((a) => (
                        <option key={a} value={a}>
                           {a}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         </PageHeader>

         {error && data && (
            <StaleNotice
               message="Não foi possível atualizar as horas por aeronave"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {isPending ? (
            <Esqueleto totais={totaisDoAno()} />
         ) : !data ? (
            <ErrorState
               title="Não foi possível carregar as horas por aeronave"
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
               {data.items.length === 0 ? (
                  <EmptyState
                     icon={TbPlaneInflight}
                     title={
                        anoAnterior
                           ? `Nenhuma aeronave voou em ${data.ano_ref}`
                           : "Nenhuma aeronave na frota"
                     }
                     description={
                        anoAnterior
                           ? "Não há voo com esforço aéreo lançado nesse ano."
                           : "A organização não tem aeronaves ativas para exibir."
                     }
                  />
               ) : (
                  <>
                     <Resumo itens={totaisDoAno(data, anoAnterior)} />
                     <MesAMes dados={data} />
                  </>
               )}
            </div>
         )}
      </div>
   );
}
