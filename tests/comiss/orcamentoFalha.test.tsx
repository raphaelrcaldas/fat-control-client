// @vitest-environment jsdom

// PUT recusado (500, 403, 422) ou sem rede: nada de "salvo com sucesso", o
// digitado fica e a saída segue protegida. Com os hooks reais.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const m = vi.hoisted(() => ({
   enviar: vi.fn(),
   push: vi.fn(),
   orcamento: null as object | null,
}));
vi.mock("services/routes/cegep/orcamento", () => ({
   getOrcamento: async () => m.orcamento,
   getOrcamentoLogs: async () => [],
   createOrcamento: m.enviar,
   updateOrcamento: m.enviar,
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn() }),
   useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: m.push }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

import Pagina from "@/app/(home)/cegep/comiss/orcamento/page";

const salvo = {
   id: 1,
   ano_ref: 2026,
   total: 100,
   abertura: 50,
   fechamento: 50,
};

beforeEach(() => {
   m.enviar.mockReset();
   m.push.mockReset();
});
afterEach(cleanup);

function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}
const campo = (nome: string | RegExp) =>
   screen.getByLabelText<HTMLInputElement>(nome);
const digitar = (nome: string | RegExp, value: string) =>
   fireEvent.change(campo(nome), { target: { value } });

async function salvarAlterado(existente: boolean) {
   m.orcamento = existente ? salvo : null;
   render(
      <QueryClientProvider client={new QueryClient()}>
         <Pagina />
      </QueryClientProvider>
   );
   await screen.findByLabelText(/Total \(Global\)/);
   digitar(/Total \(Global\)/, "20000");
   digitar("Cota para Aberturas", "20000");
   digitar("Cota para Fechamentos", "0");
   await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: /Salvar Alterações/ }))
   );
}

describe.each([
   ["criar", false],
   ["atualizar", true],
])("teto: %s recusado", (_, existente) => {
   it.each(["Erro 500", "Sem permissão", "Valor inválido"])(
      "%s: mostra o erro e mantém o digitado",
      async (message) => {
         m.enviar.mockResolvedValue({ ok: false, message, data: null });
         await salvarAlterado(existente);
         expect(m.push).toHaveBeenCalledTimes(1);
         expect(m.push).toHaveBeenCalledWith(
            expect.objectContaining({ type: "error", message })
         );
         expect(campo(/Total \(Global\)/).value).toBe("200,00");
         expect(fecharAbaBloqueado()).toBe(true);
      }
   );
});
