import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Select, Label, Checkbox } from "flowbite-react";
import clsx from "clsx";
import { SectionWrapper } from "../../../components/SectionWrapper";

interface ClassificacaoSectionProps {
   tipo: string;
   setTipo: (value: string) => void;
   ind: string;
   setInd: (value: string) => void;
   internacional: boolean;
   setInternacional: (value: boolean) => void;
   editMode: boolean;
}

export function ClassificacaoSection({
   tipo,
   setTipo,
   ind,
   setInd,
   internacional,
   setInternacional,
   editMode,
}: ClassificacaoSectionProps) {
   return (
      <SectionWrapper title="Classificação">
         <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-6">
               <div className="space-y-1.5">
                  <Label
                     htmlFor="class-tipo-missao"
                     className="block text-xs font-medium text-slate-600"
                  >
                     Tipo de Missão
                  </Label>
                  {editMode ? (
                     <Select
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="class-tipo-missao"
                        value={tipo}
                        onChange={(e) => setTipo(e.target.value)}
                        className="w-full"
                     >
                        <option value="" disabled></option>
                        <option value="tal">
                           TAL - Transporte Aerologístico
                        </option>
                        <option value="opr">OPR - Operacional</option>
                        <option value="adm">ADM - Administrativo</option>
                     </Select>
                  ) : (
                     <div className="inline-block">
                        <span
                           className={clsx(
                              "inline-flex items-center rounded px-3 py-1.5 text-xs font-bold tracking-wide text-white uppercase shadow-sm",
                              {
                                 "bg-amber-500": tipo === "opr",
                                 "bg-blue-500": tipo === "adm",
                                 "bg-green-500": tipo === "tal",
                              }
                           )}
                        >
                           {tipo}
                        </span>
                     </div>
                  )}
               </div>
               <div className="space-y-1.5">
                  <Label
                     htmlFor="class-natureza"
                     className="block text-xs font-medium text-slate-600"
                  >
                     Natureza
                  </Label>
                  {editMode ? (
                     <Select
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="class-natureza"
                        value={ind}
                        onChange={(e) => setInd(e.target.value)}
                        className="w-full"
                     >
                        <option disabled value=""></option>
                        <option value="n_ind">NÃO INDENIZÁVEL</option>
                        <option value="ind">INDENIZÁVEL</option>
                     </Select>
                  ) : (
                     <div className="inline-block">
                        <span
                           className={clsx(
                              "inline-flex items-center rounded px-3 py-1.5 text-xs font-bold tracking-wide uppercase shadow-sm",
                              {
                                 "bg-emerald-500 text-white": ind === "ind",
                                 "bg-slate-200 text-slate-700": ind === "n_ind",
                              }
                           )}
                        >
                           {ind === "ind" && "Indenizável"}
                           {ind === "n_ind" && "Não Indenizável"}
                        </span>
                     </div>
                  )}
               </div>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 pt-2">
               <Label
                  className="text-xs font-medium text-slate-500"
                  htmlFor="class-internacional"
               >
                  <span aria-hidden>🌎</span> Internacional:
               </Label>
               {editMode ? (
                  <Checkbox
                     id="class-internacional"
                     color="blue"
                     onChange={(e) => setInternacional(e.target.checked)}
                     checked={internacional}
                  />
               ) : (
                  <span
                     className={clsx(
                        "rounded-md px-2.5 py-1 text-sm font-semibold uppercase",
                        {
                           "bg-green-100 text-green-700": internacional,
                           "bg-slate-200 text-slate-600": !internacional,
                        }
                     )}
                  >
                     {internacional ? "Sim" : "Não"}
                  </span>
               )}
            </div>
         </div>
      </SectionWrapper>
   );
}
