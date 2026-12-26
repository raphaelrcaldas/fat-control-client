import type { IconType } from "react-icons";
import { FaPassport } from "react-icons/fa";
import { HiIdentification } from "react-icons/hi";

/** Documentos com validade própria. */
export type Documento = "passaporte" | "visa";

export const DOC_LABEL: Record<Documento, string> = {
   passaporte: "Passaporte",
   visa: "Visto",
};

export const DOC_ICONE: Record<Documento, IconType> = {
   passaporte: FaPassport,
   visa: HiIdentification,
};

export const DOCS = (["passaporte", "visa"] as const).map((key) => ({
   key,
   label: DOC_LABEL[key],
   icon: DOC_ICONE[key],
}));
