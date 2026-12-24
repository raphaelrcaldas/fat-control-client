import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Label, TextInput } from "flowbite-react";
import clsx from "clsx";
import { getDateStatus, getStatusConfig } from "../../utils/dateStatus";

const statusLabels = {
   valid: "Em dia",
   warning: "Atenção (≤ 90 dias)",
   critical: "Crítico (≤ 30 dias)",
   expired: "Vencido",
   empty: "Sem data",
} as const;

interface DateFieldProps {
   label: string;
   name: string;
   value: string;
   onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
   disabled?: boolean;
}

export default function DateField({
   label,
   name,
   value,
   onChange,
   disabled,
}: DateFieldProps) {
   const status = getDateStatus(value || null);
   const config = getStatusConfig(status);
   const Icon = config.icon;

   return (
      <div>
         <Label className="text-xs" htmlFor={name}>
            {label}
         </Label>
         <div className="mt-1">
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id={name}
               name={name}
               type="date"
               value={value}
               onChange={onChange}
               disabled={disabled}
            />
         </div>
         <div className="mt-1 flex items-center gap-1.5">
            <Icon className={clsx("h-3.5 w-3.5", config.color)} />
            <span className={clsx("text-xs font-medium", config.color)}>
               {statusLabels[status]}
            </span>
         </div>
      </div>
   );
}
