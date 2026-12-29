// @vitest-environment jsdom

// Ano do exercício na URL: vale para a consulta, o select e o link do teto.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const m = vi.hoisted(() => ({ resumo: vi.fn() }));
vi.mock("services/routes/cegep/comiss", async (original) => ({
   ...(await original<object>()),
   getComissSummary: m.resumo,
}));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/comiss"
   )
);
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
}));

import { GestaoFiscalPage } from "@/app/(home)/cegep/comiss/gestaoFiscal";
import { getDefaultFiscalYear } from "@/app/(home)/cegep/comiss/fiscalYears";

const padrao = getDefaultFiscalYear();
const outro = padrao + 1;
const stats = { orcamento: 0, soma: 0, previsao: 0 };
const semTeto = new Set<number>();
const registro = {
   id: 1,
   user: { p_g: "3s", nome_guerra: "fulano" },
   data_ab: `${padrao}-03-01`,
   data_fc: null,
   valor_aj_ab: 100,
   valor_aj_fc: 0,
   status: "aberto",
   completude: 10,
   modulo: true,
};

beforeEach(() => {
   semTeto.clear();
   m.resumo.mockReset().mockImplementation(async (ano: number) => ({
      orcamento_id: semTeto.has(ano) ? null : ano,
      total: stats,
      abertura: stats,
      fechamento: stats,
      // Só o ano sem teto não tem registros.
      comissionamentos: semTeto.has(ano) ? [] : [registro],
   }));
});
afterEach(cleanup);

async function montar(query: string) {
   reiniciar(query);
   await act(async () => {
      render(
         <QueryClientProvider client={new QueryClient()}>
            <GestaoFiscalPage />
         </QueryClientProvider>
      );
   });
}

const select = () => screen.getByLabelText<HTMLSelectElement>("Exercício");
const link = (name: string) => screen.getByRole("link", { name });
const vazio = () => screen.queryAllByText(/Nenhum dado orçamentário/);
const anosConsultados = () => m.resumo.mock.calls.map(([ano]) => ano);
const aviso = (ano: number) =>
   screen.queryByText(`Nenhum teto cadastrado para ${ano}.`);

describe("exercício da Gestão Fiscal", () => {
   it("o ano da URL vai para a consulta, o select e o link do teto", async () => {
      await montar(`ano=${outro}`);
      expect(anosConsultados()).toEqual([outro]);
      expect(select().value).toBe(String(outro));
      expect(link("Editar teto").getAttribute("href")).toBe(
         `/cegep/comiss/orcamento?ano=${outro}`
      );
   });

   it("voltar ao ano padrão tira `ano` da URL e mantém a aba", async () => {
      await montar(`tab=gestao_fiscal&ano=${outro}`);
      await act(async () => {
         fireEvent.change(select(), { target: { value: String(padrao) } });
      });
      expect(escritas).toEqual(["/cegep/comiss?tab=gestao_fiscal"]);
      await comitarEAguardar();
      expect(select().value).toBe(String(padrao));
   });

   it.each([
      ["com teto para sem teto", false],
      ["sem teto e sem registros para com teto", true],
   ])(
      "%s: resposta presa não mostra nada do ano anterior",
      async (_, voltaAComTeto) => {
         const [de, para] = voltaAComTeto ? [outro, padrao] : [padrao, outro];
         semTeto.add(outro);
         await montar(`ano=${de}`);
         let soltar!: () => void;
         const presa = new Promise<void>((r) => (soltar = r));
         const responder = m.resumo.getMockImplementation()!;
         m.resumo.mockImplementation(async (ano: number) => {
            await presa;
            return responder(ano);
         });
         await act(async () => {
            fireEvent.change(select(), { target: { value: String(para) } });
         });
         // Antes do commit a consulta ainda é a do ano anterior: sem
         // registros, esqueleto; com registros, a lista esmaecida.
         expect(anosConsultados()).toEqual([de]);
         expect(vazio()).toHaveLength(0);
         if (voltaAComTeto) {
            expect(
               screen.queryByText("Carregando gestão fiscal…")
            ).not.toBeNull();
         } else {
            expect(
               screen
                  .getByRole("heading", { name: /do exercício/ })
                  .closest(".opacity-50")
            ).not.toBeNull();
         }
         await comitarEAguardar();

         expect(anosConsultados()).toEqual([de, para]);
         expect(aviso(de)).toBeNull();
         expect(aviso(para)).toBeNull();
         expect(vazio()).toHaveLength(0);
         expect(
            screen.getByRole("link", { name: /teto/ }).closest(".invisible")
         ).not.toBeNull();
         // Ano sem registros não deixa o zero em tela: esqueleto.
         expect(screen.queryByText("Carregando gestão fiscal…") !== null).toBe(
            voltaAComTeto
         );

         await act(async () => soltar());
         const nome = voltaAComTeto ? "Editar teto" : "Cadastrar teto";
         await screen.findByRole("link", { name: nome });
         await vi.waitFor(() =>
            expect(link(nome).closest(".invisible")).toBeNull()
         );
         expect(aviso(para) !== null).toBe(!voltaAComTeto);
         expect(vazio().length > 0).toBe(!voltaAComTeto);
      }
   );

   it.each(["1900", "abc"])("ano %s cai no padrão", async (ano) => {
      await montar(`ano=${ano}`);
      expect(anosConsultados()).toEqual([padrao]);
      expect(select().value).toBe(String(padrao));
   });

   it("troca de ano: select na hora, consulta e link só no commit", async () => {
      semTeto.add(outro);
      await montar("");
      await act(async () => {
         fireEvent.change(select(), { target: { value: String(outro) } });
      });
      expect(escritas).toEqual([`/cegep/comiss?ano=${outro}`]);
      expect(select().value).toBe(String(outro));
      expect(anosConsultados()).toEqual([padrao]);
      // Com o dado do ano anterior em tela, nem aviso nem botão.
      expect(aviso(outro)).toBeNull();
      expect(aviso(padrao)).toBeNull();
      expect(
         screen.getByRole("link", { name: "Editar teto" }).closest(".invisible")
      ).not.toBeNull();

      await comitarEAguardar();
      await screen.findByText(`Nenhum teto cadastrado para ${outro}.`);
      expect(anosConsultados()).toEqual([padrao, outro]);
      expect(select().value).toBe(String(outro));
      expect(link("Cadastrar teto").getAttribute("href")).toBe(
         `/cegep/comiss/orcamento?ano=${outro}`
      );
      expect(link("Cadastrar teto").closest(".invisible")).toBeNull();
   });
});
