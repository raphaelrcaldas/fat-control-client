// Peças comuns aos testes do editor do simulador.

import type { ReactNode } from "react";
import { vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/** jsdom não tem `matchMedia`: janela larga, sem o painel das sessões. */
export function janelaLarga() {
   vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
}

/** `wrapper` do `render` para a busca de piloto (TanStack Query). */
export function ComQuery({ children }: { children: ReactNode }) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export const salvar = () =>
   screen.getByRole<HTMLButtonElement>("button", { name: "Salvar" });

/** Sem nada a salvar o botão dá lugar ao estado "Salvo". */
export const semAlteracao = () =>
   screen.queryByTitle("Nenhuma alteração para salvar") !== null;

export const campoPiloto = () =>
   screen.queryByRole<HTMLInputElement>("combobox", { name: "Buscar piloto" });

/** O Base UI só trata como digitação o `input` com `inputType`. */
export const digitarPiloto = (value: string) =>
   fireEvent.input(campoPiloto()!, {
      target: { value },
      inputType: "insertText",
   });
