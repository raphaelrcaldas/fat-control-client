import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { minutesToTime } from "@/../utils/dateHandler";
import {
   errorId,
   FormField,
} from "@/app/(home)/estatistica/etapas/missao/components/FormField";
import {
   DATA_MIN,
   FIELD_LIMITS,
   dataMaxEtapa,
} from "@/app/(home)/estatistica/etapas/missao/context/validators";
import type { Bloqueio } from "../helpers/bloqueio";
import type { SessaoForm } from "../hooks/useSessaoForm";

/**
 * `anoRef` nulo = qualquer data da janela `DATA_MIN` até hoje (sessão nova num
 * editor de missão). Com ano, `min`/`max` prendem o seletor a ele, sem passar
 * de hoje: sessão registra voo que já aconteceu.
 */
export type SessaoDadosForm = Pick<
   SessaoForm,
   | "data"
   | "setData"
   | "origem"
   | "setOrigem"
   | "destino"
   | "setDestino"
   | "pousos"
   | "setPousos"
   | "dep"
   | "setDep"
   | "arr"
   | "setArr"
   | "tvoo"
   | "tvooValid"
   | "crossesDay"
   | "depArrEqual"
   | "dateOutOfYear"
   | "dataFutura"
   | "sagem"
   | "setSagem"
   | "parte1"
   | "setParte1"
> & { anoRef: number | null };

export default function SessaoDadosFields({
   form,
   erros,
}: {
   form: SessaoDadosForm;
   /** O que um salvar recusado apontou nesta sessão. */
   erros: Bloqueio[];
}) {
   const {
      data,
      origem,
      destino,
      pousos,
      dep,
      arr,
      tvoo,
      tvooValid,
      crossesDay,
      depArrEqual,
      dateOutOfYear,
      dataFutura,
      anoRef,
   } = form;
   const hoje = dataMaxEtapa();
   const fimDoAno = anoRef === null ? hoje : `${anoRef}-12-31`;
   const semHorario = erros.includes("horarios");
   // Erro de valor aparece enquanto se digita; campo vazio, só depois de um
   // salvar recusado.
   const erro = {
      data:
         anoRef !== null && dateOutOfYear
            ? "Fora do ano de referência"
            : dataFutura
              ? "Posterior a hoje"
              : erros.includes("data")
                ? "Informe a data"
                : erros.includes("ano")
                  ? "Ano inválido"
                  : undefined,
      origem:
         erros.includes("rota") && origem.length !== 4
            ? "Informe o ICAO"
            : undefined,
      destino:
         erros.includes("rota") && destino.length !== 4
            ? "Informe o ICAO"
            : undefined,
      dep: semHorario && !dep ? "Informe o horário" : undefined,
      arr: semHorario && !arr ? "Informe o horário" : undefined,
      tvoo: depArrEqual
         ? "Decolagem e pouso iguais"
         : crossesDay
           ? "Use 00:00 como fim do dia"
           : erros.includes("tempo")
             ? "Múltiplo de 5 min"
             : undefined,
      pousos:
         pousos > FIELD_LIMITS.pousos.max
            ? `Máximo ${FIELD_LIMITS.pousos.max}`
            : undefined,
   };
   const estado = (key: keyof typeof erro) => ({
      id: `ses-${key}`,
      "aria-invalid": erro[key] ? true : undefined,
      "aria-describedby": erro[key] ? errorId(`ses-${key}`) : undefined,
   });
   const campo = (key: keyof typeof erro) => ({
      htmlFor: `ses-${key}`,
      error: erro[key],
   });

   return (
      <div className="space-y-5">
         <div className="grid grid-cols-2 gap-3.5 @xl:grid-cols-4">
            <FormField label="Data" {...campo("data")}>
               {/* min/max prendem o seletor ao ano de referencia: sem eles o
                   campo aceita qualquer ano de 4 digitos, e um deslize de
                   digitacao ja gravou sessao no ano 0006. Sessao nova numa
                   missao existente (`anoRef` nulo) aceita qualquer ano, mas
                   dentro da janela de sanidade (`DATA_MIN` ate hoje): a
                   dupla que cruza a virada do ano continua na mesma missao.
                   O teto nunca passa de hoje: data futura nao existe. */}
               <Input
                  {...estado("data")}
                  type="date"
                  value={data}
                  onChange={(e) => form.setData(e.target.value)}
                  min={anoRef === null ? DATA_MIN : `${anoRef}-01-01`}
                  max={fimDoAno < hoje ? fimDoAno : hoje}
                  className="h-[34px]"
               />
            </FormField>
            {(
               [
                  ["origem", "Origem", origem, form.setOrigem],
                  ["destino", "Destino", destino, form.setDestino],
               ] as const
            ).map(([key, label, value, set]) => (
               <FormField key={key} label={label} {...campo(key)}>
                  <Input
                     {...estado(key)}
                     placeholder="ICAO"
                     autoComplete="off"
                     value={value}
                     onChange={(e) =>
                        set(e.target.value.slice(0, 4).toUpperCase())
                     }
                     maxLength={4}
                     className="h-[34px] font-mono uppercase"
                  />
               </FormField>
            ))}
            <FormField label="Qtd. Pousos" {...campo("pousos")}>
               {/* `parseInt(...) || 0` como em estatistica/etapas: com
                   `Math.max(0, Number(v))` uma entrada incompleta ("-", "e")
                   virava NaN, que `Math.max` propaga, o JSON serializa como
                   null e o backend recusa com 422 sem dizer qual campo. */}
               <Input
                  {...estado("pousos")}
                  type="number"
                  inputMode="numeric"
                  value={pousos}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                     form.setPousos(Math.max(0, parseInt(e.target.value) || 0))
                  }
                  min={0}
                  max={FIELD_LIMITS.pousos.max}
                  className="h-[34px]"
               />
            </FormField>
         </div>

         <div className="grid grid-cols-6 items-start gap-3.5 @sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
            {(
               [
                  ["dep", "Decolagem", dep, form.setDep],
                  ["arr", "Pouso", arr, form.setArr],
               ] as const
            ).map(([key, label, value, set]) => (
               <FormField
                  key={key}
                  label={label}
                  {...campo(key)}
                  className="col-span-2 @sm:col-span-1"
               >
                  <Input
                     {...estado(key)}
                     type="time"
                     value={value}
                     onChange={(e) => set(e.target.value)}
                     className="h-[34px] appearance-none font-mono"
                  />
               </FormField>
            ))}
            <FormField
               label="Tempo"
               {...campo("tvoo")}
               className="col-span-2 @sm:col-span-1"
               footer={
                  !erro.tvoo &&
                  tvoo > 0 &&
                  !tvooValid && (
                     <p className="mt-1 text-xs font-medium text-amber-700">
                        Múltiplo de 5 min
                     </p>
                  )
               }
            >
               {/* Calculado: somente leitura e fora do Tab */}
               <Input
                  {...estado("tvoo")}
                  readOnly
                  tabIndex={-1}
                  value={
                     depArrEqual
                        ? "DEP = ARR"
                        : crossesDay
                          ? "ATRAVESSA DIA"
                          : dep && arr
                            ? minutesToTime(tvoo)
                            : ""
                  }
                  placeholder="—"
                  className={cn(
                     "h-[34px] px-1 text-center font-mono font-bold",
                     !erro.tvoo &&
                        tvoo > 0 &&
                        (tvooValid
                           ? "border-green-500 bg-green-50 text-green-900"
                           : "border-amber-300 bg-amber-50 text-amber-800")
                  )}
               />
            </FormField>
            {(
               [
                  ["Sagem", "Registrado no SAGEM", form.sagem, form.setSagem],
                  ["Ficha", "Ficha recolhida", form.parte1, form.setParte1],
               ] as const
            ).map(([label, nome, value, set]) => (
               <FormField
                  key={label}
                  label={label}
                  className="col-span-3 flex flex-col items-center @sm:col-span-1"
               >
                  <div className="flex h-[34px] items-center">
                     <Switch
                        checked={value}
                        onCheckedChange={set}
                        aria-label={nome}
                     />
                  </div>
               </FormField>
            ))}
         </div>
      </div>
   );
}
