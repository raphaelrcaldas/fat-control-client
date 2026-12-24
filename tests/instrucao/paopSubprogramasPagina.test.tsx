// @vitest-environment jsdom

import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getPaops: vi.fn(),
   getPaop: vi.fn(),
   setPaopSubprogramas: vi.fn(),
   getSubprogramas: vi.fn(),
}));
vi.mock("services/routes/instrucao/paops", async (original) => ({
   ...(await original<object>()),
   getPaops: api.getPaops,
   getPaop: api.getPaop,
   setPaopSubprogramas: api.setPaopSubprogramas,
}));
vi.mock("services/routes/instrucao/subprogramas", async (original) => ({
   ...(await original<object>()),
   getSubprogramas: api.getSubprogramas,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { children: React.ReactNode }) => p.children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      label: (f: string) => f,
      colors: () => ({ badge: "" }),
      funcoes: [],
   }),
}));
vi.mock("@/app/(home)/instrucao/paop/components/PaopItemCard", () => ({
   PaopItemCard: () => null,
}));
vi.mock(
   "@/app/(home)/instrucao/subprogramas/components/SubprogramasFilters",
   async (original) => ({
      ...(await original<object>()),
      SubprogramasFilters: () => null,
   })
);

import PaopPage from "@/app/(home)/instrucao/paop/page";

const sub = (id: number) => ({
   id,
   codigo: `SP-${id}`,
   descricao: `Subprograma ${id}`,
   tipo: "voo",
   func: "pil",
});
const ano = new Date().getFullYear();
const resumo = (id: number, deAno: number) => ({
   id,
   ano: deAno,
   data_ini: `${deAno}-01-01`,
   data_fim: `${deAno}-12-31`,
   status: "vigente",
   total_subprogramas: 1,
});
const plano = (...ids: number[]) => ({
   ...resumo(1, ano),
   subprogramas: ids.map((id) => ({
      id: id * 10,
      subprograma: sub(id),
      tripulantes: [],
   })),
});

let client: QueryClient;
beforeEach(() => {
   client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
   api.getPaops.mockResolvedValue([resumo(1, ano), resumo(2, ano + 1)]);
   api.getPaop.mockReset().mockResolvedValue(plano(1));
   api.getSubprogramas.mockResolvedValue([sub(1), sub(2), sub(3)]);
   api.setPaopSubprogramas.mockReset().mockResolvedValue({ ok: true });
});
afterEach(cleanup);

const abrirPagina = () =>
   render(
      <QueryClientProvider client={client}>
         <PaopPage />
      </QueryClientProvider>
   );
const botao = () => screen.findByRole("button", { name: "Subprogramas" });
const desabilitado = async (valor: boolean) =>
   waitFor(async () => expect(await botao()).toHaveProperty("disabled", valor));
async function abrirJanela() {
   await desabilitado(false);
   fireEvent.click(await botao());
   await screen.findByText("SP-3");
}
const marcar = (id: number) =>
   fireEvent.click(screen.getByRole("checkbox", { name: RegExp(`SP-${id}`) }));
const salvar = () =>
   fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

describe("PAOP: salvar subprogramas não remove o que está no plano", () => {
   it("sem o plano carregado, o botão fica desabilitado", async () => {
      api.getPaop.mockReturnValue(new Promise(() => {}));
      abrirPagina();
      await desabilitado(true);
   });

   it("depois de salvar, só reabre com o plano atualizado", async () => {
      abrirPagina();
      await abrirJanela();
      api.getPaop.mockRejectedValue(new Error("fora"));
      marcar(2);
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenCalledWith(1, [1, 2])
      );
      await screen.findByText(/Não foi possível atualizar o plano/);
      await desabilitado(true);

      api.getPaop.mockResolvedValue(plano(1, 2));
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await abrirJanela();
      marcar(3);
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenLastCalledWith(1, [1, 2, 3])
      );
   });

   it("plano que recarrega com a janela aberta mantém o que entrou nele", async () => {
      abrirPagina();
      await abrirJanela();
      marcar(3);
      api.getPaop.mockResolvedValue(plano(1, 2));
      await act(() => client.refetchQueries());
      await waitFor(() =>
         expect(screen.getByRole("checkbox", { name: /SP-2/ })).toHaveProperty(
            "checked",
            true
         )
      );
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenCalledWith(1, [1, 2, 3])
      );
   });

   it("plano removido com a janela aberta fecha a janela", async () => {
      abrirPagina();
      await abrirJanela();
      api.getPaops.mockResolvedValue([resumo(2, ano + 1)]);
      await act(() => client.refetchQueries());
      await waitFor(() =>
         expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull()
      );
   });
});
