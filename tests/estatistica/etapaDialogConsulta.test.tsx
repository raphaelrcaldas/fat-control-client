// @vitest-environment jsdom

// O detalhe da etapa com o cache de verdade: só a chamada à API é simulada.

import { afterEach, beforeEach, expect, it, vi } from "vitest";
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
   EtapaItem,
   MissaoComEtapas,
} from "services/routes/estatistica/etapas";

const m = vi.hoisted(() => ({ getMissao: vi.fn() }));
vi.mock("services/routes/estatistica/etapas", async (original) => ({
   ...(await original<typeof import("services/routes/estatistica/etapas")>()),
   getMissao: m.getMissao,
}));
vi.mock("@/hooks/queries", () => ({
   useFuncoes: () => ({
      codigos: ["pil"],
      colors: () => ({ text: "" }),
      label: (f: string) => f,
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { EtapasTable } from "@/app/(home)/estatistica/etapas/components/EtapasTable";
import { ApiError } from "services/Api";
import { TripulacaoPorFuncao } from "@/app/(home)/estatistica/etapas/components/TripulacaoPorFuncao";
import { etapaKeys, missaoEtpKeys } from "@/hooks/queries/useEtapas";

const etapa = (id: number, extra: Partial<EtapaItem> = {}) =>
   ({
      id,
      data: `2026-12-${10 + id}`,
      origem: "SBAF",
      destino: "SBGL",
      dep: "10:00:00",
      arr: "11:00:00",
      tvoo: 60,
      anv: "2857",
      pousos: 1,
      sagem: true,
      parte1: true,
      oi_etapas: [],
      tripulantes: [],
      pqd: [],
      revo: [],
      heavy_cds: [],
      ...extra,
   }) as unknown as EtapaItem;
const missao = (...etapas: EtapaItem[]) =>
   ({ id: 7, titulo: "196", obs: null, etapas }) as unknown as MissaoComEtapas;

let cliente: QueryClient;
const tela = (lista: MissaoComEtapas) => (
   <QueryClientProvider client={cliente}>
      <EtapasTable
         missoes={[lista]}
         selectedIds={new Set()}
         onToggleEtapa={() => {}}
         onToggleMissao={() => {}}
         onToggleAll={() => {}}
      />
   </QueryClientProvider>
);
const clicar = (el: Element) => act(async () => void fireEvent.click(el));
const botao = (name: string | RegExp) => screen.getByRole("button", { name });
const abrir = () => clicar(botao(/Ver detalhes.*11\/12/));
const janela = () => screen.queryByRole("dialog");

beforeEach(() => {
   m.getMissao.mockReset();
   cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => {
   cleanup();
   cliente.clear();
});

it("reaberto depois de uma edição, não mostra a cópia antiga", async () => {
   m.getMissao.mockResolvedValueOnce(missao(etapa(1, { sagem: false })));
   const { rerender } = render(tela(missao(etapa(1, { sagem: false }))));
   await abrir();
   await screen.findByText("Etapa 1 de 1");
   await clicar(botao("Fechar"));
   await waitFor(() =>
      expect(cliente.getQueryData(missaoEtpKeys.consulta(7))).toBeUndefined()
   );

   m.getMissao.mockReturnValue(new Promise(() => {}));
   rerender(tela(missao(etapa(1))));
   await abrir();
   const j = within(janela()!);
   expect(j.queryByText(/SAGEM/)).toBeNull();
   expect(j.getByText("Carregando a missão…")).not.toBeNull();
});

it("etapa que já não está na missão: avisa e atualiza a lista", async () => {
   m.getMissao.mockResolvedValue(missao(etapa(2)));
   const invalidar = vi.spyOn(cliente, "invalidateQueries");
   const { rerender } = render(tela(missao(etapa(1), etapa(2))));
   await abrir();
   await screen.findByText(/Esta etapa não está mais na missão/);

   await clicar(botao("Atualizar a lista"));
   expect(invalidar).toHaveBeenCalledWith({ queryKey: etapaKeys.lists() });
   rerender(tela(missao(etapa(2))));
   expect(janela()).toBeNull();
});

it("missão excluída: avisa sem oferecer nova tentativa", async () => {
   m.getMissao.mockRejectedValue(
      new ApiError("Missão não encontrada", null, 404)
   );
   render(tela(missao(etapa(1))));
   await abrir();
   await screen.findByText(/Esta missão não existe mais/);
   expect(
      screen.queryByRole("button", { name: "Tentar novamente" })
   ).toBeNull();
   expect(within(janela()!).queryByRole("link", { name: "Editar" })).toBeNull();

   // Nada muda na lista: seguir aberta depois de pedir é falha, e ela é dita.
   await clicar(botao("Atualizar a lista"));
   expect(
      screen.getByText(/Não foi possível atualizar a lista/)
   ).not.toBeNull();
});

it("etapa fora do filtro excluída enquanto aberta: fecha", async () => {
   m.getMissao.mockResolvedValueOnce(missao(etapa(1), etapa(2)));
   render(tela(missao(etapa(1))));
   await abrir();
   await screen.findByText("Etapa 1 de 2");
   await clicar(botao("Próxima etapa"));
   expect(screen.getByText("Etapa 2 de 2")).not.toBeNull();

   m.getMissao.mockResolvedValue(missao(etapa(1)));
   await act(() => cliente.invalidateQueries());
   await waitFor(() => expect(janela()).toBeNull());
});

it("a nova tentativa mantém o aviso, e a missão completa ao chegar", async () => {
   m.getMissao.mockRejectedValueOnce(new Error("x"));
   render(tela(missao(etapa(1))));
   await abrir();
   let responder: (v: MissaoComEtapas) => void;
   m.getMissao.mockReturnValue(new Promise((r) => (responder = r)));

   const tentar = await screen.findByRole("button", {
      name: "Tentar novamente",
   });
   tentar.focus();
   await clicar(tentar);
   expect(botao("Tentar novamente")).toBe(tentar);
   await waitFor(() =>
      expect(tentar.getAttribute("aria-disabled")).toBe("true")
   );
   expect(document.contains(tentar)).toBe(true);

   responder!(missao(etapa(1), etapa(2)));
   await screen.findByText("Etapa 1 de 2");
   expect(screen.queryByRole("alert")).toBeNull();
   // As setas seguem valendo: o foco não saiu da janela.
   expect(janela()!.contains(document.activeElement)).toBe(true);
});

it("atualização que falha com a missão em tela: só um aviso", async () => {
   m.getMissao.mockResolvedValueOnce(missao(etapa(1), etapa(2)));
   render(tela(missao(etapa(1))));
   await abrir();
   await screen.findByText("Etapa 1 de 2");
   m.getMissao.mockRejectedValue(new Error("x"));
   await act(() => cliente.invalidateQueries());
   await screen.findByText("Não foi possível atualizar a missão");
   expect(within(janela()!).getAllByRole("status")).toHaveLength(1);
   expect(screen.getByText("Etapa 1 de 2")).not.toBeNull();
});

it("tripulação: um bloco por função, e o repetido não sobra na etapa seguinte", () => {
   const trip = (trip_id: number, trig: string, func: string) =>
      ({
         trip_id,
         trig,
         func,
         func_bordo: "",
         p_g: "cp",
         nome_guerra: trig,
      }) as EtapaItem["tripulantes"][number];
   const { container, rerender } = render(
      <TripulacaoPorFuncao
         tripulantes={[
            trip(9, "zzz", "antiga"),
            trip(1, "aaa", "pil"),
            trip(1, "aaa", "pil"),
         ]}
      />
   );
   // Função fora do catálogo aparece, no fim.
   expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "pil2",
      "antiga1",
   ]);

   rerender(
      <TripulacaoPorFuncao
         tripulantes={[trip(2, "bbb", "pil"), trip(3, "ccc", "pil")]}
      />
   );
   expect(container.textContent).not.toContain("aaa");
   expect(screen.getAllByRole("listitem")).toHaveLength(2);
});
