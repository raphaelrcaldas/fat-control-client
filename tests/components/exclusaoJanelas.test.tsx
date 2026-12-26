// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   deletePassaporte: vi.fn(),
   deleteImagem: vi.fn(),
   deleteCrm: vi.fn(),
   deleteCartao: vi.fn(),
}));
vi.mock("services/routes/inteligencia/passaportes", async (original) => ({
   ...(await original<object>()),
   deletePassaporte: api.deletePassaporte,
   deletePassaporteImagem: api.deleteImagem,
}));
vi.mock("services/routes/seg-voo/crm", async (original) => ({
   ...(await original<object>()),
   deleteCrm: api.deleteCrm,
}));
vi.mock("services/routes/instrucao/cartoes", async (original) => ({
   ...(await original<object>()),
   deleteCartao: api.deleteCartao,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { children: React.ReactNode }) => p.children,
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { EditPassaporteModal } from "@/app/(home)/inteligencia/passaportes/components/EditPassaporteModal";
import EditCrmModal from "@/app/(home)/seg-voo/crm/components/EditCrmModal";
import EditCartoesModal from "@/app/(home)/instrucao/cartoes/components/EditCartoesModal";

afterEach(cleanup);

const militar = {
   trip_id: 1,
   p_g: "cb",
   nome_guerra: "fulano",
   nome_completo: "Fulano de Tal",
   trig: "abc",
   saram: "1234567",
   telefone: null,
   nasc: null,
};

const janelas = [
   {
      nome: "passaporte",
      excluir: api.deletePassaporte,
      botao: "^Excluir$",
      confirmar: "Excluir",
      render: (onClose: () => void) => (
         <EditPassaporteModal
            onClose={onClose}
            item={
               { ...militar, passaporte: { passaporte: "AB123456" } } as never
            }
         />
      ),
   },
   {
      nome: "CRM",
      excluir: api.deleteCrm,
      botao: "Deletar",
      confirmar: "Remover",
      render: (onClose: () => void) => (
         <EditCrmModal
            show
            onClose={onClose}
            item={{ ...militar, crm: { data_voo: null } } as never}
         />
      ),
   },
   {
      nome: "cartão",
      excluir: api.deleteCartao,
      botao: "Remover cartão",
      confirmar: "Remover",
      render: (onClose: () => void) => (
         <EditCartoesModal
            show
            onClose={onClose}
            item={{ ...militar, cartao: { id: 1 } } as never}
         />
      ),
   },
];

const esc = () => fireEvent.keyDown(document.body, { key: "Escape" });

describe.each(janelas)("exclusão na janela de $nome", (janela) => {
   it("nada fecha durante o pedido; depois da falha, volta a fechar", async () => {
      let responder!: (valor: unknown) => void;
      janela.excluir.mockReturnValue(new Promise((r) => (responder = r)));
      const onClose = vi.fn();
      render(
         <QueryClientProvider client={queryClientDoApp()}>
            {janela.render(onClose)}
         </QueryClientProvider>
      );
      fireEvent.click(
         screen.getByRole("button", { name: RegExp(janela.botao) })
      );
      const confirmacao = () => screen.queryByText(/não pode ser desfeita/);
      const janelaDe = confirmacao()!.closest<HTMLElement>("[role=dialog]")!;
      fireEvent.click(
         within(janelaDe).getByRole("button", { name: janela.confirmar })
      );
      await screen.findByText("Processando…");

      esc();
      expect(onClose).not.toHaveBeenCalled();
      screen.getByText("Processando…");
      expect(screen.queryByLabelText("Close")).toBeNull();

      await act(async () => responder({ ok: false, message: "falhou" }));
      await waitFor(() => expect(confirmacao()).toBeNull());
      esc();
      await waitFor(() => expect(onClose).toHaveBeenCalled());
   });
});

it("remover imagem do passaporte: Esc fecha só a confirmação", async () => {
   const onClose = vi.fn();
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <EditPassaporteModal
            onClose={onClose}
            item={
               {
                  ...militar,
                  passaporte: { passaporte: "AB1", passaporte_url: "/x.jpg" },
               } as never
            }
         />
      </QueryClientProvider>
   );
   const remover = { name: "Remover imagem do passaporte" };
   fireEvent.click(screen.getByRole("button", remover));
   await screen.findByText("Remover imagem");
   esc();
   await waitFor(() => expect(screen.queryByText("Remover imagem")).toBeNull());
   expect(onClose).not.toHaveBeenCalled();

   // Excluída a imagem, a janela volta a ouvir o Esc.
   api.deleteImagem.mockResolvedValue({ passaporte_url: null, visa_url: null });
   fireEvent.click(screen.getByRole("button", remover));
   const janela = await screen.findByRole("dialog", { name: "Remover imagem" });
   fireEvent.click(within(janela).getByRole("button", { name: "Remover" }));
   await waitFor(() => expect(screen.queryByText("Remover imagem")).toBeNull());
   esc();
   await waitFor(() => expect(onClose).toHaveBeenCalled());
});
