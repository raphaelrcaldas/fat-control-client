"use client";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { useFuncoes } from "@/hooks/queries";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import type { QuadTypeGroup } from "services/routes/quads";
import type { QuadOrdem } from "../utils/sortQuads";

const ROTULO = "text-foreground block text-xs leading-4 font-semibold";

export function QuadsToolbar({
   quadsType,
   quadFunc,
   onQuadFuncChange,
   quadType,
   onQuadTypeChange,
   ordem,
   onOrdemChange,
   visual,
   onVisualChange,
   loadingTypes,
}: {
   quadsType: QuadTypeGroup[];
   quadFunc: string;
   onQuadFuncChange: (func: string) => void;
   quadType: number;
   onQuadTypeChange: (id: number) => void;
   ordem: QuadOrdem;
   onOrdemChange: (ordem: QuadOrdem) => void;
   visual: "comp" | "reduz";
   onVisualChange: (visual: "comp" | "reduz") => void;
   loadingTypes: boolean;
}) {
   const { principais } = useFuncoes();
   // No celular os filtros cabem numa linha: siglas no lugar dos nomes.
   const compacto = useAbaixoDe("sm");

   const grupos = quadsType
      .map((grupo) => ({
         ...grupo,
         types: grupo.types.filter((t) => t.funcs_list.includes(quadFunc)),
      }))
      .filter(({ types }) => types.length > 0);
   const grupo = grupos.find(({ types }) =>
      types.some(({ id }) => id === quadType)
   );

   return (
      <div className="flex items-start gap-2 rounded border border-slate-200 bg-white p-3 shadow-sm sm:gap-3">
         <Field id="quad-func" label="Função" className="w-17 shrink-0 sm:w-32">
            <NativeSelect
               value={quadFunc}
               onChange={(e) => onQuadFuncChange(e.target.value)}
            >
               {/* Sem o catálogo (carga ou falha), a função em uso. */}
               {principais.length === 0 && (
                  <option value={quadFunc}>{quadFunc.toUpperCase()}</option>
               )}
               {principais.map((f) => (
                  <option key={f.cod} value={f.cod}>
                     {compacto ? f.cod.toUpperCase() : f.nome_curto}
                  </option>
               ))}
            </NativeSelect>
         </Field>

         <Field
            id="quad-type"
            className="flex-1 sm:w-40 sm:flex-none"
            // O campo fechado mostra só o tipo, e "PRETO" existe em mais de um
            // grupo. No celular não cabe; o título da grade diz o grupo.
            label={
               <>
                  Quadrinho
                  {grupo && (
                     <span className="font-normal text-slate-600 capitalize max-sm:sr-only">
                        {" "}
                        · {grupo.long}
                     </span>
                  )}
               </>
            }
         >
            <NativeSelect
               value={quadType}
               onChange={(e) => onQuadTypeChange(Number(e.target.value))}
               disabled={loadingTypes || grupos.length === 0}
            >
               {grupos.length === 0 && (
                  <option value="">
                     {loadingTypes ? "Carregando…" : "Nenhum disponível"}
                  </option>
               )}
               {grupos.map(({ id, long, types }) => (
                  <optgroup key={id} label={long.toUpperCase()}>
                     {types.map((tipo) => (
                        <option key={tipo.id} value={tipo.id}>
                           {tipo.long.toUpperCase()}
                        </option>
                     ))}
                  </optgroup>
               ))}
            </NativeSelect>
         </Field>

         <div className="shrink-0 space-y-2 sm:ml-auto">
            <span aria-hidden className={ROTULO}>
               Antiguidade
            </span>
            <SegmentedControl
               sizing="sm"
               ariaLabel="Antiguidade"
               options={[
                  {
                     label: compacto ? "Oper." : "Operacional",
                     value: "opr",
                     title: "Operacional",
                  },
                  {
                     label: compacto ? "Mil." : "Militar",
                     value: "mil",
                     title: "Militar",
                  },
               ]}
               value={ordem}
               onChange={onOrdemChange}
            />
         </div>

         {/* Abaixo de `md` a célula já é um quadrado sem data: a escolha não
             teria efeito visível. */}
         <div className="hidden shrink-0 space-y-2 md:block">
            <span aria-hidden className={ROTULO}>
               Visualização
            </span>
            <SegmentedControl
               sizing="sm"
               ariaLabel="Visualização"
               options={[
                  { label: "Completa", value: "comp" },
                  { label: "Reduzida", value: "reduz" },
               ]}
               value={visual}
               onChange={onVisualChange}
            />
         </div>
      </div>
   );
}
