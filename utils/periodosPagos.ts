import type { Missao, Pernoite } from "services/routes/cegep/missoes";
import { addDays, dateToIso, extractDate, isoStrToDate } from "./dateHandler";

/** Sequência contínua de dias pagos de uma missão; datas em "aaaa-mm-dd". */
export interface PeriodoPago {
   inicio: string;
   fim: string;
   dias: number;
   diarias: number;
   pernoites: Pernoite[];
}

const somarDias = (iso: string, dias: number) =>
   dateToIso(addDays(isoStrToDate(iso), dias));

export function periodosPagos(missao: Missao): PeriodoPago[] {
   const pernoites = missao.pernoites ?? [];
   const ordenados = [...pernoites].sort(
      (a, b) =>
         a.data_ini.localeCompare(b.data_ini) ||
         a.data_fim.localeCompare(b.data_fim)
   );

   const blocos: PeriodoPago[] = [];
   // pernoite sem dia pago entra num bloco vizinho: o acréscimo dele é pago
   const semBloco: Pernoite[] = [];
   for (const p of ordenados) {
      const { dias, vals } = p.custo;
      let bloco = blocos.at(-1);
      if (!dias) {
         (bloco?.pernoites ?? semBloco).push(p);
         continue;
      }
      if (!bloco || p.data_ini !== somarDias(bloco.fim, 1)) {
         bloco = {
            inicio: p.data_ini,
            fim: p.data_ini,
            dias: 0,
            diarias: 0,
            pernoites: semBloco.splice(0),
         };
         blocos.push(bloco);
      }
      // o acréscimo não está em `vals`: a soma das quantidades são as diárias
      bloco.fim = somarDias(p.data_ini, dias - 1);
      bloco.dias += dias;
      bloco.diarias += vals.reduce((s, v) => s + v.qtd, 0);
      bloco.pernoites.push(p);
   }

   const confere =
      blocos.length > 0 &&
      blocos.reduce((s, b) => s + b.dias, 0) === missao.dias &&
      blocos.reduce((s, b) => s + b.diarias, 0) === missao.diarias;

   // pernoites que não explicam os totais da missão: um período só, do
   // afastamento até completar `dias`
   if (!confere) {
      const inicio = extractDate(missao.afast);
      return [
         {
            inicio,
            fim: somarDias(inicio, (missao.dias ?? 0) - 1),
            dias: missao.dias,
            diarias: missao.diarias,
            pernoites,
         },
      ];
   }

   // dentro do bloco vale a ordem recebida da API
   return blocos.map((b) => ({
      ...b,
      pernoites: pernoites.filter((p) => b.pernoites.includes(p)),
   }));
}
