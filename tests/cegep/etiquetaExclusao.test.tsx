// @vitest-environment jsdom

/** Excluir etiqueta: clique duplo envia uma vez; na falha dá para repetir. */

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
   getEtiquetas: async () => [{ id: 1, nome: "Alfa", cor: "#aa0000" }],
   deleteEtiquetaApi: excluir,
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ roles: ["admin"], perms: [] }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { ConfigPage } from "@/app/(home)/cegep/missoes/configuracoes/configPage";

afterEach(cleanup);

it("clique duplo envia uma vez; na falha avisa e deixa repetir", async () => {
   excluir.mockRejectedValueOnce(new Error("falhou")).mockResolvedValue(null);
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <ConfigPage />
      </QueryClientProvider>
   );
   fireEvent.click(await screen.findByLabelText("Excluir etiqueta Alfa"));
   const botao = await screen.findByRole("button", { name: "Excluir" });

   fireEvent.click(botao);
   // O segundo clique é outro evento: chega depois das promessas já resolvidas,
   // mas antes de a tela mostrar "Processando…".
   for (let i = 0; i < 5; i++) await Promise.resolve();
   expect(botao.textContent).toBe("Excluir");
   fireEvent.click(botao);
   await waitFor(() =>
      expect(push).toHaveBeenCalledWith({ message: "falhou", type: "error" })
   );
   expect(excluir).toHaveBeenCalledTimes(1);

   fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   expect(excluir).toHaveBeenCalledTimes(2);
});
