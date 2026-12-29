import { useRef, useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { roundTimeToFiveMinutes } from "utils/dateHandler";

interface DateTimeFieldProps {
   // Prefixo dos ids dos inputs (ex: "dt_dep" -> dt_dep_date / dt_dep_time)
   idPrefix: string;
   date: string;
   time: string;
   minDate?: string;
   // Cor do foco por seção (decolagem azul, pouso verde)
   focusClass: string;
   // Erro de obrigatório da data (exibido após blur)
   dateMissing?: boolean;
   onChange: (date: string, time: string) => void;
   onDateBlur?: (date: string) => void;
}

// Par Data + Hora (Z) do EtapaModal, usado em Decolagem e Pouso. Devolve os
// dois campos soltos: quem chama é a grade, que no celular os põe na mesma
// linha do ICAO. A hora é arredondada para múltiplos de 5 minutos.
export function DateTimeField({
   idPrefix,
   date,
   time,
   minDate,
   focusClass,
   dateMissing = false,
   onChange,
   onDateBlur,
}: DateTimeFieldProps) {
   // Data ainda em digitação: vazia ("05" esvazia o campo por um instante) ou
   // com o ano pela metade ("0002"). Quem chama só recebe a data completa.
   const [parcial, setParcial] = useState<string | null>(null);
   const sairDaData = () => {
      setParcial(null);
      // Apagada de vez; com o ano incompleto, volta a última completa
      if (parcial === "") onChange("", time);
      onDateBlur?.(parcial === "" ? "" : date);
   };
   // Apagar a data leva a hora junto: guarda a última para quando ela voltar
   const horaRef = useRef(time);
   if (time) horaRef.current = time;

   const arredondar = (valor: string) => {
      if (!valor) return;
      const rounded = roundTimeToFiveMinutes(valor);
      if (rounded !== valor) onChange(date, rounded);
   };
   const classe = cn("h-[34px] max-sm:pr-1 max-sm:pl-1.5", focusClass);

   return (
      <>
         <Field
            id={`${idPrefix}_date`}
            label="Data"
            required
            className="gap-1"
            error={dateMissing ? { message: "Obrigatório" } : undefined}
         >
            <Input
               type="date"
               value={parcial ?? date}
               min={minDate}
               onChange={(e) => {
                  const valor = e.target.value;
                  if (valor < "1900") return setParcial(valor);
                  setParcial(null);
                  onChange(valor, horaRef.current || "00:00");
               }}
               onBlur={sairDaData}
               // Enter envia sem blur
               onKeyDown={(e) => {
                  if (e.key === "Enter") sairDaData();
               }}
               className={classe}
            />
         </Field>
         <Field id={`${idPrefix}_time`} label="Hora (Z)" className="gap-1">
            <Input
               type="time"
               value={time}
               // Sem data a hora se perderia: assume a mínima (a da decolagem)
               onChange={(e) => onChange(date || minDate || "", e.target.value)}
               onBlur={(e) => arredondar(e.target.value)}
               // Enter envia sem blur: arredonda antes do envio
               onKeyDown={(e) => {
                  if (e.key === "Enter") arredondar(e.currentTarget.value);
               }}
               step="300"
               className={classe}
            />
         </Field>
      </>
   );
}
