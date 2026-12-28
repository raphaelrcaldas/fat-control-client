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
import {
   onlineManager,
   QueryClient,
   QueryClientProvider,
} from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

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
const push = vi.hoisted(() => vi.fn());
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { children: React.ReactNode }) => p.children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      label: (f: string) => f,
      labelShort: (f: string) => f,
      ordem: () => 0,
      colors: () => ({ badge: "" }),
      funcoes: [],
   }),
}));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => false,
}));
// Largura de computador: os filtros ficam à vista.
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/instrucao/paop"
   )
);

import PaopPage from "@/app/(home)/instrucao/paop/page";

const sub = (id: number) => ({
   id,
   codigo: `SP-${id}`,
   descricao: `Subprograma ${id}`,
   tipo: "Formação",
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
   client = queryClientDoApp();
   api.getPaops.mockResolvedValue([resumo(1, ano), resumo(2, ano + 1)]);
   api.getPaop.mockReset().mockResolvedValue(plano(1));
   api.getSubprogramas.mockResolvedValue([sub(1), sub(2), sub(3)]);
   api.setPaopSubprogramas.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
   cleanup();
   onlineManager.setOnline(true);
});

const abrirPagina = () =>
   render(
      <QueryClientProvider client={client}>
         <PaopPage />
      </QueryClientProvider>
   );
const botao = () => screen.findByRole("button", { name: "Montar plano" });
const desabilitado = async (valor: boolean) =>
   waitFor(async () => expect(await botao()).toHaveProperty("disabled", valor));
async function abrirJanela() {
   await desabilitado(false);
   fireEvent.click(await botao());
   await screen.findByText("SP-3");
}
const marcar = (id: number) =>
   fireEvent.click(screen.getByRole("checkbox", { name: RegExp(`SP-${id}`) }));
const botaoDeSalvar = () => screen.getByRole("button", { name: "Salvar" });
const salvar = () =>
   fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
const caixa = (id: number) =>
   screen.getByRole("checkbox", { name: RegExp(`SP-${id}`) });
const estaMarcado = (id: number) =>
   expect(caixa(id).getAttribute("aria-checked")).toBe("true");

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
         expect(api.setPaopSubprogramas).toHaveBeenCalledWith(1, [1, 2], [1])
      );
      await screen.findByText(/Não foi possível atualizar o plano/);
      await desabilitado(true);

      api.getPaop.mockResolvedValue(plano(1, 2));
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await abrirJanela();
      marcar(3);
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenLastCalledWith(
            1,
            [1, 2, 3],
            [1, 2]
         )
      );
   });

   it("plano que recarrega com a janela aberta mantém o que entrou nele", async () => {
      abrirPagina();
      await abrirJanela();
      marcar(3);
      api.getPaop.mockResolvedValue(plano(1, 2));
      await act(() => client.refetchQueries());
      await waitFor(() => estaMarcado(2));
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenCalledWith(
            1,
            [1, 2, 3],
            [1, 2]
         )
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

   it("409 mostra a mensagem, atualiza o plano e mantém a janela", async () => {
      api.setPaopSubprogramas.mockResolvedValueOnce({
         ok: false,
         status: 409,
         message: "O plano mudou",
      });
      abrirPagina();
      await abrirJanela();
      marcar(3);
      api.getPaop.mockResolvedValue(plano(1, 2));
      salvar();
      await waitFor(() => estaMarcado(2));
      expect(push).toHaveBeenCalledWith({
         type: "error",
         message: "O plano mudou",
      });
      await waitFor(() =>
         expect(screen.getByRole("button", { name: "Salvar" })).toHaveProperty(
            "disabled",
            false
         )
      );
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenLastCalledWith(
            1,
            [1, 2, 3],
            [1, 2]
         )
      );
   });

   it("marcar e desmarcar não remove o que outra pessoa incluiu", async () => {
      abrirPagina();
      await abrirJanela();
      marcar(3);
      marcar(3);
      api.getPaop.mockResolvedValue(plano(1, 3));
      await act(() => client.refetchQueries());
      await waitFor(() => estaMarcado(3));
      // Nada mudado por aqui: não há o que gravar.
      expect(botaoDeSalvar()).toHaveProperty("disabled", true);
      marcar(2);
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenCalledWith(
            1,
            [1, 3, 2],
            [1, 3]
         )
      );
   });

   it("item que ganha matrícula com a janela aberta volta a contar", async () => {
      abrirPagina();
      await abrirJanela();
      marcar(1);
      marcar(2);
      api.getPaop.mockResolvedValue({
         ...plano(1),
         subprogramas: [
            { id: 10, subprograma: sub(1), tripulantes: [{ trip_id: 7 }] },
         ],
      });
      await act(() => client.refetchQueries());
      await waitFor(() => estaMarcado(1));
      salvar();
      await waitFor(() =>
         expect(api.setPaopSubprogramas).toHaveBeenCalledWith(1, [1, 2], [1])
      );
   });
});

describe("PAOP: sem conexão ou sem releitura", () => {
   const semRede = () => new TypeError("Failed to fetch");
   const botaoSalvar = () => screen.getByRole("button", { name: "Salvar" });
   const salvarHabilitado = (valor: boolean) =>
      waitFor(() => expect(botaoSalvar()).toHaveProperty("disabled", !valor));

   it("releitura em andamento trava só o Salvar e avisa se demorar", async () => {
      abrirPagina();
      await abrirJanela();
      marcar(2);
      let entregar!: (valor: unknown) => void;
      api.getPaop.mockReturnValue(new Promise((r) => (entregar = r)));
      act(() => {
         void client.refetchQueries();
      });
      await salvarHabilitado(false);
      expect(screen.queryByText("Atualizando o plano…")).toBeNull();
      await screen.findByText("Atualizando o plano…");
      expect(screen.getByRole("button", { name: "Cancelar" })).toHaveProperty(
         "disabled",
         false
      );
      await act(async () => entregar(plano(1)));
      await salvarHabilitado(true);
      expect(screen.queryByText("Atualizando o plano…")).toBeNull();
   });

   it("releitura que falha depois do 409 trava o Salvar até tentar novamente", async () => {
      api.setPaopSubprogramas.mockResolvedValueOnce({
         ok: false,
         status: 409,
         message: "O plano mudou",
      });
      abrirPagina();
      await abrirJanela();
      api.getPaop.mockRejectedValue(semRede());
      marcar(2);
      salvar();
      await screen.findByText("Plano desatualizado");
      await salvarHabilitado(false);

      api.getPaop.mockResolvedValue(plano(1, 3));
      fireEvent.click(
         screen.getByRole("button", { name: /Plano desatualizado/ })
      );
      await salvarHabilitado(true);
      expect(screen.queryByText("Plano desatualizado")).toBeNull();
   });

   it("sem conexão o envio falha, destrava e a janela volta a fechar", async () => {
      abrirPagina();
      await abrirJanela();
      act(() => onlineManager.setOnline(false));
      api.setPaopSubprogramas.mockRejectedValue(semRede());
      marcar(2);
      salvar();
      await waitFor(() => expect(push).toHaveBeenCalled());
      await salvarHabilitado(true);
      fireEvent.keyDown(document.body, { key: "Escape" });
      fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));
      await waitFor(() =>
         expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull()
      );
   });

   it("sem conexão e sem cache mostra erro, não plano vazio", async () => {
      act(() => onlineManager.setOnline(false));
      api.getPaop.mockRejectedValue(semRede());
      abrirPagina();
      await screen.findByText("Não foi possível carregar o plano");
      expect(screen.queryByText("Plano sem subprogramas")).toBeNull();
   });

   it("sem conexão, a releitura falha e desabilita o botão", async () => {
      abrirPagina();
      await desabilitado(false);
      act(() => onlineManager.setOnline(false));
      api.getPaop.mockRejectedValue(semRede());
      act(() => {
         void client.invalidateQueries();
      });
      await desabilitado(true);
   });
});
