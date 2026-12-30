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
   getCartoesSaude: vi.fn(),
   getOrfaosAeromedica: vi.fn(),
   createCartaoSaude: vi.fn(),
   updateCartaoSaude: vi.fn(),
   deleteCartaoSaude: vi.fn(),
   getAtasByUser: vi.fn(),
   extrairAta: vi.fn(),
   uploadAta: vi.fn(),
   deleteAta: vi.fn(),
   perms: new Set<string>(),
}));
// `replace` não comita na hora, como no App Router.
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/aeromedica/cartoes-saude"
   )
);
vi.mock("services/routes/aeromedica/cartoesSaude", async (original) => ({
   ...(await original<object>()),
   getCartoesSaude: api.getCartoesSaude,
   getOrfaosAeromedica: api.getOrfaosAeromedica,
   createCartaoSaude: api.createCartaoSaude,
   updateCartaoSaude: api.updateCartaoSaude,
   deleteCartaoSaude: api.deleteCartaoSaude,
}));
vi.mock("services/routes/aeromedica/atas", async (original) => ({
   ...(await original<object>()),
   getAtasByUser: api.getAtasByUser,
   extrairAta: api.extrairAta,
   uploadAta: api.uploadAta,
   deleteAta: api.deleteAta,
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
   }),
}));

import CartoesSaudePage from "@/app/(home)/aeromedica/cartoes-saude/page";
import {
   comitarEAguardar,
   escritas,
   irPara,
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

const militar = (
   id: number,
   nome: string,
   cartao: object | null,
   ata = {}
) => ({
   user: {
      id,
      p_g: "cp",
      posto: { short: "cp" },
      antiguidade: id,
      nome_guerra: nome,
      nome_completo: `${nome} de tal`,
   },
   cartao: cartao && {
      id: id * 10,
      user_id: id,
      prontuario: `P${id}`,
      cemal: null,
      tovn: null,
      imae: null,
      ...cartao,
   },
   tripulante: true,
   cemal_tem_ata: null,
   total_atas: 0,
   ...ata,
});

const LISTA = [
   militar(
      1,
      "rômulo",
      { cemal: dia(-5), tovn: dia(400) },
      { cemal_tem_ata: true }
   ),
   militar(
      2,
      "bia",
      { cemal: dia(400), tovn: dia(-5) },
      { cemal_tem_ata: false }
   ),
   militar(3, "caio", null),
];

beforeEach(() => {
   reiniciar();
   vi.clearAllMocks();
   api.perms = new Set(
      ["create", "update"].map((p) => `aeromedica.cartoes:${p}`)
   );
   api.getCartoesSaude.mockResolvedValue(LISTA);
   api.getOrfaosAeromedica.mockResolvedValue({ total_militares: 0, itens: [] });
   api.getAtasByUser.mockResolvedValue([]);
   api.updateCartaoSaude.mockResolvedValue({ ok: true });
   api.createCartaoSaude.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

async function abrir() {
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <CartoesSaudePage />
      </QueryClientProvider>
   );
   await screen.findByRole("table");
   await screen.findAllByRole("button", { name: /^Detalhes de/ });
}
const nomes = () =>
   within(screen.getByRole("table"))
      .getAllByRole("button", { name: /^Detalhes de/ })
      .map((b) => b.getAttribute("aria-label")!.slice(12));
const botao = (nome: string | RegExp) =>
   screen.getByRole("button", { name: nome });
const clicar = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const query = () =>
   Object.fromEntries(
      new URLSearchParams(String(escritas.at(-1)).split("?")[1] ?? "")
   );
async function escolher(campo: RegExp, opcao: string) {
   await clicar(screen.getByRole("combobox", { name: campo }));
   const item = await screen.findByRole("option", { name: opcao });
   // Só a opção sob o mouse aceita o clique.
   fireEvent.pointerDown(item);
   fireEvent.mouseMove(item);
   await clicar(item);
}

describe("lista e filtros", () => {
   it("cada contador lista exatamente os militares do seu documento", async () => {
      await abrir();
      await clicar(botao("CEMAL: Vencido, 1"));
      expect(nomes()).toEqual(["rômulo"]);
      screen.getByText("1 de 3 tripulantes");
      await clicar(botao("TOVN: Vencido, 1"));
      expect(nomes()).toEqual(["bia"]);
      expect(query()).toEqual({ doc: "tovn", status: "expired" });
      await clicar(botao("IMAE: Sem data, 3"));
      expect(nomes()).toHaveLength(3);
   });

   it("a busca ignora acento e não muda os contadores nem a consulta", async () => {
      await abrir();
      await act(async () => {
         fireEvent.change(screen.getByLabelText("Buscar militar"), {
            target: { value: "ROMULO" },
         });
      });
      expect(nomes()).toEqual(["rômulo"]);
      botao("CEMAL: Regular, 1");
      expect(api.getCartoesSaude).toHaveBeenCalledTimes(1);
   });

   it("ata: com e sem são só os que têm CEMAL", async () => {
      reiniciar("ata=com");
      await abrir();
      expect(nomes()).toEqual(["rômulo"]);
      await act(async () => irPara("ata=sem"));
      expect(nomes()).toEqual(["bia"]);
   });

   it("ordena por validade com os vazios no fim e volta à ordem da API", async () => {
      await abrir();
      await clicar(botao("TOVN"));
      expect(nomes()).toEqual(["bia", "rômulo", "caio"]);
      await clicar(botao("TOVN"));
      expect(nomes()).toEqual(["rômulo", "bia", "caio"]);
      await clicar(botao("Militar"));
      await clicar(botao("Militar"));
      expect(nomes()).toEqual(["caio", "bia", "rômulo"]);
      await clicar(botao("Militar"));
      expect(nomes()).toEqual(["rômulo", "bia", "caio"]);
   });

   it("não tripulantes tira a função na mesma escrita; escolhas antes do commit se acumulam", async () => {
      reiniciar("func=pil");
      await abrir();
      await clicar(botao("CEMAL: Vencido, 1"));
      await escolher(/^Vínculo/, "Não tripulantes");
      expect(escritas).toHaveLength(2);
      expect(query()).toEqual({
         doc: "cemal",
         status: "expired",
         trip: "naoTrip",
      });
      await comitarEAguardar();
      await waitFor(() =>
         expect(api.getCartoesSaude.mock.lastCall?.[0]).toEqual({
            p_g: undefined,
            funcao: undefined,
            tripulante: false,
         })
      );
   });

   it("escolher Tripulantes volta ao padrão, fora da URL", async () => {
      reiniciar("trip=todos");
      await abrir();
      expect(api.getCartoesSaude.mock.lastCall?.[0].tripulante).toBeUndefined();
      await escolher(/^Vínculo/, "Tripulantes");
      expect(query()).toEqual({});
   });

   it("Limpar zera tudo na hora, numa escrita, sem consulta intermediária", async () => {
      reiniciar("search=bia&pg=1t&ata=sem&doc=tovn&status=expired");
      await abrir();
      api.getCartoesSaude.mockClear();
      await clicar(botao(/^Limpar/));
      expect(
         (screen.getByLabelText("Buscar militar") as HTMLInputElement).value
      ).toBe("");
      expect(botao("TOVN: Vencido, 1").getAttribute("aria-pressed")).toBe(
         "false"
      );
      expect(escritas).toEqual(["/aeromedica/cartoes-saude"]);
      expect(api.getCartoesSaude).not.toHaveBeenCalled();
      await comitarEAguardar();
      expect(api.getCartoesSaude).toHaveBeenCalledTimes(1);
   });

   it("vazio da consulta anterior não aparece como resposta da nova", async () => {
      reiniciar("pg=1t");
      api.getCartoesSaude.mockResolvedValue([]);
      render(
         <QueryClientProvider client={queryClientDoApp()}>
            <CartoesSaudePage />
         </QueryClientProvider>
      );
      await screen.findByText("Nenhum resultado com os filtros aplicados.");
      screen.getByText("0 tripulantes");
      let responder!: (lista: unknown) => void;
      api.getCartoesSaude.mockReturnValue(new Promise((r) => (responder = r)));
      await clicar(screen.getAllByRole("button", { name: /^Limpar/ })[0]);
      // Até a URL mudar, a lista ainda é a filtrada.
      screen.getByText("Nenhum resultado com os filtros aplicados.");
      await comitarEAguardar();
      await screen.findByText("Carregando os cartões de saúde…");
      expect(screen.queryByText("Nenhum militar encontrado")).toBeNull();
      expect(screen.queryByText("0 tripulantes")).toBeNull();
      expect(screen.queryByRole("button", { name: /Vencido, 0/ })).toBeNull();
      await act(async () => responder(LISTA));
      await screen.findByText("3 tripulantes");
   });

   it("falha ao carregar mostra o erro, e não lista vazia", async () => {
      api.getCartoesSaude.mockRejectedValue(new Error("fora do ar"));
      render(
         <QueryClientProvider client={queryClientDoApp()}>
            <CartoesSaudePage />
         </QueryClientProvider>
      );
      await screen.findByText(
         "Não foi possível carregar os cartões de saúde",
         {},
         { timeout: 8000 }
      );
      expect(screen.queryByText("Nenhum militar encontrado")).toBeNull();
   }, 10_000);

   it("valor desconhecido na URL é ignorado", async () => {
      reiniciar("doc=cemal&status=xyz&ata=talvez&trip=9");
      await abrir();
      expect(nomes()).toHaveLength(3);
      screen.getByText("3 tripulantes");
   });
});

async function janela(nome: string) {
   await abrir();
   await clicar(
      within(screen.getByRole("table")).getByRole("button", {
         name: `Detalhes de ${nome}`,
      })
   );
   return within(await screen.findByRole("dialog"));
}
type Janela = Awaited<ReturnType<typeof janela>>;
const campo = (j: Janela, nome: string) =>
   j.getByLabelText(nome) as HTMLInputElement;
const salvar = (j: Janela) =>
   j.getByRole("button", { name: "Salvar" }) as HTMLButtonElement;

const PDF = new File(["x"], "ata.pdf", { type: "application/pdf" });
const leitura = (dados: object = {}) => ({
   data: {
      extracao_vazia: false,
      dados_extraidos: {
         nome_completo: "X",
         letra_finalidade: "H",
         data_realizacao: dia(-1),
         validade_inspsau: dia(300),
         ...dados,
      },
   },
   nomeConflito: null,
});
const anexarPdf = (j: Janela) =>
   act(async () => {
      fireEvent.change(j.getByLabelText("Arquivo da ata"), {
         target: { files: [PDF] },
      });
   });

describe("janela do cartão", () => {
   it("salva os quatro campos, com o vazio nulo", async () => {
      const j = await janela("rômulo");
      expect(salvar(j).disabled).toBe(true);
      fireEvent.change(campo(j, "CEMAL"), { target: { value: dia(20) } });
      await j.findByText("Crítico");
      await clicar(salvar(j));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.updateCartaoSaude).toHaveBeenCalledWith(10, {
         prontuario: "P1",
         cemal: dia(20),
         tovn: dia(400),
         imae: null,
      });
   });

   it("ata que cria o cartão: o CEMAL entra gravado, e o Salvar seguinte edita", async () => {
      api.extrairAta.mockResolvedValue(leitura());
      api.uploadAta.mockImplementation(async () => {
         api.getCartoesSaude.mockResolvedValue([
            ...LISTA.slice(0, 2),
            militar(3, "caio", { prontuario: null, cemal: dia(300) }),
         ]);
         return { cemal_atualizado: true };
      });
      const j = await janela("caio");
      fireEvent.change(campo(j, "Prontuário"), { target: { value: "77" } });
      await anexarPdf(j);
      await j.findByText("Confira os dados lidos da ata");
      // Com a ata por conferir, salvar fecharia a janela e a perderia.
      expect(salvar(j).disabled).toBe(true);

      await clicar(j.getByRole("button", { name: "Anexar ata" }));
      await waitFor(() => expect(campo(j, "CEMAL").value).toBe(dia(300)));
      expect(api.uploadAta).toHaveBeenCalledWith(3, PDF, {
         letra_finalidade: "H",
         data_realizacao: dia(-1),
         validade_inspsau: dia(300),
      });
      expect(campo(j, "Prontuário").value).toBe("77");

      await waitFor(() => expect(salvar(j).disabled).toBe(false));
      await clicar(salvar(j));
      await waitFor(() => expect(api.updateCartaoSaude).toHaveBeenCalled());
      expect(api.updateCartaoSaude.mock.lastCall).toEqual([
         30,
         { prontuario: "77", cemal: dia(300), tovn: null, imae: null },
      ]);
      expect(api.createCartaoSaude).not.toHaveBeenCalled();
   });

   it("sem validade não anexa; nome divergente avisa", async () => {
      api.extrairAta.mockResolvedValue({
         ...leitura({ validade_inspsau: null }),
         nomeConflito: { nomeAta: "OUTRO NOME", nomeSistema: "X" },
      });
      const j = await janela("bia");
      await anexarPdf(j);
      await j.findByText("outro nome");
      await clicar(j.getByRole("button", { name: "Anexar ata" }));
      await j.findByText("Informe a validade");
      expect(api.uploadAta).not.toHaveBeenCalled();
      await clicar(j.getByRole("button", { name: "Descartar" }));
      j.getByRole("button", { name: "Anexar ata (PDF)" });
   });

   it("só a ata com a data do CEMAL vale para ele; excluir pede confirmação", async () => {
      api.perms.add("aeromedica.cartoes:delete");
      const ata = (id: number, validade: string) => ({
         id,
         validade_inspsau: validade,
         url: "/a.pdf",
      });
      api.getAtasByUser.mockResolvedValue([ata(1, dia(400)), ata(2, dia(-30))]);
      api.deleteAta.mockResolvedValue(undefined);
      const j = await janela("bia");
      const linhas = await j.findAllByRole("listitem");
      expect(
         linhas.map((l) => /Vale para o CEMAL/.test(l.textContent!))
      ).toEqual([true, false]);
      await clicar(
         within(linhas[1]).getByRole("button", { name: /^Excluir ata/ })
      );
      expect(api.deleteAta).not.toHaveBeenCalled();
      api.getAtasByUser.mockResolvedValue([ata(1, dia(400))]);
      const confirmacao = within(
         await screen.findByRole("dialog", { name: "Excluir ata" })
      );
      await clicar(confirmacao.getByRole("button", { name: "Excluir" }));
      await waitFor(() =>
         expect(
            screen.queryByRole("dialog", { name: "Excluir ata" })
         ).toBeNull()
      );
      expect(api.deleteAta).toHaveBeenCalledWith(2);
      expect(j.getAllByRole("listitem")).toHaveLength(1);
   });

   it("militar sem cartão: cadastra com o user_id, uma vez só no clique duplo", async () => {
      const j = await janela("caio");
      fireEvent.change(campo(j, "Prontuário"), { target: { value: "77" } });
      await waitFor(() => expect(salvar(j).disabled).toBe(false));
      await act(async () => {
         const form = campo(j, "Prontuário").form!;
         fireEvent.submit(form);
         fireEvent.submit(form);
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.createCartaoSaude.mock.calls).toEqual([
         [
            {
               user_id: 3,
               prontuario: "77",
               cemal: null,
               tovn: null,
               imae: null,
            },
         ],
      ]);
   });

   it("cartão criado por outra pessoa: o Salvar seguinte edita sem apagar o que ela gravou", async () => {
      const j = await janela("caio");
      fireEvent.change(campo(j, "Prontuário"), { target: { value: "77" } });
      api.createCartaoSaude.mockResolvedValue({
         ok: false,
         message: "Já existe cartão",
      });
      api.getCartoesSaude.mockResolvedValue([
         ...LISTA.slice(0, 2),
         militar(3, "caio", { prontuario: "1", tovn: dia(90) }),
      ]);
      await clicar(salvar(j));
      await waitFor(() => expect(campo(j, "TOVN").value).toBe(dia(90)));
      expect(campo(j, "Prontuário").value).toBe("77");
      await waitFor(() => expect(salvar(j).disabled).toBe(false));
      await clicar(salvar(j));
      await waitFor(() =>
         expect(api.updateCartaoSaude).toHaveBeenCalledWith(30, {
            prontuario: "77",
            cemal: null,
            tovn: dia(90),
            imae: null,
         })
      );
      expect(api.createCartaoSaude).toHaveBeenCalledTimes(1);
   });

   it("falha ao salvar mantém a janela e o digitado", async () => {
      api.updateCartaoSaude.mockResolvedValue({ ok: false, message: "x" });
      const j = await janela("rômulo");
      fireEvent.change(campo(j, "Prontuário"), { target: { value: "99" } });
      await clicar(salvar(j));
      await waitFor(() => expect(salvar(j).disabled).toBe(false));
      expect(campo(j, "Prontuário").value).toBe("99");
   });

   it("não salva enquanto a ata está sendo lida", async () => {
      let ler!: (r: unknown) => void;
      api.extrairAta.mockReturnValue(new Promise((r) => (ler = r)));
      const j = await janela("rômulo");
      fireEvent.change(campo(j, "Prontuário"), { target: { value: "99" } });
      await waitFor(() => expect(salvar(j).disabled).toBe(false));
      await anexarPdf(j);
      await waitFor(() => expect(salvar(j).disabled).toBe(true));
      await act(async () => {
         fireEvent.submit(campo(j, "Prontuário").form!);
      });
      expect(api.updateCartaoSaude).not.toHaveBeenCalled();
      await act(async () => ler(leitura()));
      await j.findByText("Confira os dados lidos da ata");
   });

   it("exclui o cartão depois de confirmar", async () => {
      api.perms.add("aeromedica.cartoes:delete");
      api.deleteCartaoSaude.mockResolvedValue({ ok: true });
      const j = await janela("rômulo");
      await clicar(j.getByRole("button", { name: "Excluir" }));
      const confirmacao = within(
         await screen.findByRole("dialog", { name: "Excluir cartão de saúde" })
      );
      expect(api.deleteCartaoSaude).not.toHaveBeenCalled();
      await clicar(confirmacao.getByRole("button", { name: "Excluir" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.deleteCartaoSaude).toHaveBeenCalledWith(10);
   });

   it("só update: edita quem tem cartão e não cadastra quem não tem", async () => {
      api.perms = new Set(["aeromedica.cartoes:update"]);
      const j = await janela("caio");
      j.getByText(/Nenhum cartão de saúde cadastrado/);
      expect(j.queryByLabelText("Prontuário")).toBeNull();
      expect(j.queryByRole("button", { name: "Salvar" })).toBeNull();
      cleanup();
      salvar(await janela("bia"));
   });

   it("sem permissão, só leitura", async () => {
      api.perms = new Set();
      const j = await janela("bia");
      expect(campo(j, "CEMAL").readOnly).toBe(true);
      for (const nome of ["Salvar", "Excluir", "Anexar ata (PDF)"])
         expect(j.queryByRole("button", { name: nome })).toBeNull();
      // Enter envia o formulário mesmo sem o botão.
      await act(async () => {
         fireEvent.submit(campo(j, "Prontuário").form!);
      });
      expect(api.updateCartaoSaude).not.toHaveBeenCalled();
   });
});
