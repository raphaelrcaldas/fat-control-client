import {
   DERIVED_BARS,
   getIndispOption,
} from "@/constants/ops/indisponibilidades";
import { daysSinceLastFlight } from "@/app/(home)/ops/indisp/utils/indispStatus";
import type {
   EscalaResponse,
   EscalaTripEntry,
} from "services/routes/ops/escala";
import {
   formatPeriodo,
   formatPeriodoSemAno,
   isoStrToDate,
} from "utils/dateHandler";

export interface Motivo {
   label: string;
   /** Fundo e texto, os mesmos da grade de Indisponibilidades. */
   cor: string;
   detalhe?: string;
}

export interface TripEscala {
   trip: EscalaTripEntry;
   /** O que impede a escala no período; vazio é disponível. */
   motivos: Motivo[];
   desadaptado: boolean;
   diasSemVoar: number | null;
}

type Periodo = Pick<EscalaResponse, "date_start" | "date_end">;

function avaliar(trip: EscalaTripEntry, periodo: Periodo): TripEscala {
   // Vale a que cruza o período, e não só a do último dia: a operação que acaba
   // no meio dele também impede a escala.
   const restricoes = trip.restricoes_derivadas.filter(
      ({ inicio, fim }) =>
         (!inicio || inicio <= periodo.date_end) &&
         (!fim || fim >= periodo.date_start)
   );
   const motivos = restricoes
      .filter((r) => r.efeito === "bloqueio")
      .map((r): Motivo => {
         const { label, bar } = DERIVED_BARS[r.codigo];
         return {
            label: r.rotulo ? `Operação ${r.rotulo}` : label,
            cor: bar,
            detalhe:
               r.codigo === "cemal_vencido"
                  ? formatPeriodo(trip.cemal_date!, trip.cemal_date!)
                  : r.inicio && r.fim
                    ? formatPeriodoSemAno(r.inicio, r.fim)
                    : undefined,
         };
      });
   const semCemal = restricoes.some((r) => r.origem === "cemal");

   for (const { mtv, date_start, date_end } of trip.indisps) {
      // `ins` é a indisponibilidade de CEMAL: vencido, a linha acima já diz.
      if (mtv === "ins" && semCemal) continue;
      const opcao = getIndispOption(mtv);
      motivos.push({
         label: opcao?.label ?? mtv.toUpperCase(),
         cor: opcao?.bar ?? "bg-slate-100 text-slate-800",
         detalhe: formatPeriodoSemAno(date_start, date_end),
      });
   }

   return {
      trip,
      motivos,
      desadaptado: restricoes.some((r) => r.codigo === "desadaptacao"),
      diasSemVoar: daysSinceLastFlight(
         trip.data_ult_voo ? isoStrToDate(trip.data_ult_voo) : null,
         isoStrToDate(periodo.date_end)
      ),
   };
}

/** Cada função com os disponíveis e os indisponíveis, na ordem da API. */
export function montarEscala({
   sections,
   ...periodo
}: Periodo & Pick<EscalaResponse, "sections">) {
   return sections.map(({ func, trips }) => {
      const avaliados = trips.map((trip) => avaliar(trip, periodo));
      return {
         func,
         disponiveis: avaliados.filter((t) => t.motivos.length === 0),
         indisponiveis: avaliados.filter((t) => t.motivos.length > 0),
      };
   });
}
