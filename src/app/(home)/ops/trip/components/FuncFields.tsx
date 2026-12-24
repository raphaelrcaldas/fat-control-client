import { Label, Select, TextInput } from "flowbite-react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { OPER_LABELS } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { useOrgProjetos } from "@/hooks/queries/useAeronaves";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

type FuncFieldsProps = {
   register: UseFormRegister<any>;
   errors: FieldErrors<any>;
   currentOper?: string;
};

/**
 * Campos da função única (1:1) do tripulante: func, oper, proj e data_op.
 * Compartilhado entre o cadastro e a edição de tripulante — a função deixou
 * de ser entidade separada e passou a viver no próprio tripulante.
 *
 * `func` e `proj` seguem a mesma lógica: as opções são o que a org ativa
 * opera (`GET /config/funcoes` e `tenant_projetos`), não listas fixas — é o
 * que o backend valida no write-path.
 */
export function FuncFields({ register, errors, currentOper }: FuncFieldsProps) {
   const { data: projetos = [], isLoading: loadingProjetos } = useOrgProjetos();
   // Projeto de simulador não é atribuível a tripulante (o backend responde
   // 400). O mesmo hook serve a aeronaves e indicadores, que precisam de todos:
   // o recorte é daqui.
   const projetosTrip = projetos.filter((projeto) => !projeto.is_sim);
   const { funcoes } = useFuncoes();

   return (
      <div className="grid grid-cols-2 gap-3.5">
         <div className="flex flex-col gap-2">
            <Label htmlFor="func" className="text-xs font-semibold">
               Função <span className="text-red-500">*</span>
            </Label>
            <Select
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="func"
               {...register("func", { required: "Função é obrigatória" })}
               color={errors.func ? "failure" : "gray"}
            >
               <option value="">Selecione</option>
               {funcoes.map((func) => (
                  <option key={func.cod} value={func.cod}>
                     {func.nome}
                  </option>
               ))}
            </Select>
            {errors.func && (
               <p className="mt-1 text-xs text-red-600">
                  {String(errors.func.message)}
               </p>
            )}
         </div>

         <div className="flex flex-col gap-2">
            <Label htmlFor="oper" className="text-xs font-semibold">
               Operacionalidade <span className="text-red-500">*</span>
            </Label>
            <Select
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="oper"
               {...register("oper", {
                  required: "Operacionalidade é obrigatória",
               })}
               color={errors.oper ? "failure" : "gray"}
            >
               <option value="">Selecione</option>
               {Object.entries(OPER_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                     {label}
                  </option>
               ))}
            </Select>
            {errors.oper && (
               <p className="mt-1 text-xs text-red-600">
                  {String(errors.oper.message)}
               </p>
            )}
         </div>

         <div className="flex flex-col gap-2">
            <Label htmlFor="proj" className="text-xs font-semibold">
               Projeto <span className="text-red-500">*</span>
            </Label>
            <Select
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="proj"
               disabled={loadingProjetos}
               {...register("proj", { required: "Projeto é obrigatório" })}
               color={errors.proj ? "failure" : "gray"}
            >
               <option value="">
                  {loadingProjetos ? "Carregando..." : "Selecione"}
               </option>
               {projetosTrip.map((projeto) => (
                  <option key={projeto.id_projeto} value={projeto.modelo}>
                     {projeto.modelo.toUpperCase()}
                  </option>
               ))}
            </Select>
            {errors.proj && (
               <p className="mt-1 text-xs text-red-600">
                  {String(errors.proj.message)}
               </p>
            )}
         </div>

         <div className="flex flex-col gap-2">
            <Label htmlFor="data_op" className="text-xs font-semibold">
               Data Operacional
               {currentOper !== "al" && (
                  <span className="text-red-500"> *</span>
               )}
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="data_op"
               type="date"
               {...register("data_op", {
                  validate: (value: string, formValues: { oper: string }) => {
                     if (formValues.oper !== "al" && !value?.trim()) {
                        return "Data operacional é obrigatória";
                     }
                     return true;
                  },
               })}
               color={errors.data_op ? "failure" : "gray"}
            />
            {errors.data_op ? (
               <p className="mt-1 text-xs text-red-600">
                  {String(errors.data_op.message)}
               </p>
            ) : currentOper === "al" ? (
               <p className="text-xs text-gray-500">Opcional para alunos</p>
            ) : (
               <p className="text-xs text-gray-500">
                  Obrigatório para operacionais
               </p>
            )}
         </div>
      </div>
   );
}
