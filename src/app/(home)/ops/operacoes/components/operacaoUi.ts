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

/** Botão de filtro ligado. */
export const FUNC_CHIP: Record<FuncPessoal, string> = {
   Tripulante: "border-blue-300 bg-blue-100 text-blue-700 hover:bg-blue-100",
   Apoio: "border-slate-400 bg-slate-200 text-slate-700 hover:bg-slate-200",
   Manutenção:
      "border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-100",
};

export const SIT_CHIP: Record<SitPessoal, string> = {
   d: "border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
   g: "border-violet-300 bg-violet-100 text-violet-800 hover:bg-violet-100",
   c: "border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-100",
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
