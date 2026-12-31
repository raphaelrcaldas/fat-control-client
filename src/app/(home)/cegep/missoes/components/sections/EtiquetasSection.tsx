"use client";

import { useState } from "react";
import { HiTag } from "react-icons/hi";
import { Etiqueta } from "services/routes/cegep/missoes";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { EtiquetaPicker } from "@/components/etiqueta/EtiquetaPicker";
import type { EtiquetaDoCatalogo } from "@/components/etiqueta/EtiquetaManager";
import { SectionWrapper } from "../../../components/SectionWrapper";
import { GerenciarEtiquetas } from "../GerenciarEtiquetas";

const RECURSO = "cegep.missoes";

interface EtiquetasSectionProps {
   etiquetasMissao: Etiqueta[];
   editMode: boolean;
   setEtiquetas: (etiquetas: Etiqueta[]) => void;
   onEditada: (etiqueta: EtiquetaDoCatalogo) => void;
   onExcluida: (id: number) => void;
}

export function EtiquetasSection({
   etiquetasMissao,
   editMode,
   setEtiquetas,
   onEditada,
   onExcluida,
}: EtiquetasSectionProps) {
   const catalogo = useEtiquetasMissoes();
   // Gravadas, todas têm `id`; o tipo o dá como opcional por causa do POST.
   const todas = (catalogo.data ?? []) as EtiquetaDoCatalogo[];
   const marcadas = etiquetasMissao as EtiquetaDoCatalogo[];
   const { hasPerm } = usePermBased();
   const podeCriar = hasPerm(RECURSO, "create");
   const podeExcluir = hasPerm(RECURSO, "delete");
   const podeGerenciar = editMode && (podeCriar || podeExcluir);
   const [gerenciando, setGerenciando] = useState(false);

   const semNada =
      marcadas.length === 0 &&
      (!editMode ||
         (!catalogo.isLoading && !catalogo.isError && todas.length === 0));

   return (
      <SectionWrapper
         title="Etiquetas"
         action={
            podeGerenciar ? (
               <button
                  type="button"
                  onClick={() => setGerenciando(true)}
                  className="group text-primary-600 hover:text-primary-700 -my-1 flex min-h-[24px] items-center gap-1.5 text-xs font-bold tracking-wider uppercase transition-colors"
               >
                  <HiTag className="h-4 w-4 transition-transform group-hover:scale-110" />
                  Gerenciar
               </button>
            ) : undefined
         }
      >
         {semNada ? (
            <p className="text-xs text-slate-500 italic">
               {!editMode
                  ? "Nenhuma etiqueta atribuída a esta missão."
                  : podeCriar
                    ? "Nenhuma etiqueta cadastrada. Crie em Gerenciar."
                    : "Nenhuma etiqueta cadastrada."}
            </p>
         ) : (
            <EtiquetaPicker
               allLabels={todas}
               isLoading={catalogo.isLoading}
               isError={catalogo.isError}
               onRetry={() => catalogo.refetch()}
               selectedLabels={marcadas}
               onChange={setEtiquetas}
               isEditable={editMode}
            />
         )}

         {podeGerenciar && gerenciando && (
            <GerenciarEtiquetas
               onClose={() => setGerenciando(false)}
               labels={todas}
               labelsLoading={catalogo.isLoading}
               labelsError={catalogo.isError}
               labelsFetching={catalogo.isFetching}
               onRetry={() => catalogo.refetch()}
               podeCriar={podeCriar}
               podeExcluir={podeExcluir}
               onEditada={onEditada}
               onExcluida={onExcluida}
            />
         )}
      </SectionWrapper>
   );
}
