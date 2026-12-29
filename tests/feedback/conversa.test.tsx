// @vitest-environment jsdom

import { Suspense } from "react";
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
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const { api, push } = vi.hoisted(() => ({
   api: {
      getFeedbacks: vi.fn(),
      getFeedback: vi.fn(),
      updateFeedback: vi.fn(),
      deleteFeedback: vi.fn(),
      enviarMensagemAdmin: vi.fn(),
      getMeusFeedbacks: vi.fn(),
      getMeuFeedback: vi.fn(),
      enviarMensagem: vi.fn(),
   },
   push: vi.fn(),
}));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/feedback")
);
vi.mock("services/routes/feedbacks", async (original) => ({
   ...(await original<object>()),
   ...api,
}));
vi.mock("@/hooks/queries", async () => ({
   ...(await import("@/hooks/queries/useFeedbacks")),
   TIPOS_AVISO_ADMIN: [],
   TIPOS_AVISO_AUTOR: [],
   useAvisosNaoLidosDeFeedback: () => new Map(),
   useMarcarConversaLida: () => {},
}));
vi.mock("@/hooks/queries/useTenants", () => ({
   useTenants: () => ({ data: [] }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import AdminPage from "@/app/(home)/admin/feedback/page";
import MeusPage from "@/app/(home)/feedback/page";
import { ApiError } from "services/Api";

const feedback = (id: number, titulo: string, status = "aberto") => ({
   id,
   user_id: 1,
   uae: "11gt",
   tipo: "sugestao",
   titulo,
   descricao: `Abertura de ${titulo}`,
   rota: null,
   status,
   origem: "client",
   created_at: "2026-10-01T12:00:00Z",
   autor: { id: 1, p_g: "2s", nome_guerra: "fulano" },
   total_mensagens: 0,
   ultima_mensagem: null,
   ultima_atividade: "2026-10-01T12:00:00Z",
});
const A = feedback(1, "Primeiro");
const B = feedback(2, "Segundo", "concluido");

let client: QueryClient;
function montar(Tela: () => React.ReactNode, query = "") {
   reiniciar(query);
   client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
   });
   render(
      <QueryClientProvider client={client}>
         <Suspense>
            <Tela />
         </Suspense>
      </QueryClientProvider>
   );
}
const janela = () => screen.getByRole("dialog");
const botao = (name: string | RegExp) =>
   within(janela()).getByRole("button", { name });
const campo = () => within(janela()).getByRole<HTMLTextAreaElement>("textbox");
const digitar = (value: string) =>
   fireEvent.change(campo(), { target: { value } });
/** Abre pela linha da lista (a primeira: a do celular). */
async function abrir(titulo: string) {
   const linha = (
      await screen.findAllByRole("button", { name: new RegExp(titulo) })
   )[0];
   await act(async () => {
      fireEvent.click(linha);
   });
   await comitarEAguardar();
   await screen.findByRole("dialog");
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
}

beforeEach(() => {
   vi.clearAllMocks();
   api.getFeedbacks.mockResolvedValue([A, B]);
   api.getMeusFeedbacks.mockResolvedValue([A, B]);
   api.getFeedback.mockResolvedValue({ ...A, eventos: [] });
   api.getMeuFeedback.mockResolvedValue({ ...A, eventos: [] });
});
afterEach(cleanup);

describe("caixa da administração", () => {
   it("abre em Aguardando, com abas só para o que existe", async () => {
      montar(AdminPage);
      await screen.findByRole("tab", { name: "Aguardando 1" });
      expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
         "Aguardando 1",
         "Abertos 1",
         "Concluídos 1",
         "Todos 2",
      ]);
      expect(screen.queryByText("Segundo")).toBeNull();
      expect(screen.queryByText("Aguarda resposta")).toBeNull();
      fireEvent.click(screen.getByRole("tab", { name: "Todos 2" }));
      expect(screen.getAllByText("Aguarda resposta").length).toBeGreaterThan(0);
   });

   it("o botão diz o que grava, e a falha não perde o texto", async () => {
      api.enviarMensagemAdmin.mockResolvedValue({
         ok: false,
         message: "Falhou",
      });
      montar(AdminPage);
      await abrir("Primeiro");
      fireEvent.change(within(janela()).getByLabelText("Situação"), {
         target: { value: "aceito" },
      });
      botao("Atualizar situação");
      digitar("Vamos fazer");
      fireEvent.click(botao("Enviar e marcar como Aceito"));
      fireEvent.keyDown(campo(), { key: "Enter", ctrlKey: true });

      await waitFor(() =>
         expect(push).toHaveBeenCalledWith({
            type: "error",
            message: "Falhou",
         })
      );
      expect(api.enviarMensagemAdmin).toHaveBeenCalledOnce();
      expect(api.enviarMensagemAdmin).toHaveBeenCalledWith(1, {
         texto: "Vamos fazer",
         status: "aceito",
      });
      expect(campo().value).toBe("Vamos fazer");
   });

   it("mostra quem da administração respondeu; ao autor, só o outro lado", async () => {
      const conversa = {
         ...A,
         eventos: [
            {
               id: 5,
               tipo: "mensagem",
               texto: "Vamos ver",
               status: null,
               autor: { id: 9, p_g: "1s", nome_guerra: "beltrano" },
               do_autor: false,
               created_at: "2026-10-02T12:00:00Z",
            },
            {
               id: 6,
               tipo: "status",
               texto: null,
               status: "aceito",
               autor: { id: 9, p_g: "1s", nome_guerra: "beltrano" },
               do_autor: false,
               created_at: "2026-10-02T12:01:00Z",
            },
         ],
      };
      api.getFeedback.mockResolvedValue(conversa);
      api.getMeuFeedback.mockResolvedValue(conversa);
      const balao = (texto: string) =>
         screen.getByText(texto).closest("li")!.textContent;

      montar(AdminPage);
      await abrir("Primeiro");
      expect(balao("Vamos ver")).toMatch(/^1s beltrano/);
      expect(screen.getByText(/^Situação alterada para/).textContent).toMatch(
         /para Aceito · 1s beltrano · /
      );
      cleanup();

      montar(MeusPage);
      await abrir("Primeiro");
      expect(balao("Vamos ver")).toMatch(/^1s beltrano/);
      expect(
         within(screen.getByRole("list", { name: "Conversa" }))
            .getByText("Abertura de Primeiro")
            .closest("li")!.textContent
      ).toMatch(/^Abertura/);
   });

   it("endereço na mensagem vira link; o resto continua texto", async () => {
      const texto =
         "OM 015: https://fatcontrol.vercel.app/cegep/missoes/461\nVeja (http://exemplo.com/a?b=1&c=2), certo? javascript:alert(1) <b>x</b> https://\n“https://ex.com/1” https://ex.com/2… (https://ex.com/3_(b)).";
      const conversa = { ...A, descricao: texto, eventos: [] };
      api.getFeedback.mockResolvedValue(conversa);
      api.getMeuFeedback.mockResolvedValue(conversa);

      for (const Tela of [AdminPage, MeusPage]) {
         montar(Tela);
         await abrir("Primeiro");
         const lista = screen.getByRole("list", { name: "Conversa" });
         const links = within(lista).getAllByRole("link");
         expect(links.map((l) => l.getAttribute("href"))).toEqual([
            "https://fatcontrol.vercel.app/cegep/missoes/461",
            "http://exemplo.com/a?b=1&c=2",
            "https://ex.com/1",
            "https://ex.com/2",
            "https://ex.com/3_(b)",
         ]);
         for (const l of links) {
            expect(l.getAttribute("target")).toBe("_blank");
            expect(l.getAttribute("rel")).toBe("noopener noreferrer");
         }
         expect(
            links[0].parentElement!.textContent!.replaceAll(
               " (em outra aba)",
               ""
            )
         ).toBe(
            "OM 015: fatcontrol.vercel.app/cegep/missoes/461\nVeja (exemplo.com/a?b=1&c=2), certo? javascript:alert(1) <b>x</b> https://\n“ex.com/1” ex.com/2… (ex.com/3_(b))."
         );
         cleanup();
      }
   });

   it("fechar com texto pergunta antes de descartar", async () => {
      montar(AdminPage);
      await abrir("Primeiro");
      digitar("rascunho");
      fireEvent.click(botao("Fechar"));
      screen.getByRole("dialog", { name: "Descartar mensagem?" });
      expect(escritas).toHaveLength(1);
      await act(async () => {
         fireEvent.click(screen.getByRole("button", { name: "Descartar" }), {
            detail: 0,
         });
      });
      await comitarEAguardar();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("excluir limpa a URL, sem avisar que não achou", async () => {
      api.deleteFeedback.mockImplementation(async () => {
         api.getFeedbacks.mockResolvedValue([B]);
         return { ok: true };
      });
      montar(AdminPage);
      await abrir("Primeiro");
      fireEvent.click(botao("Excluir feedback"));
      fireEvent.click(screen.getByRole("button", { name: "Excluir" }), {
         detail: 0,
      });
      await waitFor(() => expect(escritas.at(-1)).toBe("/feedback"));
      await comitarEAguardar();

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      // o foco na lista é conferido no navegador: no jsdom a ordem é outra
      expect(push.mock.calls).toEqual([
         [{ type: "success", message: "Feedback excluído" }],
      ]);
   });

   it("id que a caixa não tem avisa e limpa a URL", async () => {
      montar(AdminPage, "id=99");
      await waitFor(() => expect(escritas).toEqual(["/feedback"]));
      expect(push).toHaveBeenCalledOnce();
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("lista antiga que não se atualiza não acusa exclusão", async () => {
      montar(AdminPage, "id=1");
      await screen.findByRole("dialog");
      api.getFeedbacks.mockRejectedValue(new Error("fora"));
      await act(async () => {
         client.setQueriesData({ queryKey: ["feedbacks"] }, (atual: unknown) =>
            Array.isArray(atual) ? [B] : atual
         );
         await client.invalidateQueries();
      });
      await screen.findByText("Não foi possível atualizar a caixa");
      // o 1 já não está na lista em cache, e ninguém sabe se foi excluído
      expect(push).not.toHaveBeenCalled();
      expect(escritas).toEqual([]);
   });

   it("falha sem dado não vira caixa vazia", async () => {
      api.getFeedbacks.mockRejectedValue(new Error("fora"));
      montar(AdminPage);
      await screen.findByText("Não foi possível carregar os feedbacks");
      expect(screen.queryByText("Nenhum feedback recebido")).toBeNull();
   });
});

describe("meus feedbacks", () => {
   const enviar = (texto: string) => {
      digitar(texto);
      fireEvent.click(botao("Enviar"));
   };

   it("falha: o balão oferece repetir, e outra mensagem não o apaga", async () => {
      api.enviarMensagem.mockRejectedValue(new ApiError("x", undefined, 500));
      montar(MeusPage);
      await abrir("Primeiro");
      enviar("primeira");
      await screen.findByRole("button", { name: "Tentar de novo" });
      enviar("segunda");
      // a que não saiu volta ao campo
      expect(campo().value).toBe("primeira");
      await screen.findByText("segunda");
      digitar("");
      fireEvent.click(botao("Fechar"));
      screen.getByRole("dialog", { name: "Descartar mensagem?" });
   });

   it("encerrada durante o envio troca o campo pelo aviso", async () => {
      api.enviarMensagem.mockImplementation(async () => {
         api.getMeuFeedback.mockResolvedValue({
            ...A,
            status: "concluido",
            eventos: [],
         });
         throw new ApiError("Encerrado", undefined, 409);
      });
      montar(MeusPage);
      await abrir("Primeiro");
      enviar("tarde");

      await screen.findByText(/Conversa encerrada/);
      screen.getByText("Não enviada — conversa encerrada");
      expect(screen.queryByRole("textbox")).toBeNull();
      botao("Novo feedback");
   });

   it("encerrada por outra pessoa não esconde o que se digitava", async () => {
      montar(MeusPage);
      await abrir("Primeiro");
      digitar("quase pronto");
      api.getMeuFeedback.mockResolvedValue({
         ...A,
         status: "concluido",
         eventos: [],
      });
      await act(() => client.invalidateQueries());
      await screen.findByText(/Conversa encerrada/);
      screen.getByText("quase pronto", { exact: false });
   });

   it("id inválido abre o não encontrado, sem requisição", async () => {
      montar(MeusPage, "id=abc");
      await screen.findByText("Feedback não encontrado");
      expect(api.getMeuFeedback).not.toHaveBeenCalled();
   });
});
