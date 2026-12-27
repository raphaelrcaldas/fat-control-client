"use client";

import { useState } from "react";
import clsx from "clsx";
import { HiChevronDown, HiX } from "react-icons/hi";

import { SearchableSelect } from "@/components/SearchableSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GRUPO_A } from "services/routes/cegep/gle";
import type { TrechoCalculado } from "services/routes/cegep/gleCalculo";
import { isoDateToString } from "utils/dateHandler";

import { GrupoBadge } from "../../components/GrupoBadge";

export interface TrechoForm {
   /** Chave estável de render — não vai para o backend. */
   uid: string;
   loc_esp_id: string;
   chegada: string;
   afastamento: string;
   /** Posição na missão salva; ausente em trecho novo. */
   origem?: number;
}

/** Localidade que o trecho pode ter. */
export interface LocalDoTrecho {
   nome: string;
   grupo: number;
}

const virgula = (numero: string) => numero.replace(".", ",");

/**
 * Uma permanência: onde, de quando até quando e, se o trecho é o que está
 * salvo, os dias apurados. A categoria não é campo: vem da localidade.
 */
export function TrechoRow({
   trecho,
   numero,
   locais,
   carregandoLocais,
   apurado,
   temApuracao,
   erro,
   podeSalvar,
   onChange,
   onRemove,
}: {
   trecho: TrechoForm;
   numero: number;
   /** Por `loc_esp_id`. */
   locais: Map<string, LocalDoTrecho>;
   carregandoLocais: boolean;
   /** O mesmo trecho na última apuração salva. */
   apurado?: TrechoCalculado;
   temApuracao: boolean;
   erro?: string;
   podeSalvar: boolean;
   onChange: (patch: Partial<TrechoForm>) => void;
   onRemove?: () => void;
}) {
   const [aberto, setAberto] = useState(false);
   const selecionada = locais.get(trecho.loc_esp_id);
   const id = `trecho-${trecho.uid}`;
   const erroId = erro ? `${id}-erro` : undefined;

   return (
      <li>
         <div className="space-y-2.5 px-3.5 py-3">
            <div className="grid gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
               <div className="min-w-0 space-y-1 min-[420px]:col-span-2 lg:col-span-1">
                  <Label htmlFor={`${id}-local`} className="block">
                     Localidade
                  </Label>
                  {/* O seletor não é campo nativo: o `fieldset` o trava. */}
                  <fieldset disabled={!podeSalvar} className="min-w-0">
                     <SearchableSelect
                        id={`${id}-local`}
                        options={[...locais].map(([value, { nome }]) => ({
                           value,
                           label: nome,
                        }))}
                        loading={carregandoLocais && !selecionada}
                        value={trecho.loc_esp_id}
                        onChange={(loc_esp_id) => onChange({ loc_esp_id })}
                        placeholder="Busque por município ou UF…"
                        sizing="sm"
                        invalid={!!erro && !trecho.loc_esp_id}
                        describedBy={erroId}
                     />
                  </fieldset>
               </div>
               {(["chegada", "afastamento"] as const).map((campo) => (
                  <div key={campo} className="min-w-0 space-y-1">
                     <Label htmlFor={`${id}-${campo}`} className="block">
                        {campo === "chegada" ? "Chegada" : "Afastamento"}{" "}
                        <span className="font-normal text-slate-600">
                           (hora local)
                        </span>
                     </Label>
                     <Input
                        id={`${id}-${campo}`}
                        type="datetime-local"
                        max="9999-12-31T23:59"
                        className="h-[34px]"
                        value={trecho[campo]}
                        disabled={!podeSalvar}
                        aria-invalid={
                           !!erro && !!trecho.loc_esp_id ? true : undefined
                        }
                        aria-describedby={erroId}
                        onChange={(e) => onChange({ [campo]: e.target.value })}
                     />
                  </div>
               ))}
            </div>

            <div className="flex min-h-[24px] flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
               {selecionada && (
                  <>
                     <GrupoBadge grupo={selecionada.grupo} />
                     <span>
                        {selecionada.grupo === GRUPO_A ? "20%" : "10%"} do soldo
                     </span>
                  </>
               )}
               {erro && (
                  <span id={erroId} className="font-medium text-red-700">
                     {erro}
                  </span>
               )}
               <span className="ml-auto flex items-center gap-2">
                  {apurado ? (
                     <Button
                        variant="ghost"
                        size="xs"
                        className="h-6 px-1.5"
                        aria-expanded={aberto}
                        onClick={() => setAberto(!aberto)}
                     >
                        {apurado.dias_contados}{" "}
                        {apurado.dias_contados === 1 ? "dia" : "dias"}
                        <HiChevronDown
                           aria-hidden
                           className={clsx(aberto && "rotate-180")}
                        />
                     </Button>
                  ) : (
                     temApuracao && <span>Dias recalculados ao salvar</span>
                  )}
                  {onRemove && (
                     <Button
                        data-remover
                        variant="outline"
                        className="size-6 text-slate-600"
                        size="icon"
                        aria-label={`Remover trecho ${numero}`}
                        title="Remover trecho"
                        onClick={onRemove}
                     >
                        <HiX aria-hidden />
                     </Button>
                  )}
               </span>
            </div>
         </div>

         {apurado && aberto && (
            <ul
               aria-label="Memória de cálculo"
               className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50 text-xs text-slate-700"
            >
               {apurado.dias.map((dia) => (
                  <li
                     key={dia.data}
                     className="flex justify-between gap-3 px-3.5 py-1.5 md:pl-7"
                  >
                     <span
                        className={clsx(
                           "font-mono",
                           dia.duplicado && "text-slate-500 line-through"
                        )}
                     >
                        {isoDateToString(dia.data)}
                     </span>
                     <span className="text-slate-600">
                        {virgula(Number(dia.horas).toFixed(1))} h
                     </span>
                     <span className="text-right font-mono">
                        {dia.duplicado
                           ? "já pago em outro trecho"
                           : virgula(dia.fator)}
                     </span>
                  </li>
               ))}
            </ul>
         )}
      </li>
   );
}
