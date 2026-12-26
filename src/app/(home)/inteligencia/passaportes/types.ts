import type { SortDirection } from "@/components/ui/SortableTable";
import type { RecorteValidade } from "@/components/lista/ResumoValidade";

/** Documentos com validade própria. */
export type Documento = "passaporte" | "visa";

export const DOC_LABEL: Record<Documento, string> = {
   passaporte: "Passaporte",
   visa: "Visto",
};

export type ValidadeFilter = RecorteValidade<Documento>;

export type SortField = "militar" | `validade_${Documento}`;
export type Ordenacao = { field: SortField; direction: SortDirection };
