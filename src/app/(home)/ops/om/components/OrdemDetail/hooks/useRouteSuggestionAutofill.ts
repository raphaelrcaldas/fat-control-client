import { useState, useEffect, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { EtapaOut } from "services/routes/om/ordens";
import { useRouteSuggestion } from "@/hooks/queries";
import { addMinutesToIsoDatetime } from "utils/dateHandler";

export type SuggestionType = "none" | "full" | "partial";

// Campos que a sugestão preenche; `dt_arr` vale para data e hora do pouso
type CampoSugerido = "alternativa" | "tvoo_alt" | "qtd_comb" | "dt_arr";

interface UseRouteSuggestionAutofillProps {
   isEditing: boolean;
   origem: string;
   dest: string;
   setFormData: Dispatch<SetStateAction<Partial<EtapaOut>>>;
}

// Sugestão de rota do EtapaModal: busca dados de missões anteriores para a
// rota digitada e auto-preenche alternativa/tvoo_alt/combustível/dt_arr.
// Aplica só quando a rota difere da dona dos valores atuais: em edição, abrir,
// redigitar a mesma rota ou corrigir uma letra errada não troca o gravado.
// Só preenche o que a pessoa não digitou desde a última mudança de rota
// (markTyped): a sugestão pode chegar depois da digitação.
export function useRouteSuggestionAutofill({
   isEditing,
   origem,
   dest,
   setFormData,
}: UseRouteSuggestionAutofillProps) {
   const { data: routeSuggestion, isFetching: isLoadingRoute } =
      useRouteSuggestion(origem, dest);

   // Tipo de sugestão aplicada: 'none', 'full' (rota completa) ou 'partial' (apenas destino)
   const [suggestionType, setSuggestionType] = useState<SuggestionType>("none");

   const digitadosRef = useRef(new Set<CampoSugerido>());
   const markTyped = (campo: CampoSugerido) => {
      digitadosRef.current.add(campo);
   };

   // Última rota completa e a rota dona dos valores que estão no formulário
   // (em edição, a gravada)
   const rotaRef = useRef(isEditing ? `${origem}-${dest}` : "");
   const aplicadaRef = useRef<{ rota: string; tipo: SuggestionType }>({
      rota: rotaRef.current,
      tipo: "none",
   });

   // Auto-preencher quando encontrar sugestão de rota
   useEffect(() => {
      if (origem.length !== 4 || dest.length !== 4) return;

      const rota = `${origem}-${dest}`;
      if (rotaRef.current !== rota) {
         // Antes da primeira rota, o que foi digitado já é desta etapa
         if (rotaRef.current) digitadosRef.current.clear();
         rotaRef.current = rota;
         setSuggestionType(
            aplicadaRef.current.rota === rota
               ? aplicadaRef.current.tipo
               : "none"
         );
      }
      if (aplicadaRef.current.rota === rota) return;

      // Se não há sugestão, manter suggestionType como 'none'
      if (!routeSuggestion) {
         return;
      }

      // Guard contra respostas stale de queries anteriores
      // Para sugestão parcial, origem é null (esperado), verificar só dest
      if (routeSuggestion.dest !== dest) {
         return;
      }
      if (routeSuggestion.has_route_data && routeSuggestion.origem !== origem) {
         return;
      }

      if (!routeSuggestion.has_destination_data) return;

      // Aplicar sugestão
      const tipo = routeSuggestion.has_route_data ? "full" : "partial";
      setSuggestionType(tipo);
      aplicadaRef.current = { rota, tipo };
      setFormData((prev) => {
         const digitados = digitadosRef.current;
         let newDtArr = prev.dt_arr;

         // Calcular dt_arr apenas se temos dados da rota completa
         if (
            !digitados.has("dt_arr") &&
            prev.dt_dep &&
            routeSuggestion.tvoo_etp &&
            routeSuggestion.tvoo_etp > 0
         ) {
            // `addMinutesToIsoDatetime` devolve no mesmo formato de
            // `toIsoDatetime` ("...:00Z") — `toISOString()` gerava ".000Z",
            // formato diferente do resto do formulário.
            newDtArr = addMinutesToIsoDatetime(
               prev.dt_dep,
               routeSuggestion.tvoo_etp
            );
         }

         return {
            ...prev,
            // Sempre aplicar dados do destino se disponíveis
            alternativa: digitados.has("alternativa")
               ? prev.alternativa
               : (routeSuggestion.alternativa ?? prev.alternativa),
            tvoo_alt: digitados.has("tvoo_alt")
               ? prev.tvoo_alt
               : (routeSuggestion.tvoo_alt ?? prev.tvoo_alt),
            // Apenas aplicar dados da rota se disponíveis
            qtd_comb: digitados.has("qtd_comb")
               ? prev.qtd_comb
               : (routeSuggestion.qtd_comb ?? prev.qtd_comb),
            dt_arr: newDtArr,
         };
      });
   }, [routeSuggestion, origem, dest, setFormData]);

   return {
      routeSuggestion,
      isLoadingRoute,
      suggestionType,
      markTyped,
   };
}
