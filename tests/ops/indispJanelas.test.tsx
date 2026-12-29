// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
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
   getIndispByUser: vi.fn(),
   getIndispLogs: vi.fn(),
   addIndisp: vi.fn(),
   updateIndisp: vi.fn(),
   deleteIndisp: vi.fn(),
}));
const sessao = vi.hoisted(() => ({
   userId: 1,
   roles: [] as string[],
   perms: [] as { resource: string; name: string }[],
}));
const push = vi.hoisted(() => vi.fn());

vi.mock("services/routes/indisps", async (original) => ({
   ...(await original<object>()),
   ...api,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => sessao }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { IndispJanelas } from "@/app/(home)/ops/indisp/components/IndispJanelas";
import {
   IndispModalProvider,
   useIndispModalActions,
   type IndispModalActions,
} from "@/app/(home)/ops/indisp/context/indispModalContext";
import type { CrewIndispList, IndispType } from "services/routes/indisps";

const tripulante = {
   trip: {
      id: 5,
      trig: "vrg",
      user: { id: 7, p_g: "2t", nome_guerra: "vargas" },
      cemal: null,
      data_ult_voo: null,
   },
   indisps: [],
   restricoes_derivadas: [],
   elegivel_desadaptacao: false,
} as unknown as CrewIndispList;

const registro: IndispType = {
   id: 42,
   mtv: "fer",
   date_start: "2026-09-11",
   date_end: "2026-09-13",
   obs: "Detalhes",
};

let acoes: IndispModalActions;
function Gatilhos() {
   acoes = useIndispModalActions();
   return (
      <div tabIndex={0} aria-label="Grade de indisponibilidades">
         <button type="button" tabIndex={-1}>
            vaga
         </button>
      </div>
   );
}

function montar() {
   const client = queryClientDoApp();
   const invalidar = vi.spyOn(client, "invalidateQueries");
   render(
      <QueryClientProvider client={client}>
         <IndispModalProvider>
            <Gatilhos />
            <IndispJanelas />
         </IndispModalProvider>
      </QueryClientProvider>
   );
   return { invalidar };
}

const abrir = (alvo: Partial<Parameters<IndispModalActions["openForm"]>[0]>) =>
   waitFor(() =>
      acoes.openForm({ trip: tripulante.trip, indisp: null, ...alvo })
   );
const campo = (rotulo: string) =>
   screen.getByLabelText(rotulo) as HTMLInputElement;
const mudar = (rotulo: string, value: string) =>
   fireEvent.change(campo(rotulo), { target: { value } });
const clicar = (name: string) =>
   fireEvent.click(screen.getByRole("button", { name }), { detail: 0 });
const botao = (name: string) => screen.queryByRole("button", { name });
const esc = () =>
   fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
   });

beforeEach(() => {
   sessao.userId = 1;
   sessao.roles = ["admin"];
   sessao.perms = [];
   api.getIndispByUser.mockResolvedValue([registro]);
   api.getIndispLogs.mockResolvedValue([]);
   api.addIndisp.mockResolvedValue("ok");
   api.updateIndisp.mockResolvedValue("ok");
   api.deleteIndisp.mockResolvedValue("ok");
});
afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

describe("formulário de indisponibilidade", () => {
   it("marca o motivo que falta e cria com o dia da vaga", async () => {
      montar();
      await abrir({ initialDate: "2026-09-11" });
      expect(campo("Início").value).toBe("2026-09-11");
      expect(campo("Fim").value).toBe("2026-09-11");
      screen.getByText("1 dia");

      clicar("Salvar");
      await screen.findByText("Escolha um motivo");
      expect(campo("Motivo").getAttribute("aria-invalid")).toBe("true");
      expect(api.addIndisp).not.toHaveBeenCalled();

      mudar("Motivo", "pes");
      mudar("Observações", "   ");
      clicar("Salvar");
      await waitFor(() => expect(api.addIndisp).toHaveBeenCalled());
      expect(api.addIndisp.mock.calls[0][0]).toEqual({
         mtv: "pes",
         date_start: "2026-09-11",
         date_end: "2026-09-11",
         obs: null,
         user_id: 7,
      });
      await waitFor(() =>
         expect(push).toHaveBeenCalledWith({
            message: "Indisponibilidade cadastrada.",
            type: "success",
         })
      );
   });

   it("leva o fim junto do início e recusa datas inválidas", async () => {
      montar();
      await abrir({ initialDate: "2026-09-11" });
      mudar("Início", "2026-10-01");
      expect(campo("Fim").value).toBe("2026-10-01");
      expect(campo("Fim").min).toBe("2026-10-01");
      mudar("Fim", "2026-10-20");
      screen.getByText("20 dias");

      mudar("Motivo", "pes");
      mudar("Fim", "2026-09-10");
      expect(screen.queryByText(/ dias?$/)).toBeNull();
      clicar("Salvar");
      await screen.findByText("Fim antes do início");

      mudar("Início", "");
      await screen.findByText("Informe a data");
      mudar("Início", "0002-09-11");
      await screen.findByText("Confira o ano");
      expect(api.addIndisp).not.toHaveBeenCalled();
   });

   it("edita enviando só o que mudou", async () => {
      montar();
      await abrir({ indisp: registro });
      expect(botao("Salvar")).toHaveProperty("disabled", true);
      mudar("Fim", "2026-09-20");
      clicar("Salvar");
      await waitFor(() => expect(api.updateIndisp).toHaveBeenCalled());
      expect(api.updateIndisp.mock.calls[0][0]).toEqual({
         id: 42,
         date_end: "2026-09-20",
      });
   });

   it("manda null na observação apagada e relê após recusa", async () => {
      api.updateIndisp.mockRejectedValue(new Error("recusado"));
      const { invalidar } = montar();
      await abrir({ indisp: registro });
      mudar("Observações", "");
      clicar("Salvar");
      await waitFor(() => expect(invalidar).toHaveBeenCalled());
      expect(api.updateIndisp.mock.calls[0][0]).toEqual({ id: 42, obs: null });
      screen.getByRole("dialog");
   });

   it("exclui com confirmação e leva o foco à grade", async () => {
      montar();
      await abrir({ indisp: registro });
      clicar("Excluir");
      screen.getByText("Férias, de 11/09/2026 a 13/09/2026.");
      // A confirmação esconde a janela de baixo: só sobra o botão dela.
      clicar("Excluir");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.deleteIndisp).toHaveBeenCalledWith(42);
      await waitFor(() =>
         expect(document.activeElement?.getAttribute("aria-label")).toBe(
            "Grade de indisponibilidades"
         )
      );
   });

   it("exclusão recusada mantém a janela e relê", async () => {
      api.deleteIndisp.mockRejectedValue(
         new Error("Indisponibilidade já excluída")
      );
      const { invalidar } = montar();
      await abrir({ indisp: registro });
      clicar("Excluir");
      // A confirmação esconde a janela de baixo: só sobra o botão dela.
      clicar("Excluir");
      await waitFor(() => expect(invalidar).toHaveBeenCalled());
      expect(push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "error" })
      );
      screen.getByRole("button", { name: "Salvar" });
   });

   it("aberto pela vaga, o foco volta para a grade", async () => {
      montar();
      await waitFor(() => screen.getByText("vaga").focus());
      await abrir({});
      clicar("Cancelar");
      await waitFor(() =>
         expect(document.activeElement?.getAttribute("aria-label")).toBe(
            "Grade de indisponibilidades"
         )
      );
   });

   it("dono sem perfil grava, exclui e vê o histórico", async () => {
      sessao.roles = [];
      sessao.userId = 7;
      montar();
      await abrir({ indisp: registro });
      screen.getByRole("button", { name: "Salvar" });
      screen.getByRole("button", { name: "Excluir" });
      screen.getByText("Histórico");
   });

   it("só com delete: exclui, sem editar nem ver histórico", async () => {
      sessao.roles = ["x"];
      sessao.perms = [{ resource: "ops.indisp", name: "delete" }];
      montar();
      await abrir({ indisp: registro });
      expect(botao("Salvar")).toBeNull();
      screen.getByRole("button", { name: "Excluir" });
      expect(campo("Motivo").matches(":disabled")).toBe(true);
      expect(screen.queryByText("Histórico")).toBeNull();
      expect(api.getIndispLogs).not.toHaveBeenCalled();
   });

   it("em consulta, o histórico aceita nova tentativa", async () => {
      sessao.roles = ["x"];
      sessao.perms = [{ resource: "ops.indisp", name: "view" }];
      api.getIndispLogs.mockRejectedValue(new Error("falhou"));
      montar();
      await abrir({ indisp: registro });
      screen.getByText("Consultar indisponibilidade");
      screen.getByText("Registro disponível apenas para consulta.");
      expect(botao("Salvar")).toBeNull();
      expect(botao("Excluir")).toBeNull();

      const nova = await screen.findByRole("button", {
         name: "Tentar novamente",
      });
      expect(nova.matches(":disabled")).toBe(false);
      api.getIndispLogs.mockClear();
      fireEvent.click(nova);
      await waitFor(() => expect(api.getIndispLogs).toHaveBeenCalled());
   });

   it("readOnly de quem abre trava mesmo o administrador", async () => {
      montar();
      await abrir({ indisp: registro, readOnly: true });
      expect(botao("Salvar")).toBeNull();
      expect(botao("Excluir")).toBeNull();
   });
});

describe("janela do tripulante", () => {
   const abrirLista = async () => {
      montar();
      await waitFor(() => acoes.openTrip(tripulante));
      await screen.findByRole("button", { name: /^Abrir Férias/ });
   };
   const filtros = () => api.getIndispByUser.mock.lastCall![1];

   it("começa sem Até, que leva o De junto e pode ser esvaziado", async () => {
      await abrirLista();
      expect(filtros().date_to).toBeUndefined();
      expect(campo("Até").value).toBe("");

      mudar("De", "2026-09-01");
      await waitFor(() => expect(filtros().date_from).toBe("2026-09-01"));
      mudar("Até", "2026-09-05");
      await waitFor(() => expect(filtros().date_to).toBe("2026-09-05"));

      mudar("De", "2026-09-20");
      await waitFor(() => expect(filtros().date_to).toBe("2026-09-20"));
      expect(campo("Até").value).toBe("2026-09-20");

      // Antes do De não vira consulta, e a saída do campo desfaz.
      mudar("Até", "2026-09-02");
      fireEvent.blur(campo("Até"));
      expect(campo("Até").value).toBe("2026-09-20");
      expect(filtros().date_to).toBe("2026-09-20");

      mudar("Até", "");
      await waitFor(() => expect(filtros().date_to).toBeUndefined());
      expect(campo("Até").value).toBe("");
   });

   it("a linha traz a observação inteira na dica", async () => {
      await abrirLista();
      expect(screen.getByRole("button", { name: /^Abrir Férias/ }).title).toBe(
         "Férias: Detalhes"
      );
   });

   it("vazio com filtro oferece limpar", async () => {
      await abrirLista();
      api.getIndispByUser.mockResolvedValue([]);
      mudar("Motivo", "pes");
      await screen.findByText(
         "Nenhuma indisponibilidade encontrada com os filtros aplicados"
      );
      clicar("Limpar filtros");
      expect(campo("Motivo").value).toBe("");
      expect(document.activeElement).toBe(campo("De"));
   });

   it("o vazio de um filtro não vale para o seguinte", async () => {
      await abrirLista();
      api.getIndispByUser.mockResolvedValue([]);
      mudar("Motivo", "pes");
      await screen.findByText(/^Nenhuma indisponibilidade/);

      api.getIndispByUser.mockReturnValue(new Promise(() => {}));
      mudar("Motivo", "svc");
      await screen.findByText("Carregando registros…");
      expect(screen.queryByText(/^Nenhuma indisponibilidade/)).toBeNull();
   });

   it("Esc fecha só o formulário aberto sobre a lista", async () => {
      await abrirLista();
      clicar("Abrir Férias, 11/09/26 a 13/09/26");
      await screen.findByText("Editar indisponibilidade");
      const janelas = screen.getAllByRole("dialog", { hidden: true });
      expect(janelas).toHaveLength(2);

      esc();
      await waitFor(() =>
         expect(screen.queryByText("Editar indisponibilidade")).toBeNull()
      );
      const lista = screen.getByRole("dialog");
      within(lista).getByText("Indisponibilidades");
      await waitFor(() =>
         expect(lista.contains(document.activeElement)).toBe(true)
      );
   });
});
