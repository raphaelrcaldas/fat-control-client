"use client";

import type { EtiquetaDoCatalogo } from "@/components/etiqueta/EtiquetaManager";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { StaleNotice } from "@/components/ui/StaleNotice";

type EtiquetaPickerProps<T> = {
   allLabels: T[];
   /** Estado da consulta do catálogo: sem ele, "nenhuma cadastrada" é mentira. */
   isLoading?: boolean;
   isError?: boolean;
   onRetry: () => void;
   selectedLabels: T[];
   onChange: (labels: T[]) => void;
   isEditable?: boolean;
   className?: string;
};

// Seletor de etiquetas da OM e da missão. Em edição, uma fileira só na ordem do catálogo
// (alfabética, vinda da API), e cada chip alterna NO LUGAR. Antes as
// selecionadas iam para uma fileira própria: o chip clicado saltava de linha,
// os vizinhos se reorganizavam e, no celular, a seção crescia 32px a cada
// toque — o alvo sob o dedo mudava.
export function EtiquetaPicker<T extends EtiquetaDoCatalogo>({
   allLabels,
   isLoading = false,
   isError = false,
   onRetry,
   selectedLabels,
   onChange,
   isEditable = true,
   className = "",
}: EtiquetaPickerProps<T>) {
   const selectedIds = new Set(selectedLabels.map((l) => l.id));

   // Selecionada que não está no catálogo (excluída por outra pessoa entre o
   // carregamento da OM e agora) continua visível para poder ser removida
   const foraDoCatalogo = selectedLabels.filter(
      (l) => !allLabels.some((a) => a.id === l.id)
   );
   const opcoes = [...allLabels, ...foraDoCatalogo];

   const toggleLabel = (label: T) => {
      const next = selectedIds.has(label.id)
         ? selectedLabels.filter((l) => l.id !== label.id)
         : [...selectedLabels, label];
      // Mantém a ordem do catálogo, a mesma exibida
      onChange(opcoes.filter((o) => next.some((n) => n.id === o.id)));
   };

   if (!isEditable) {
      return (
         <div className={className}>
            {selectedLabels.length === 0 ? (
               <p className="text-xs text-gray-400 italic">
                  Nenhuma etiqueta atribuída a esta missão.
               </p>
            ) : (
               <div className="flex flex-wrap gap-2">
                  {selectedLabels.map((label) => (
                     <EtiquetaChip key={label.id} etiqueta={label} />
                  ))}
               </div>
            )}
         </div>
      );
   }

   if (isLoading && opcoes.length === 0) {
      return (
         <div role="status" className={className}>
            <span className="sr-only">Carregando etiquetas…</span>
            <div aria-hidden className="flex flex-wrap gap-2">
               {[0, 1, 2].map((i) => (
                  <div
                     key={i}
                     className="h-[26px] w-20 animate-pulse rounded-full bg-slate-100"
                  />
               ))}
            </div>
         </div>
      );
   }

   // Sem o catálogo, as marcadas continuam à vista, mas o aviso aparece.
   const falhou = isError && allLabels.length === 0;
   const aviso = falhou && (
      <StaleNotice
         role="alert"
         className={opcoes.length > 0 ? "mb-2" : className}
         message="Não foi possível carregar as etiquetas"
         onRetry={onRetry}
      />
   );

   if (falhou && opcoes.length === 0) return aviso;

   if (opcoes.length === 0) {
      return (
         <p className={`text-xs text-gray-400 italic ${className}`}>
            Nenhuma etiqueta cadastrada.
         </p>
      );
   }

   return (
      <div className={className}>
         {aviso}
         <div
            role="group"
            aria-label="Etiquetas da missão"
            className="flex flex-wrap gap-2"
         >
            {opcoes.map((label) => (
               <EtiquetaChip
                  key={label.id}
                  etiqueta={label}
                  selected={selectedIds.has(label.id)}
                  onToggle={() => toggleLabel(label)}
               />
            ))}
         </div>
      </div>
   );
}
