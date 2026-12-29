import { useId } from "react";
import clsx from "clsx";
import { HiPlus, HiX } from "react-icons/hi";
import { minutesToTime } from "@/../utils/dateHandler";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { DraftOIItem } from "../context/types";
import type { EtapaOiGroup } from "../hooks/useEtapaEditor";
import { fieldLabelClass } from "./FormField";
import { OiTempoInput } from "./OiTempoInput";

interface OrdensInstrucaoSectionProps {
   oi: EtapaOiGroup;
   tvoo: number;
   esfAerList: Array<{ id: number; descricao: string }>;
   tiposMissaoList: Array<{ id: number; cod: string; desc: string }>;
   /** Catalogos de esforco/tipo carregando: os selects viram skeleton. */
   loadingCatalogos: boolean;
   /** Houve tentativa de salvar recusada: aponta os campos que faltam. */
   showErrors: boolean;
}

// O `Select` comum tem cara de filtro (fundo colorido quando preenchido): no
// formulário ele é um campo como os outros
export const campoSelectClass =
   "border-input bg-background hover:bg-gray-50 aria-invalid:bg-red-50 aria-invalid:text-red-900";

// Cor por regime: D amarelo, N azul-escuro, V (NVG) verde. Selecionado =
// preenchido; os demais mantêm só o texto e o hover na cor do regime, para a
// identidade aparecer também antes de escolher. Classes completas: o Tailwind
// não enxerga nome montado por concatenação.
const REGIMES = [
   {
      v: "d",
      l: "D",
      nome: "Diurno",
      // O amarelo sobre o branco dos vizinhos dá ~1,5:1: o anel escuro
      // (inset, sem mudar a largura) garante que o selecionado se destaque
      // mesmo em monitor de baixo contraste.
      ativo: "bg-yellow-400 text-gray-900 ring-2 ring-yellow-600 ring-inset",
      inativo: "text-yellow-700 hover:bg-yellow-50",
   },
   {
      v: "n",
      l: "N",
      nome: "Noturno",
      ativo: "bg-blue-900 text-white",
      inativo: "text-blue-900 hover:bg-blue-50",
   },
   {
      v: "v",
      l: "V",
      nome: "NVG",
      ativo: "bg-green-700 text-white",
      inativo: "text-green-700 hover:bg-green-50",
   },
] as const;

/** Escolha do regime da OI (D, N ou NVG). */
export function RegimeToggle({
   value,
   onChange,
   labelledBy,
}: {
   value: DraftOIItem["reg"];
   onChange: (reg: DraftOIItem["reg"]) => void;
   labelledBy: string;
}) {
   return (
      <div
         role="group"
         aria-labelledby={labelledBy}
         className="flex h-8.5 rounded border border-gray-300"
      >
         {REGIMES.map(({ v, l, nome, ativo, inativo }) => (
            <button
               key={v}
               type="button"
               aria-pressed={value === v}
               aria-label={nome}
               title={nome}
               onClick={() => onChange(v)}
               className={clsx(
                  "focus-visible:outline-primary-500 flex flex-1 items-center justify-center px-3 text-xs font-bold first:rounded-l-[3px] last:rounded-r-[3px] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1",
                  value === v ? ativo : clsx("bg-white", inativo),
                  v !== "d" && "border-l border-gray-300"
               )}
            >
               {l}
            </button>
         ))}
      </div>
   );
}

/** O que falta preencher numa OI, na ordem dos campos. */
function faltando(oi: DraftOIItem): string[] {
   const f: string[] = [];
   if (!oi.esf_aer_id) f.push("Esforço Aéreo");
   if (!oi.tipo_missao_id) f.push("Tipo Missão");
   if (!(oi.tvoo > 0)) f.push("Tempo");
   return f;
}

export function OrdensInstrucaoSection({
   oi,
   tvoo,
   esfAerList,
   tiposMissaoList,
   loadingCatalogos,
   showErrors,
}: OrdensInstrucaoSectionProps) {
   const { oiItems, addOiItem, removeOiItem, updateOiItem, oiTotalTvoo } = oi;

   const pendencias = oiItems
      .map((item, i) => ({ num: i + 1, campos: faltando(item) }))
      .filter((p) => p.campos.length > 0);
   const somaDiverge = oiItems.length > 0 && oiTotalTvoo !== tvoo;
   const unica = oiItems.length === 1;

   // "Ajustar a última OI": ela fica com o que sobra do tempo da etapa
   const ultima = oiItems[oiItems.length - 1];
   const restante = ultima && tvoo - (oiTotalTvoo - (ultima.tvoo || 0));

   const selo =
      !somaDiverge && pendencias.length === 0
         ? { txt: "✓ Regular", ok: true }
         : { txt: somaDiverge ? "⚠ Divergente" : "⚠ Incompleta", ok: false };

   return (
      <section className="space-y-3">
         <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
               {oiItems.length > 0 && (
                  <span
                     className={clsx(
                        "rounded px-2.5 py-1 text-xs font-bold tracking-wide uppercase",
                        selo.ok
                           ? "bg-green-100 text-green-700 ring-1 ring-green-300"
                           : "bg-amber-100 text-amber-700 ring-1 ring-amber-300"
                     )}
                  >
                     {minutesToTime(oiTotalTvoo)} / {minutesToTime(tvoo)}{" "}
                     {selo.txt}
                  </span>
               )}
            </div>
            <Button
               variant="outline"
               size="xs"
               onClick={addOiItem}
               className="gap-1 font-semibold"
            >
               <HiPlus />
               Nova OI
            </Button>
         </div>

         {oiItems.length === 0 ? (
            <div className="flex flex-col items-center gap-1 rounded border border-dashed border-gray-300 bg-gray-50 p-5 text-center">
               <p className="text-xs font-medium text-gray-500">
                  Nenhuma Ordem de Instrução associada
               </p>
               <p className="text-xs text-gray-500">
                  Clique em &quot;Nova OI&quot; se houver registro de
                  treinamento para adicionar à estatística.
               </p>
            </div>
         ) : (
            <div className="space-y-3">
               {oiItems.map((item, i) => (
                  <OiRow
                     key={item.uid}
                     item={item}
                     num={i + 1}
                     unica={unica}
                     showErrors={showErrors}
                     esfAerList={esfAerList}
                     tiposMissaoList={tiposMissaoList}
                     loading={loadingCatalogos}
                     onChange={(patch) => updateOiItem(item.uid, patch)}
                     onRemove={() => removeOiItem(item.uid)}
                  />
               ))}

               {/* Soma divergente: sempre visível, é o que trava o salvar.
                   Campos faltando: só depois de um salvar recusado, para a
                   OI recém-adicionada não nascer gritando. */}
               {((somaDiverge && tvoo > 0) ||
                  (showErrors && pendencias.length > 0)) && (
                  <div
                     role="alert"
                     className="space-y-1 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700"
                  >
                     {somaDiverge && tvoo > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <p>
                              A soma das OIs (
                              <strong>{minutesToTime(oiTotalTvoo)}</strong>) não
                              coincide com o tempo da etapa (
                              <strong>{minutesToTime(tvoo)}</strong>).
                           </p>
                           {!unica && ultima && restante > 0 && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 onClick={() =>
                                    updateOiItem(ultima.uid, {
                                       tvoo: restante,
                                    })
                                 }
                              >
                                 Ajustar a OI {oiItems.length} para{" "}
                                 {minutesToTime(restante)}
                              </Button>
                           )}
                        </div>
                     )}
                     {showErrors &&
                        pendencias.map((p) => (
                           <p key={p.num}>
                              OI {p.num}: falta {p.campos.join(", ")}.
                           </p>
                        ))}
                  </div>
               )}
            </div>
         )}
      </section>
   );
}

interface OiRowProps {
   item: DraftOIItem;
   num: number;
   unica: boolean;
   showErrors: boolean;
   esfAerList: Array<{ id: number; descricao: string }>;
   tiposMissaoList: Array<{ id: number; cod: string; desc: string }>;
   loading: boolean;
   onChange: (patch: Partial<DraftOIItem>) => void;
   onRemove: () => void;
}

function OiRow({
   item,
   num,
   unica,
   showErrors,
   esfAerList,
   tiposMissaoList,
   loading,
   onChange,
   onRemove,
}: OiRowProps) {
   const id = useId();

   return (
      <div className="relative grid grid-cols-2 items-end gap-3 border border-gray-200 bg-white p-2.5 pr-9 shadow-sm @xl:grid-cols-[minmax(0,3fr)_minmax(6.5rem,1fr)_auto_6rem_auto] @xl:gap-2 @xl:pr-3.5">
         {/* Esforço Aéreo */}
         <div className="col-span-2 flex flex-col text-left @xl:col-span-1">
            <Label htmlFor={`${id}-esf`} className={fieldLabelClass}>
               Esforço Aéreo
            </Label>
            <Select
               id={`${id}-esf`}
               label="Esforço Aéreo"
               placeholder={loading ? "Carregando..." : "Buscar Esforço..."}
               options={esfAerList.map((e) => ({
                  value: String(e.id),
                  label: e.descricao,
               }))}
               value={
                  !loading && item.esf_aer_id ? String(item.esf_aer_id) : ""
               }
               onChange={(val) =>
                  onChange({ esf_aer_id: val ? Number(val) : null })
               }
               semLimpar
               disabled={loading}
               aria-busy={loading || undefined}
               aria-invalid={(showErrors && !item.esf_aer_id) || undefined}
               className={cn(campoSelectClass, loading && "animate-pulse")}
            />
         </div>
         {/* Tipo Missão */}
         <div className="col-span-2 flex flex-col text-left @xl:col-span-1">
            <Label htmlFor={`${id}-tipo`} className={fieldLabelClass}>
               Tipo Missão
            </Label>
            <Select
               id={`${id}-tipo`}
               label="Tipo Missão"
               placeholder={loading ? "Carregando..." : "Buscar Sigla..."}
               options={tiposMissaoList.map((t) => ({
                  value: String(t.id),
                  label: `${t.cod} - ${t.desc}`,
               }))}
               value={
                  !loading && item.tipo_missao_id
                     ? String(item.tipo_missao_id)
                     : ""
               }
               onChange={(val) =>
                  onChange({ tipo_missao_id: val ? Number(val) : null })
               }
               semLimpar
               disabled={loading}
               aria-busy={loading || undefined}
               aria-invalid={(showErrors && !item.tipo_missao_id) || undefined}
               className={cn(campoSelectClass, loading && "animate-pulse")}
            />
         </div>
         {/* Regime */}
         <div className="flex flex-col text-left">
            <Label
               id={`${id}-reg`}
               className={clsx(fieldLabelClass, "whitespace-nowrap")}
            >
               Regime
            </Label>
            <RegimeToggle
               value={item.reg}
               onChange={(reg) => onChange({ reg })}
               labelledBy={`${id}-reg`}
            />
         </div>
         {/* Tempo */}
         <div className="flex flex-col text-left">
            <Label
               htmlFor={`${id}-tempo`}
               className={clsx(fieldLabelClass, "whitespace-nowrap")}
            >
               {unica ? "Tempo (etapa)" : "Tempo"}
            </Label>
            <OiTempoInput
               id={`${id}-tempo`}
               value={item.tvoo}
               onChange={(tvoo) => onChange({ tvoo })}
               readOnly={unica}
               invalid={showErrors && !(item.tvoo > 0)}
            />
         </div>
         {/* Excluir — absoluto no canto em mobile, coluna própria com espaço */}
         <div className="absolute top-2 right-1.5 @xl:static @xl:flex @xl:h-full @xl:items-center @xl:justify-center @xl:pb-1">
            <button
               type="button"
               onClick={onRemove}
               className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-600"
               title="Remover OI"
               aria-label={`Remover Ordem de Instrução ${num}`}
            >
               <HiX className="h-4.5 w-4.5" />
            </button>
         </div>
      </div>
   );
}
