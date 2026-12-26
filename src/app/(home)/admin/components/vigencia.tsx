import { Controller, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import type { ColunaCadastro } from "@/components/lista/ListaCadastro";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { daysUntil, formatDateFull, isDataIsoValida } from "utils/dateHandler";
import { realCurrency } from "utils/financeiro";

/** Valor com vigência: soldo ou diária. */
type Vigencia = { valor: number; data_inicio: string; data_fim: string | null };

const STATUS = {
   proximo: { label: "Próximo", className: "bg-blue-100 text-blue-800" },
   vigente: { label: "Vigente", className: "bg-green-100 text-green-800" },
   anterior: { label: "Anterior", className: "bg-slate-100 text-slate-600" },
};

const statusDe = ({ data_inicio, data_fim }: Vigencia) =>
   daysUntil(data_inicio) > 0
      ? "proximo"
      : data_fim && daysUntil(data_fim) < 0
        ? "anterior"
        : "vigente";

export function StatusVigencia({ item }: { item: Vigencia }) {
   const { label, className } = STATUS[statusDe(item)];
   return <Badge className={className}>{label}</Badge>;
}

export const Valor = ({ valor }: { valor: number }) => (
   <span className="font-semibold whitespace-nowrap text-green-700 tabular-nums">
      {realCurrency(valor)}
   </span>
);

/** "desde 01/01/2026" ou "01/01/2025 a 31/12/2025". */
export const periodo = ({ data_inicio, data_fim }: Vigencia) =>
   data_fim
      ? `${formatDateFull(data_inicio)} a ${formatDateFull(data_fim)}`
      : `desde ${formatDateFull(data_inicio)}`;

export const colunasVigencia = <T extends Vigencia>(
   inicio: string,
   fim: string
): ColunaCadastro<T>[] => [
   {
      label: "Valor",
      esqueleto: "w-20",
      celula: ({ valor }) => <Valor valor={valor} />,
   },
   {
      label: inicio,
      className: "tabular-nums",
      esqueleto: "w-18",
      celula: (item) => formatDateFull(item.data_inicio),
   },
   {
      label: fim,
      className: "tabular-nums",
      esqueleto: "w-3",
      celula: (item) => formatDateFull(item.data_fim) || "—",
   },
   {
      label: "Status",
      esqueleto: "h-5 w-14",
      celula: (item) => <StatusVigencia item={item} />,
   },
];

export const SomenteVigentes = ({
   checked,
   onChange,
}: {
   checked: boolean;
   onChange: (checked: boolean) => void;
}) => (
   <label className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-2 text-xs text-slate-700">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v)} />
      Somente vigentes
   </label>
);

// ---- Formulário

export const CAMPOS_VIGENCIA = {
   /** Em centavos, como no `MoneyInput`. */
   valor: z
      .number()
      .nullable()
      .refine((v) => v !== null && v > 0, "Informe um valor maior que zero"),
   data_inicio: z.string().refine(isDataIsoValida, "Informe a data de início"),
   data_fim: z
      .string()
      .refine((v) => !v || isDataIsoValida(v), "Informe uma data válida"),
};

type FormVigencia = {
   valor?: number | null;
   data_inicio: string;
   data_fim: string;
};

/** Para o `.refine` do schema da tela. */
export const fimDepoisDoInicio: [
   (form: FormVigencia) => boolean,
   { message: string; path: string[] },
] = [
   ({ data_inicio, data_fim }) => !data_fim || data_fim > data_inicio,
   { message: "O fim deve ser depois do início", path: ["data_fim"] },
];

export const valoresVigencia = (item: Vigencia | null): FormVigencia => ({
   valor: item && Math.round(item.valor * 100),
   data_inicio: item?.data_inicio ?? "",
   data_fim: item?.data_fim ?? "",
});

export const pedidoVigencia = (form: FormVigencia): Vigencia => ({
   valor: form.valor! / 100,
   data_inicio: form.data_inicio,
   data_fim: form.data_fim || null,
});

export const ROTULOS_VIGENCIA = {
   valor: "Valor",
   data_inicio: "Início",
   data_fim: "Fim",
};

export function CamposVigencia<F extends FormVigencia>({
   form: formDaTela,
   novo,
   dono,
}: {
   form: UseFormReturn<F>;
   novo: boolean;
   /** De quem é o valor vigente que o novo encerra: "deste posto". */
   dono: string;
}) {
   const form = formDaTela as unknown as UseFormReturn<FormVigencia>;
   const { errors } = form.formState;
   return (
      <>
         <Controller
            control={form.control}
            name="valor"
            render={({ field }) => (
               <Field id="valor" label="Valor" required error={errors.valor}>
                  <MoneyInput {...field} />
               </Field>
            )}
         />
         <div className="grid grid-cols-2 gap-3.5">
            <Field
               id="data_inicio"
               label="Início"
               required
               error={errors.data_inicio}
            >
               <Input type="date" {...form.register("data_inicio")} />
            </Field>
            <Field
               id="data_fim"
               label="Fim"
               error={errors.data_fim}
               hint="Em branco, sem prazo para acabar."
            >
               <Input type="date" {...form.register("data_fim")} />
            </Field>
         </div>
         {novo && (
            <Alert tone="warning">
               O valor em aberto {dono}, se houver, é encerrado na véspera do
               início.
            </Alert>
         )}
      </>
   );
}
