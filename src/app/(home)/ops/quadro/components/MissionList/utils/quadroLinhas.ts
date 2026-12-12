import type { OrdemMissaoList } from "services/routes/om/ordens";
import type { AeronavePublic } from "services/routes/aeronaves";
import { dateToIso, extractDate, extractTime } from "utils/dateHandler";

export interface EtapaDoDia {
   omId: number;
   omNumero: string;
   omTipo: string;
   omStatus: string;
   origem: string;
   dest: string;
   horaZ: string;
}

/** Chave de célula do quadro: uma aeronave num dia. */
export function cellKey(matricula: string, dateStr: string): string {
   return `${matricula}|${dateStr}`;
}

/**
 * Indexa as etapas por (aeronave, dia) numa passada só.
 *
 * A varredura por célula custava aeronaves × dias × ordens × etapas — com
 * 15 aeronaves e 11 dias são 165 células percorrendo a lista inteira.
 *
 * A ordenação usa o `dt_dep` cru, não a hora já formatada: `extractTime`
 * devolve "" para datetime sem hora, e ordenar pela string jogaria essa
 * etapa para o topo do dia, antes das que têm horário.
 */
export function indexarEtapas(
   ordens: OrdemMissaoList[]
): Map<string, EtapaDoDia[]> {
   const porCelula = new Map<string, { dtDep: string; etapa: EtapaDoDia }[]>();

   for (const om of ordens) {
      for (const etapa of om.etapas) {
         const dateStr = extractDate(etapa.dt_dep);
         if (!dateStr) continue;

         const key = cellKey(om.matricula_anv, dateStr);
         const hora = extractTime(etapa.dt_dep).replace(":", "");
         const lista = porCelula.get(key) ?? [];
         lista.push({
            dtDep: etapa.dt_dep,
            etapa: {
               omId: om.id,
               omNumero: om.numero,
               omTipo: om.tipo,
               omStatus: om.status,
               origem: etapa.origem,
               dest: etapa.dest,
               horaZ: hora ? `${hora}Z` : "",
            },
         });
         porCelula.set(key, lista);
      }
   }

   const resultado = new Map<string, EtapaDoDia[]>();
   for (const [key, lista] of porCelula) {
      lista.sort((a, b) => a.dtDep.localeCompare(b.dtDep));
      resultado.set(
         key,
         lista.map((item) => item.etapa)
      );
   }
   return resultado;
}

/**
 * Linhas do quadro: as aeronaves ativas e as inativas que voam no recorte
 * em tela.
 *
 * "Em missão" é no recorte visível, não na janela de 120 dias buscada:
 * senão uma inativa com voo no mês passado vira linha vazia na semana em
 * tela. O critério sai do próprio índice da grade, e não de uma cópia
 * dele: inativa só tem linha se tem célula preenchida no recorte, pela
 * mesma `cellKey` que a grade usa para desenhar.
 *
 * As inativas vão para o fim, cada grupo na ordem recebida. O recorte muda
 * a cada passo do arrasto, então a linha de uma inativa entra e sai no meio
 * do gesto; no fim da lista, isso acontece abaixo de tudo e nenhuma linha
 * ativa salta sob o dedo.
 */
export function linhasDoQuadro(
   aeronaves: AeronavePublic[],
   etapasPorCelula: Map<string, EtapaDoDia[]>,
   dates: Date[]
): AeronavePublic[] {
   const dias = dates.map(dateToIso);
   const ativas: AeronavePublic[] = [];
   const inativasEmMissao: AeronavePublic[] = [];
   for (const anv of aeronaves) {
      if (anv.active) {
         ativas.push(anv);
      } else if (
         dias.some((dia) => etapasPorCelula.has(cellKey(anv.matricula, dia)))
      ) {
         inativasEmMissao.push(anv);
      }
   }
   return [...ativas, ...inativasEmMissao];
}
