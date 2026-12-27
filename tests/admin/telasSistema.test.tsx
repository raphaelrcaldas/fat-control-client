// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const mocks = vi.hoisted(() => ({
   push: vi.fn(),
   compacto: false,
   logs: vi.fn(),
   excluir: vi.fn(),
   storage: vi.fn(),
   previa: vi.fn(),
   limpar: vi.fn(),
}));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/rota")
);
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));
vi.mock("@/hooks/useAbaixoDe", () => ({
   useAbaixoDe: () => mocks.compacto,
}));
vi.mock("@/hooks/queries/useTenants", () => ({
   useTenants: () => ({
      data: [{ organizacao_id: "11gt", tema: "red" }],
   }),
}));
vi.mock("services/routes/logs", () => ({
   getUserActionLogsPage: mocks.logs,
   deleteUserActionLog: mocks.excluir,
}));
vi.mock("services/routes/storage", () => ({
   getAllBucketsStats: mocks.storage,
}));
vi.mock("services/routes/cleanup", () => ({
   getCleanupPreview: mocks.previa,
   runCleanup: mocks.limpar,
}));

import CleanupPage from "@/app/(home)/admin/cleanup/page";
import LogsPage from "@/app/(home)/admin/logs/page";
import StoragePage from "@/app/(home)/admin/storage/page";

const LOG = {
   id: 1,
   user: { id: 9, p_g: "2s", nome_guerra: "fulano", unidade: "11gt" },
   resource: "auth",
   resource_id: null,
   action: "login",
   before: null,
   after: JSON.stringify({ client: "fatbird" }),
   timestamp: "2026-12-25T15:00:00",
};
const ALTERACAO = {
   ...LOG,
   id: 2,
   resource: "etiqueta",
   resource_id: 2,
   action: "patch",
   before: JSON.stringify({ nome: "Pendente", cor: "azul", itens: [] }),
   after: JSON.stringify({
      nome: "QA",
      cor: "azul",
      itens: [{ a: 1, b: { c: null } }],
   }),
};
const pagina = (items: unknown[], extra = {}) => ({
   items,
   total: items.length,
   page: 1,
   per_page: 50,
   pages: 1,
   ...extra,
});
const MB = 1024 * 1024;
const bucket = (name: string, mb: number, readable = true) => ({
   name,
   total_size: mb * MB,
   total_objects: readable ? mb : 0,
   readable,
});
const estat = (buckets: ReturnType<typeof bucket>[], quota_mb = 1000) => ({
   total_size: buckets.reduce((s, b) => s + b.total_size, 0),
   total_objects: buckets.reduce((s, b) => s + b.total_objects, 0),
   quota_mb,
   buckets,
});
const tarefa = (task_name: string, description: string, count: number) => ({
   task_name,
   description,
   count,
});
const previa = (a: number, b: number) => ({
   tasks: [tarefa("a", "Códigos", a), tarefa("b", "Avisos", b)],
   total_records: a + b,
});

beforeEach(() => {
   reiniciar();
   mocks.compacto = false;
   mocks.push.mockClear();
   mocks.logs.mockReset().mockResolvedValue(pagina([LOG, ALTERACAO]));
   mocks.excluir.mockReset().mockResolvedValue(undefined);
   mocks.storage.mockReset();
   mocks.previa.mockReset().mockResolvedValue(previa(132, 79));
   mocks.limpar.mockReset();
});
afterEach(cleanup);

const abrir = async (tela: ReactNode) => {
   const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 60_000, retry: false } },
   });
   render(<QueryClientProvider client={client}>{tela}</QueryClientProvider>);
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
};
const clicar = (name: string | RegExp, onde = screen as never) =>
   act(async () => {
      fireEvent.click((onde as typeof screen).getByRole("button", { name }), {
         detail: 0,
      });
   });
const consulta = () => mocks.logs.mock.lastCall![0];
const tabela = () => within(screen.getByRole("table"));

describe("Logs", () => {
   it("começa nos acessos, 50 por página; todas as ações vai na URL", async () => {
      await abrir(<LogsPage />);
      expect(consulta()).toMatchObject({
         action: "login",
         page: 1,
         per_page: 50,
      });
      expect(
         screen.queryByRole("button", { name: /Remover filtro/ })
      ).toBeNull();

      // `act` assíncrono: a navegação suspende, e o commit só a retoma assim.
      await act(async () => {
         fireEvent.change(screen.getByLabelText("Ação"), {
            target: { value: "todas" },
         });
      });
      expect(escritas.at(-1)).toBe("/rota?action=todas");
      await comitarEAguardar();
      await waitFor(() => expect(consulta().action).toBeUndefined());

      await clicar("Limpar filtros");
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe("/rota");
      expect(screen.getByLabelText<HTMLSelectElement>("Ação").value).toBe(
         "login"
      );
      expect(
         screen.queryByRole("button", { name: /Remover filtro/ })
      ).toBeNull();
   });

   it("limita a 100 por página o que vier no link", async () => {
      reiniciar("per_page=500");
      await abrir(<LogsPage />);
      expect(consulta().per_page).toBe(100);
   });

   it("no celular a linha tem data, militar, unidade e origem, sem ação", async () => {
      await abrir(<LogsPage />);
      const linha = within(screen.getByRole("list"))
         .getAllByRole("button")[0]
         .textContent!.replace(/\s+/g, " ");
      expect(linha).toMatch(/25\/12 \d\d:00.*2s fulano11gtfatbird$/);
   });

   it("rótulos em português, ação desconhecida crua e origem", async () => {
      mocks.logs.mockResolvedValue(
         pagina([LOG, ALTERACAO, { ...LOG, id: 3, action: "inedita" }])
      );
      await abrir(<LogsPage />);
      const linhas = tabela().getAllByRole("row").slice(1);
      expect(linhas[0].textContent).toContain("Login");
      expect(linhas[0].textContent).toContain("fatbird");
      expect(linhas[1].textContent).toContain("Alteração");
      expect(linhas[1].textContent).toContain("etiqueta #2");
      expect(linhas[2].textContent).toContain("inedita");
   });

   it("a janela mostra só o que mudou, sem [object Object]", async () => {
      await abrir(<LogsPage />);
      await act(async () => {
         fireEvent.click(
            tabela().getAllByRole("button", { name: /Detalhes de/ })[1]
         );
      });
      const janela = screen.getByRole("dialog");
      expect(janela.textContent).toContain("O que mudou");
      expect(janela.textContent).toContain("Pendente");
      expect(janela.textContent).toContain("a: 1");
      expect(janela.textContent).not.toContain("azul");
      expect(janela.textContent).not.toContain("[object Object]");
   });

   it("mostra o campo apagado e, em lista, só o que entrou e saiu", async () => {
      mocks.logs.mockResolvedValue(
         pagina([
            {
               ...ALTERACAO,
               before: JSON.stringify({ obs: "volta dia 3", mil: ["A", "B"] }),
               after: JSON.stringify({ mil: ["A", "C"] }),
            },
         ])
      );
      await abrir(<LogsPage />);
      await clicar(/Detalhes de/, tabela() as never);
      const janela = within(screen.getByRole("dialog"));
      expect(janela.getByText("volta dia 3")).toBeTruthy();
      expect(janela.getByText("(vazio)")).toBeTruthy();
      expect(
         janela.getAllByRole("listitem").map((li) => li.textContent)
      ).toEqual(["− Removido: B", "+ Adicionado: C"]);
   });

   it("link com valor inválido cai no padrão", async () => {
      reiniciar(
         "action=xyz&page=1.5&per_page=25.5&start=2026-12-20&end=2026-12-10"
      );
      await abrir(<LogsPage />);
      expect(consulta()).toEqual({
         action: "login",
         search: undefined,
         start: "2026-12-20",
         end: undefined,
         page: 1,
         per_page: 50,
      });
   });

   it("datas gravadas em seguida não invertem o período", async () => {
      await abrir(<LogsPage />);
      const gravar = (rotulo: string, value: string) =>
         act(async () => {
            const campo = screen.getByLabelText(rotulo);
            fireEvent.change(campo, { target: { value } });
            fireEvent.blur(campo);
         });
      await gravar("De", "2026-12-20");
      await gravar("Até", "2026-12-10");
      expect(escritas.at(-1)).toBe("/rota?start=2026-12-10&end=2026-12-10");
      // Antes da navegação: depois, já haveria alguém digitando no campo.
      expect(screen.getByLabelText<HTMLInputElement>("De").value).toBe(
         "2026-12-10"
      );
   });

   it("data descartada do link não volta ao remover a outra", async () => {
      reiniciar("start=2026-05-10&end=2026-01-01");
      await abrir(<LogsPage />);
      await clicar(/De 10\/05/);
      expect(escritas.at(-1)).toMatch(/^\/rota\??$/);
   });

   it("trocando de filtro, o cabeçalho não inventa a hora", async () => {
      await abrir(<LogsPage />);
      expect(screen.getByText(/2 registros · \d\d:\d\d/)).toBeTruthy();
      mocks.logs.mockReturnValue(new Promise(() => {}));
      await act(async () => {
         fireEvent.change(screen.getByLabelText("Ação"), {
            target: { value: "todas" },
         });
      });
      await comitarEAguardar();
      expect(screen.getByText("2 registros")).toBeTruthy();
   });

   it("exclusão recusada mostra o motivo e mantém o registro", async () => {
      mocks.excluir.mockRejectedValue(new Error("Log não encontrado"));
      await abrir(<LogsPage />);
      await clicar(/Detalhes de 2s fulano/, {
         getByRole: () =>
            tabela().getAllByRole("button", { name: /Detalhes de/ })[0],
      } as never);
      await clicar("Excluir registro");
      await clicar("Excluir");
      expect(mocks.push).toHaveBeenCalledWith({
         type: "error",
         message: "Log não encontrado",
      });
      expect(screen.getAllByRole("button", { name: "Fechar" })[0]).toBeTruthy();
   });

   it("registro sem detalhe diz isso; excluir pede confirmação", async () => {
      await abrir(<LogsPage />);
      await act(async () => {
         fireEvent.click(
            tabela().getAllByRole("button", { name: /Detalhes de/ })[0]
         );
      });
      expect(screen.getByRole("dialog").textContent).toContain(
         "não guarda outros detalhes"
      );
      await clicar("Excluir registro");
      expect(mocks.excluir).not.toHaveBeenCalled();
      mocks.logs.mockResolvedValue(pagina([ALTERACAO]));
      await clicar("Excluir");
      expect(mocks.excluir).toHaveBeenCalledWith(1);
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(tabela().getAllByRole("row")).toHaveLength(2);
      // Na lista, e não na busca: abriria o teclado do celular.
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("region", { name: "Registros" })
         )
      );
   });

   it("página além do fim volta à última que há", async () => {
      reiniciar("page=3");
      mocks.logs.mockImplementation(async ({ page }) =>
         pagina(page > 2 ? [] : [LOG], { total: 51, page, pages: 2 })
      );
      render(
         <QueryClientProvider client={new QueryClient()}>
            <LogsPage />
         </QueryClientProvider>
      );
      await waitFor(() => expect(escritas.at(-1)).toBe("/rota?page=2"));
      expect(screen.queryByText(/Nenhum/)).toBeNull();
   });

   it("distingue erro, vazio sem dados e vazio por filtro", async () => {
      mocks.logs.mockRejectedValue(new Error("caiu"));
      await abrir(<LogsPage />);
      expect(screen.getByRole("alert").textContent).toContain(
         "Não foi possível carregar os logs"
      );
      cleanup();
      mocks.logs.mockResolvedValue(pagina([]));
      await abrir(<LogsPage />);
      expect(screen.getByText("Nenhum acesso registrado")).toBeTruthy();
      cleanup();
      reiniciar("search=zz");
      await abrir(<LogsPage />);
      expect(screen.getByText("Nenhum log encontrado")).toBeTruthy();
   });

   it("no celular o botão dos filtros diz a ação fora do padrão", async () => {
      mocks.compacto = true;
      reiniciar("action=todas");
      await abrir(<LogsPage />);
      expect(
         screen.getByRole("button", { name: /Filtros:\s*Todas/ })
      ).toBeTruthy();
   });
});

describe("Storage", () => {
   const texto = async (dados: ReturnType<typeof estat>) => {
      mocks.storage.mockResolvedValue(dados);
      await abrir(<StoragePage />);
      const t = screen.getByRole("region", {
         name: "Uso do armazenamento",
      }).textContent!;
      cleanup();
      return t;
   };

   it("farol por faixa da cota", async () => {
      expect(await texto(estat([bucket("x", 400)]))).toContain("OK");
      expect(await texto(estat([bucket("x", 750)]))).toContain("Atenção");
      expect(await texto(estat([bucket("x", 950)]))).toContain("Crítico");
      const acima = await texto(estat([bucket("x", 1100)]));
      expect(acima).toContain("Excedido");
      expect(acima).toContain("acima da cota");
      expect(await texto(estat([bucket("x", 4)], 0))).toContain("sem cota");
   });

   it("bucket ilegível vira piso e sem leitura; maior primeiro", async () => {
      mocks.storage.mockResolvedValue(
         estat([
            bucket("aeromedica", 10),
            bucket("outro", 0, false),
            bucket("inteligencia", 90),
         ])
      );
      await abrir(<StoragePage />);
      const linhas = tabela().getAllByRole("row").slice(1);
      expect(linhas.map((l) => l.textContent!.slice(0, 5))).toEqual([
         "Intel",
         "Aerom",
         "outro",
      ]);
      expect(linhas[2].textContent).toContain("Sem leitura");
      expect(document.body.textContent).toContain("≥ 100,0 MB");
      cleanup();
      expect(await texto(estat([bucket("x", 0, false)]))).toContain(
         "Sem leitura"
      );
   });

   it("erro mostra o motivo, sem número", async () => {
      mocks.storage.mockRejectedValue(new Error("Storage fora do ar"));
      await abrir(<StoragePage />);
      expect(screen.getByRole("alert").textContent).toContain(
         "Storage fora do ar"
      );
      expect(screen.queryByText(/0 B/)).toBeNull();
   });
});

describe("Limpeza", () => {
   // A confirmação fica travada enquanto reconta.
   const contagemPronta = () =>
      waitFor(() =>
         expect(screen.getByRole("dialog").textContent).not.toContain("…")
      );

   const resultado = (task_name: string, status: string, errors: string[]) => ({
      task_name,
      status,
      rows_affected: status === "success" ? 132 : 0,
      duration_seconds: 0.02,
      errors,
      details: {},
   });

   it("confirma com o detalhe e mostra o resultado em cada linha", async () => {
      mocks.limpar.mockResolvedValue({
         tasks: [
            resultado("a", "success", []),
            resultado("b", "error", ["tempo esgotado"]),
         ],
         total_deleted: 132,
         executed_at: "2026-12-26T10:00:00",
      });
      await abrir(<CleanupPage />);
      await clicar("Limpar tudo");
      expect(mocks.previa).toHaveBeenCalledTimes(2);
      expect(mocks.limpar).not.toHaveBeenCalled();
      const janela = within(screen.getByRole("dialog"));
      await contagemPronta();
      expect(screen.getByRole("dialog").textContent).toContain("211 registros");
      mocks.previa.mockResolvedValue(previa(0, 79));
      await clicar("Limpar tudo", janela as never);
      expect(mocks.limpar).toHaveBeenCalledWith(undefined);
      await waitFor(() =>
         expect(tabela().getByText("Nada a limpar")).toBeTruthy()
      );
      // O "Limpar tudo" segue na tela, mas desabilitado.
      expect(document.activeElement?.textContent).toContain("Total");
      expect(
         screen.getByText(/^132 removidos às \d\d:\d\d, em 0,02 s$/)
      ).toBeTruthy();
      expect(
         screen.getByText("Não foi possível limpar: tempo esgotado")
      ).toBeTruthy();
   });

   it("limpa só a tarefa escolhida; zerado, nada a confirmar", async () => {
      mocks.limpar.mockResolvedValue({
         tasks: [],
         total_deleted: 0,
         executed_at: "2026-12-26T10:00:00",
      });
      await abrir(<CleanupPage />);
      await clicar("Limpar: Avisos");
      await contagemPronta();
      await clicar("Limpar", within(screen.getByRole("dialog")) as never);
      expect(mocks.limpar).toHaveBeenCalledWith("b");
      cleanup();
      mocks.previa.mockResolvedValue(previa(0, 0));
      await abrir(<CleanupPage />);
      expect(
         screen.getByRole<HTMLButtonElement>("button", { name: "Limpar tudo" })
            .disabled
      ).toBe(true);
   });

   it("falha na execução avisa e devolve os botões", async () => {
      mocks.limpar.mockRejectedValue(new Error("fora do ar"));
      await abrir(<CleanupPage />);
      await clicar("Limpar tudo");
      await contagemPronta();
      await clicar("Limpar tudo", within(screen.getByRole("dialog")) as never);
      expect(mocks.push).toHaveBeenCalledWith({
         type: "error",
         message: "fora do ar",
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(
         screen.getByRole<HTMLButtonElement>("button", { name: "Limpar tudo" })
            .disabled
      ).toBe(false);
   });

   it("recontagem que falha não deixa confirmar com o número antigo", async () => {
      await abrir(<CleanupPage />);
      mocks.previa.mockRejectedValue(new Error("fora do ar"));
      await clicar("Limpar tudo");
      const janela = within(screen.getByRole("dialog"));
      await waitFor(() =>
         expect(
            janela.getByText("Não foi possível recontar os registros")
         ).toBeTruthy()
      );
      const confirmar = () =>
         janela.getByRole<HTMLButtonElement>("button", { name: "Limpar tudo" });
      expect(confirmar().disabled).toBe(true);
      mocks.previa.mockResolvedValue(previa(1, 0));
      await clicar("Tentar novamente", janela as never);
      await waitFor(() => expect(confirmar().disabled).toBe(false));
      mocks.limpar.mockResolvedValue({
         tasks: [],
         total_deleted: 1,
         executed_at: "2026-12-26T10:00:00",
      });
      await clicar("Limpar tudo", janela as never);
      expect(mocks.push).toHaveBeenCalledWith({
         type: "success",
         message: "Limpeza concluída. 1 registro removido.",
      });
   });
});
