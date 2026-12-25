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
import type {
   HorasAnteriores,
   HorasAnterioresIn,
   HorasAntLinha,
} from "services/routes/ops/horasAnteriores";
import { ApiError } from "services/Api";
import { TripHorasAnteriores } from "@/app/(home)/ops/trip/[id]/components/TripHorasAnteriores";
import { horasAnterioresKeys } from "@/hooks/queries/useHorasAnteriores";
import { seboKeys } from "@/hooks/queries/useSebo";

const { get, put, del, push } = vi.hoisted(() => ({
   get: vi.fn(),
   put: vi.fn(),
   del: vi.fn(),
   push: vi.fn(),
}));

vi.mock("services/routes/ops/horasAnteriores", () => ({
   getHorasAnteriores: get,
   putHorasAnteriores: put,
   deleteHorasAnteriores: del,
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

const KC390 = { projeto: "C8", modelo: "kc-390", is_sim: false };
const C105 = { projeto: "C1", modelo: "c-105", is_sim: false };

const linha = (projeto = KC390): HorasAntLinha => ({
   ...projeto,
   min_total: 600,
   min_ano: 0,
   ultimo_voo: null,
});

const CADASTRO: HorasAnteriores = {
   data_cadastro: "2026-06-01",
   obs: "extrato",
   linhas: [],
   avisos: [],
   catalogo: [KC390, C105],
};
const SEM_CADASTRO: HorasAnteriores = {
   ...CADASTRO,
   data_cadastro: null,
   obs: null,
};
const COM_LINHAS = { ...CADASTRO, linhas: [linha(), linha(C105)] };

/** O que o servidor devolve no próximo `GET`. */
let servidor: HorasAnteriores;
let client: QueryClient;
/** `PUT` em voo até o teste responder. */
let responder: (avisos?: HorasAnteriores["avisos"]) => Promise<void>;

// O jsdom não implementa.
Element.prototype.scrollIntoView = () => {};

beforeEach(() => {
   servidor = CADASTRO;
   get.mockImplementation(async () => servidor);
   del.mockResolvedValue({ message: "ok" });
   put.mockImplementation(
      (_: number, payload: HorasAnterioresIn) =>
         new Promise((resolve) => {
            responder = (avisos = []) => {
               servidor = {
                  ...servidor,
                  ...payload,
                  linhas: payload.linhas.map((l) => ({
                     ...l,
                     ...(l.projeto === "C8" ? KC390 : C105),
                  })),
               };
               return act(async () =>
                  resolve({ data: { ...servidor, avisos } })
               );
            };
         })
   );
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

const montar = () =>
   render(
      <QueryClientProvider client={client}>
         <TripHorasAnteriores tripId={1} ativo />
      </QueryClientProvider>
   );

async function abrir(inicial = CADASTRO, achar = "extrato") {
   servidor = inicial;
   client = new QueryClient();
   montar();
   await screen.findByText(achar);
}

/** Roda também as notificações do TanStack, que saem em `setTimeout`. */
const assentar = () => act(() => new Promise<void>((r) => setTimeout(r, 10)));

type Escopo = Pick<typeof screen, "getByRole">;

async function clicar(nome: string | RegExp, dentro: Escopo = screen) {
   fireEvent.click(dentro.getByRole("button", { name: nome }));
   await assentar();
}

const noModal = () => within(screen.getByRole("dialog"));

const escrever = (rotulo: string, value: string) =>
   fireEvent.change(screen.getByRole("textbox", { name: rotulo }), {
      target: { value },
   });

const campoData = () =>
   screen.queryByLabelText<HTMLInputElement>("Data de cadastro", {
      selector: "input",
   });

const digitarData = (value: string) =>
   fireEvent.change(campoData()!, { target: { value } });

const enter = async () => {
   fireEvent.keyDown(campoData()!, { key: "Enter" });
   await assentar();
};

/** Outra sessão mudou o servidor e a tela recarregou. */
async function recarregar(novo: HorasAnteriores) {
   servidor = novo;
   await act(() =>
      client.invalidateQueries({ queryKey: horasAnterioresKeys.all })
   );
   await assentar();
}

const aviso = (message: string) =>
   expect(push).toHaveBeenCalledWith({ message, type: "warning" });

async function abrirModalNovo() {
   await clicar("Adicionar projeto");
   fireEvent.change(noModal().getByLabelText("Projeto"), {
      target: { value: "C8" },
   });
   escrever("Horas totais", "12:30");
}

describe("edição inline independente", () => {
   it("o fim do salvamento de um campo não fecha nem apaga o outro", async () => {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "nova");
      await clicar("Salvar");

      await clicar("Editar Data de cadastro");
      digitarData("2026-05-01");
      await responder();

      expect(screen.queryByRole("textbox", { name: "Observação" })).toBeNull();
      expect(campoData()!.value).toBe("2026-05-01");
   });

   it("abrir um campo não descarta o rascunho do outro", async () => {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "rascunho");
      await clicar("Editar Data de cadastro");

      expect(
         screen.getByRole<HTMLTextAreaElement>("textbox", {
            name: "Observação",
         }).value
      ).toBe("rascunho");
      expect(campoData()).not.toBeNull();
   });

   it("recusa com aviso o salvamento durante outro PUT, e o aviso não volta", async () => {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "nova");
      await clicar("Salvar");
      await clicar("Editar Data de cadastro");
      digitarData("2026-05-01");
      await enter();

      expect(screen.getByRole("alert").textContent).toBe(
         "Aguarde o salvamento em andamento"
      );
      expect(put).toHaveBeenCalledTimes(1);
      await responder();
      expect(screen.queryByRole("alert")).toBeNull();

      // Outra gravação começa: o aviso antigo não reaparece.
      await clicar("Editar Observação");
      escrever("Observação", "outra");
      // Os dois campos abertos: o primeiro "Salvar" é o da data.
      fireEvent.click(screen.getAllByRole("button", { name: "Salvar" })[1]);
      await assentar();
      expect(screen.queryByRole("alert")).toBeNull();
      await responder();
   });
});

describe("outra sessão mudou o cadastro", () => {
   it("data editada com cadastro excluído por fora: avisa e não recria", async () => {
      await abrir();
      await clicar("Editar Data de cadastro");
      digitarData("2026-05-01");
      servidor = SEM_CADASTRO;
      await enter();

      aviso("O cadastro foi excluído por outra pessoa. Recarregado.");
      expect(put).not.toHaveBeenCalled();
      expect(campoData()).toBeNull();
      screen.getByRole("button", { name: "Cadastrar horas" });
   });

   it("mesmo que um refetch mostre a exclusão com o campo aberto", async () => {
      await abrir();
      await clicar("Editar Data de cadastro");
      digitarData("2026-05-01");
      await recarregar(SEM_CADASTRO);
      await enter();

      aviso("O cadastro foi excluído por outra pessoa. Recarregado.");
      expect(put).not.toHaveBeenCalled();
   });

   it.each([
      ["na busca do envio", false],
      ["num refetch com o campo aberto", true],
   ])("cadastro criado por fora (%s): não sobrescreve", async (_, refetch) => {
      await abrir(SEM_CADASTRO, "Cadastrar horas");
      await clicar("Cadastrar horas");
      digitarData("2026-05-01");
      if (refetch) await recarregar(CADASTRO);
      else servidor = CADASTRO;
      await enter();

      aviso("O cadastro já foi criado por outra pessoa. Recarregado.");
      expect(put).not.toHaveBeenCalled();
      expect(campoData()).toBeNull();
      screen.getByText("01/06/2026");
      screen.getByText("extrato");
   });

   it("modal com o cadastro sumido por refetch: Salvar avisa e fecha", async () => {
      await abrir();
      await abrirModalNovo();
      await recarregar(SEM_CADASTRO);
      await clicar("Salvar", noModal());

      aviso("O cadastro foi excluído por outra pessoa. Recarregado.");
      expect(put).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("os campos do modal seguem a ordem visual", async () => {
      await abrir();
      await clicar("Adicionar projeto");
      const ids = [
         ...screen.getByRole("dialog").querySelectorAll("select, input"),
      ].map((e) => e.id.replace("horas-ant-linha-", ""));
      expect(ids).toEqual(["projeto", "ultimoVoo", "total", "ano"]);
   });

   it("catálogo esgotado por fora: o foco não se perde ao cancelar", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      await abrir();
      await abrirModalNovo();
      servidor = { ...CADASTRO, linhas: [linha(), linha(C105)] };
      await clicar("Salvar", noModal());
      await clicar("Cancelar", noModal());
      await assentar();

      expect(document.activeElement?.textContent).toBe("Excluir");
   });

   it("projeto já incluído: modal aberto, com o digitado e o erro no campo", async () => {
      await abrir();
      await abrirModalNovo();
      servidor = { ...CADASTRO, linhas: [linha()] };
      await clicar("Salvar", noModal());

      expect(put).not.toHaveBeenCalled();
      const projeto = noModal().getByLabelText<HTMLSelectElement>("Projeto");
      expect(projeto.value).toBe("C8");
      expect(projeto.getAttribute("aria-invalid")).toBe("true");
      expect(
         noModal().getAllByText("KC-390 já consta no cadastro.").length
      ).toBeGreaterThan(0);
      expect(
         noModal().getByRole<HTMLInputElement>("textbox", {
            name: "Horas totais",
         }).value
      ).toBe("12:30");
   });
});

describe("gravação", () => {
   it("falha na busca mostra o erro e libera a trava", async () => {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "nova");
      get.mockRejectedValueOnce(new TypeError("Failed to fetch"));
      await clicar("Salvar");

      expect(screen.getByRole("alert").textContent).toContain(
         "Falha de conexão"
      );
      expect(put).not.toHaveBeenCalled();
      await clicar("Salvar");
      expect(put).toHaveBeenCalledTimes(1);
      await responder();
   });

   it("remover envia o cadastro sem a linha", async () => {
      await abrir(COM_LINHAS);
      await clicar("Remover KC-390");
      await clicar("Remover", noModal());
      expect(put.mock.calls[0][1].linhas).toEqual([
         { projeto: "C1", min_total: 600, min_ano: 0, ultimo_voo: null },
      ]);
      await responder();

      expect(
         screen.queryByRole("button", { name: "Editar KC-390" })
      ).toBeNull();
      screen.getByRole("button", { name: "Editar C-105" });
   });

   it("clique fora fecha a janela só enquanto nada foi digitado", async () => {
      const fora = async () => {
         const fundo = screen.getByRole("dialog").parentElement!;
         fireEvent.pointerDown(fundo);
         fireEvent.mouseDown(fundo);
         fireEvent.click(fundo);
         await assentar();
      };
      await abrir(COM_LINHAS);
      await clicar("Editar KC-390");
      fireEvent.change(noModal().getByLabelText("Horas totais"), {
         target: { value: "20:00" },
      });
      await fora();
      expect(screen.queryByRole("dialog")).toBeTruthy();

      vi.spyOn(window, "confirm").mockReturnValue(true);
      await clicar("Cancelar", noModal());
      await clicar("Editar KC-390");
      await fora();
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("excluir o cadastro volta ao estado vazio", async () => {
      await abrir(COM_LINHAS);
      await clicar("Excluir");
      servidor = SEM_CADASTRO;
      await clicar("Excluir", noModal());

      expect(del).toHaveBeenCalledWith(1);
      await screen.findByRole("button", { name: "Cadastrar horas" });
   });

   it("mostra os avisos do PUT até o projeto ganhar linha", async () => {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "nova");
      await clicar("Salvar");
      await responder([KC390]);

      const texto = /Há voos anteriores à data de cadastro/;
      screen.getByText(texto);
      await recarregar({ ...CADASTRO, linhas: [linha()] });
      expect(screen.queryByText(texto)).toBeNull();
   });

   it("corrigida a linha, o erro de conflito da data sai", async () => {
      const comVoo = { ...linha(), ultimo_voo: "2026-05-20" };
      await abrir({ ...CADASTRO, linhas: [comVoo] });
      await clicar("Editar Data de cadastro");
      digitarData("2026-05-01");
      await enter();
      expect(screen.getByRole("alert").textContent).toContain("KC-390");

      await clicar("Editar KC-390");
      fireEvent.change(noModal().getByLabelText("Último voo"), {
         target: { value: "2026-04-01" },
      });
      await clicar("Salvar", noModal());
      await responder();

      expect(screen.queryByRole("alert")).toBeNull();
      expect(campoData()!.value).toBe("2026-05-01");
   });

   it("invalida o Pau de Sebo depois de gravar e de excluir", async () => {
      await abrir(COM_LINHAS);
      client.setQueryData(seboKeys.list(), []);
      const invalidado = () =>
         client.getQueryState(seboKeys.list())!.isInvalidated;

      await clicar("Editar Observação");
      escrever("Observação", "nova");
      await clicar("Salvar");
      await responder();
      await waitFor(() => expect(invalidado()).toBe(true));

      client.setQueryData(seboKeys.list(), []);
      expect(invalidado()).toBe(false);
      await clicar("Excluir");
      await clicar("Excluir", noModal());
      expect(invalidado()).toBe(true);
   });
});

describe("sair da aba com o envio na busca", () => {
   const DE_FORA = {
      ...CADASTRO,
      data_cadastro: "2026-03-03",
      linhas: [linha()],
   };
   const esperar = () =>
      act(() => new Promise<void>((r) => setTimeout(r, 200)));

   /** `GET` demorado que atende o `signal`, como o `fetch`. */
   async function salvarObsComGetLento() {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "minha");
      servidor = DE_FORA;
      get.mockImplementation(
         (_: number, signal?: AbortSignal) =>
            new Promise((resolve, reject) => {
               signal?.addEventListener("abort", () =>
                  reject(new DOMException("abortado", "AbortError"))
               );
               setTimeout(() => resolve(servidor), 100);
            })
      );
      await clicar("Salvar");
      expect(put).not.toHaveBeenCalled();
   }

   const ENVIADO = {
      data_cadastro: "2026-03-03",
      obs: "minha",
      linhas: [{ projeto: "C8", min_total: 600, min_ano: 0, ultimo_voo: null }],
   };

   it("o PUT leva o que está no servidor, não o cache", async () => {
      await salvarObsComGetLento();
      cleanup();
      await esperar();

      expect(put.mock.calls.map((c) => c[1])).toEqual([ENVIADO]);
   });

   it("voltar e gravar de novo não devolve o cache ao envio antigo", async () => {
      await salvarObsComGetLento();
      cleanup();
      montar();
      await clicar("Editar Observação");
      escrever("Observação", "segunda");
      await clicar("Salvar");
      await esperar();

      expect(put.mock.calls.map((c) => c[1])).toEqual([
         ENVIADO,
         { ...ENVIADO, obs: "segunda" },
      ]);
   });
});

describe("o que sumiu por fora", () => {
   it("excluir o já excluído limpa a edição e os avisos", async () => {
      await abrir();
      await clicar("Editar Observação");
      escrever("Observação", "nova");
      await clicar("Salvar");
      await responder([KC390]);
      await clicar("Editar Observação");
      escrever("Observação", "rascunho");

      await clicar("Excluir");
      servidor = SEM_CADASTRO;
      del.mockRejectedValueOnce(new ApiError("Não encontrado", undefined, 404));
      await clicar("Excluir", noModal());
      await act(() => new Promise<void>((r) => setTimeout(r, 50)));

      aviso("O cadastro foi excluído por outra pessoa. Recarregado.");
      expect(screen.queryByText(/Há voos anteriores/)).toBeNull();
      expect(document.activeElement?.textContent).toBe("Cadastrar horas");
      await clicar("Cadastrar horas");
      expect(screen.queryByRole("textbox", { name: "Observação" })).toBeNull();
   });

   it("linha sumida: cancelar o modal foca Adicionar e não guarda o pedido", async () => {
      await abrir(COM_LINHAS);
      await clicar("Editar KC-390");
      await recarregar({ ...CADASTRO, linhas: [linha(C105)] });
      await clicar("Cancelar", noModal());
      await act(() => new Promise<void>((r) => setTimeout(r, 50)));
      const adicionar = screen.getByRole("button", {
         name: "Adicionar projeto",
      });
      expect(document.activeElement).toBe(adicionar);

      await recarregar(COM_LINHAS);
      await act(() => new Promise<void>((r) => setTimeout(r, 50)));
      expect(document.activeElement).toBe(adicionar);
   });
});
