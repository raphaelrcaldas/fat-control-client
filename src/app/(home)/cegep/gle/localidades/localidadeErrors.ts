import type { ApiErrorLabels } from "@/../utils/apiErrors";

/** Rótulos do contrato de validação de localidades especiais. */
export const LABELS: ApiErrorLabels = {
   fields: {
      cidade_id: "Município",
      grupo: "Grupo",
      fuso: "Fuso horário",
      icaos: "Aeródromos (ICAO)",
   },
   arrays: {
      icaos: "ICAO",
   },
};
