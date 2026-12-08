"use client";

import { useState, type ComponentProps } from "react";
import { Select } from "flowbite-react";

type Props = Omit<ComponentProps<typeof Select>, "value" | "onChange"> & {
   /** Valor vigente na URL. */
   value: number;
   /** Recebe o valor escolhido (string do `<option>`) para gravar na URL. */
   onChange: (valor: string) => void;
};

// Select cujo valor vigente vem da URL. `router.replace` é transição: a URL só
// muda quando ela comita (segundos com latência), e até lá o React devolveria
// ao DOM o valor antigo. A escolha fica num estado local, exibida na hora, e
// acompanha a URL quando ela muda por fora (voltar/avançar, link).
export function SelectDaUrl({ value, onChange, children, ...props }: Props) {
   const [escolhido, setEscolhido] = useState(value);
   const [valorDaUrl, setValorDaUrl] = useState(value);
   // Ajuste durante o render, sem useEffect: evita um render com o valor velho.
   if (value !== valorDaUrl) {
      setValorDaUrl(value);
      setEscolhido(value);
   }

   return (
      <Select
         {...props}
         value={escolhido}
         onChange={(event) => {
            setEscolhido(Number(event.target.value));
            onChange(event.target.value);
         }}
      >
         {children}
      </Select>
   );
}
