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
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   getCartoes: vi.fn(),
   getCartoesOrfaos: vi.fn(),
   podeLimpar: false,
}));
// `replace` não comita na hora, como no App Router.
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/instrucao/cartoes"
   )
);
vi.mock("services/routes/instrucao/cartoes", async (original) => ({
   ...(await original<object>()),
   ...api,
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => api.podeLimpar }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({ principais: [], label: (v: string) => v }),
}));

import CartoesPage from "@/app/(home)/instrucao/cartoes/page";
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
const piloto = (
   id: number,
   p_g: string,
   nome: string,
   cartao: object | null,
   saram: string | null = null
) => ({
   trip_id: id,
   user_id: id + 100,
   p_g,
   nome_guerra: nome,
   nome_completo: `${nome} de tal`,
   saram,
   cartao: cartao && { id, user_id: id + 100, ...cartao },
});
// Na ordem da API: antiguidade, que não é a alfabética.
const LISTA = [
   piloto(1, "mj", "zeca", { ptai_validade: dia(60) }, "1234567"),
   piloto(2, "cp", "joão", {
      ptai_validade: dia(-5),
      hab_ingles: "B2",
      val_ingles: dia(61),
   }),
   piloto(3, "cp", "bia", { ptai_validade: dia(61), hab_espanhol: "A1" }),
   piloto(4, "1t", "caio", null),
];

beforeEach(() => {
   reiniciar();
   vi.clearAllMocks();
   api.getCartoes.mockResolvedValue(LISTA);
   api.podeLimpar = false;
});
afterEach(cleanup);

const montar = () =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <CartoesPage />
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
const buscar = (value: string) =>
   act(async () => {
      fireEvent.change(screen.getByLabelText("Buscar militar"), {
         target: { value },
      });
   });

describe("cartões de instrução", () => {
   it("conta com o aviso único de 60 dias, e o contador é o filtro", async () => {
      await abrir();
      screen.getByText("4 pilotos");
      for (const nome of [
         "PTAI: Vencido, 1",
         "PTAI: A vencer, 1",
         "PTAI: Regular, 1",
         "PTAI: Sem data, 1",
         "Inglês: Regular, 1",
      ])
         screen.getByRole("button", { name: nome });
      expect(screen.queryByLabelText("Função")).toBeNull();
      await clicar("PTAI: A vencer, 1");
      expect(nomes()).toEqual(["zeca"]);
      expect(escritas).toEqual(["/instrucao/cartoes?doc=ptai&status=due"]);
      screen.getByRole("button", { name: "PTAI: Vencido, 1" });
      await clicar("Remover filtro PTAI a vencer");
      expect(nomes()).toHaveLength(4);
   });

   it("posto e cartão da URL valem sem nova consulta; Limpar é uma escrita", async () => {
      reiniciar("pg=cp&cartao=com&doc=ptai&status=expired&search=jo");
      await abrir();
      expect(nomes()).toEqual(["joão"]);
      screen.getByText("1 de 4 pilotos");
      screen.getByText("Exibindo 1 de 4 pilotos");
      await clicar("Limpar filtros");
      expect(escritas).toEqual(["/instrucao/cartoes"]);
      await comitarEAguardar();
      expect(nomes()).toHaveLength(4);
      expect(api.getCartoes).toHaveBeenCalledTimes(1);
   });

   it("valor desconhecido na URL não esvazia a lista", async () => {
      reiniciar("pg=zz&doc=ptai&status=critical&cartao=xyz&func=mc");
      await abrir();
      expect(nomes()).toHaveLength(4);
      expect(screen.queryByText("Limpar filtros")).toBeNull();
   });

   it("posto da URL em maiúsculas vale; o que não está na lista aparece pelo nome", async () => {
      reiniciar("pg=CP");
      await abrir();
      expect(nomes()).toEqual(["joão", "bia"]);
      cleanup();
      reiniciar("pg=tc");
      await act(async () => void montar());
      await screen.findByText("Nenhum militar encontrado");
      expect(
         screen.getByRole("combobox", { name: /Posto/ }).textContent
      ).toMatch(/Ten/);
   });

   it("Sem cartão lista só quem não tem", async () => {
      reiniciar("cartao=sem");
      await abrir();
      expect(nomes()).toEqual(["caio"]);
   });

   it("datas iguais mantêm a antiguidade nos dois sentidos", async () => {
      api.getCartoes.mockResolvedValue(
         ["ana", "bob", "cid"].map((nome, i) =>
            piloto(i + 1, "cp", nome, { ptai_validade: dia(10) })
         )
      );
      await abrir();
      await clicar("PTAI");
      expect(nomes()).toEqual(["ana", "bob", "cid"]);
      await clicar("PTAI");
      expect(nomes()).toEqual(["ana", "bob", "cid"]);
   });

   it("só quem pode excluir consulta e vê os inativos", async () => {
      api.getCartoesOrfaos.mockResolvedValue({
         total_registros: 1,
         itens: [
            { user_id: 9, p_g: "cp", nome_guerra: "ex", nome_completo: null },
         ],
      });
      await abrir();
      expect(api.getCartoesOrfaos).not.toHaveBeenCalled();
      cleanup();
      api.podeLimpar = true;
      await abrir();
      screen.getByRole("button", { name: "Revisar e limpar" });
   });

   it.each([
      ["ze", ["zeca"]],
      ["JOAO", ["joão"]],
      ["cp bia", ["bia"]],
      ["123.456-7", ["zeca"]],
      ["34567", ["zeca"]],
      ["   ", ["zeca", "joão", "bia", "caio"]],
   ])("busca %j", async (termo, esperado) => {
      await abrir();
      await buscar(termo);
      expect(nomes()).toEqual(esperado);
   });

   it.each(["jo2", "-"])("busca %j não acha ninguém", async (termo) => {
      await abrir();
      await buscar(termo);
      screen.getByText("Nenhum militar encontrado");
   });

   it("Militar ordena pela antiguidade da API; documento, com vazio no fim", async () => {
      await abrir();
      await clicar("Militar");
      expect(nomes()).toEqual(["zeca", "joão", "bia", "caio"]);
      await clicar("Militar");
      expect(nomes()).toEqual(["caio", "bia", "joão", "zeca"]);
      await clicar("PTAI");
      expect(nomes()).toEqual(["joão", "zeca", "bia", "caio"]);
      await clicar("PTAI");
      expect(nomes()).toEqual(["bia", "zeca", "joão", "caio"]);
   });

   it("o nível aparece com a data e também sem ela", async () => {
      await abrir();
      const linha = (nome: string) =>
         within(screen.getByRole("table"))
            .getByRole("button", { name: `Detalhes de ${nome}` })
            .closest("tr")!.textContent;
      expect(linha("joão")).toMatch(/Nível B2\d\d\/\d\d\/\d{4}/);
      expect(linha("bia")).toContain("Nível A1—");
   });
});
