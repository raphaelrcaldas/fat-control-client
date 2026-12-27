import type {
   FuncPessoal,
   OperStatus,
   OperTipo,
   SitPessoal,
} from "services/routes/ops/operacoes";

export const FUNC_BADGE: Record<FuncPessoal, string> = {
   Tripulante: "bg-blue-50 text-blue-700",
   Apoio: "bg-slate-100 text-slate-600",
   Manutenção: "bg-amber-50 text-amber-800",
};

/** Rótulo legível da situação financeira (códigos herdados do cegep). */
export const SIT_LABEL: Record<SitPessoal, string> = {
   d: "Diária",
   g: "Grat Rep",
   c: "Comiss",
};

export const SIT_BADGE: Record<SitPessoal, string> = {
   d: "bg-emerald-50 text-emerald-700",
   g: "bg-violet-50 text-violet-700",
   c: "bg-sky-50 text-sky-700",
};

export const TIPO_LABEL: Record<OperTipo, string> = {
   operacao: "Operação",
   manobra: "Manobra",
   exercicio: "Exercício",
};

export const STATUS_LABEL: Record<OperStatus, string> = {
   planejada: "Planejada",
   andamento: "Em andamento",
   encerrada: "Encerrada",
   cancelada: "Cancelada",
};

/** Cores da etiqueta de situação. */
export const STATUS_BADGE: Record<OperStatus, string> = {
   planejada: "bg-amber-50 text-amber-800",
   andamento: "bg-emerald-50 text-emerald-700",
   encerrada: "bg-slate-100 text-slate-600",
   cancelada: "bg-red-50 text-red-700",
};

/** Linha de totais no pé das listas das abas. */
export const RODAPE =
   "flex justify-between gap-3 border-t border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 tabular-nums";
