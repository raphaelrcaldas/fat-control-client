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

const m = vi.hoisted(() => ({
   perms: null as string[] | null,
   frota: vi.fn(),
   projetos: vi.fn(),
   criar: vi.fn(),
   editar: vi.fn(),
   toast: vi.fn(),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: m.toast }) }));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => false,
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (r: string, p: string) =>
         m.perms === null || m.perms.includes(`${r}:${p}`),
   }),
}));
vi.mock("services/routes/aeronaves", async (original) => ({
   ...(await original<object>()),
   getAllAeronaves: m.frota,
   getOrgProjetos: m.projetos,
   createAeronave: m.criar,
   updateAeronave: m.editar,
}));

import AeronavesPage from "@/app/(home)/ops/aeronaves/page";

const anv = (matricula: string, extra: object = {}) => ({
   matricula,
   active: true,
   sit: "DI",
   obs: null,
   is_sim: false,
   projeto: "C8",
   proj: { id_projeto: "C8", modelo: "KC-390", is_sim: false },
   updated_at: null,
   ...extra,
});

beforeEach(() => {
   m.perms = null;
   m.frota
      .mockReset()
      .mockResolvedValue([
         anv("2850"),
         anv("2853", { active: false, sit: "DO" }),
         anv("2857", { sit: "DO", obs: "Só voo diurno" }),
      ]);
   m.projetos
      .mockReset()
      .mockResolvedValue([
         { id_projeto: "C8", modelo: "KC-390", is_sim: false },
      ]);
   m.criar.mockReset().mockResolvedValue({ ok: true });
   m.editar.mockReset().mockResolvedValue({ ok: true });
   m.toast.mockReset();
});
afterEach(cleanup);

async function abrir() {
   render(
      <QueryClientProvider
         client={
            new QueryClient({
               defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
            })
         }
      >
         <AeronavesPage />
      </QueryClientProvider>
   );
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
}
const clicar = (alvo: HTMLElement) =>
   act(async () => {
      fireEvent.click(alvo, { detail: 0 });
   });
const tabela = () => within(screen.getByRole("table"));
const linhas = () =>
   tabela()
      .getAllByRole("row")
      .slice(1)
      .map((tr) => tr.textContent);
const situacao = (nome: RegExp) =>
   screen.getByRole<HTMLInputElement>("radio", { name: nome });
const janela = () => within(screen.getByRole("dialog"));
const editar = (matricula: string) =>
   clicar(
      tabela().getByRole("button", {
         name: new RegExp(`aeronave ${matricula}`),
      })
   );
const salvar = () => clicar(janela().getByRole("button", { name: "Salvar" }));

describe("lista", () => {
   it("separa ativas de inativas, e a faixa conta só as ativas", async () => {
      await abrir();
      expect(linhas().map((t) => t.slice(0, 11))).toEqual([
         "Ativas 2",
         "2850KC-390 ",
         "2857KC-390 ",
         "Inativas 1",
         "2853KC-390 ",
      ]);
      situacao(/Todas 3/);
      situacao(/restrição 1/);
      situacao(/Indisponíveis 0/);
   });

   it("filtrar mostra só as ativas da situação, sem mudar os totais", async () => {
      await abrir();
      await clicar(situacao(/restrição/));
      expect(linhas()).toHaveLength(2);
      expect(linhas()[1]).toContain("2857");
      situacao(/Todas 3/);
      await clicar(situacao(/Em inspeção/));
      await clicar(screen.getByRole("button", { name: "Limpar filtro" }));
      expect(linhas()).toHaveLength(5);
      expect(document.activeElement).toBe(situacao(/Todas/));
   });

   it("situação fora da lista aparece como veio", async () => {
      m.frota.mockResolvedValue([anv("2850", { sit: "XX" })]);
      await abrir();
      expect(linhas()[1]).toContain("XX");
   });

   it("sem permissão, só consulta", async () => {
      m.perms = [];
      await abrir();
      expect(screen.queryByRole("button")).toBeNull();
      cleanup();
      m.perms = ["ops.aeronaves:update"];
      await abrir();
      expect(
         screen.queryByRole("button", { name: "Nova aeronave" })
      ).toBeNull();
      await editar("2850");
      screen.getByRole("dialog");
   });

   it("falha sem dado não mostra a faixa zerada", async () => {
      m.frota.mockRejectedValue(new Error("fora"));
      await abrir();
      await screen.findByText("Não foi possível carregar as aeronaves");
      expect(screen.queryByRole("radio")).toBeNull();
   });
});

describe("janela", () => {
   it("cadastra só com matrícula de 4 dígitos e projeto", async () => {
      await abrir();
      await clicar(screen.getByRole("button", { name: "Nova aeronave" }));
      const matricula = janela().getByLabelText<HTMLInputElement>("Matrícula");
      await act(async () => {
         fireEvent.input(matricula, { target: { value: "FAB 28" } });
      });
      expect(matricula.value).toBe("28");
      await salvar();
      await screen.findByText("Use 4 dígitos");
      screen.getByText("Selecione o projeto");
      await act(async () => {
         fireEvent.input(matricula, { target: { value: "28619" } });
         fireEvent.change(janela().getByLabelText("Projeto"), {
            target: { value: "C8" },
         });
      });
      await salvar();
      expect(m.criar).toHaveBeenCalledWith({
         matricula: "2861",
         projeto: "C8",
         sit: "DI",
         obs: null,
         active: true,
      });
   });

   it("edição envia só o que mudou; observação apagada vai como nula", async () => {
      await abrir();
      await editar("2857");
      await waitFor(() =>
         expect(document.activeElement).toBe(
            janela().getByRole("radio", { name: "Disponível c/ restrição" })
         )
      );
      expect(
         janela().getByLabelText<HTMLInputElement>("Matrícula").readOnly
      ).toBe(true);
      await act(async () => {
         fireEvent.input(janela().getByLabelText("Observação"), {
            target: { value: "  " },
         });
      });
      await salvar();
      expect(m.editar).toHaveBeenLastCalledWith("2857", { obs: null });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

      await editar("2857");
      await clicar(janela().getByRole("radio", { name: "Indisponível" }));
      await clicar(janela().getByRole("switch", { name: "Aeronave ativa" }));
      await salvar();
      expect(m.editar).toHaveBeenLastCalledWith("2857", {
         sit: "IN",
         active: false,
      });
   });

   it("recusa mantém a janela e relê a lista", async () => {
      m.editar.mockResolvedValue({
         ok: false,
         message: "Aeronave não encontrada",
      });
      await abrir();
      await editar("2850");
      await clicar(janela().getByRole("radio", { name: "Inspeção" }));
      await salvar();
      screen.getByRole("dialog");
      expect(m.toast).toHaveBeenCalledWith(
         expect.objectContaining({
            message: "Aeronave não encontrada",
            type: "error",
         })
      );
      expect(m.frota).toHaveBeenCalledTimes(2);
   });

   it("projetos que não carregam são ditos no campo", async () => {
      m.projetos.mockRejectedValue(new Error("fora"));
      await abrir();
      await clicar(screen.getByRole("button", { name: "Nova aeronave" }));
      await screen.findByText("Não foi possível carregar os projetos");
      await act(async () => {
         fireEvent.input(janela().getByLabelText("Matrícula"), {
            target: { value: "2861" },
         });
      });
      await salvar();
      screen.getByText("Não foi possível carregar os projetos");
      expect(m.criar).not.toHaveBeenCalled();
   });

   it("gravar leva o foco à linha que mudou de grupo, ou ao começo se ela saiu", async () => {
      await abrir();
      await editar("2850");
      m.frota.mockResolvedValue([
         anv("2850", { active: false }),
         anv("2857", { sit: "DO" }),
      ]);
      await clicar(janela().getByRole("switch", { name: "Aeronave ativa" }));
      await salvar();
      await waitFor(() => expect(linhas().at(-1)).toContain("2850"));
      await waitFor(() =>
         expect(
            document.activeElement.closest<HTMLElement>("[data-chave]")?.dataset
               .chave
         ).toBe("2850")
      );

      await clicar(situacao(/restrição/));
      await editar("2857");
      m.frota.mockResolvedValue([anv("2857", { sit: "IS" })]);
      await clicar(janela().getByRole("radio", { name: "Inspeção" }));
      const focar = vi.spyOn(HTMLElement.prototype, "focus");
      await salvar();
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("button", { name: "Nova aeronave" })
         )
      );
      // A página não salta para o topo.
      expect(focar).toHaveBeenLastCalledWith({ preventScroll: true });
      focar.mockRestore();
   });

   it("situação fora da lista pede uma escolha, com o foco nela", async () => {
      m.frota.mockResolvedValue([anv("2850", { sit: "XX" })]);
      await abrir();
      await editar("2850");
      const primeira = janela().getByRole("radio", { name: "Disponível" });
      await waitFor(() => expect(document.activeElement).toBe(primeira));
      await clicar(janela().getByRole("switch", { name: "Aeronave ativa" }));
      await salvar();
      screen.getByText("Selecione a situação");
      expect(m.editar).not.toHaveBeenCalled();
   });

   it("só espaços na observação vazia não é mudança", async () => {
      await abrir();
      await editar("2850");
      await act(async () => {
         fireEvent.input(janela().getByLabelText("Observação"), {
            target: { value: "   " },
         });
      });
      expect(
         janela().getByRole<HTMLButtonElement>("button", { name: "Salvar" })
            .disabled
      ).toBe(true);
   });
});
