// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";

const mocks = vi.hoisted(() => ({
   push: vi.fn(),
   gravar: vi.fn(),
   soldos: vi.fn(),
   diarias: vi.fn(),
   grupos: {} as { cidades: object; postos: object },
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => true,
}));
vi.mock("@/hooks/queries", () => {
   const mutacao = (nome: string) => () => ({
      mutateAsync: (dados: unknown) => mocks.gravar(nome, dados),
      isPending: false,
   });
   const base = {
      isError: false,
      isFetched: true,
      isFetching: false,
      refetch: vi.fn(),
   };
   return {
      useSoldos: (p: unknown) => ({ ...base, ...mocks.soldos(p) }),
      useDiariaValores: (p: unknown) => ({ ...base, ...mocks.diarias(p) }),
      useGruposCidade: () => ({ ...base, ...mocks.grupos.cidades }),
      useGruposPg: () => ({ ...base, ...mocks.grupos.postos }),
      ...Object.fromEntries(
         ["Create", "Update", "Delete"].flatMap((acao) => [
            [`use${acao}Soldo`, mutacao(`${acao}Soldo`)],
            [`use${acao}DiariaValor`, mutacao(`${acao}Diaria`)],
         ])
      ),
   };
});

import DiariasPage from "@/app/(home)/admin/diarias/page";
import SoldosPage from "@/app/(home)/admin/soldos/page";

const posto = (short: string, mid: string, circulo: string, ant: number) => ({
   short,
   mid,
   long: mid,
   circulo,
   ant,
});
const SOLDO = {
   id: 1,
   pg: "cp",
   valor: 9976.1,
   data_inicio: "2020-01-01",
   data_fim: null,
   posto_grad: posto("cp", "Cap", "of_int", 8),
};
const DIARIA = {
   id: 7,
   grupo_pg: 2,
   grupo_cid: 2,
   valor: 450,
   data_inicio: "2020-01-01",
   data_fim: null,
   status: "vigente",
};
const PENDENCIAS =
   "Soldo criado com sucesso\nMissões que continuam sem valor vigente:\n- OS 12 (11GT)";

beforeEach(() => {
   mocks.push.mockClear();
   mocks.gravar.mockReset().mockResolvedValue({ data: {}, message: "ok" });
   mocks.soldos.mockReset().mockReturnValue({
      data: [
         SOLDO,
         {
            ...SOLDO,
            id: 2,
            pg: "mj",
            posto_grad: posto("mj", "Maj", "of_sup", 7),
         },
      ],
   });
   mocks.diarias.mockReset().mockReturnValue({ data: [DIARIA] });
   mocks.grupos = {
      cidades: {
         data: [1, 2].map((grupo) => ({
            id: grupo,
            grupo,
            cidade: { nome: "Brasília", uf: "DF" },
         })),
      },
      postos: {
         data: [1, 2].map((grupo) => ({ id: grupo, grupo, pg_mid: "Cel" })),
      },
   };
});
afterEach(cleanup);

const digitar = (rotulo: RegExp | string, value: string) =>
   fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name }), { detail: 0 });
   });
const tabela = () => within(screen.getByRole("table"));

describe("Soldos", () => {
   it("lista por antiguidade, e os filtros vão na consulta", () => {
      render(<SoldosPage />);
      expect(mocks.soldos).toHaveBeenLastCalledWith({
         circulo: undefined,
         activeOnly: true,
      });
      expect(
         tabela()
            .getAllByRole("row")
            .slice(1)
            .map((r) => r.textContent!.slice(0, 5))
      ).toEqual(["mjMaj", "cpCap"]);
      digitar("Círculo", "of_int");
      fireEvent.click(screen.getByLabelText("Somente vigentes"));
      expect(mocks.soldos).toHaveBeenLastCalledWith({
         circulo: "of_int",
         activeOnly: false,
      });
   });

   it("a situação sai das datas", () => {
      mocks.soldos.mockReturnValue({
         data: [
            { ...SOLDO, data_inicio: "2999-01-01" },
            { ...SOLDO, id: 2 },
            { ...SOLDO, id: 3, data_fim: "2020-12-31" },
         ],
      });
      render(<SoldosPage />);
      expect(
         tabela()
            .getAllByText(/^(Próximo|Vigente|Anterior)$/)
            .map((e) => e.textContent)
      ).toEqual(["Próximo", "Vigente", "Anterior"]);
   });

   it("a edição envia só o que mudou, em reais", async () => {
      render(<SoldosPage />);
      await clicar(/^Detalhes de Cap/);
      expect(screen.getByLabelText<HTMLInputElement>(/^Valor/).value).toBe(
         "9.976,10"
      );
      digitar(/^Valor/, "10.000,50");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateSoldo", {
         id: 1,
         data: { valor: 10000.5 },
      });
   });

   it("apagar o fim envia nulo", async () => {
      mocks.soldos.mockReturnValue({
         data: [{ ...SOLDO, data_fim: "2020-12-31" }],
      });
      render(<SoldosPage />);
      await clicar(/^Detalhes de Cap/);
      digitar("Fim", "");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateSoldo", {
         id: 1,
         data: { data_fim: null },
      });
   });

   it("o cadastro exige os campos e recusa fim até o início", async () => {
      render(<SoldosPage />);
      await clicar("Novo soldo");
      digitar(/^Início/, "2026-02-01");
      digitar("Fim", "2026-02-01");
      await clicar("Salvar");
      expect(screen.getByText("Selecione o posto/graduação")).toBeTruthy();
      expect(screen.getByText("Informe um valor maior que zero")).toBeTruthy();
      digitar(/^Posto\/Graduação/, "cp");
      digitar(/^Valor/, "1,00");
      await clicar("Salvar");
      expect(screen.getByText("O fim deve ser depois do início")).toBeTruthy();
      expect(mocks.gravar).not.toHaveBeenCalled();
      digitar("Fim", "");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("CreateSoldo", {
         pg: "cp",
         valor: 1,
         data_inicio: "2026-02-01",
         data_fim: null,
      });
   });

   it("data de fim pela metade não é gravada como sem prazo", async () => {
      render(<SoldosPage />);
      await clicar(/^Detalhes de Cap/);
      const salvar = screen.getByRole<HTMLButtonElement>("button", {
         name: "Salvar",
      });
      const fim = screen.getByLabelText<HTMLInputElement>("Fim");
      const validade = vi
         .spyOn(fim, "validity", "get")
         .mockReturnValue({ badInput: true } as ValidityState);
      expect(salvar.disabled).toBe(true);
      // O campo segue "", como o original, mas já se digitou nele.
      fireEvent.keyUp(fim, { key: "3" });
      expect(salvar.disabled).toBe(false);
      await clicar("Salvar");
      expect(screen.getByText("Complete a data")).toBeTruthy();
      expect(document.activeElement).toBe(fim);
      await clicar("Cancelar");
      expect(screen.getByText("Descartar alterações?")).toBeTruthy();
      await clicar("Continuar editando");
      expect(mocks.gravar).not.toHaveBeenCalled();

      validade.mockReturnValue({ badInput: false } as ValidityState);
      digitar("Fim", "2027-12-31");
      expect(screen.queryByText("Complete a data")).toBeNull();
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateSoldo", {
         id: 1,
         data: { data_fim: "2027-12-31" },
      });
   });

   it("valor inválido sozinho recebe o foco", async () => {
      render(<SoldosPage />);
      await clicar(/^Detalhes de Cap/);
      digitar(/^Valor/, "");
      await clicar("Salvar");
      expect(document.activeElement).toBe(screen.getByLabelText(/^Valor/));
      expect(mocks.gravar).not.toHaveBeenCalled();
   });

   it("na troca de filtro, a lista anterior espera inerte e o vazio não vale", () => {
      mocks.soldos.mockReturnValue({ data: [SOLDO], isPlaceholderData: true });
      const { rerender } = render(<SoldosPage />);
      expect(screen.getByRole("table").closest("[inert]")).toBeTruthy();
      mocks.soldos.mockReturnValue({ data: [], isPlaceholderData: true });
      rerender(<SoldosPage />);
      expect(screen.queryByText("Nenhum soldo encontrado")).toBeNull();
      expect(screen.getByText("Carregando os soldos…")).toBeTruthy();
   });

   it("as missões pendentes que o servidor devolve ficam na tela", async () => {
      mocks.gravar.mockResolvedValue({ data: {}, message: PENDENCIAS });
      render(<SoldosPage />);
      await clicar(/^Detalhes de Cap/);
      digitar(/^Valor/, "10,00");
      await clicar("Salvar");
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            message: PENDENCIAS,
            type: "warning",
            duration: 0,
         })
      );
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("a recusa com lista de missões dá tempo de ler", async () => {
      mocks.gravar.mockRejectedValue(new Error("Sem valor:\n- OS 12"));
      render(<SoldosPage />);
      await clicar(/^Detalhes de Cap/);
      digitar(/^Valor/, "10,00");
      await clicar("Salvar");
      expect(mocks.push).toHaveBeenCalledWith({
         message: "Sem valor:\n- OS 12",
         type: "error",
         duration: 12000,
      });
      expect(screen.getByRole("dialog")).toBeTruthy();
   });
});

describe("Diárias", () => {
   it("separa por grupo de posto e mostra o que está sem valor", () => {
      render(<DiariasPage />);
      const grupos = tabela().getAllByRole("rowheader");
      expect(grupos.map((g) => g.textContent)).toEqual([
         "Grupo I - Of. Generais",
         "Grupo II - Of. Superiores",
         "Grupo III - Of. Int/Sub e Grad",
         "Grupo IV - Praças",
      ]);
      expect(tabela().getAllByText("Nenhum valor vigente")).toHaveLength(3);
      fireEvent.click(screen.getByLabelText("Somente vigentes"));
      expect(tabela().getAllByText("Nenhum valor cadastrado")).toHaveLength(3);
      expect(tabela().getByText("Demais Capitais")).toBeTruthy();
   });

   it("sem as cidades, avisa e mantém os valores na tela", () => {
      mocks.grupos = { cidades: { isError: true }, postos: { isError: true } };
      mocks.diarias.mockReturnValue({ data: [{ ...DIARIA, grupo_cid: 1 }] });
      render(<DiariasPage />);
      expect(tabela().getByText("Grupo II - Of. Superiores")).toBeTruthy();
      expect(tabela().getByText("Grupo 1 - Grandes Capitais")).toBeTruthy();
      expect(
         screen.getByText("Não foi possível carregar os nomes das cidades")
      ).toBeTruthy();
   });

   it("enquanto as cidades carregam, a lista também carrega", () => {
      mocks.grupos.cidades = { isFetched: false };
      render(<DiariasPage />);
      expect(screen.getByText("Carregando as diárias…")).toBeTruthy();
   });

   it("1.200,50 é gravado como mil e duzentos", async () => {
      render(<DiariasPage />);
      await clicar(/^Detalhes de Grupo II/);
      digitar(/^Valor/, "1.200,50");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateDiaria", {
         id: 7,
         data: { valor: 1200.5 },
      });
   });

   it("cadastra com os grupos escolhidos", async () => {
      render(<DiariasPage />);
      await clicar("Nova diária");
      // O grupo 3 não vem da API: não tem cidade cadastrada.
      digitar(/^Grupo de cidade/, "3");
      digitar(/^Grupo de posto/, "2");
      digitar(/^Valor/, "530,00");
      digitar(/^Início/, "2027-01-01");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("CreateDiaria", {
         grupo_cid: 3,
         grupo_pg: 2,
         valor: 530,
         data_inicio: "2027-01-01",
         data_fim: null,
      });
   });

   it("exclui depois de confirmar", async () => {
      render(<DiariasPage />);
      await clicar(/^Detalhes de Grupo II/);
      await clicar("Excluir");
      const pergunta = screen
         .getByText("Excluir esta diária?")
         .closest('[role="dialog"]') as HTMLElement;
      await act(async () => {
         fireEvent.click(
            within(pergunta).getByRole("button", { name: "Excluir" }),
            { detail: 0 }
         );
      });
      expect(mocks.gravar).toHaveBeenCalledWith("DeleteDiaria", 7);
   });
});
