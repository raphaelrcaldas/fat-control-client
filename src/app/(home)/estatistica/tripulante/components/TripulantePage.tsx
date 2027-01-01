"use client";

import { useState } from "react";
import { HiOutlineSearch, HiOutlineUser } from "react-icons/hi";
import { MdHail } from "react-icons/md";
import { ApiError } from "services/Api";
import { anoZulu, getYearOptions, PRIMEIRO_ANO } from "@/../utils/years";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import PermDenied from "@/app/components/permDenied";
import { PageHeader } from "@/components/header/PageHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useRelatorioAnual } from "@/hooks/queries/useRelatorioAnual";
import { useRelatorioMensal } from "@/hooks/queries/useRelatorioMensal";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { cn } from "@/lib/utils";
import { BuscaTripulante, type Tripulante } from "./BuscaTripulante";
import { Esqueleto } from "./Esqueleto";
import { RelatorioConteudo } from "./RelatorioConteudo";
import { RelatorioMensalConteudo } from "./RelatorioMensalConteudo";

const MAX_INT32 = 2_147_483_647;
const MESES = [
   "Janeiro",
   "Fevereiro",
   "Março",
   "Abril",
   "Maio",
   "Junho",
   "Julho",
   "Agosto",
   "Setembro",
   "Outubro",
   "Novembro",
   "Dezembro",
];

function parseTripId(raw: string | null): number | null {
   const id = Number(raw);
   return Number.isInteger(id) && id > 0 && id <= MAX_INT32 ? id : null;
}

export function TripulantePage() {
   const { hasPerm } = usePermBased();
   return hasPerm("ops.tripulantes", "view") ? <Relatorio /> : <PermDenied />;
}

function Relatorio() {
   // Dia Zulu, como o da API: às 21h de 31/12 em Brasília já é o ano novo.
   const currentYear = anoZulu();
   const { searchParams, setParams } = useSearchParamsUpdater();
   const anoParam = Number(searchParams.get("ano"));
   const ano =
      Number.isInteger(anoParam) &&
      anoParam >= PRIMEIRO_ANO &&
      anoParam <= currentYear
         ? anoParam
         : currentYear;
   const tripId = parseTripId(searchParams.get("trip_id"));
   const mesParam = Number(searchParams.get("mes"));
   const mes =
      Number.isInteger(mesParam) && mesParam >= 1 && mesParam <= 12
         ? mesParam
         : new Date().getUTCMonth() + 1;
   const mensal = searchParams.get("periodo") === "mensal";

   const [anoExibido, escolherAno] = useEscolhaDaUrl(ano, (v) =>
      setParams({ ano: String(v) })
   );
   const [mesExibido, escolherMes] = useEscolhaDaUrl(mes, (v) =>
      setParams({ mes: String(v) })
   );
   const [periodo, escolherPeriodo] = useEscolhaDaUrl<"mensal" | "anual">(
      mensal ? "mensal" : "anual",
      (v) =>
         setParams({ periodo: v === "mensal" ? v : undefined }, { push: true })
   );
   const [tripExibido, escolherTrip] = useEscolhaDaUrl(tripId, (id) =>
      setParams({ trip_id: String(id) }, { push: true })
   );

   const anual = useRelatorioAnual(mensal ? null : tripId, ano);
   const doMes = useRelatorioMensal(mensal ? tripId : null, ano, mes);
   const query = mensal ? doMes : anual;
   const naoEncontrado =
      query.error instanceof ApiError && query.error.status === 404;

   // O nome do campo é o do relatório em tela; enquanto ele não chega, o último
   // visto (na busca ou em outro relatório), sempre conferido pelo id.
   const [lembrado, setLembrado] = useState<Tripulante | null>(null);
   const doRelatorio = query.data?.tripulante;
   if (doRelatorio?.id === tripExibido && lembrado?.id !== tripExibido)
      setLembrado(doRelatorio);
   const escolhido = [doRelatorio, lembrado].find((t) => t?.id === tripExibido);

   return (
      <div className="min-w-0 space-y-2">
         <PageHeader icon={MdHail} section="Estatística" title="Tripulante">
            <div className="flex items-center gap-2">
               <Label htmlFor="ano" className="max-sm:sr-only">
                  Ano
               </Label>
               <div className="w-20 sm:w-24">
                  <NativeSelect
                     id="ano"
                     value={anoExibido}
                     onChange={(e) => escolherAno(Number(e.target.value))}
                  >
                     {getYearOptions({ anoAtual: currentYear }).map((a) => (
                        <option key={a} value={a}>
                           {a}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         </PageHeader>

         <section
            aria-label="Filtros do relatório"
            className="flex flex-wrap gap-2 rounded border border-slate-200 bg-white px-3 py-2.5 shadow-sm"
         >
            <BuscaTripulante
               className="w-full sm:w-75"
               value={escolhido ?? null}
               tripId={tripExibido}
               onChange={(tripulante) => {
                  setLembrado(tripulante);
                  if (tripulante.id !== tripExibido)
                     escolherTrip(tripulante.id);
               }}
            />
            <SegmentedControl
               sizing="sm"
               ariaLabel="Período do relatório"
               options={[
                  { value: "mensal", label: "Mensal" },
                  { value: "anual", label: "Anual" },
               ]}
               value={periodo}
               onChange={escolherPeriodo}
               className="flex-1 sm:flex-none"
            />
            {periodo === "mensal" && (
               <div className="flex-1 sm:w-32 sm:flex-none">
                  <NativeSelect
                     aria-label="Mês do relatório"
                     value={mesExibido}
                     onChange={(e) => escolherMes(Number(e.target.value))}
                  >
                     {MESES.map((nome, i) => (
                        <option key={nome} value={i + 1}>
                           {nome}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            )}
         </section>

         {!tripExibido ? (
            <EmptyState
               icon={HiOutlineSearch}
               title="Escolha um tripulante"
               description={`Busque pelo nome ou trigrama para ver as horas do ${mensal ? "mês" : "ano"}.`}
            />
         ) : tripExibido !== tripId || query.isLoading ? (
            // Com outro escolhido e a URL por vir, o relatório em tela é de
            // quem saiu.
            <Esqueleto mensal={mensal} />
         ) : naoEncontrado ? (
            <div role="alert">
               <EmptyState
                  icon={HiOutlineUser}
                  title="Tripulante não encontrado nesta organização."
               />
            </div>
         ) : (
            <>
               {query.isError &&
                  (query.data ? (
                     <StaleNotice
                        message="Não foi possível atualizar o relatório"
                        onRetry={query.refetch}
                        retrying={query.isFetching}
                     />
                  ) : (
                     <ErrorState
                        title={`Não foi possível carregar o relatório ${mensal ? "mensal" : "anual"}`}
                        onRetry={query.refetch}
                        retrying={query.isFetching}
                     />
                  ))}
               {query.data && (
                  <div
                     aria-busy={query.isFetching}
                     className={cn(
                        "transition-opacity",
                        query.isFetching && "opacity-50"
                     )}
                  >
                     {doMes.data ? (
                        <RelatorioMensalConteudo relatorio={doMes.data} />
                     ) : (
                        <RelatorioConteudo relatorio={anual.data!} />
                     )}
                  </div>
               )}
            </>
         )}
      </div>
   );
}
