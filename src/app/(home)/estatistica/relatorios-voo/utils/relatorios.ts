import { todayIso, addDays, dateToIso, isoStrToDate } from "utils/dateHandler";
import type { RelatorioVoo } from "services/routes/estatistica/relatoriosVoo";

/** Período padrão: dos últimos 15 dias (hoje − 14 até hoje, inclusivo). */
export function periodoPadrao(): { data_ini: string; data_fim: string } {
   const fim = todayIso();
   return {
      data_ini: dateToIso(addDays(isoStrToDate(fim), -14)),
      data_fim: fim,
   };
}

/** A API já ordena por data desc e id desc; aqui só se agrupa. */
export function agruparPorDia(
   itens: RelatorioVoo[]
): { data: string; itens: RelatorioVoo[] }[] {
   const grupos: { data: string; itens: RelatorioVoo[] }[] = [];
   for (const item of itens) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.data === item.data) ultimo.itens.push(item);
      else grupos.push({ data: item.data, itens: [item] });
   }
   return grupos;
}

/**
 * Roda `tarefa` para cada item com no máximo `limite` simultâneas. A máquina
 * da API tem 512 MB e cada envio roda Ghostscript: mais de 2 em paralelo é
 * risco real. `tarefa` deve tratar os próprios erros (não lançar).
 */
export async function executarComLimite<T>(
   itens: T[],
   limite: number,
   tarefa: (item: T) => Promise<void>
): Promise<void> {
   let proximo = 0;
   const trabalhador = async () => {
      while (proximo < itens.length) {
         const atual = itens[proximo];
         proximo += 1;
         await tarefa(atual);
      }
   };
   await Promise.all(
      Array.from({ length: Math.min(limite, itens.length) }, trabalhador)
   );
}
