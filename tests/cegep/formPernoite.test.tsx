// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Pernoite } from "services/routes/cegep/missoes";
import { FormPernoite } from "@/app/(home)/cegep/missoes/registros/components/missionDetail/pernoite/formPernoite";
import {
   MSG_MEIA_OBRIGATORIA,
   type RegraMeiaDiaria,
} from "@/app/(home)/cegep/missoes/meiaDiariaMesmoDia";

const PNT = {
   data_ini: "2026-03-10",
   data_fim: "2026-03-12",
   meia_diaria: false,
   acrec_desloc: false,
   obs: "",
   cidade_id: 1,
   cidade: { codigo: 1, nome: "Recife", uf: "PE" },
} as Pernoite;
const OUTRO = { ...PNT, data_ini: "2026-03-12", data_fim: "2026-03-14" };

const setPnts = vi.fn();
afterEach(() => {
   cleanup();
   setPnts.mockClear();
});

function Janela({
   pnt,
   regra = "nao_aplica",
}: {
   pnt?: Pernoite;
   regra?: RegraMeiaDiaria;
}) {
   const [aberta, setAberta] = useState(true);
   return (
      <QueryClientProvider client={new QueryClient()}>
         <FormPernoite
            showFormPnt={aberta}
            setShowFormPnt={setAberta}
            afast="2026-03-10T08:00:00"
            regres="2026-03-14T18:00:00"
            pnt={pnt}
            pnts={[PNT, OUTRO]}
            setPnts={setPnts}
            regraMeiaDiaria={regra}
         />
      </QueryClientProvider>
   );
}

const botao = (name: string) => screen.getByRole("button", { name });

describe("janela do pernoite", () => {
   it("edita as opções e só grava depois de mudar algo", async () => {
      render(<Janela pnt={PNT} />);
      expect(botao("Salvar")).toHaveProperty("disabled", true);
      // A linha inteira marca, não só a caixa.
      fireEvent.click(screen.getByText("Acréscimo de deslocamento"));
      fireEvent.click(screen.getByText("Meia diária"));
      fireEvent.click(botao("Salvar"));
      expect(setPnts).toHaveBeenCalledWith([
         { ...PNT, acrec_desloc: true, meia_diaria: true },
         OUTRO,
      ]);
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("recusa datas que cruzam outro pernoite e mantém a janela", async () => {
      render(<Janela pnt={PNT} />);
      fireEvent.change(screen.getByLabelText("Data de fim"), {
         target: { value: "2026-03-13" },
      });
      fireEvent.click(botao("Salvar"));
      const aviso = await screen.findByRole("dialog", { name: /Corrija/ });
      expect(aviso.textContent).toContain("conflito de pernoites");
      expect(setPnts).not.toHaveBeenCalled();
      fireEvent.click(within(aviso).getByRole("button", { name: "Entendi" }));
      expect(
         await screen.findByRole("dialog", { name: "Editar pernoite" })
      ).toBeTruthy();
   });

   it("exclui o pernoite aberto, depois de confirmar", async () => {
      render(<Janela pnt={PNT} />);
      fireEvent.click(botao("Excluir"));
      const confirma = await screen.findByRole("dialog", {
         name: "Excluir pernoite",
      });
      expect(setPnts).not.toHaveBeenCalled();
      // Clique de teclado: a janela ignora o de mouse logo ao abrir.
      fireEvent.click(
         within(confirma).getByRole("button", { name: "Excluir" }),
         { detail: 0 }
      );
      await waitFor(() => expect(setPnts).toHaveBeenCalledWith([OUTRO]));
   });

   it("Esc fecha só a janela de cima", async () => {
      render(<Janela pnt={PNT} />);
      fireEvent.click(botao("Excluir"));
      const confirma = await screen.findByRole("dialog", {
         name: "Excluir pernoite",
      });
      fireEvent.keyDown(confirma, { key: "Escape" });
      expect(
         await screen.findByRole("dialog", { name: "Editar pernoite" })
      ).toBeTruthy();
      expect(
         screen.queryByRole("dialog", { name: "Excluir pernoite" })
      ).toBeNull();
      expect(setPnts).not.toHaveBeenCalled();
   });

   it("liga a exigência da meia diária à caixa", () => {
      render(<Janela pnt={PNT} regra="sem_meia" />);
      const caixa = screen.getByRole("checkbox", { name: /Meia diária/ });
      expect(caixa.getAttribute("aria-invalid")).toBe("true");
      expect(caixa.getAttribute("aria-describedby")).toBe(
         screen.getByText(MSG_MEIA_OBRIGATORIA).id
      );
   });

   it("novo pernoite não oferece excluir", () => {
      render(<Janela />);
      expect(
         screen.getByRole("dialog", { name: "Novo pernoite" })
      ).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
   });
});
