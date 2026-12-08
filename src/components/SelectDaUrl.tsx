"use client";

import type { ComponentProps } from "react";
import { Select } from "flowbite-react";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";

type Props = Omit<ComponentProps<typeof Select>, "value" | "onChange"> & {
   /** Valor vigente na URL. */
   value: string | number;
   /** Recebe o valor escolhido (string do `<option>`) para gravar na URL. */
   onChange: (valor: string) => void;
};

// Select cujo valor vigente vem da URL: a escolha aparece na hora e acompanha
// a URL quando ela muda por fora. O porquê está em `useEscolhaDaUrl`.
export function SelectDaUrl({ value, onChange, children, ...props }: Props) {
   const [escolhido, escolher] = useEscolhaDaUrl(String(value), onChange);

   return (
      <Select
         {...props}
         value={escolhido}
         onChange={(event) => escolher(event.target.value)}
      >
         {children}
      </Select>
   );
}
