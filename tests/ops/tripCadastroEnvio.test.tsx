// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { TripRegister } from "@/app/(home)/ops/trip/components/tripRegister";

const mutate = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/queries", () => ({
   useTripUserIds: () => ({ data: [] }),
   useCreateTrip: () => ({ mutate, isPending: false }),
   useFuncoes: () => ({ funcoes: [{ cod: "pil", nome: "Piloto" }] }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useOrgProjetos: () => ({
      data: [{ id_projeto: 1, modelo: "kc-390", is_sim: false }],
      isLoading: false,
   }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

vi.mock("@/app/(home)/users/components/searchUser", () => ({
   UserSearch: ({ onSelect }: { onSelect: (u: unknown) => void }) =>
      ["silva", "souza"].map((nome, i) => (
         <button
            key={nome}
            onClick={() =>
               onSelect({
                  id: 7 + i,
                  posto: { short: "1s" },
                  nome_guerra: nome,
                  nome_completo: nome,
               })
            }
         >
            escolher {nome}
         </button>
      )),
}));

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

it("busca, preenche, troca de militar sem perder os campos e envia", async () => {
   const aoAbrir = vi.fn();
   render(<TripRegister onOpenChange={aoAbrir} />);
   fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
   expect(aoAbrir).toHaveBeenLastCalledWith(true);
   fireEvent.click(await screen.findByText("escolher silva"));

   const preencher = (rotulo: RegExp, value: string) =>
      fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
   preencher(/Trigrama/, "abc");
   preencher(/Função/, "pil");
   preencher(/Operacionalidade/, "al");
   preencher(/Projeto/, "kc-390");

   fireEvent.click(screen.getByRole("button", { name: "Trocar militar" }));
   fireEvent.click(await screen.findByText("escolher souza"));
   fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
   await waitFor(() => expect(mutate).toHaveBeenCalledOnce());
   expect(mutate.mock.calls[0][0]).toMatchObject({
      user_id: 8,
      trig: "ABC",
      func: "pil",
      oper: "al",
      proj: "kc-390",
   });

   // Recusa do servidor: avisa e mantém a janela com o que foi preenchido.
   act(() =>
      mutate.mock.calls[0][1].onSuccess({ ok: false, message: "Já existe" })
   );
   expect(push).toHaveBeenCalledWith({ type: "error", message: "Já existe" });
   expect(screen.getByLabelText<HTMLInputElement>(/Trigrama/).value).toBe(
      "ABC"
   );

   act(() => mutate.mock.calls[0][1].onSuccess({ ok: true }));
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("Cancelar fecha sem enviar e a próxima abertura começa limpa", async () => {
   render(<TripRegister />);
   fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
   fireEvent.click(await screen.findByText("escolher silva"));
   fireEvent.change(screen.getByLabelText(/Trigrama/), {
      target: { value: "abc" },
   });
   fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   expect(mutate).not.toHaveBeenCalled();

   fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
   fireEvent.click(await screen.findByText("escolher silva"));
   expect(screen.getByLabelText<HTMLInputElement>(/Trigrama/).value).toBe("");
});
