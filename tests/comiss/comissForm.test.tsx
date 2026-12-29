// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { ApiError } from "services/Api";

const m = vi.hoisted(() => ({ salvar: vi.fn(), push: vi.fn() }));
vi.mock("@/hooks/queries", () => ({
   useCreateComiss: () => ({ mutate: m.salvar, isPending: false }),
   useUpdateComiss: () => ({ mutate: m.salvar, isPending: false }),
   useComissAberto: () => ({ refetch: vi.fn() }),
   useUserSearch: (termo: string) => ({
      data: termo
         ? {
              items: [
                 {
                    id: 9,
                    p_g: "cp",
                    nome_guerra: "marlon",
                    nome_completo: "marlon souza",
                    unidade: "11gt",
                 },
              ],
           }
         : undefined,
      refetch: vi.fn(),
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: m.push }),
}));

import { ComissForm } from "@/app/(home)/cegep/comiss/components/ComissForm";
import type { ComissWithMiss } from "services/routes/cegep/comiss";

const base = {
   id: 1,
   user_id: 7,
   user: { id: 7, p_g: "2s", nome_guerra: "kelly", nome_completo: "kelly s" },
   doc_prop: "P1",
   doc_aut: "A1",
   doc_enc: null,
   data_ab: "2026-01-01",
   qtd_aj_ab: 0.5,
   valor_aj_ab: 4505.79,
   data_fc: "2026-02-01",
   qtd_aj_fc: 1,
   valor_aj_fc: 5026.69,
   status: "aberto",
   dep: false,
   dias_cumprir: null,
   completude: 100,
   missoes: [{ regres: "2026-02-01T18:00:00" }],
} as unknown as ComissWithMiss;

const comiss = (mudancas: object = {}) =>
   ({ ...base, ...mudancas }) as ComissWithMiss;

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

const montar = (dados?: ComissWithMiss) =>
   render(<ComissForm comiss={dados} onCancel={vi.fn()} />);
const campo = (id: string) => document.getElementById(id) as HTMLInputElement;
const digitar = (id: string, value: string) =>
   fireEvent.change(campo(id), { target: { value } });
const marcar = (nome: string) =>
   fireEvent.click(screen.getByRole("radio", { name: nome }));
const botao = () =>
   screen.getByRole<HTMLButtonElement>("button", {
      name: /^(Salvar|Adicionar)$/,
   });
const enviar = () => fireEvent.click(botao());
const pedido = async () => {
   await waitFor(() => expect(m.salvar).toHaveBeenCalled());
   return m.salvar.mock.calls[0][0];
};

async function escolherMilitar() {
   const busca = screen.getByRole("combobox", { name: /^Militar/ });
   fireEvent.focus(busca);
   fireEvent.click(busca);
   fireEvent.input(busca, {
      target: { value: "mar" },
      inputType: "insertText",
   });
   const opcao = await screen.findByRole("option", { name: /marlon souza/i });
   await waitFor(() =>
      expect(opcao.getAttribute("aria-disabled")).not.toBe("true")
   );
   fireEvent.click(opcao);
}

const NA_ORDEM: [string, () => unknown][] = [
   ["militar", escolherMilitar],
   ["dias_cumprir", () => digitar("dias_cumprir", "30")],
   ["data_ab", () => digitar("data_ab", "2026-03-01")],
   ["qtd_aj_ab", () => digitar("qtd_aj_ab", "1.5")],
   ["valor_aj_ab", () => digitar("valor_aj_ab", "100")],
   ["data_fc", () => digitar("data_fc", "2026-04-01")],
   ["qtd_aj_fc", () => digitar("qtd_aj_fc", "2")],
   ["valor_aj_fc", () => digitar("valor_aj_fc", "200")],
   ["doc_prop", () => digitar("doc_prop", " P2 ")],
   ["doc_aut", () => digitar("doc_aut", "A2")],
];

describe("validação", () => {
   it("cada erro fica no campo, com foco no primeiro na ordem da tela", async () => {
      montar();
      for (const [id, preencher] of NA_ORDEM) {
         enviar();
         await waitFor(() => expect(document.activeElement).toBe(campo(id)));
         expect(campo(id).getAttribute("aria-invalid")).toBe("true");
         expect(campo(`${id}-mensagem`)).not.toBeNull();
         await preencher();
      }
      expect(m.salvar).not.toHaveBeenCalled();
      expect(m.push).not.toHaveBeenCalled();
      enviar();
      expect(await pedido()).toStrictEqual({
         user_id: 9,
         status: "aberto",
         dep: false,
         doc_prop: "P2",
         doc_aut: "A2",
         doc_enc: null,
         data_ab: "2026-03-01",
         qtd_aj_ab: 1.5,
         valor_aj_ab: 1,
         data_fc: "2026-04-01",
         qtd_aj_fc: 2,
         valor_aj_fc: 2,
         dias_cumprir: 30,
      });
   });

   it("a quantidade só tem as quatro opções", () => {
      montar();
      const opcoes = within(campo("qtd_aj_ab")).getAllByRole<HTMLOptionElement>(
         "option"
      );
      expect(opcoes.map((o) => [o.textContent, o.value, o.disabled])).toEqual([
         ["Selecione", "", true],
         ["0,5", "0.5", false],
         ["1,0", "1", false],
         ["1,5", "1.5", false],
         ["2,0", "2", false],
      ]);
      expect(campo("qtd_aj_ab").value).toBe("");
   });

   it("valor antigo fora da lista pede escolha", async () => {
      montar(comiss({ qtd_aj_ab: 1.3 }));
      expect(campo("qtd_aj_ab").value).toBe("");
      expect(botao().disabled).toBe(true);
      digitar("doc_prop", "P2");
      enviar();
      await waitFor(() =>
         expect(document.activeElement).toBe(campo("qtd_aj_ab"))
      );
      expect(m.salvar).not.toHaveBeenCalled();
   });

   it("data parcial e fechamento antes da abertura são recusados", async () => {
      montar(comiss());
      digitar("data_ab", "0002-01-01");
      enviar();
      await waitFor(() =>
         expect(campo("data_ab").getAttribute("aria-invalid")).toBe("true")
      );
      digitar("data_ab", "2026-03-01");
      await waitFor(() =>
         expect(campo("data_fc-mensagem")?.textContent).toMatch("anterior")
      );
      expect(m.salvar).not.toHaveBeenCalled();
   });
});

describe("tipo", () => {
   it("comparativo desabilita os dias, envia null e não perde o digitado", async () => {
      montar(comiss({ dias_cumprir: 40 }));
      digitar("dias_cumprir", "55");
      marcar("Comparativo");
      expect(campo("dias_cumprir").disabled).toBe(true);
      expect(campo("dias_cumprir").value).toBe("");
      expect(campo("dias_cumprir").placeholder).toBe("Só no tipo Período");
      marcar("Período");
      expect(campo("dias_cumprir").value).toBe("55");
      marcar("Comparativo");
      enviar();
      expect((await pedido()).dias_cumprir).toBeNull();
   });
});

describe("edição", () => {
   it("sem mudança não salva; desfazer volta a desabilitar", () => {
      montar(comiss());
      expect(botao().disabled).toBe(true);
      digitar("doc_prop", "P2");
      expect(botao().disabled).toBe(false);
      digitar("doc_prop", "P1 ");
      expect(botao().disabled).toBe(true);
   });

   it("valor não mexido vai idêntico", async () => {
      montar(comiss());
      expect(campo("valor_aj_ab").value).toBe("4.505,79");
      digitar("doc_prop", "P2");
      enviar();
      expect(await pedido()).toMatchObject({
         id: 1,
         user_id: 7,
         valor_aj_ab: 4505.79,
         valor_aj_fc: 5026.69,
         qtd_aj_ab: 0.5,
         dias_cumprir: null,
      });
   });

   it("fechado trava; reabrir libera; voltar restaura", async () => {
      // Legado: quantidade fora da lista e dias 0 seguem como vieram.
      montar(comiss({ status: "fechado", qtd_aj_ab: 1.3, dias_cumprir: 0 }));
      const travados = ["data_ab", "qtd_aj_ab", "valor_aj_ab", "data_fc"];
      for (const id of travados) expect(campo(id).disabled).toBe(true);
      expect(screen.getByText(/Comissionamento fechado/)).toBeTruthy();
      expect(campo("doc_prop").disabled).toBe(false);

      marcar("Aberto");
      for (const id of travados) expect(campo(id).disabled).toBe(false);
      digitar("data_ab", "2025-12-01");
      digitar("valor_aj_ab", "1");
      digitar("qtd_aj_ab", "2");
      marcar("Período");
      digitar("dias_cumprir", "9");

      marcar("Fechado");
      for (const id of travados) expect(campo(id).disabled).toBe(true);
      expect(campo("data_ab").value).toBe("2026-01-01");
      expect(campo("valor_aj_ab").value).toBe("4.505,79");
      expect(botao().disabled).toBe(true);

      fireEvent.click(screen.getByLabelText("Possui dependente"));
      enviar();
      expect(await pedido()).toMatchObject({
         dep: true,
         status: "fechado",
         data_ab: "2026-01-01",
         qtd_aj_ab: 1.3,
         valor_aj_ab: 4505.79,
         dias_cumprir: 0,
      });
   });

   it("fechar exige completude e missões, no aviso do topo", async () => {
      montar(comiss({ completude: 80, missoes: [] }));
      marcar("Fechado");
      enviar();
      const aviso = await screen.findByRole("alert");
      expect(aviso.textContent).toMatch("80%");
      expect(aviso.textContent).toMatch("Não há missões");
      // Já no primeiro envio, e antes do erro da data.
      await waitFor(() => expect(document.activeElement?.id).toBe("regras"));
      expect(m.salvar).not.toHaveBeenCalled();
   });

   it("fechar exige a data do regresso da última missão, no campo", async () => {
      montar(comiss({ missoes: [{ regres: "2026-01-20T10:00:00" }] }));
      marcar("Fechado");
      enviar();
      await waitFor(() =>
         expect(campo("data_fc-mensagem")?.textContent).toMatch("20/01/2026")
      );
      await waitFor(() =>
         expect(document.activeElement).toBe(campo("data_fc"))
      );
      expect(m.salvar).not.toHaveBeenCalled();
   });

   it("já fechado não revalida o fechamento", async () => {
      montar(comiss({ status: "fechado", completude: 0, missoes: [] }));
      digitar("doc_enc", "E1");
      enviar();
      expect((await pedido()).doc_enc).toBe("E1");
   });
});

describe("envio", () => {
   it("falha mantém o digitado e mostra o 422 no campo", async () => {
      montar(comiss());
      digitar("doc_prop", "P2");
      enviar();
      await pedido();
      const [, opcoes] = m.salvar.mock.calls[0];
      act(() => {
         opcoes.onError(
            new ApiError("Erro de validação", {
               "body.doc_prop": "Value error, documento repetido",
            })
         );
         opcoes.onSettled();
      });
      expect(campo("doc_prop").value).toBe("P2");
      expect(campo("doc_prop-mensagem").textContent).toBe("documento repetido");
      expect(m.push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "error" })
      );
      enviar();
      await waitFor(() => expect(m.salvar).toHaveBeenCalledTimes(2));
   });

   it("envio duplo grava uma vez só", async () => {
      montar(comiss());
      digitar("doc_prop", "P2");
      const form = campo("comiss-form") as unknown as HTMLFormElement;
      fireEvent.submit(form);
      fireEvent.submit(form);
      await pedido();
      await act(() => new Promise((ok) => setTimeout(ok)));
      expect(m.salvar).toHaveBeenCalledTimes(1);
   });
});
