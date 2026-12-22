/**
 * Rótulos das situações de missão/comissionamento. As cores ficam só em
 * `cegep/missoes/registros/components/useSituacaoConfig.ts`.
 */

export type SituacaoType = "c" | "d" | "g";

export const SITUACAO_CONFIG: Record<SituacaoType, { label: string }> = {
   c: { label: "Comissionado" },
   d: { label: "Diária" },
   g: { label: "Grat Rep" },
};

/**
 * Descrição curta da regra de gratificação de representação — espelha o
 * percentual aplicado sobre o soldo no cálculo do backend (ver
 * calcular_custos_frag_mis). Só texto de apoio na UI; não afeta o cálculo.
 */
export const GRAT_REP_DESC = "2% soldo";
