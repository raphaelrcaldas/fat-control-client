import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { OPER_LABELS } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { useOrgProjetos } from "@/hooks/queries/useAeronaves";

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
         <Field id="func" label="Função" required error={errors.func}>
            <NativeSelect
               {...register("func", { required: "Função é obrigatória" })}
            >
               <option value="">Selecione</option>
               {funcoes.map((func) => (
                  <option key={func.cod} value={func.cod}>
                     {func.nome}
                  </option>
               ))}
            </NativeSelect>
         </Field>

         <Field id="oper" label="Operacionalidade" required error={errors.oper}>
            <NativeSelect
               {...register("oper", {
                  required: "Operacionalidade é obrigatória",
               })}
            >
               <option value="">Selecione</option>
               {Object.entries(OPER_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                     {label}
                  </option>
               ))}
            </NativeSelect>
         </Field>

         <Field id="proj" label="Projeto" required error={errors.proj}>
            <NativeSelect
               disabled={loadingProjetos}
               {...register("proj", { required: "Projeto é obrigatório" })}
            >
               <option value="">
                  {loadingProjetos ? "Carregando..." : "Selecione"}
               </option>
               {projetosTrip.map((projeto) => (
                  <option key={projeto.id_projeto} value={projeto.modelo}>
                     {projeto.modelo.toUpperCase()}
                  </option>
               ))}
            </NativeSelect>
         </Field>

         <Field
            id="data_op"
            label="Data Operacional"
            required={currentOper !== "al"}
            error={errors.data_op}
            hint={
               currentOper === "al"
                  ? "Opcional para alunos"
                  : "Obrigatório para operacionais"
            }
         >
            <Input
               type="date"
               {...register("data_op", {
                  validate: (value: string, formValues: { oper: string }) => {
                     if (formValues.oper !== "al" && !value?.trim()) {
                        return "Data operacional é obrigatória";
                     }
                     return true;
                  },
               })}
            />
         </Field>
      </div>
   );
}
