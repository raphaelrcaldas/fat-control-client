import type { SeboCartoes } from "services/routes/estatistica/sebo";

export type InfoColumn = keyof SeboCartoes;

interface InfoColumnConfig {
   key: InfoColumn;
   /** Rótulo curto no cabeçalho e no botão do filtro. */
   label: string;
   /** Nome usado na dica de vencimento. */
   tooltipLabel: string;
   /** Só existe quando a função é piloto. */
   pilotOnly?: boolean;
}

const INFO_COLUMNS: InfoColumnConfig[] = [
   { key: "cemal", label: "CEMAL", tooltipLabel: "CEMAL" },
   { key: "tovn", label: "TOVN", tooltipLabel: "TOVN" },
   { key: "imae", label: "IMAE", tooltipLabel: "IMAE" },
   { key: "crm", label: "CRM", tooltipLabel: "CRM" },
   { key: "val_pass", label: "PASS", tooltipLabel: "Passaporte" },
   { key: "val_visa", label: "VISA", tooltipLabel: "VISA" },
   { key: "cvi", label: "CVI", tooltipLabel: "CVI", pilotOnly: true },
   { key: "ptai", label: "PTAI", tooltipLabel: "PTAI", pilotOnly: true },
];

/** Moldura dos blocos da tela. */
export const CARTAO =
   "min-w-0 rounded border border-slate-200 bg-white shadow-sm";

/** Cartões que a função pode exibir. */
export const colunasDaFuncao = (isPilot: boolean) =>
   INFO_COLUMNS.filter((col) => isPilot || !col.pilotOnly);

export const defaultInfoCols: Record<InfoColumn, boolean> = {
   cemal: true,
   tovn: true,
   imae: true,
   crm: true,
   val_pass: false,
   val_visa: false,
   cvi: false,
   ptai: false,
};
