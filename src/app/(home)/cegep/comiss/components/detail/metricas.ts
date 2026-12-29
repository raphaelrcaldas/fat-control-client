import { ComissWithMiss } from "services/routes/cegep/comiss";

/** Com `dias_cumprir` a métrica vem em `dias`; sem ele, em `valor` (R$). */
export interface MetricaConfig {
   label: string;
   valor?: number;
   dias?: number;
}

/** Deriva as 3 métricas (Previsto, Computado e Restante), nesta ordem. */
export function buildMetricas(comiss: ComissWithMiss): MetricaConfig[] {
   if (comiss.dias_cumprir) {
      return [
         { label: "Previsto", dias: comiss.dias_cumprir },
         { label: "Computado", dias: comiss.dias_comp },
         { label: "Restante", dias: comiss.dias_cumprir - comiss.dias_comp },
      ];
   }

   const previsto = (comiss.valor_aj_ab || 0) + (comiss.valor_aj_fc || 0);
   // Em centavos, e `+ 0` tira o zero negativo: resto de ponto flutuante não
   // pode aparecer como "-R$ 0,00" em vermelho.
   const restante = Math.round((previsto - comiss.vals_comp) * 100) / 100 + 0;
   return [
      { label: "Previsto", valor: previsto },
      { label: "Computado", valor: comiss.vals_comp },
      { label: "Restante", valor: restante },
   ];
}
