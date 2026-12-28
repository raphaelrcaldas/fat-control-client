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
import { ApiError } from "services/Api";
import type { RelatorioVoo } from "services/routes/estatistica/relatoriosVoo";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";
import RelatoriosVooPage from "@/app/(home)/estatistica/relatorios-voo/page";

const { api, perms, frota } = vi.hoisted(() => ({
   frota: {
      data: undefined as { matricula: string }[] | undefined,
      isError: false,
      refetch: vi.fn(),
   },
   api: {
      listarRelatoriosDoPeriodo: vi.fn(),
      urlDoArquivo: vi.fn(),
      atualizarObservacao: vi.fn(),
      excluirRelatorio: vi.fn(),
      enviarRelatorio: vi.fn(),
   },
   perms: new Set<string>(),
}));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/relatorios-voo"
   )
);
vi.mock("services/routes/estatistica/relatoriosVoo", async (original) => ({
   ...(await original<object>()),
   ...api,
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: (_: string, p: string) => perms.has(p) }),
   PermBased: ({
      requiredPerm,
      children,
   }: {
      requiredPerm: string;
      children: React.ReactNode;
   }) => (perms.has(requiredPerm) ? children : null),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => frota,
}));

const rel = (id: number, extra: Partial<RelatorioVoo> = {}): RelatorioVoo => ({
   id,
   anv: "2858",
   data: "2026-12-27",
   seq: 1,
   file_path: `11gt/2026/2858_${id}.pdf`,
   file_name: "scan.pdf",
   file_size: 1000,
   num_paginas: 3,
   obs: "Traslado",
   uploaded_by: 1,
   uploaded_by_p_g: "1s",
   uploaded_by_nome_guerra: "silva",
   created_at: "2026-12-27T18:32:00Z",
   ...extra,
});

const PERIODO = "data_ini=2026-12-14&data_fim=2026-12-28";
let itens: RelatorioVoo[];
let larga: boolean;

beforeEach(() => {
   vi.useFakeTimers({ toFake: ["Date"] });
   vi.setSystemTime(new Date(2026, 11, 28, 12));
   itens = [
      rel(2),
      rel(1, { seq: 2, obs: null, num_paginas: null, anv: "2855" }),
   ];
   larga = true;
   Object.assign(frota, { data: [{ matricula: "2853" }], isError: false });
   frota.refetch.mockReset();
   perms.clear();
   ["view", "create", "update", "delete"].forEach((p) => perms.add(p));
   window.matchMedia = () =>
      ({
         matches: larga,
         addEventListener: () => {},
         removeEventListener: () => {},
      }) as unknown as MediaQueryList;
   Object.values(api).forEach((f) => f.mockReset());
   api.listarRelatoriosDoPeriodo.mockImplementation(
      async ({ anv }: { anv?: string }) => ({
         itens: itens.filter((r) => !anv || r.anv === anv),
         contagem_por_anv: itens.reduce<Record<string, number>>(
            (c, r) => ({ ...c, [r.anv]: (c[r.anv] ?? 0) + 1 }),
            {}
         ),
         truncado: false,
      })
   );
   api.urlDoArquivo.mockResolvedValue("https://exemplo.invalid/a.pdf");
   api.atualizarObservacao.mockResolvedValue(rel(2));
   api.excluirRelatorio.mockImplementation(async (id: number) => {
      itens = itens.filter((r) => r.id !== id);
   });
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

async function abrir(query = PERIODO) {
   reiniciar(query);
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <RelatoriosVooPage />
      </QueryClientProvider>
   );
   await waitFor(() =>
      expect(screen.queryByText(/^Carregando relatórios/)).toBeNull()
   );
}

const linha = (nome: RegExp) => screen.getByRole("button", { name: nome });
const aeronave = () =>
   screen.getByRole<HTMLSelectElement>("combobox", { name: "Aeronave" });
const ultima = () => new URLSearchParams(escritas.at(-1)?.split("?")[1]);

function digitarData(rotulo: string, valor: string) {
   const campo = screen.getByLabelText(rotulo);
   fireEvent.keyDown(campo, { key: "1" });
   fireEvent.change(campo, { target: { value: valor } });
   fireEvent.blur(campo);
}

describe("filtros", () => {
   it("aeronave grava na URL, limpa a seleção e aparece na hora", async () => {
      await abrir(`${PERIODO}&sel=2`);
      expect([...aeronave().options].map((o) => o.text)).toEqual([
         "Todas as aeronaves (2)",
         "2855 (1)",
         "2858 (1)",
      ]);
      fireEvent.change(aeronave(), { target: { value: "2855" } });
      expect(aeronave().value).toBe("2855");
      expect(ultima().get("anv")).toBe("2855");
      expect(ultima().get("sel")).toBeNull();
      await comitarEAguardar();
   });

   it("aeronave da URL sem relatório continua na lista e dá saída", async () => {
      await abrir(`${PERIODO}&anv=2899`);
      expect(aeronave().value).toBe("2899");
      screen.getByRole("option", { name: "2899 (0)" });
      fireEvent.click(
         screen.getByRole("button", { name: "Ver todas as aeronaves" })
      );
      expect(ultima().get("anv")).toBeNull();
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement?.contains(aeronave())).toBe(true);
   });

   it("data que inverte puxa a outra e limpa a seleção", async () => {
      await abrir(`${PERIODO}&sel=2`);
      digitarData("Data final", "2026-12-01");
      expect(ultima().get("data_ini")).toBe("2026-12-01");
      expect(ultima().get("data_fim")).toBe("2026-12-01");
      expect(ultima().get("sel")).toBeNull();
   });

   it("data futura vale hoje", async () => {
      await abrir("data_ini=2026-12-14&data_fim=2026-12-20");
      digitarData("Data final", "2027-03-01");
      expect(ultima().get("data_fim")).toBe("2026-12-28");
      await comitarEAguardar();
      expect(screen.getByLabelText<HTMLInputElement>("Data final").value).toBe(
         "2026-12-28"
      );
   });

   it("data futura com o fim já em hoje não mexe na URL nem fica no campo", async () => {
      await abrir(`${PERIODO}&sel=2`);
      await act(async () => digitarData("Data final", "2027-03-01"));
      expect(escritas).toEqual([]);
      expect(screen.getByLabelText<HTMLInputElement>("Data final").value).toBe(
         "2026-12-28"
      );
   });

   it.each([
      "",
      "data_ini=2026-02-30&data_fim=2026-12-28",
      "data_ini=2026-12-28&data_fim=2026-12-01",
   ])("URL '%s' cai nos últimos 15 dias", async (query) => {
      await abrir(query);
      expect(ultima().get("data_ini")).toBe("2026-12-14");
      expect(ultima().get("data_fim")).toBe("2026-12-28");
   });
});

describe("lista", () => {
   it("mostra 2º do dia, sem observação e omite páginas desconhecidas", async () => {
      await abrir();
      const segunda = linha(/2855/);
      expect(segunda.textContent).toContain("Sem observação");
      expect(segunda.textContent).toContain("2º do dia");
      expect(segunda.textContent).not.toContain("página");
      expect(linha(/^2858/).textContent).toContain("3 páginas · 1s silva");
      expect(linha(/^2858/).getAttribute("aria-current")).toBe("true");
   });
});

describe("janela abaixo de lg", () => {
   beforeEach(() => {
      larga = false;
   });

   it("sel abre a janela; sel inexistente não abre nada", async () => {
      await abrir(`${PERIODO}&sel=1`);
      screen.getByRole("dialog", { name: /2855 · Domingo/ });
      cleanup();
      await abrir(`${PERIODO}&sel=77`);
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("salva a observação uma vez só, inclusive ao fechar", async () => {
      await abrir(`${PERIODO}&sel=2`);
      const campo = screen.getByLabelText("Observação");
      fireEvent.change(campo, { target: { value: "Nova" } });
      await act(async () => {
         fireEvent.blur(campo);
         fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
      });
      expect(api.atualizarObservacao.mock.calls).toEqual([[2, "Nova"]]);
      expect(ultima().get("sel")).toBeNull();
   });

   it("Esc salva a observação que o blur não chegou a gravar", async () => {
      await abrir(`${PERIODO}&sel=2`);
      const campo = screen.getByLabelText("Observação");
      fireEvent.change(campo, { target: { value: "Nova" } });
      await act(async () => fireEvent.keyDown(campo, { key: "Escape" }));
      expect(api.atualizarObservacao.mock.calls).toEqual([[2, "Nova"]]);
   });

   it("Esc fecha só a confirmação; excluir fecha a janela sem perder o foco", async () => {
      await abrir(PERIODO);
      linha(/^2858/).focus();
      // `act` assíncrono: no síncrono o render suspenso se perde.
      await act(async () => fireEvent.click(linha(/^2858/)));
      await comitarEAguardar();

      fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
      const pergunta = await screen.findByRole("dialog", {
         name: "Excluir relatório",
      });
      fireEvent.keyDown(pergunta, { key: "Escape" });
      await waitFor(() =>
         expect(
            screen.queryByRole("dialog", { name: "Excluir relatório" })
         ).toBeNull()
      );
      screen.getByRole("dialog", { name: /2858 · Domingo/ });
      expect(escritas).toHaveLength(1);

      fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
      const outra = await screen.findByRole("dialog", {
         name: "Excluir relatório",
      });
      fireEvent.click(within(outra).getByRole("button", { name: "Excluir" }), {
         detail: 0,
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await comitarEAguardar();
      expect(api.excluirRelatorio).toHaveBeenCalledWith(2);
      expect(ultima().get("sel")).toBeNull();
      await waitFor(() =>
         expect(document.activeElement).not.toBe(document.body)
      );
   });
});

describe("painel no computador", () => {
   it("excluir o último relatório não deixa o foco no body", async () => {
      itens = [rel(2)];
      await abrir();
      fireEvent.click(
         screen.getByRole("button", { name: "Excluir relatório" })
      );
      const pergunta = await screen.findByRole("dialog");
      fireEvent.click(
         within(pergunta).getByRole("button", { name: "Excluir" }),
         { detail: 0 }
      );
      await screen.findByText("Nenhum relatório no período");
      await waitFor(() =>
         expect(document.activeElement).not.toBe(document.body)
      );
   });
});

describe("permissões", () => {
   it("só com view não envia, não edita nem exclui", async () => {
      perms.delete("create");
      perms.delete("update");
      perms.delete("delete");
      await abrir();
      expect(
         screen.queryByRole("button", { name: "Enviar relatórios" })
      ).toBeNull();
      expect(
         screen.queryByRole("button", { name: "Excluir relatório" })
      ).toBeNull();
      expect(
         screen.getByLabelText<HTMLInputElement>("Observação").disabled
      ).toBe(true);
   });
});

describe("envio em lote", () => {
   const pdf = (nome: string) =>
      new File(["x"], nome, { type: "application/pdf" });

   async function escolher(...nomes: string[]) {
      await abrir();
      fireEvent.click(
         screen.getByRole("button", { name: "Enviar relatórios" })
      );
      const janela = await screen.findByRole("dialog");
      fireEvent.change(within(janela).getByLabelText("Escolher PDFs"), {
         target: { files: nomes.map(pdf) },
      });
      return janela;
   }

   function preencher(nome: string) {
      fireEvent.change(screen.getByLabelText(`Aeronave de ${nome}`), {
         target: { value: "2853" },
      });
      fireEvent.change(screen.getByLabelText(`Dia do voo de ${nome}`), {
         target: { value: "2026-12-27" },
      });
   }

   // "Fechar" é o do rodapé, depois do X.
   const botao = (nome: string) =>
      screen.getAllByRole("button", { name: nome }).at(-1)!;

   it("separa pronto e inválido, e mostra o enviado e o 409", async () => {
      await escolher("a.pdf", "b.pdf", "c.jpg");
      expect(screen.queryByLabelText("Aeronave de c.jpg")).toBeNull();
      screen.getByText("Só PDF é aceito");
      preencher("a.pdf");
      preencher("b.pdf");
      api.enviarRelatorio.mockImplementation(async ({ file }) => {
         if (file.name === "a.pdf")
            return rel(9, { file_path: "11gt/2853_2026-12-27.pdf" });
         throw new ApiError(
            "duplicado",
            { anv: "2853", data: "2026-12-27" },
            409
         );
      });
      await act(async () => fireEvent.click(botao("Enviar 2")));
      screen.getByText("Enviado como 2853_2026-12-27.pdf");
      screen.getByText("2853 · 27/12/2026");
      screen.getByText("Já enviado como 2853 · Domingo, 27/12/2026");
      expect(screen.queryByLabelText("Remover a.pdf do lote")).toBeNull();
      // Sem nada por enviar, fecha direto.
      fireEvent.click(botao("Fechar"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("ano com dois dígitos não fica pronto", async () => {
      await escolher("a.pdf");
      preencher("a.pdf");
      fireEvent.change(screen.getByLabelText("Dia do voo de a.pdf"), {
         target: { value: "0026-12-27" },
      });
      screen.getByText("Dia inválido");
      expect(botao("Enviar 0")).toHaveProperty("disabled", true);
   });

   it("sem as aeronaves, avisa e tenta de novo", async () => {
      Object.assign(frota, { data: undefined, isError: true });
      await escolher("a.pdf");
      screen.getByText("Não foi possível carregar as aeronaves");
      fireEvent.click(botao("Tentar novamente"));
      expect(frota.refetch).toHaveBeenCalledTimes(1);
   });

   it("aberto pelo botão da tela vazia, que sai, devolve o foco à área", async () => {
      itens = [];
      await abrir();
      const doVazio = botao("Enviar relatórios");
      doVazio.focus();
      fireEvent.click(doVazio);
      const janela = await screen.findByRole("dialog");
      fireEvent.change(within(janela).getByLabelText("Escolher PDFs"), {
         target: { files: [pdf("a.pdf")] },
      });
      preencher("a.pdf");
      itens = [rel(9)];
      api.enviarRelatorio.mockResolvedValue(rel(9));
      await act(async () => fireEvent.click(botao("Enviar 1")));
      await waitFor(() => expect(doVazio.isConnected).toBe(false));
      fireEvent.click(botao("Fechar"));
      await waitFor(() =>
         expect(document.activeElement?.contains(linha(/^2858/))).toBe(true)
      );
      expect(document.activeElement).not.toBe(document.body);
   });

   it("reenvia a falha transitória", async () => {
      await escolher("a.pdf");
      preencher("a.pdf");
      api.enviarRelatorio.mockRejectedValueOnce(new ApiError("x", null, 503));
      await act(async () => fireEvent.click(botao("Enviar 1")));
      screen.getByText("Falhou — tente de novo");
      api.enviarRelatorio.mockResolvedValue(rel(9));
      await act(async () => fireEvent.click(botao("Reenviar 1")));
      expect(api.enviarRelatorio).toHaveBeenCalledTimes(2);
      screen.getByText("Enviado como 2858_9.pdf");
   });

   it("pergunta antes de descartar", async () => {
      await escolher("a.pdf");
      fireEvent.click(botao("Fechar"));
      const pergunta = await screen.findByRole("dialog", {
         name: "Descartar arquivos?",
      });
      fireEvent.click(
         within(pergunta).getByRole("button", { name: "Continuar" })
      );
      screen.getByLabelText("Aeronave de a.pdf");
      fireEvent.click(botao("Fechar"));
      fireEvent.click(
         within(
            await screen.findByRole("dialog", { name: "Descartar arquivos?" })
         ).getByRole("button", { name: "Descartar" }),
         { detail: 0 }
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("não fecha enquanto envia", async () => {
      const janela = await escolher("a.pdf");
      preencher("a.pdf");
      let soltar!: (r: RelatorioVoo) => void;
      api.enviarRelatorio.mockReturnValue(new Promise((ok) => (soltar = ok)));
      await act(async () => fireEvent.click(botao("Enviar 1")));
      expect(botao("Fechar")).toHaveProperty("disabled", true);
      fireEvent.keyDown(janela, { key: "Escape" });
      screen.getByRole("dialog", { name: "Enviar relatórios" });
      expect(screen.queryByText("Descartar arquivos?")).toBeNull();
      await act(async () => soltar(rel(9)));
   });
});
