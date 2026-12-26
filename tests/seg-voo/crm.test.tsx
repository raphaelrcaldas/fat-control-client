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
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   getCrm: vi.fn(),
   getCrmOrfaos: vi.fn(),
   upsertCrm: vi.fn(),
   perms: new Set<string>(),
}));
// `replace` não comita na hora, como no App Router.
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/seg-voo/crm"
   )
);
vi.mock("services/routes/seg-voo/crm", async (original) => ({
   ...(await original<object>()),
   getCrm: api.getCrm,
   getCrmOrfaos: api.getCrmOrfaos,
   upsertCrm: api.upsertCrm,
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (r: string, p: string) => api.perms.has(`${r}:${p}`),
   }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      principais: [{ cod: "pil", nome: "Piloto" }],
      label: () => "Piloto",
      labelShort: () => "Piloto",
      colors: () => ({ badge: "" }),
   }),
}));

import CrmPage from "@/app/(home)/seg-voo/crm/page";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

window.matchMedia = vi.fn(() => ({
   matches: true,
   addEventListener: vi.fn(),
   removeEventListener: vi.fn(),
})) as never;

const dia = (n: number) => {
   const d = new Date();
   d.setDate(d.getDate() + n);
   return d.toLocaleDateString("sv");
};
const militar = (id: number, nome: string, validade: number | null) => ({
   trip_id: id,
   user_id: id + 100,
   p_g: "cp",
   nome_guerra: nome,
   nome_completo: `${nome} de tal`,
   saram: null,
   telefone: null,
   trig: "abc",
   func: "pil",
   crm: validade !== null && {
      data_realizacao: dia(validade - 730),
      data_validade: dia(validade),
   },
});
const LISTA = [
   militar(1, "rômulo", 400),
   militar(2, "bia", -5),
   militar(3, "caio", null),
];

beforeEach(() => {
   reiniciar();
   vi.clearAllMocks();
   api.perms = new Set(["seg_voo.crm:create", "seg_voo.crm:update"]);
   api.getCrm.mockResolvedValue(LISTA);
   api.upsertCrm.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

const montar = () =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <CrmPage />
      </QueryClientProvider>
   );
async function abrir() {
   montar();
   await screen.findAllByRole("button", { name: /^Detalhes de/ });
}
const nomes = () =>
   within(screen.getByRole("table"))
      .getAllByRole("button", { name: /^Detalhes de/ })
      .map((b) => b.getAttribute("aria-label")!.slice(12));
const clicar = (nome: string) =>
   act(
      async () =>
         void fireEvent.click(screen.getByRole("button", { name: nome }))
   );

describe("lista e filtros", () => {
   it("o contador lista os seus, e só a situação vai para a URL", async () => {
      await abrir();
      screen.getByText("2 com data");
      expect(screen.queryByRole("checkbox")).toBeNull();
      await clicar("CRM: Sem data, 1");
      expect(nomes()).toEqual(["caio"]);
      expect(escritas).toEqual(["/seg-voo/crm?status=empty"]);
      screen.getByText("1 de 3 tripulantes");
      await clicar("Remover filtro Sem data");
      expect(nomes()).toHaveLength(3);
   });

   it("ordena por validade com o vazio no fim; a busca ignora acento", async () => {
      await abrir();
      await clicar("Validade");
      expect(nomes()).toEqual(["bia", "rômulo", "caio"]);
      await clicar("Validade");
      expect(nomes()).toEqual(["rômulo", "bia", "caio"]);
      await act(async () => {
         fireEvent.change(screen.getByLabelText("Buscar militar"), {
            target: { value: "ROMULO" },
         });
      });
      expect(nomes()).toEqual(["rômulo"]);
   });

   it("abre com os filtros da URL, e o Limpar é uma escrita só", async () => {
      reiniciar("pg=cp&func=pil&status=expired&search=bi");
      await abrir();
      expect(nomes()).toEqual(["bia"]);
      expect(api.getCrm.mock.lastCall?.[0]).toEqual({
         p_g: "cp",
         funcao: "pil",
      });
      await clicar("Limpar filtros");
      expect(escritas).toEqual(["/seg-voo/crm"]);
      await comitarEAguardar();
      expect(nomes()).toHaveLength(3);
      expect(api.getCrm).toHaveBeenCalledTimes(2);
   });

   it("a lista espera a consulta de inativos, e segue se ela falhar", async () => {
      api.perms.add("seg_voo.crm:delete");
      let falhar!: (e: Error) => void;
      api.getCrmOrfaos.mockReturnValue(
         new Promise((_, r) => (falhar = r as never))
      );
      montar();
      await waitFor(() => expect(api.getCrm).toHaveBeenCalled());
      await act(async () => {});
      screen.getByText("Carregando o CRM…");
      expect(screen.queryByRole("button", { name: /^Detalhes de/ })).toBeNull();
      api.getCrmOrfaos.mockRejectedValue(new Error("fora"));
      await act(async () => falhar(new Error("fora")));
      await screen.findAllByRole(
         "button",
         { name: /^Detalhes de/ },
         { timeout: 8000 }
      );
   }, 10_000);
});

async function janela(nome: string) {
   await abrir();
   fireEvent.click(
      within(screen.getByRole("table")).getByRole("button", {
         name: `Detalhes de ${nome}`,
      })
   );
   return within(await screen.findByRole("dialog"));
}
type Janela = Awaited<ReturnType<typeof janela>>;
const campo = (j: Janela, nome: string) =>
   j.getByLabelText(nome) as HTMLInputElement;
const mudar = (el: HTMLInputElement, value: string) =>
   act(async () => void fireEvent.change(el, { target: { value } }));
const enviar = (j: Janela) =>
   act(async () => void fireEvent.submit(campo(j, "Realização").form!));

describe("janela", () => {
   it("a realização preenche a validade; clique duplo cadastra uma vez", async () => {
      const j = await janela("caio");
      await mudar(campo(j, "Realização"), "2026-03-10");
      expect(campo(j, "Validade").value).toBe("2028-03-10");
      await act(async () => {
         const form = campo(j, "Realização").form!;
         fireEvent.submit(form);
         fireEvent.submit(form);
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.upsertCrm.mock.calls).toEqual([
         [3, { data_realizacao: "2026-03-10", data_validade: "2028-03-10" }],
      ]);
   });

   it("datas trocadas: o erro some ao corrigir a validade", async () => {
      const j = await janela("rômulo");
      await mudar(campo(j, "Validade"), "2000-01-01");
      await enviar(j);
      await j.findByText(/não pode ser maior/);
      expect(api.upsertCrm).not.toHaveBeenCalled();
      await mudar(campo(j, "Validade"), dia(900));
      await waitFor(() =>
         expect(j.queryByText(/não pode ser maior/)).toBeNull()
      );
   });

   it("apagar a realização mantém a validade; sem nenhuma data, não grava", async () => {
      const j = await janela("rômulo");
      await mudar(campo(j, "Realização"), "");
      expect(campo(j, "Validade").value).toBe(dia(400));
      await mudar(campo(j, "Validade"), "");
      await enviar(j);
      await j.findByText("Informe ao menos uma data.");
      expect(api.upsertCrm).not.toHaveBeenCalled();
   });

   it("falha ao salvar mantém a janela e o digitado", async () => {
      api.upsertCrm.mockResolvedValue({ ok: false, message: "x" });
      const j = await janela("rômulo");
      await mudar(campo(j, "Validade"), dia(500));
      await enviar(j);
      await waitFor(() =>
         expect(
            (j.getByRole("button", { name: "Salvar" }) as HTMLButtonElement)
               .disabled
         ).toBe(false)
      );
      expect(campo(j, "Validade").value).toBe(dia(500));
   });

   it("cada permissão libera só a sua ação", async () => {
      const acoes = async (perm: string, nome: string) => {
         cleanup();
         api.perms = new Set([`seg_voo.crm:${perm}`]);
         const j = await janela(nome);
         return ["Salvar", "Excluir"].filter((name) =>
            j.queryByRole("button", { name })
         );
      };
      api.getCrmOrfaos.mockResolvedValue([]);
      expect(await acoes("update", "rômulo")).toEqual(["Salvar"]);
      expect(await acoes("update", "caio")).toEqual([]);
      expect(await acoes("create", "caio")).toEqual(["Salvar"]);
      expect(await acoes("create", "rômulo")).toEqual([]);
      expect(await acoes("delete", "rômulo")).toEqual(["Excluir"]);
      expect(await acoes("delete", "caio")).toEqual([]);
   });

   it("sem permissão: só leitura, e quem não tem CRM recebe o aviso", async () => {
      api.perms = new Set();
      const j = await janela("rômulo");
      expect(campo(j, "Validade").readOnly).toBe(true);
      expect(j.queryByRole("button", { name: "Salvar" })).toBeNull();
      await enviar(j);
      expect(api.upsertCrm).not.toHaveBeenCalled();
      cleanup();
      (await janela("caio")).getByText(/Nenhum CRM cadastrado/);
   });
});
