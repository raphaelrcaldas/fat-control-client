/**
 * Níveis de operacionalidade de tripulantes
 *
 * Fonte única de verdade para operacionalidade, labels, descrições e temas.
 * Estrutura centralizada - todos os outros exports derivam de OPER_CONFIG.
 */

import type { OperConfig, OperType } from "./types";

// Re-export dos tipos
export type { OperType, OperConfig };

// =============================================================================
// CONFIGURAÇÃO CENTRALIZADA
// =============================================================================

/**
 * Configuração completa de todos os níveis de operacionalidade.
 * Fonte única de verdade - todos os outros exports derivam daqui.
 */
export const OPER_CONFIG: Record<OperType, OperConfig> = {
   in: {
      label: "Instrutor",
      descricao: "Habilitado a ministrar instrução",
      theme: { color: "red", badge: "failure" },
   },
   op: {
      label: "Operacional",
      descricao: "Plenamente qualificado para operação",
      theme: { color: "emerald", badge: "success" },
   },
   ba: {
      label: "Básico",
      descricao: "Qualificação básica",
      theme: { color: "amber", badge: "warning" },
   },
   al: {
      label: "Aluno",
      descricao: "Em fase de instrução",
      theme: { color: "cyan", badge: "cyan" },
   },
};

// =============================================================================
// DERIVADOS (para compatibilidade)
// =============================================================================

/** Labels para níveis de operacionalidade */
export const OPER_LABELS: Record<OperType, string> = Object.fromEntries(
   Object.entries(OPER_CONFIG).map(([key, config]) => [key, config.label])
) as Record<OperType, string>;

/** Todos os níveis de operacionalidade */
export const TODOS_NIVEIS_OPER: OperType[] = Object.keys(
   OPER_CONFIG
) as OperType[];

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Retorna o label de um nível de operacionalidade
 */
export function getOperLabel(oper: OperType): string {
   return OPER_CONFIG[oper].label;
}

/**
 * Siglas de operacionalidade usadas pelos pilotos: PB (piloto básico) e PO
 * (piloto operacional) no lugar de BA/OP. IN e AL não mudam.
 */
const OPER_SIGLA_PILOTO: Partial<Record<OperType, string>> = {
   ba: "PB",
   op: "PO",
};

/**
 * Sigla exibida de um nível de operacionalidade. Apenas apresentação — o valor
 * trafegado com o backend continua sendo `ba`/`op`.
 */
export function getOperSigla(oper: string, isPilot = false): string {
   const key = oper.toLowerCase() as OperType;
   const sigla = isPilot ? OPER_SIGLA_PILOTO[key] : undefined;
   return sigla ?? oper.toUpperCase();
}

/* Cor da etiqueta de operacionalidade, a mesma do botão do filtro ligado (a
   borda só aparece nele). */
const COR_OPER: Record<string, string> = {
   in: "border-red-300 bg-red-100 text-red-700 hover:bg-red-100",
   op: "border-yellow-300 bg-yellow-100 text-yellow-700 hover:bg-yellow-100",
   ba: "border-orange-300 bg-orange-100 text-orange-700 hover:bg-orange-100",
   al: "border-green-300 bg-green-100 text-green-700 hover:bg-green-100",
};

export const corOper = (oper: string) =>
   COR_OPER[oper.toLowerCase()] ?? "bg-slate-100 text-slate-700";
