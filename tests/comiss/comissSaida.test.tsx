// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";

const m = vi.hoisted(() => ({ salvar: vi.fn(), enviando: false }));
vi.mock("@/hooks/queries", () => ({
   useCreateComiss: () => ({ mutate: m.salvar, isPending: false }),
   useUpdateComiss: () => ({ mutate: m.salvar, isPending: m.enviando }),
   useComissAberto: () => ({ refetch: vi.fn() }),
   useUserSearch: () => ({ data: undefined, refetch: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));

import { ComissForm } from "@/app/(home)/cegep/comiss/components/ComissForm";
import type { ComissList } from "services/routes/cegep/comiss";

const comiss = {
   id: 1,
   user_id: 7,
   user: { id: 7, p_g: "1s", nome_guerra: "a", nome_completo: "a" },
   doc_prop: "P1",
   doc_aut: "A1",
   doc_enc: null,
   data_ab: "2026-01-01",
   qtd_aj_ab: 1,
   valor_aj_ab: 10,
   data_fc: "2026-02-01",
   qtd_aj_fc: 1,
   valor_aj_fc: 10,
   status: "aberto",
   dep: false,
   dias_cumprir: null,
} as unknown as ComissList;

const confirmar = vi.fn();
beforeEach(() => {
   confirmar.mockReset().mockReturnValue(false);
   vi.stubGlobal("confirm", confirmar);
});
afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   vi.unstubAllGlobals();
});
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

const cancelar = vi.fn();
const voltar = () =>
   fireEvent.click(
      screen.getByRole("button", { name: /^(Cancelar edição|Voltar)/ })
   );
const alterar = (valor = "P2") =>
   fireEvent.change(screen.getByLabelText(/^Proposta/), {
      target: { value: valor },
   });

describe("saída do formulário de comissionamento", () => {
   it.each([
      ["novo", undefined],
      ["edição", comiss],
   ])("%s sem alteração sai sem perguntar", (_, dados) => {
      render(<ComissForm comiss={dados} onCancel={cancelar} />);
      expect(fecharAbaBloqueado()).toBe(false);
      voltar();
      expect(confirmar).not.toHaveBeenCalled();
      expect(cancelar).toHaveBeenCalledTimes(1);
   });

   it("com alteração pergunta; desfeita, não", () => {
      render(<ComissForm comiss={comiss} onCancel={cancelar} />);
      alterar();
      expect(fecharAbaBloqueado()).toBe(true);
      voltar();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(cancelar).not.toHaveBeenCalled();
      alterar("P1");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("só o sucesso do envio libera a saída", async () => {
      render(<ComissForm comiss={comiss} onCancel={cancelar} />);
      alterar();
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
      await waitFor(() => expect(m.salvar).toHaveBeenCalled());
      expect(fecharAbaBloqueado()).toBe(true);
      act(() => m.salvar.mock.calls[0][1].onSuccess({}));
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("recarga do comissionamento não apaga o digitado", () => {
      const { rerender } = render(
         <ComissForm comiss={comiss} onCancel={cancelar} />
      );
      alterar();
      rerender(
         <ComissForm
            comiss={{ ...comiss, doc_prop: "P9" }}
            onCancel={cancelar}
         />
      );
      expect(screen.getByLabelText<HTMLInputElement>(/^Proposta/).value).toBe(
         "P2"
      );
      expect(fecharAbaBloqueado()).toBe(true);
   });
});

describe("envio do comissionamento", () => {
   it.each([false, true])("campos travados (%s)", (enviando) => {
      m.enviando = enviando;
      render(<ComissForm comiss={comiss} onCancel={vi.fn()} />);
      for (const rotulo of [/^Proposta/, "Aberto", "Possui dependente"])
         expect(screen.getByLabelText(rotulo).matches(":disabled")).toBe(
            enviando
         );
      m.enviando = false;
   });
});
