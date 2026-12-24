import { Etiqueta } from "services/routes/cegep/missoes";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { SectionWrapper } from "../../../components/SectionWrapper";

// Padrão fixo (nada de aleatório: causaria flicker e divergência de hidratação).
const CHIPS_LARGURA = ["w-20", "w-24", "w-16", "w-28", "w-20"];

interface EtiquetasSectionProps {
   etiquetasMissao: Etiqueta[];
   editMode: boolean;
   toggleEtiqueta: (etiqueta: Etiqueta) => void;
}

export function EtiquetasSection({
   etiquetasMissao,
   editMode,
   toggleEtiqueta,
}: EtiquetasSectionProps) {
   const {
      data: etiquetasDisponiveis = [],
      isLoading: loadingEtiquetas,
      isError: erroEtiquetas,
      isFetching: buscandoEtiquetas,
      refetch: recarregarEtiquetas,
   } = useEtiquetasMissoes();

   return (
      <SectionWrapper title="Etiquetas">
         {etiquetasMissao.length > 0 && (
            <div className="mb-3">
               <div className="flex flex-wrap gap-2">
                  {etiquetasMissao.map((etiqueta) => (
                     <EtiquetaChip
                        key={etiqueta.id}
                        etiqueta={etiqueta}
                        onRemove={
                           editMode ? () => toggleEtiqueta(etiqueta) : undefined
                        }
                     />
                  ))}
               </div>
            </div>
         )}

         {editMode && (
            <div>
               {loadingEtiquetas ? (
                  // Espelha os chips das etiquetas disponíveis.
                  <div role="status">
                     <span className="sr-only">Carregando etiquetas…</span>
                     <div aria-hidden className="flex flex-wrap gap-2">
                        {CHIPS_LARGURA.map((w, i) => (
                           <div
                              key={i}
                              className={`h-6 animate-pulse rounded-full bg-slate-100 ${w}`}
                           />
                        ))}
                     </div>
                  </div>
               ) : erroEtiquetas && etiquetasDisponiveis.length === 0 ? (
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                     <span>Não foi possível carregar as etiquetas.</span>
                     <button
                        type="button"
                        onClick={() => recarregarEtiquetas()}
                        disabled={buscandoEtiquetas}
                        className="font-medium text-red-600 hover:underline disabled:opacity-50"
                     >
                        Tentar novamente
                     </button>
                  </div>
               ) : etiquetasDisponiveis.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">
                     Nenhuma etiqueta disponível. Crie etiquetas na aba
                     Configurações.
                  </p>
               ) : (
                  <div className="flex flex-wrap gap-2">
                     {etiquetasDisponiveis
                        .filter(
                           (e) => !etiquetasMissao.some((em) => em.id === e.id)
                        )
                        .map((etiqueta) => (
                           <EtiquetaChip
                              key={etiqueta.id}
                              etiqueta={{
                                 ...etiqueta,
                                 descricao:
                                    etiqueta.descricao ||
                                    "Clique para adicionar",
                              }}
                              selected={false}
                              onToggle={() => toggleEtiqueta(etiqueta)}
                           />
                        ))}
                  </div>
               )}
            </div>
         )}

         {!editMode && etiquetasMissao.length === 0 && (
            <p className="text-xs text-slate-500 italic">
               Nenhuma etiqueta atribuída a esta missão.
            </p>
         )}
      </SectionWrapper>
   );
}
