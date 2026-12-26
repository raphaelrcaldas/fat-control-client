// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import type { DadosBancariosWithUser } from "services/routes/cegep/dadosBancarios";

const mocks = vi.hoisted(() => ({
   criar: vi.fn(),
   editar: vi.fn(),
   excluir: vi.fn(),
   portal: vi.fn(),
   push: vi.fn(),
   hasPerm: vi.fn((_resource?: string, _perm?: string) => true),
   busca: vi.fn(),
   buscando: false,
}));
vi.mock("@/hooks/queries", () => {
   const mutacao = (mutateAsync: unknown) => () => ({
      mutateAsync,
      isPending: false,
   });
   return {
      useCreateDadosBancarios: mutacao(mocks.criar),
      useUpdateDadosBancarios: mutacao(mocks.editar),
      useDeleteDadosBancarios: mutacao(mocks.excluir),
      useSyncRemuneracaoPortal: () => ({
         isPending: mocks.buscando,
         mutate: (
            dados: unknown,
            { onSuccess, onError }: Record<string, (v: unknown) => void>
         ) => mocks.portal(dados).then(onSuccess, onError),
      }),
   };
});
vi.mock("@/app/(home)/users/components/searchUser", () => ({
   UserSearch: (props: { onSelect: (u: unknown) => void }) => {
      mocks.busca(props);
      return <button onClick={() => props.onSelect(MILITAR)}>escolher</button>;
   },
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: mocks.hasPerm }),
}));

import { ApiError } from "services/Api";
import { DadosBancariosModal } from "@/app/(home)/cegep/dados-bancarios/components/DadosBancariosModal";

const MILITAR = {
   id: 7,
   p_g: "1t",
   posto: { short: "1t" },
   nome_guerra: "fulano",
   nome_completo: "fulano de tal",
};
const registro = (d: object = {}) =>
   ({
      id: 3,
      user_id: 7,
      user: MILITAR,
      banco: "Itaú",
      codigo_banco: "341",
      agencia: "1234",
      conta: "555-1",
      remuneracao: 25426.8,
      mes_ano: "2026-05-01",
      aux_transp: null,
      ...d,
   }) as unknown as DadosBancariosWithUser;

function abrir(dados?: DadosBancariosWithUser) {
   const onClose = vi.fn();
   render(
      <DadosBancariosModal
         dados={dados}
         cadastrados={[1, 2]}
         onClose={onClose}
      />
   );
   return onClose;
}
const campo = (nome: RegExp) => screen.getByLabelText(nome) as HTMLInputElement;
const mudar = (el: HTMLElement, value: string) =>
   act(async () => void fireEvent.change(el, { target: { value } }));
const botao = (name: string) =>
   screen.getByRole("button", { name }) as HTMLButtonElement;
const clicar = (nome: string) =>
   act(async () => void fireEvent.click(botao(nome)));
const REMUN = /^Remuneração$/;

beforeEach(() => {
   mocks.buscando = false;
   vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 26) });
   mocks.hasPerm.mockImplementation(() => true);
});
afterEach(() => {
   cleanup();
   vi.resetAllMocks();
   vi.useRealTimers();
});

describe("janela de dados bancários", () => {
   it("edita: valor em reais no campo, nome do banco preservado", async () => {
      const onClose = abrir(registro());
      expect(campo(REMUN).value).toBe("25.426,80");
      expect(botao("Salvar").disabled).toBe(true);
      await mudar(campo(/^Agência/), " 9876 ");
      await clicar("Salvar");
      expect(mocks.editar).toHaveBeenCalledWith({
         id: 3,
         data: {
            banco: "Itaú",
            codigo_banco: "341",
            agencia: "9876",
            conta: "555-1",
            remuneracao: 25426.8,
            mes_ano: "2026-05-01",
            aux_transp: null,
         },
      });
      expect(onClose).toHaveBeenCalled();
   });

   it("trocar o banco grava o nome do catálogo", async () => {
      abrir(registro());
      await mudar(campo(/^Banco/), "260");
      await clicar("Salvar");
      expect(mocks.editar.mock.lastCall![0].data).toMatchObject({
         codigo_banco: "260",
         banco: "Nubank",
      });
   });

   it("banco fora do catálogo e registro sem mês abrem como estão", async () => {
      abrir(registro({ codigo_banco: "748", banco: "Sicredi", mes_ano: null }));
      expect(campo(/^Banco/).value).toBe("748");
      expect(campo(/^Mês/).value + campo(/^Ano/).value).toBe("");
      await mudar(campo(/^Mês/), "04");
      await clicar("Salvar");
      screen.getByText("Informe o ano");
      expect(mocks.editar).not.toHaveBeenCalled();
   });

   it("o valor entra pelos centavos; vazio grava null e zero grava zero", async () => {
      abrir(registro());
      await mudar(campo(REMUN), "123");
      expect(campo(REMUN).value).toBe("1,23");
      await mudar(campo(REMUN), "");
      await mudar(campo(/^Auxílio/), "0");
      expect(campo(/^Auxílio/).value).toBe("0,00");
      await clicar("Salvar");
      expect(mocks.editar.mock.lastCall![0].data).toMatchObject({
         remuneracao: null,
         aux_transp: 0,
      });
   });

   it("apagar até zerar esvazia o campo", async () => {
      abrir(registro({ remuneracao: 0.05 }));
      await act(
         async () =>
            void fireEvent.input(campo(REMUN), {
               target: { value: "0,0" },
               inputType: "deleteContentBackward",
            })
      );
      expect(campo(REMUN).value).toBe("");
   });

   it("cadastra: militar primeiro, mês anterior sugerido", async () => {
      abrir();
      expect(mocks.busca.mock.lastCall![0].userIdsIgnr).toEqual([1, 2]);
      expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull();
      await clicar("escolher");
      expect(document.activeElement).toBe(campo(/^Banco/));
      expect([campo(/^Mês/).value, campo(/^Ano/).value]).toEqual([
         "11",
         "2026",
      ]);
      await mudar(campo(/^Agência/), "1");
      await clicar("Salvar");
      expect(campo(/^Banco/).getAttribute("aria-invalid")).toBe("true");
      screen.getByText("Informe a conta");
      await mudar(campo(/^Banco/), "001");
      await mudar(campo(/^Conta/), "2");
      await clicar("Trocar militar");
      await clicar("escolher");
      await clicar("Salvar");
      expect(mocks.criar).toHaveBeenCalledWith({
         user_id: 7,
         banco: "Banco do Brasil",
         codigo_banco: "001",
         agencia: "1",
         conta: "2",
         remuneracao: null,
         mes_ano: "2026-11-01",
         aux_transp: null,
      });
   });

   it("Portal preenche a remuneração do mês e libera o Salvar", async () => {
      mocks.portal.mockResolvedValue({ remuneracao_bruta: 30000.01 });
      abrir(registro());
      await clicar("Buscar no Portal");
      expect(mocks.portal).toHaveBeenCalledWith({
         user_id: 7,
         mes_ano: "2026-05-01",
      });
      expect(campo(REMUN).value).toBe("30.000,01");
      expect(botao("Salvar").disabled).toBe(false);
   });

   it("Portal sem mês não consulta; sem valor, avisa e não mexe", async () => {
      mocks.portal.mockResolvedValue({ remuneracao_bruta: null });
      abrir(registro());
      await clicar("Buscar no Portal");
      expect(campo(REMUN).value).toBe("25.426,80");
      expect(mocks.push.mock.lastCall![0].type).toBe("warning");
      await mudar(campo(/^Mês/), "");
      await clicar("Buscar no Portal");
      expect(mocks.portal).toHaveBeenCalledTimes(1);
   });

   it("cobrança do mês some quando ele é escolhido", async () => {
      abrir(registro({ mes_ano: null }));
      await clicar("Buscar no Portal");
      expect(campo(/^Mês/).getAttribute("aria-invalid")).toBe("true");
      await mudar(campo(/^Mês/), "04");
      expect(campo(/^Mês/).getAttribute("aria-invalid")).toBeNull();
   });

   it("durante a busca no Portal não salva nem troca o mês", async () => {
      mocks.buscando = true;
      abrir(registro());
      await mudar(campo(/^Agência/), "9");
      expect(botao("Salvar").disabled && campo(/^Mês/).disabled).toBe(true);
      await act(async () => void fireEvent.submit(campo(/^Agência/).form!));
      expect(mocks.editar).not.toHaveBeenCalled();
   });

   it("trocar de militar não leva a remuneração do anterior", async () => {
      mocks.portal.mockResolvedValue({ remuneracao_bruta: 30000 });
      abrir();
      await clicar("escolher");
      await mudar(campo(/^Agência/), "1");
      await clicar("Buscar no Portal");
      expect(campo(REMUN).value).toBe("30.000,00");
      await clicar("Trocar militar");
      await clicar("escolher");
      expect(campo(REMUN).value).toBe("");
      expect(campo(/^Agência/).value).toBe("1");
   });

   it.each([
      ["25.426,80", "25.426,80"],
      ["R$ 25.426,80", "25.426,80"],
      ["25426.8", "25.426,80"],
      ["R$\u00a025.426,80.", "25.426,80"],
      ["1 500,00\n", "1.500,00"],
      ["25.426", "25.426,00"],
      ["25426.800", "7,00"],
      ["12,345", "7,00"],
      ["150\t200", "7,00"],
      ["25.426,80 1", "7,00"],
      ["-5,00", "7,00"],
      ["1500", "1.500,00"],
      ["1.000", "1.000,00"],
      ["abc", "7,00"],
      ["9999999999999", "7,00"],
   ])("colar %s mostra %s", async (texto, esperado) => {
      abrir(registro({ remuneracao: 7 }));
      await act(
         async () =>
            void fireEvent.paste(campo(REMUN), {
               clipboardData: { getData: () => texto },
            })
      );
      expect(campo(REMUN).value).toBe(esperado);
   });

   it("exclui só depois de confirmar", async () => {
      const onClose = abrir(registro());
      await clicar("Excluir");
      expect(mocks.excluir).not.toHaveBeenCalled();
      await act(
         async () =>
            void fireEvent.click(
               screen.getAllByRole("button", { name: "Excluir" }).at(-1)!
            )
      );
      expect(mocks.excluir).toHaveBeenCalledWith(3);
      expect(onClose).toHaveBeenCalled();
   });

   it("recusa da API volta ao campo e a janela fica aberta", async () => {
      mocks.editar.mockRejectedValue(
         new ApiError("Erro de validação", { "body.agencia": "Field required" })
      );
      const onClose = abrir(registro());
      await mudar(campo(/^Agência/), "9");
      await clicar("Salvar");
      expect(campo(/^Agência/).getAttribute("aria-invalid")).toBe("true");
      expect(onClose).not.toHaveBeenCalled();
   });

   it("pergunta antes de descartar", async () => {
      const onClose = abrir(registro());
      await mudar(campo(/^Conta/), "1");
      await clicar("Cancelar");
      expect(onClose).not.toHaveBeenCalled();
      await clicar("Descartar");
      expect(onClose).toHaveBeenCalled();
   });

   it("sem permissão de gravar, só leitura", () => {
      mocks.hasPerm.mockImplementation(() => false);
      abrir(registro());
      expect(campo(/^Agência/).readOnly && campo(REMUN).readOnly).toBe(true);
      expect(campo(/^Banco/).disabled).toBe(true);
      for (const name of ["Salvar", "Excluir", "Buscar no Portal"])
         expect(screen.queryByRole("button", { name })).toBeNull();
      // O X e o rodapé.
      expect(screen.getAllByRole("button", { name: "Fechar" })).toHaveLength(2);
   });
});
