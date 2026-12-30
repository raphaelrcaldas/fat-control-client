// @vitest-environment jsdom

/** Excluir etiqueta de missão: clique duplo envia uma vez; na falha dá para
 *  repetir. */

import { afterEach, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const { excluir, push } = vi.hoisted(() => ({
   excluir: vi.fn(),
   push: vi.fn(),
}));
vi.mock("services/routes/cegep/missoes", async (original) => ({
   ...(await original<object>()),
   deleteEtiquetaApi: excluir,
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ roles: ["admin"], perms: [] }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { GerenciarEtiquetas } from "@/app/(home)/cegep/missoes/components/GerenciarEtiquetas";

afterEach(cleanup);

it("clique duplo envia uma vez; na falha avisa e deixa repetir", async () => {
   excluir.mockRejectedValueOnce(new Error("falhou")).mockResolvedValue(null);
   const onExcluida = vi.fn();
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <GerenciarEtiquetas
            onClose={() => {}}
            labels={[{ id: 1, nome: "Alfa", cor: "#aa0000" }]}
            onRetry={() => {}}
            podeCriar
            podeExcluir
            onEditada={() => {}}
            onExcluida={onExcluida}
         />
      </QueryClientProvider>
   );
   const pedir = async () => {
      fireEvent.click(await screen.findByLabelText("Excluir etiqueta Alfa"));
      return screen.findByRole("button", { name: "Sim, excluir" });
   };
   const botao = await pedir();

   fireEvent.click(botao);
   // O segundo clique é outro evento: chega depois das promessas já resolvidas,
   // mas antes de a tela mostrar o envio.
   for (let i = 0; i < 5; i++) await Promise.resolve();
   fireEvent.click(botao);
   await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
         expect.objectContaining({ message: "falhou", type: "error" })
      )
   );
   expect(excluir).toHaveBeenCalledTimes(1);
   expect(onExcluida).not.toHaveBeenCalled();
   await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Sim, excluir" })).toBeNull()
   );

   fireEvent.click(await pedir());
   await waitFor(() => expect(onExcluida).toHaveBeenCalledWith(1));
   expect(excluir).toHaveBeenCalledTimes(2);
});
