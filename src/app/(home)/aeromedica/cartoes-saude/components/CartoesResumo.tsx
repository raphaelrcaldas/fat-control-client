import type { IconType } from "react-icons";
import { FaFighterJet } from "react-icons/fa";
import { HiEye } from "react-icons/hi";
import { MdMonitorHeart } from "react-icons/md";
import { ResumoValidade } from "@/components/lista/ResumoValidade";
import type { useCartoesView } from "../hooks/useCartoesView";
import type { Documento, ValidadeFilter } from "../types";

const ICONE: Record<Documento, IconType> = {
   cemal: MdMonitorHeart,
   tovn: HiEye,
   imae: FaFighterJet,
};

export function CartoesResumo({
   contagens,
   validade,
   onChange,
}: {
   contagens: ReturnType<typeof useCartoesView>["contagens"];
   validade: ValidadeFilter | null;
   onChange: (validade: ValidadeFilter | null) => void;
}) {
   return (
      <ResumoValidade
         docs={contagens.map(({ doc, contagens }) => ({
            key: doc,
            label: doc.toUpperCase(),
            icon: ICONE[doc],
            detalhe:
               contagens[0].total === undefined
                  ? "Carregando…"
                  : `${contagens.reduce(
                       (n, { status, total }) =>
                          status === "empty" ? n : n + (total ?? 0),
                       0
                    )} com data`,
            contagens,
         }))}
         recorte={validade}
         onChange={onChange}
      />
   );
}
