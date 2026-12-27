"use client";

import { useRef, useState, type ComponentProps } from "react";
import { flushSync } from "react-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { HiPlus, HiX } from "react-icons/hi";
import { TbMapPin } from "react-icons/tb";

import { cn } from "@/lib/utils";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { SearchLocal } from "@/components/location/SearchLocal";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
   useCreateLocalidade,
   useDeleteLocalidade,
   useUpdateLocalidade,
} from "@/hooks/queries/useGle";
import {
   fusoLabel,
   GRUPO_A,
   GRUPO_B,
   grupoLetra,
   type LocEsp,
} from "services/routes/cegep/gle";

import { LABELS } from "../localidadeErrors";

const FUSOS = [-5, -4, -3, -2];

const schema = z.object({
   cidade_id: z
      .number()
      .nullable()
      .refine((v) => v !== null, "Selecione o município."),
   cidade: z.string(),
   grupo: z.number(),
   fuso: z.number(),
   // Sem ICAO a localidade não serve à pesquisa: é ele que a liga à etapa.
   icaos: z
      .array(z.string())
      .min(
         1,
         "Cadastre ao menos um ICAO — sem ele a localidade não aparece na pesquisa de etapas."
      ),
   // Digitado e não adicionado: salvar assim o perderia em silêncio.
   rascunho: z
      .string()
      .refine(
         (v) => !v.trim(),
         "Adicione o ICAO digitado à lista, ou apague o campo."
      ),
});

/** O mesmo formato do banco e da API: quatro letras. */
function erroDoIcao(icao: string, existentes: string[]) {
   if (!icao) return "Informe o código ICAO.";
   if (!/^[A-Z]{4}$/.test(icao)) {
      return "O ICAO tem 4 letras, sem números (ex.: SBEG).";
   }
   if (existentes.includes(icao)) return "Este ICAO já está na lista.";
}

export function LocEspFormModal({
   localidade,
   onClose,
   finalFocus,
}: {
   /** `null` = criação. */
   localidade: LocEsp | null;
   onClose: () => void;
   finalFocus?: ComponentProps<typeof JanelaCadastro>["finalFocus"];
}) {
   const criar = useCreateLocalidade();
   const atualizar = useUpdateLocalidade();
   const remover = useDeleteLocalidade();
   const { hasPerm } = usePermBased();
   const readOnly = !!localidade && !hasPerm("cegep.gle", "update");
   const [buscando, setBuscando] = useState(false);
   const listaRef = useRef<HTMLDivElement>(null);
   const icaoRef = useRef<HTMLInputElement>(null);

   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         cidade_id: localidade?.cidade_id ?? (null as number | null),
         cidade: localidade
            ? `${localidade.cidade.nome} - ${localidade.cidade.uf}`
            : "",
         grupo: localidade?.grupo ?? GRUPO_A,
         fuso: localidade?.fuso ?? -3,
         icaos: localidade?.icaos ?? [],
         rascunho: "",
      },
   });
   const { errors, isSubmitted } = form.formState;
   const cidade = form.watch("cidade");
   const icaos = form.watch("icaos");
   const rascunho = form.watch("rascunho");
   const grava = { shouldDirty: true, shouldValidate: isSubmitted };

   function adicionar() {
      const icao = rascunho.trim();
      const problema = erroDoIcao(icao, icaos);
      if (problema) {
         form.setError("rascunho", { message: problema });
         return;
      }
      form.setValue("rascunho", "", { shouldDirty: true });
      form.clearErrors("rascunho");
      form.setValue("icaos", [...icaos, icao], grava);
   }

   function tirar(indice: number) {
      flushSync(() =>
         form.setValue(
            "icaos",
            icaos.filter((_, i) => i !== indice),
            grava
         )
      );
      const botoes = listaRef.current!.querySelectorAll("button");
      (botoes[Math.min(indice, botoes.length - 1)] ?? icaoRef.current)?.focus();
   }

   const payload = ({
      cidade_id,
      grupo,
      fuso,
      icaos,
   }: z.infer<typeof schema>) => ({
      cidade_id: cidade_id!,
      grupo,
      fuso,
      icaos,
   });
   // Mensagem do servidor por item vem como `icaos.0`.
   const erroIcao =
      errors.rascunho?.message ??
      errors.icaos?.message ??
      (errors.icaos as { message?: string }[] | undefined)?.find?.(Boolean)
         ?.message;

   return (
      <JanelaCadastro
         titulo={localidade ? "Editar localidade" : "Nova localidade especial"}
         form={form}
         novo={!localidade}
         rotulos={LABELS.fields}
         itens={LABELS.arrays}
         readOnly={readOnly}
         finalFocus={finalFocus}
         salvar={(dados) =>
            localidade
               ? atualizar.mutateAsync({
                    id: localidade.id,
                    data: payload(dados),
                 })
               : criar.mutateAsync(payload(dados))
         }
         salvo={`Localidade ${localidade ? "atualizada" : "cadastrada"}.`}
         exclusao={
            localidade && hasPerm("cegep.gle", "delete")
               ? {
                    titulo: "Remover localidade especial",
                    descricao: (
                       <>
                          Remover <strong>{localidade.cidade.nome}</strong> da
                          lista de localidades especiais? Os aeródromos
                          vinculados ({localidade.icaos.join(", ") || "nenhum"})
                          saem junto, e as etapas que passaram por lá deixam de
                          ser identificadas na pesquisa.
                       </>
                    ),
                    excluir: () => remover.mutateAsync(localidade.id),
                    excluido: "Localidade removida.",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="space-y-2">
            <p className="text-xs font-semibold">Município</p>
            <Button
               variant="outline"
               aria-describedby={errors.cidade_id ? "loc-erro" : undefined}
               onClick={() => setBuscando(true)}
               className={cn(
                  "h-[34px] w-full justify-start rounded px-2 text-xs font-normal",
                  errors.cidade_id && "border-red-500"
               )}
            >
               <TbMapPin aria-hidden />
               <span className="sr-only">Município: </span>
               <span className="min-w-0 flex-1 truncate text-left">
                  {cidade || "Nenhum município selecionado"}
               </span>
               {!readOnly && (
                  <span className="text-slate-500">
                     {cidade ? "Trocar" : "Buscar"}
                  </span>
               )}
            </Button>
            {errors.cidade_id && (
               <p id="loc-erro" role="alert" className="text-xs text-red-600">
                  {errors.cidade_id.message}
               </p>
            )}
         </div>

         <div className="grid grid-cols-2 gap-3">
            <Field id="loc-grupo" label="Grupo" error={errors.grupo}>
               <NativeSelect
                  {...form.register("grupo", { valueAsNumber: true })}
               >
                  {[GRUPO_A, GRUPO_B].map((g) => (
                     <option key={g} value={g}>
                        {grupoLetra(g)}
                     </option>
                  ))}
               </NativeSelect>
            </Field>
            <Field id="loc-fuso" label="Fuso horário" error={errors.fuso}>
               <NativeSelect
                  {...form.register("fuso", { valueAsNumber: true })}
               >
                  {FUSOS.map((f) => (
                     <option key={f} value={f}>
                        {fusoLabel(f)}
                     </option>
                  ))}
               </NativeSelect>
            </Field>
         </div>

         <div className="space-y-2">
            {!readOnly && (
               <div className="flex items-start gap-2">
                  <Field
                     id="loc-icao"
                     label="Aeródromos (ICAO)"
                     error={erroIcao ? { message: erroIcao } : undefined}
                     className="flex-1"
                  >
                     <Input
                        ref={icaoRef}
                        className="font-mono uppercase"
                        placeholder="SBEG"
                        maxLength={4}
                        autoComplete="off"
                        value={rascunho}
                        onChange={(e) => {
                           form.setValue(
                              "rascunho",
                              e.target.value.toUpperCase(),
                              { shouldDirty: true }
                           );
                           form.clearErrors("rascunho");
                        }}
                        // Enter pertence ao item da lista, não ao formulário.
                        onKeyDown={(e) => {
                           if (e.key !== "Enter") return;
                           e.preventDefault();
                           adicionar();
                        }}
                     />
                  </Field>
                  {/* `aria-disabled`: desabilitado de fato, perderia o foco. */}
                  <Button
                     variant="outline"
                     aria-label="Adicionar ICAO à lista"
                     aria-disabled={!rascunho}
                     onClick={() => rascunho && adicionar()}
                     className="mt-6 h-[34px] gap-1.5 rounded-md px-3 text-xs aria-disabled:opacity-50"
                  >
                     <HiPlus aria-hidden />
                     <span className="max-sm:sr-only">Adicionar</span>
                  </Button>
               </div>
            )}
            {readOnly && <p className="text-xs font-semibold">Aeródromos</p>}
            <div ref={listaRef} className="flex flex-wrap gap-1.5">
               {icaos.map((icao, i) => (
                  <span
                     key={icao}
                     className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 py-0.5 pr-0.5 pl-2 font-mono text-xs font-semibold text-slate-700"
                  >
                     {icao}
                     {readOnly ? (
                        <span className="w-1" />
                     ) : (
                        <button
                           type="button"
                           aria-label={`Remover ${icao}`}
                           onClick={() => tirar(i)}
                           className="focus-visible:ring-primary grid size-6 place-items-center rounded text-slate-500 outline-hidden hover:bg-red-50 hover:text-red-700 focus-visible:ring-2"
                        >
                           <HiX aria-hidden className="size-3.5" />
                        </button>
                     )}
                  </span>
               ))}
            </div>
         </div>

         {readOnly && (
            <p className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
               Você não tem permissão para editar localidades. Os dados acima
               estão disponíveis apenas para consulta.
            </p>
         )}

         <SearchLocal
            show={buscando}
            setShow={setBuscando}
            setLocal={(local) => {
               form.setValue("cidade", `${local.nome} - ${local.uf}`, grava);
               form.setValue("cidade_id", local.codigo, grava);
            }}
         />
      </JanelaCadastro>
   );
}
