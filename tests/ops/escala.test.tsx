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
import { addDays, dateToIso, todayIso } from "utils/dateHandler";

const m = vi.hoisted(() => ({
   url: "",
   replace: vi.fn(),
   escala: vi.fn(),
   tipos: vi.fn(),
   funcoes: vi.fn(),
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ replace: m.replace }),
   useSearchParams: () => new URLSearchParams(m.url),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("services/routes/ops/escala", () => ({
   getEscalaDisponiveis: m.escala,
}));
vi.mock("services/routes/quads", async (original) => ({
   ...(await original<object>()),
   getQuadsType: m.tipos,
}));
vi.mock("services/routes/funcs", async (original) => ({
   ...(await original<object>()),
   getFuncoesOrg: m.funcoes,
}));

import EscalaPage from "@/app/(home)/ops/escala/page";
import { montarEscala } from "@/app/(home)/ops/escala/utils/buildEscala";

const hoje = todayIso();
const dia = (n: number) => dateToIso(addDays(new Date(), n));

const trip = (id: number, trig: string | null, extra: object = {}) => ({
   id,
   user_id: id,
   nome_guerra: "fulano",
   p_g: "cp",
   trig,
   func: "pil",
   oper: "op",
   quads_count: 3,
   tvoo_year: 90,
   data_ult_voo: "2027-01-01",
   cemal_date: "2030-01-01",
   indisps: [],
   restricoes_derivadas: [],
   elegivel_desadaptacao: true,
   ...extra,
});
const restricao = (codigo: string, inicio: string, fim: string | null) => ({
   origem: codigo.startsWith("cemal")
      ? "cemal"
      : codigo === "operacao"
        ? "operacao"
        : "recencia_voo",
   codigo,
   inicio,
   fim,
   efeito: codigo === "desadaptacao" ? "aviso" : "bloqueio",
   ...(codigo === "operacao" && { rotulo: "TÁPIO", operacao_id: 1 }),
});

const montar = (trips: object[], date_end = "2027-01-10") =>
   montarEscala({
      date_start: "2027-01-01",
      date_end,
      sections: [{ func: "pil", trips }] as never,
   })[0];

describe("quem entra na escala", () => {
   it("operação que cruza o período impede, mesmo acabando antes do fim", () => {
      const secao = montar([
         trip(1, "MEI", {
            restricoes_derivadas: [
               restricao("operacao", "2027-01-02", "2027-01-05"),
            ],
         }),
         trip(2, "FOR", {
            restricoes_derivadas: [
               restricao("operacao", "2027-01-11", "2027-01-15"),
            ],
         }),
      ]);
      expect(secao.disponiveis.map((t) => t.trip.trig)).toEqual(["FOR"]);
      expect(secao.indisponiveis[0].motivos).toEqual([
         expect.objectContaining({
            label: "Operação TÁPIO",
            detalhe: "02/01 → 05/01",
         }),
      ]);
   });

   it("o primeiro e o último dia do período contam", () => {
      const op = (id: number, inicio: string, fim: string) =>
         trip(id, `T${id}`, {
            restricoes_derivadas: [restricao("operacao", inicio, fim)],
         });
      const secao = montar([
         op(1, "2026-12-20", "2027-01-01"),
         op(2, "2027-01-10", "2027-01-20"),
         op(3, "2026-12-20", "2026-12-31"),
      ]);
      expect(secao.indisponiveis.map((t) => t.trip.trig)).toEqual(["T1", "T2"]);
   });

   it("CEMAL que vence no período impede e não se repete na indisponibilidade", () => {
      const cemal = trip(1, "CEM", {
         cemal_date: "2027-01-09",
         restricoes_derivadas: [restricao("cemal_vencido", "2027-01-10", null)],
         indisps: [
            { mtv: "ins", date_start: "2027-01-02", date_end: "2027-01-12" },
            { mtv: "fer", date_start: "2027-01-02", date_end: "2027-01-12" },
         ],
      });
      expect(
         montar([cemal]).indisponiveis[0].motivos.map((x) => [
            x.label,
            x.detalhe,
         ])
      ).toEqual([
         ["CEMAL vencido", "09/01/27"],
         ["Férias", "02/01 → 12/01"],
      ]);
      // Vence no último dia: ainda vale, e a de CEMAL aparece.
      expect(
         montar([cemal], "2027-01-09").indisponiveis[0].motivos.map(
            (x) => x.label
         )
      ).toEqual(["CEMAL", "Férias"]);
   });

   it("desadaptação é aviso, e não impedimento", () => {
      const secao = montar([
         trip(1, "DES", {
            data_ult_voo: "2026-11-01",
            restricoes_derivadas: [
               restricao("desadaptacao", "2026-12-17", null),
            ],
         }),
      ]);
      expect(secao.disponiveis[0]).toMatchObject({
         desadaptado: true,
         diasSemVoar: 70,
      });
   });
});

describe("tela", () => {
   beforeEach(() => {
      vi.clearAllMocks();
      localStorage.clear();
      m.url = "";
      m.tipos.mockReset().mockResolvedValue([
         {
            id: 1,
            short: "sobr",
            long: "sobreaviso",
            types: [{ id: 1, short: "p", long: "preto" }],
         },
         {
            id: 2,
            short: "nasc",
            long: "nacional",
            types: [{ id: 25, short: "p", long: "preto" }],
         },
         {
            id: 4,
            short: "desloc",
            long: "deslocamento",
            types: [{ id: 14, short: "r", long: "revo" }],
         },
      ]);
      m.funcoes.mockReset().mockResolvedValue(
         [
            ["pil", "Piloto"],
            ["mc", "Mecânico"],
            ["lm", "Loadmaster"],
         ].map(([cod, nome_curto]) => ({
            cod,
            nome: nome_curto,
            nome_curto,
            cor: "blue",
            esporadica: false,
            posicoes: [],
         }))
      );
      m.escala.mockReset().mockImplementation(async (p) => ({
         ...p,
         sections: p.funcs.map((func: string) => ({
            func,
            trips: [
               trip(1, "AAA", { quads_count: 1 }),
               trip(2, null),
               trip(3, "BBB", {
                  indisps: [{ mtv: "lic", date_start: hoje, date_end: hoje }],
               }),
            ],
         })),
      }));
   });
   afterEach(cleanup);

   const abrir = async (url = "") => {
      m.url = url;
      render(
         <QueryClientProvider
            client={
               new QueryClient({
                  defaultOptions: { queries: { retry: false } },
               })
            }
         >
            <EscalaPage />
         </QueryClientProvider>
      );
      await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
   };
   const quadrinho = () =>
      screen.getByLabelText<HTMLSelectElement>(/^Quadrinho/, {
         selector: "select",
      });
   const clicar = (nome: string | RegExp) =>
      act(async () => {
         fireEvent.click(screen.getByRole("button", { name: nome }));
      });
   const pedido = () => m.escala.mock.lastCall?.[0];
   const COMPLETO = `date_start=${hoje}&date_end=${hoje}&tipo_quad_id=1&funcs=pil&sort=quads_asc`;

   it("só consulta com quadrinho e função, e a ordem é a do cadastro", async () => {
      await abrir();
      screen.getByText("Escolha o quadrinho e as funções");
      expect(
         [...quadrinho().options].map((o) => [
            o.closest("optgroup")?.label,
            o.text,
         ])
      ).toEqual([
         [undefined, "Selecione"],
         ["SOBREAVISO", "PRETO"],
         ["NACIONAL", "PRETO"],
      ]);
      await act(async () => {
         fireEvent.change(quadrinho(), { target: { value: "25" } });
      });
      screen.getByLabelText("Quadrinho · nacional");
      expect(m.escala).not.toHaveBeenCalled();
      await clicar("Loadmaster");
      await clicar("Piloto");
      expect(pedido()).toMatchObject({
         tipo_quad_id: 25,
         funcs: ["pil", "lm"],
         date_start: hoje,
      });
      expect(
         screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)
      ).toEqual(["Piloto", "Loadmaster"]);
      expect(m.replace.mock.lastCall?.[0]).toContain("funcs=pil%2Clm");
   });

   it("numera os disponíveis e abre os indisponíveis com o motivo", async () => {
      await abrir(COMPLETO);
      const nomes = within(await screen.findByRole("list")).getAllByRole(
         "listitem"
      );
      expect(nomes.map((n) => n.textContent)).toEqual([
         "1AAA1 quadrinho01:30 de voo no ano",
         "2—3 quadrinhos01:30 de voo no anofulano",
      ]);
      const botao = screen.getByRole("button", { name: "1 indisponível" });
      expect(botao.getAttribute("aria-expanded")).toBe("false");
      await clicar("1 indisponível");
      expect(screen.getAllByRole("list")[1].textContent).toContain("Licença");
   });

   it("quadrinho e função que não são opção não valem", async () => {
      await abrir(COMPLETO.replace("id=1", "id=14").replace("=pil", "=zz,mc"));
      expect(quadrinho().value).toBe("");
      screen.getByText("Escolha o quadrinho e as funções");
      expect(m.escala).not.toHaveBeenCalled();
      await act(async () => {
         fireEvent.change(quadrinho(), { target: { value: "1" } });
      });
      expect(pedido().funcs).toEqual(["mc"]);
   });

   it("período antigo ou inválido do link volta para hoje", async () => {
      await abrir(
         `${COMPLETO.replace(`start=${hoje}`, "start=2020-01-01").replace(`end=${hoje}`, "end=abc")}`
      );
      expect(pedido()).toMatchObject({ date_start: hoje, date_end: hoje });
   });

   it("a memória vale sem link, e a consulta sai uma vez, já conferida", async () => {
      localStorage.setItem(
         "escala.filters",
         JSON.stringify({
            date_start: dia(4),
            date_end: dia(1),
            tipo_quad_id: 1,
            funcs: ["lm", "zz", "pil"],
            sort: "horas_voo",
         })
      );
      await abrir();
      await screen.findAllByText("AAA");
      expect(m.escala.mock.calls.map(([p]) => p)).toEqual([
         {
            date_start: dia(4),
            date_end: dia(4),
            tipo_quad_id: 1,
            funcs: ["pil", "lm"],
            sort: "horas_voo",
         },
      ]);
   });

   it("o fim acompanha o início; fim antes do início e data passada são recusados", async () => {
      await abrir(COMPLETO);
      const digitar = async (rotulo: string, value: string) => {
         const campo = screen.getByLabelText<HTMLInputElement>(rotulo);
         await act(async () => {
            fireEvent.focus(campo);
            fireEvent.change(campo, { target: { value } });
            fireEvent.blur(campo);
         });
         return campo;
      };
      await digitar("Início", dia(5));
      expect(pedido()).toMatchObject({ date_start: dia(5), date_end: dia(5) });
      const fim = await digitar("Fim", dia(2));
      expect(fim.value).toBe(dia(5));
      expect((await digitar("Início", "2020-01-01")).value).toBe(dia(5));
      expect(pedido()).toMatchObject({ date_start: dia(5), date_end: dia(5) });
      // Nem o recusado nem o fim de antes ficam guardados sem aparecer.
      await digitar("Início", dia(1));
      expect(pedido()).toMatchObject({ date_start: dia(1), date_end: dia(5) });
      expect(fim.value).toBe(dia(5));
   });

   it("antecipar o período: o fim aceita o dia novo antes de o início chegar à tela", async () => {
      await abrir(COMPLETO);
      const [inicio, fim] = ["Início", "Fim"].map((r) =>
         screen.getByLabelText<HTMLInputElement>(r)
      );
      const escolher = (campo: HTMLInputElement, value: string) => {
         fireEvent.focus(campo);
         fireEvent.change(campo, { target: { value } });
         fireEvent.blur(campo);
      };
      await act(async () => escolher(inicio, dia(20)));
      // Num gesto só, sem render entre um e outro.
      await act(async () => {
         escolher(inicio, dia(2));
         fireEvent.focus(fim);
         expect(fim.min).toBe(hoje);
         escolher(fim, dia(4));
      });
      expect(pedido()).toMatchObject({ date_start: dia(2), date_end: dia(4) });
      expect(fim.value).toBe(dia(4));
   });

   it("data teclada só vale ao sair ou no Enter; a do calendário, na hora", async () => {
      await abrir(COMPLETO);
      await waitFor(() => expect(m.escala).toHaveBeenCalledTimes(1));
      vi.useFakeTimers();
      try {
         const campo = screen.getByLabelText<HTMLInputElement>("Início");
         const mudar = (value: string, key?: string) =>
            act(async () => {
               if (key) fireEvent.keyDown(campo, { key });
               else fireEvent.pointerDown(campo);
               fireEvent.change(campo, { target: { value } });
               await vi.advanceTimersByTimeAsync(5000);
            });
         fireEvent.focus(campo);
         // O ano ainda por corrigir não leva o fim junto.
         await mudar(dia(400), "2");
         await mudar(dia(3), "6");
         expect(m.escala).toHaveBeenCalledTimes(1);
         await act(async () => {
            fireEvent.keyDown(campo, { key: "Enter" });
         });
         expect(pedido()).toMatchObject({
            date_start: dia(3),
            date_end: dia(3),
         });
         // As setas no calendário passam por outros dias, e o Esc volta: o fim
         // continua o escolhido.
         await mudar(dia(9));
         expect(pedido()).toMatchObject({
            date_start: dia(9),
            date_end: dia(9),
         });
         expect(m.replace.mock.lastCall?.[0]).toContain(`date_end=${dia(9)}`);
         await mudar(hoje);
         expect(pedido()).toMatchObject({ date_start: hoje, date_end: hoje });
      } finally {
         vi.useRealTimers();
      }
   });

   it("a data e o clique que tira o foco do campo valem juntos, na hora", async () => {
      await abrir(COMPLETO);
      const campo = screen.getByLabelText<HTMLInputElement>("Início");
      await act(async () => {
         fireEvent.focus(campo);
         fireEvent.keyDown(campo, { key: "2" });
         fireEvent.change(campo, { target: { value: dia(3) } });
      });
      m.replace.mockClear();
      let naHora = "";
      let naMemoria = "";
      await act(async () => {
         campo.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
         // Antes de qualquer render: depois, desfaria o clique num link.
         naHora = m.replace.mock.lastCall?.[0];
         naMemoria = localStorage.getItem("escala.filters");
         screen.getByRole("radio", { name: "Horas de voo" }).click();
      });
      expect(naHora).toContain(`date_start=${dia(3)}`);
      expect(naMemoria).toContain(dia(3));
      expect(pedido()).toMatchObject({
         date_start: dia(3),
         sort: "horas_voo",
      });
      expect(m.replace.mock.lastCall?.[0]).toContain(`date_start=${dia(3)}`);
   });

   it("aberta na virada do dia, deixa de consultar o dia que passou", async () => {
      await abrir(COMPLETO);
      vi.useFakeTimers({ toFake: ["Date"], now: addDays(new Date(), 1) });
      try {
         await act(async () => {
            fireEvent.click(
               screen.getByRole("radio", { name: "Horas de voo" })
            );
         });
         expect(pedido()).toMatchObject({
            date_start: dia(0),
            date_end: dia(0),
            sort: "horas_voo",
         });
         expect(dia(0)).not.toBe(hoje);
      } finally {
         vi.useRealTimers();
      }
   });

   it("organização sem funções não consulta com as salvas", async () => {
      m.funcoes.mockResolvedValue([]);
      await abrir(COMPLETO);
      screen.getByText("Escolha o quadrinho e as funções");
      expect(m.escala).not.toHaveBeenCalled();
   });

   it("sem os quadrinhos, o campo trava e o aviso não some ao tentar de novo", async () => {
      m.tipos.mockReset().mockRejectedValueOnce(new Error("x"));
      await abrir();
      const tentar = await screen.findByRole("button", {
         name: "Tentar novamente",
      });
      expect(quadrinho().disabled).toBe(true);
      let responder!: (tipos: unknown[]) => void;
      m.tipos.mockReturnValue(new Promise((r) => (responder = r)));
      tentar.focus();
      fireEvent.click(tentar);
      await waitFor(() =>
         expect(tentar.getAttribute("aria-disabled")).toBe("true")
      );
      expect(document.activeElement).toBe(tentar);
      await act(async () => responder([]));
      await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
      expect(quadrinho().disabled).toBe(false);
   });

   it("sem as funções, o aviso segura o foco ao tentar de novo", async () => {
      m.funcoes.mockRejectedValueOnce(new Error("x"));
      await abrir();
      const tentar = await screen.findByRole("button", {
         name: "Tentar novamente",
      });
      let responder!: (funcoes: unknown[]) => void;
      m.funcoes.mockReturnValue(new Promise((r) => (responder = r)));
      tentar.focus();
      fireEvent.click(tentar);
      await waitFor(() =>
         expect(tentar.getAttribute("aria-disabled")).toBe("true")
      );
      expect(document.activeElement).toBe(tentar);
      await act(async () => responder([]));
      await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
   });

   it("falha ao atualizar mantém a escala, com aviso", async () => {
      await abrir(COMPLETO);
      await screen.findByText("AAA");
      m.escala.mockRejectedValueOnce(new Error("x"));
      await act(async () => {
         window.dispatchEvent(new Event("visibilitychange"));
      });
      await screen.findByText("Não foi possível atualizar a escala");
      screen.getByText("AAA");
   });

   it("falha sem dado oferece nova tentativa", async () => {
      m.escala.mockRejectedValueOnce(new Error("fora do ar"));
      await abrir(COMPLETO);
      await screen.findByText("Não foi possível gerar a escala");
      await clicar("Tentar novamente");
      await screen.findByText("AAA");
   });
});
