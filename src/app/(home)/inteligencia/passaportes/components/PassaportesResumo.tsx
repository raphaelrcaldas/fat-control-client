import { FaPassport } from "react-icons/fa";
import { HiIdentification } from "react-icons/hi";
import { ResumoValidade } from "@/components/lista/ResumoValidade";
import { contar } from "utils/plural";
import type { usePassaportesView } from "../hooks/usePassaportesView";
import { DOC_LABEL, type ValidadeFilter } from "../types";

export const DOC_ICONE = { passaporte: FaPassport, visa: HiIdentification };

export function PassaportesResumo({
   contagens,
   validade,
   onChange,
}: {
   contagens: ReturnType<typeof usePassaportesView>["contagens"];
   validade: ValidadeFilter | null;
   onChange: (validade: ValidadeFilter | null) => void;
}) {
   return (
      <ResumoValidade
         docs={(["passaporte", "visa"] as const).map((key) => ({
            key,
            label: DOC_LABEL[key],
            icon: DOC_ICONE[key],
            detalhe:
               contagens[key][0].total === undefined
                  ? "Carregando…"
                  : contar(
                       contagens[key].reduce((n, c) => n + (c.total ?? 0), 0),
                       ["militar", "militares"]
                    ),
            contagens: contagens[key],
         }))}
         recorte={validade}
         onChange={onChange}
      />
   );
}
