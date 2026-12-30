// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   getDadosBancarios: vi.fn(),
   getDadosBancariosOrfaos: vi.fn(),
   perms: [] as string[],
}));
// `replace` não comita na hora, como no App Router.
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/dados-bancarios"
   )
);
vi.mock("services/routes/cegep/dadosBancarios", async (original) => ({
   ...(await original<object>()),
   getDadosBancarios: api.getDadosBancarios,
   getDadosBancariosOrfaos: api.getDadosBancariosOrfaos,
   updateDadosBancarios: async () => ({ ok: true }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (_: string, perm: string) => api.perms.includes(perm),
   }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({ principais: [], label: (v: string) => v }),
}));

import {
   remuneracaoQueryOptions,
   useUpdateDadosBancarios,
} from "@/hooks/queries/useDadosBancarios";
import Pagina from "@/app/(home)/cegep/dados-bancarios/page";
import { escritas, reiniciar } from "../helpers/navegacaoPendente";

window.matchMedia = vi.fn(() => ({
   matches: true,
   addEventListener: vi.fn(),
   removeEventListener: vi.fn(),
})) as never;

const conta = (id: number, p_g: string, ant: number, nome: string, d = {}) => ({
   id,
   user_id: id + 100,
   banco: "Banco do Brasil",
   codigo_banco: "001",
   agencia: `${id}${id}`,
   conta: `${id}-0`,
   remuneracao: 1234.5,
   mes_ano: "2026-04-01",
   aux_transp: null,
   created_at: "2026-01-10T12:00:00Z",
   updated_at: null,
   user: {
      id: id + 100,
      p_g,
      posto: { short: p_g },
      antiguidade: ant * 1000 + id,
      nome_guerra: nome,
      nome_completo: `${nome} de tal`,
   },
   ...d,
});
const LISTA = [
   conta(1, "3s", 9, "ana", {
      codigo_banco: "341",
      banco: "Itaú",
      mes_ano: null,
      remuneracao: null,
   }),
   conta(2, "mj", 3, "zeca", { mes_ano: "2026-05-01" }),
   conta(3, "cp", 4, "bia", {
      codigo_banco: "748",
      banco: "Sicredi",
      updated_at: "2026-02-10T12:00:00Z",
   }),
];

beforeEach(() => {
   reiniciar();
   vi.clearAllMocks();
   api.getDadosBancarios.mockResolvedValue(LISTA);
   api.getDadosBancariosOrfaos.mockResolvedValue([]);
   api.perms = [];
});
afterEach(cleanup);

async function abrir() {
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <Pagina />
      </QueryClientProvider>
   );
   await screen.findAllByRole("button", { name: /^Detalhes de/ });
}
const nomes = () =>
   within(screen.getByRole("table"))
      .getAllByRole("button", { name: /^Detalhes de/ })
      .map((b) => b.getAttribute("aria-label")!.slice(12));
const clicar = (el: HTMLElement) => act(async () => void fireEvent.click(el));

describe("dados bancários: lista", () => {
   it("abre por antiguidade, com o total e sem resumo de validade", async () => {
      await abrir();
      expect(nomes()).toEqual(["zeca", "bia", "ana"]);
      screen.getByText("3 militares");
      expect(screen.queryByText("Vencido")).toBeNull();
      expect(screen.queryByLabelText("Função")).toBeNull();
      expect(api.getDadosBancariosOrfaos).not.toHaveBeenCalled();
   });

   it("ordena por mês e por gravação, com os vazios no fim nos dois sentidos", async () => {
      await abrir();
      const mes = screen.getByRole("button", { name: "Mês/Ano" });
      await clicar(mes);
      expect(nomes()).toEqual(["bia", "zeca", "ana"]);
      await clicar(mes);
      expect(nomes()).toEqual(["zeca", "bia", "ana"]);
      const gravado = screen.getByRole("button", { name: "Atualizado" });
      await clicar(gravado);
      await clicar(gravado);
      expect(nomes()[0]).toBe("bia");
   });

   it("banco e posto da URL valem quando os dados chegam, sem ir à API", async () => {
      reiniciar("banco=748&pg=cp");
      await abrir();
      expect(nomes()).toEqual(["bia"]);
      screen.getByText("1 de 3 militares");
      expect(api.getDadosBancarios).toHaveBeenCalledTimes(1);
      await clicar(
         screen.getByRole("button", { name: "Remover filtro 748 - Sicredi" })
      );
      expect(escritas).toEqual(["/cegep/dados-bancarios?pg=cp"]);
   });

   it("banco da URL sobrevive a outro filtro mudado durante a carga", async () => {
      reiniciar("banco=748");
      api.getDadosBancarios.mockReturnValue(new Promise(() => {}));
      render(
         <QueryClientProvider client={queryClientDoApp()}>
            <Pagina />
         </QueryClientProvider>
      );
      await clicar(screen.getByRole("combobox", { name: /^Posto/ }));
      await clicar((await screen.findAllByRole("option"))[0]);
      expect(escritas).toHaveLength(1);
      expect(escritas[0]).toMatch(/banco=748&pg=/);
      await clicar(screen.getByRole("button", { name: "Limpar filtros" }));
      expect(escritas.at(-1)).toBe("/cegep/dados-bancarios");
   });

   it("gravar renova a remuneração que as propostas guardam", async () => {
      const cliente = queryClientDoApp();
      const { queryKey } = remuneracaoQueryOptions(101);
      cliente.setQueryData(queryKey, { user_id: 101 } as never);
      const { result } = renderHook(() => useUpdateDadosBancarios(), {
         wrapper: ({ children }) => (
            <QueryClientProvider client={cliente}>
               {children}
            </QueryClientProvider>
         ),
      });
      await act(async () => {
         await result.current.mutateAsync({ id: 1, data: {} });
      });
      expect(cliente.getQueryState(queryKey)!.isInvalidated).toBe(true);
   });

   it("oferece só os bancos com conta, inclusive fora do catálogo", async () => {
      await abrir();
      await clicar(screen.getByRole("combobox", { name: /^Banco/ }));
      expect(
         (await screen.findAllByRole("option")).map((o) => o.textContent)
      ).toEqual([
         "001 - Banco do Brasil",
         "341 - Itaú Unibanco",
         "748 - Sicredi",
      ]);
   });

   it("Cadastrar só com permissão", async () => {
      await abrir();
      expect(screen.queryByRole("button", { name: "Cadastrar" })).toBeNull();
      cleanup();
      api.perms = ["create"];
      await abrir();
      await clicar(screen.getByRole("button", { name: "Cadastrar" }));
      within(screen.getByRole("dialog")).getByText("Escolha o militar");
   });
});
