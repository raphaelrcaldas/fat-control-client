export interface SituacaoConfig {
   label: string;
   bgColor: string;
   borderColor: string;
   textColor: string;
   badgeColor: string;
   hoverBg: string;
   hoverBorder: string;
}

const SITUACAO_CONFIGS: Record<string, SituacaoConfig> = {
   c: {
      label: "Comissionado",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-300",
      textColor: "text-blue-800",
      badgeColor: "bg-blue-500",
      hoverBg: "hover:bg-blue-100",
      hoverBorder: "hover:border-blue-400",
   },
   d: {
      label: "Diária",
      bgColor: "bg-green-50",
      borderColor: "border-green-300",
      textColor: "text-green-800",
      badgeColor: "bg-green-500",
      hoverBg: "hover:bg-green-100",
      hoverBorder: "hover:border-green-400",
   },
   g: {
      label: "Grat Rep",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-300",
      textColor: "text-orange-800",
      badgeColor: "bg-orange-500",
      hoverBg: "hover:bg-orange-100",
      hoverBorder: "hover:border-orange-400",
   },
};

const DEFAULT_CONFIG: SituacaoConfig = {
   label: "",
   bgColor: "bg-gray-50",
   borderColor: "border-gray-300",
   textColor: "text-gray-800",
   badgeColor: "bg-gray-500",
   hoverBg: "hover:bg-gray-100",
   hoverBorder: "hover:border-gray-400",
};

export function getSituacaoConfig(sit: string): SituacaoConfig {
   return SITUACAO_CONFIGS[sit] ?? DEFAULT_CONFIG;
}

/** Selo de linha das listas de missão: militar, cidade e "+N". */
export const SELO =
   "relative inline-flex h-5 max-w-full shrink-0 items-center rounded border px-1.5 text-xs font-medium whitespace-nowrap";

/** Nome de guerra só com as iniciais maiúsculas, venha como vier do cadastro. */
export const nomeMilitar = (nomeGuerra: string) =>
   nomeGuerra
      .toLowerCase()
      .replace(/(^|[\s-])\S/g, (inicial) => inicial.toUpperCase());
