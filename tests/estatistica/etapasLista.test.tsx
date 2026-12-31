// @vitest-environment jsdom

// A lista de Etapas: tabela única, seleção, marcações, detalhe e filtros.

process.env.TZ = "America/Sao_Paulo";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import type {
   EtapaItem,
   MissaoComEtapas,
} from "services/routes/estatistica/etapas";

const m = vi.hoisted(() => ({
   data: [] as unknown[],
   /** Missões sem filtro; `null` usa as da lista. */
   inteiras: null as unknown[] | null,
   consulta: {
      isError: false,
      isFetching: false,
      errorUpdateCount: 0,
      refetch: () => {},
   },
   perms: new Set<string>(),
   mutate: vi.fn(),
   push: vi.fn(),
   useEtapas: vi.fn(),
   larga: true,
}));

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/etapas"
   )
);
vi.mock("@/hooks/queries", () => {
   const catalogo = {
      codigos: ["pil", "mc"],
      funcoes: [],
      colors: () => ({ text: "", bg: "", border: "", bar: "" }),
      label: (f: string) => f,
   };
   return {
      useEtapas: (params: unknown) => {
         m.useEtapas(params);
         return {
            data: m.data,
            isLoading: false,
            isFetching: false,
            isError: false,
            refetch: () => {},
         };
      },
      useFuncoes: () => catalogo,
   };
});
vi.mock("@tanstack/react-query", async (original) => ({
   ...(await original<typeof import("@tanstack/react-query")>()),
   useIsFetching: () => 0,
   useQueryClient: () => ({ invalidateQueries: () => {} }),
}));
vi.mock("@/hooks/queries/useEtapas", () => ({
   etapaKeys: { lists: () => [] },
   useBulkUpdateEtapas: () => ({ mutate: m.mutate, isPending: false }),
   useMissaoCompleta: (id?: number) => ({
      ...m.consulta,
      data: (m.inteiras ?? m.data).find((x) => (x as { id: number }).id === id),
   }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => ({ data: [] }),
}));
vi.mock("@/hooks/queries/useEsfAer", () => ({
   useEsfAerList: () => ({ data: [] }),
}));
vi.mock("@/hooks/queries/useTiposMissao", () => ({
   useTiposMissao: () => ({ data: [] }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: m.push }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { requiredPerm: string; children: React.ReactNode }) =>
      m.perms.has(p.requiredPerm) ? p.children : null,
   usePermBased: () => ({
      hasPerm: (_: string, perm: string) => m.perms.has(perm),
   }),
}));
vi.mock(
   "@/app/(home)/estatistica/etapas/components/EtapasPendentesAlert",
   () => ({ EtapasPendentesAlert: () => null })
);
vi.mock("@/components/export/ExportColumnsModal", () => ({
   ExportColumnsModal: () => null,
}));

import EtapasPage from "@/app/(home)/estatistica/etapas/page";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

window.matchMedia = () =>
   ({
      matches: m.larga,
      addEventListener: () => {},
      removeEventListener: () => {},
   }) as unknown as MediaQueryList;

const oi = (reg: "d" | "n" | "v", tvoo: number) => ({
   esf_aer_id: 1,
   tipo_missao_id: 1,
   esf_aer: "COMPREP PMC",
   tipo_missao_cod: "33TT",
   reg,
   tvoo,
});

const etapa = (id: number, extra: Partial<EtapaItem> = {}): EtapaItem =>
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
      obs: null,
      pax: null,
      carga: null,
      comb: null,
      lub: null,
      nivel: null,
      tow: null,
      oi_etapas: [],
      tripulantes: [],
      pqd: [],
      revo: [],
      heavy_cds: [],
      ...extra,
   }) as EtapaItem;

const MISSOES = [
   {
      id: 7,
      titulo: "196",
      obs: "Exercício",
      etapas: [
         etapa(1, {
            sagem: false,
            oi_etapas: [oi("n", 25)],
            tripulantes: [
               {
                  trip_id: 1,
                  trig: "prs",
                  p_g: "cp",
                  nome_guerra: "peres",
                  func: "pil",
                  func_bordo: "IN",
               },
            ] as EtapaItem["tripulantes"],
            heavy_cds: [{ tipo: "cds", peso: 0, dist: 0, radial: 0 }] as never,
         }),
         etapa(2, {
            parte1: false,
            oi_etapas: [oi("d", 40), oi("v", 20)],
         }),
      ],
   },
   {
      id: 8,
      titulo: null,
      obs: null,
      etapas: [etapa(3, { sagem: false, parte1: false }), etapa(4)],
   },
] as unknown as MissaoComEtapas[];

const agir = (fn: () => void) => act(async () => fn());
const clicar = (el: Element) => agir(() => void fireEvent.click(el));
const caixa = (nome: string | RegExp) =>
   screen.getByRole("checkbox", { name: nome });
const marcadas = () =>
   screen
      .getAllByRole("checkbox", { name: /^Selecionar etapa/, hidden: true })
      .filter((c) => c.getAttribute("aria-checked") === "true").length;
const estado = (nome: string | RegExp) =>
   caixa(nome).getAttribute("aria-checked");
const linha = (dia: number) =>
   screen
      .getByRole("button", { name: new RegExp(`Ver detalhes.*${dia}/12/26`) })
      .closest("tr")!;
const TODAS = "Selecionar todas as etapas exibidas";
const janela = () => screen.queryByRole("dialog");

beforeEach(() => {
   m.data = MISSOES;
   m.inteiras = null;
   m.consulta = {
      isError: false,
      isFetching: false,
      errorUpdateCount: 0,
      refetch: vi.fn(),
   };
   m.perms = new Set(["view", "create", "update"]);
   m.larga = true;
   m.mutate.mockReset();
   m.push.mockReset();
   m.useEtapas.mockClear();
   reiniciar("data_ini=2026-12-01&data_fim=2026-12-28");
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("tabela", () => {
   it("a linha da missão traz só o título e a observação", () => {
      render(<EtapasPage />);

      const faixa = screen.getByText("OM 196").closest("tr")!;
      expect(faixa.textContent).toBe("OM 196Exercício");
      expect(screen.getByText("Missão #8").closest("tr")!.textContent).toBe(
         "Missão #8"
      );
   });

   it.each([
      [11, "bg-amber-50", "Falta SAGEM"],
      [12, "bg-emerald-50", "Falta Parte 1"],
      [13, "bg-amber-50", "Falta SAGEM e Parte 1"],
   ])(
      "dia %i: cor e texto da pendência, também marcada",
      async (dia, cor, texto) => {
         render(<EtapasPage />);
         expect(linha(dia).className).toContain(cor);
         expect(linha(dia).title).toBe(texto);
         expect(within(linha(dia)).getByText(texto).className).toContain(
            "sr-only"
         );

         await clicar(within(linha(dia)).getByRole("checkbox"));
         expect(linha(dia).className).toContain(cor);
      }
   );

   it("sem pendência, sem cor nem texto", () => {
      render(<EtapasPage />);
      expect(linha(14).className).toContain("bg-white");
      expect(linha(14).hasAttribute("title")).toBe(false);
      expect(within(linha(14)).queryByText(/Falta/)).toBeNull();
   });

   it("esforço: o grupo sai da vista, não do título nem do leitor de tela", () => {
      render(<EtapasPage />);
      const esforco = within(linha(11)).getByTitle("COMPREP PMC");
      expect(esforco.textContent).toBe("COMPREP PMC");
      expect(within(esforco).getByText("COMPREP").className).toBe("sr-only");
      expect(esforco.lastChild!.textContent).toBe("PMC");
      expect(esforco.className).toContain("text-amber-700");
   });

   it("regime: o tempo só aparece com mais de um esforço, uma linha por um", () => {
      render(<EtapasPage />);
      expect(within(linha(11)).getByTitle("Noturno").textContent).toBe(
         "NNoturno"
      );
      expect(within(linha(12)).getByTitle("Diurno").textContent).toBe(
         "DDiurno 00:40"
      );
      expect(within(linha(12)).getByTitle("NVG").textContent).toBe(
         "VNVG 00:20"
      );
   });
});

describe("seleção", () => {
   it("etapa, missão, todas e o estado parcial", async () => {
      render(<EtapasPage />);

      await clicar(within(linha(11)).getByRole("checkbox"));
      expect(marcadas()).toBe(1);
      expect(estado(TODAS)).toBe("mixed");
      expect(estado(/todas as etapas de OM 196/)).toBe("mixed");

      await clicar(caixa(/todas as etapas de OM 196/));
      expect(marcadas()).toBe(2);
      expect(estado(/todas as etapas de OM 196/)).toBe("true");

      await clicar(caixa(/todas as etapas de OM 196/));
      expect(marcadas()).toBe(0);

      await clicar(caixa(TODAS));
      expect(marcadas()).toBe(4);
      expect(estado(TODAS)).toBe("true");

      await clicar(caixa(TODAS));
      expect(marcadas()).toBe(0);
   });
});

it("caixa da missão pelo teclado: rola até a primeira etapa dela", () => {
   render(<EtapasPage />);
   const alvo = caixa(/etapas de OM 196/);
   const rolar = vi.fn();
   alvo.closest("tbody")!.rows[1].cells[0].scrollIntoView = rolar;
   const teclado = vi.spyOn(alvo, "matches");

   teclado.mockReturnValue(false);
   fireEvent.focus(alvo);
   expect(rolar).not.toHaveBeenCalled();

   teclado.mockReturnValue(true);
   fireEvent.focus(alvo);
   expect(rolar).toHaveBeenCalledWith({ block: "nearest" });
});

describe("marcações", () => {
   const marcarUma = async () => {
      render(<EtapasPage />);
      await clicar(within(linha(11)).getByRole("checkbox"));
   };
   const botao = (nome: string) =>
      screen.getByRole("button", { name: `${nome} nas etapas selecionadas` });

   it("marcar vai direto; desmarcar pergunta sempre", async () => {
      await marcarUma();

      await clicar(botao("Marcar SAGEM"));
      expect(janela()).toBeNull();
      expect(m.mutate.mock.calls[0][0]).toEqual({
         ids: [1],
         data: { sagem: true },
      });

      await clicar(botao("Desmarcar Parte 1"));
      expect(m.mutate).toHaveBeenCalledTimes(1);
      expect(janela()!.textContent).not.toContain("não aparecem");

      // `detail` 0 (teclado): o ConfirmModal ignora clique antes de 400 ms.
      await clicar(screen.getByRole("button", { name: "Desmarcar Parte 1" }));
      expect(m.mutate.mock.calls[1][0]).toEqual({
         ids: [1],
         data: { parte1: false },
      });
   });

   it("P1 é o rótulo curto, com o nome completo nos botões", async () => {
      await marcarUma();

      const curto = screen.getByText("P1");
      expect(curto.className).toContain("lg:hidden");
      expect(botao("Marcar Parte 1")).not.toBeNull();
      // Nenhuma das marcações some em tela estreita.
      for (let el = curto.parentElement!; el !== document.body;) {
         expect(el.className).not.toMatch(/(^| )hidden( |$)/);
         el = el.parentElement!;
      }
   });

   it("sem `update` não há marcações, lápis nem Editar", async () => {
      m.perms = new Set(["view"]);
      await marcarUma();

      expect(screen.queryByText("SAGEM")).toBeNull();
      expect(screen.queryByRole("link", { name: "Editar etapa" })).toBeNull();
      expect(screen.queryByRole("link", { name: "Missão" })).toBeNull();
      expect(screen.getByRole("button", { name: "Exportar" })).not.toBeNull();

      await clicar(linha(12));
      expect(screen.queryByRole("link", { name: "Editar" })).toBeNull();
   });

   it("com `update`, o lápis leva ao editor da missão", () => {
      render(<EtapasPage />);
      expect(
         within(linha(11))
            .getByRole("link", { name: "Editar etapa" })
            .getAttribute("href")
      ).toBe("/estatistica/etapas/missao/7?etapa=1");
   });
});

describe("detalhe", () => {
   it("abre pela linha e pelo botão da data, não pela caixa nem pelo lápis", async () => {
      render(<EtapasPage />);

      await clicar(within(linha(11)).getByRole("checkbox"));
      await clicar(
         within(linha(11)).getByRole("link", { name: "Editar etapa" })
      );
      expect(janela()).toBeNull();

      await clicar(within(linha(11)).getByText("SBAF"));
      expect(janela()).not.toBeNull();
      await clicar(screen.getByRole("button", { name: "Fechar" }));
      expect(janela()).toBeNull();

      const data = screen.getByRole("button", {
         name: "Ver detalhes da etapa SBAF-SBGL de 11/12/26",
      });
      expect(data.tagName).toBe("BUTTON");
      await clicar(data);
      expect(janela()).not.toBeNull();
   });

   it("terminar uma seleção de texto na linha não abre", async () => {
      render(<EtapasPage />);
      const selecao = vi
         .spyOn(window, "getSelection")
         .mockReturnValue({ toString: () => "SBAF" } as Selection);

      await clicar(within(linha(11)).getByText("SBAF"));
      expect(janela()).toBeNull();
      selecao.mockRestore();
   });

   it("navega por botões e setas, mostra Branco e o nome do militar", async () => {
      render(<EtapasPage />);
      await clicar(linha(11));
      const j = janela()!;
      const posicao = () => within(j).getByText(/^Etapa \d de 2$/).textContent;
      const anterior = () =>
         within(j).getByRole("button", { name: "Etapa anterior" });

      expect(within(j).getByRole("heading", { name: "OM 196" })).not.toBeNull();
      expect(posicao()).toBe("Etapa 1 de 2");
      expect(anterior().getAttribute("aria-disabled")).toBe("true");
      expect(within(j).getByText("Branco")).not.toBeNull();
      expect(within(j).getByText("peres").className).toBe("capitalize");
      expect(within(j).getByText("cp").className).toBe("uppercase");
      expect(within(j).queryByText("#1")).toBeNull();

      await clicar(within(j).getByRole("button", { name: "Próxima etapa" }));
      expect(posicao()).toBe("Etapa 2 de 2");
      await agir(() => void fireEvent.keyDown(j, { key: "ArrowUp" }));
      expect(posicao()).toBe("Etapa 1 de 2");
      await agir(() => void fireEvent.keyDown(j, { key: "ArrowDown" }));
      expect(posicao()).toBe("Etapa 2 de 2");
      expect(
         within(j).getByRole("link", { name: "Editar" }).getAttribute("href")
      ).toBe("/estatistica/etapas/missao/7?etapa=2");
   });
});

// Atualização da lista: a URL muda por fora e a consulta devolve `missoes`.
let atualizacoes = 0;
const atualizar = async (missoes: MissaoComEtapas[]) => {
   m.data = missoes;
   await agir(() =>
      irPara(
         `data_ini=2026-12-01&data_fim=2026-12-28&anv=${(atualizacoes += 1)}`
      )
   );
   await comitarEAguardar();
};
const semEtapa = (id: number) =>
   MISSOES.map((x) => ({
      ...x,
      etapas: x.etapas.filter((e) => e.id !== id),
   }));

describe("detalhe com a lista atualizada", () => {
   it("a etapa aberta saiu: fecha, sem trocar de etapa nem reabrir", async () => {
      render(<EtapasPage />);
      await clicar(linha(11));

      await atualizar(semEtapa(1));
      expect(janela()).toBeNull();

      await atualizar(MISSOES);
      expect(janela()).toBeNull();
   });

   it("a missão saiu inteira: fecha e não reabre quando ela volta", async () => {
      render(<EtapasPage />);
      await clicar(linha(11));

      await atualizar(MISSOES.slice(1));
      expect(janela()).toBeNull();

      await atualizar(MISSOES);
      expect(screen.getByText("OM 196")).not.toBeNull();
      expect(janela()).toBeNull();
   });

   it("a célula da caixa, fora do quadrado, não abre", async () => {
      render(<EtapasPage />);
      await clicar(within(linha(11)).getByRole("checkbox").closest("td")!);
      expect(janela()).toBeNull();
      expect(marcadas()).toBe(0);
   });
});

describe("detalhe com filtro que corta a missão", () => {
   // A lista só tem a etapa 1; a missão tem a 1 e a 2.
   const cortar = () => {
      m.inteiras = MISSOES;
      m.data = semEtapa(2);
   };
   const abrir = async () => {
      render(<EtapasPage />);
      await clicar(linha(11));
      return janela()!;
   };
   const etapas = (j: HTMLElement) =>
      within(within(j).getByRole("navigation")).getAllByRole("listitem");

   it("mostra a missão inteira, por dia, e navega até a de fora", async () => {
      cortar();
      const j = await abrir();
      expect(within(j).getByText("Etapa 1 de 2")).not.toBeNull();
      expect(etapas(j)).toHaveLength(2);
      expect(
         within(within(j).getByRole("navigation"))
            .getAllByRole("heading")
            .map((h) => h.textContent)
      ).toEqual(["11/12/26", "12/12/26"]);
      expect(within(j).queryByText(/filtro/i)).toBeNull();
      expect(within(etapas(j)[0]).getByText("Falta SAGEM")).not.toBeNull();

      await clicar(within(j).getByRole("button", { name: "Próxima etapa" }));
      expect(within(janela()!).getByText("Etapa 2 de 2")).not.toBeNull();
   });

   it("carregando: a etapa já aparece, sem contar as do filtro", async () => {
      cortar();
      m.inteiras = [];
      m.consulta.isFetching = true;
      const j = await abrir();
      expect(within(j).getByText("Carregando a missão…")).not.toBeNull();
      expect(within(j).getByText("Branco")).not.toBeNull();
      expect(within(j).queryByText(/^Etapa \d de/)).toBeNull();
   });

   it("falha: avisa que está parcial e tenta de novo", async () => {
      cortar();
      m.inteiras = [];
      m.consulta.isError = true;
      const j = await abrir();
      expect(within(j).getByRole("alert").textContent).toContain(
         "Não foi possível carregar todas as etapas da missão"
      );
      expect(within(j).queryByText(/^Etapa \d de/)).toBeNull();
      await clicar(within(j).getByRole("button", { name: "Tentar novamente" }));
      expect(m.consulta.refetch).toHaveBeenCalledTimes(1);
   });
});

describe("seleção fora da lista", () => {
   const desmarcar = () =>
      clicar(
         screen.getByRole("button", {
            name: "Desmarcar SAGEM nas etapas selecionadas",
         })
      );
   const pergunta = () =>
      janela()!.textContent!.match(/A ação.*continuar\?/)![0];

   it("persiste ao mudar o filtro e a confirmação conta as que não aparecem", async () => {
      render(<EtapasPage />);
      await clicar(within(linha(11)).getByRole("checkbox"));

      await atualizar(MISSOES.slice(1));
      expect(screen.queryByText("OM 196")).toBeNull();
      await desmarcar();
      expect(pergunta()).toBe(
         "A ação será aplicada à 1 etapa selecionada, incluindo 1 que não aparece na visualização atual. Deseja continuar?"
      );
      await clicar(screen.getByRole("button", { name: "Cancelar" }));

      await clicar(within(linha(13)).getByRole("checkbox"));
      await atualizar([]);
      await desmarcar();
      expect(pergunta()).toBe(
         "A ação será aplicada às 2 etapas selecionadas, incluindo 2 que não aparecem na visualização atual. Deseja continuar?"
      );
   });

   it("o aviso de sucesso concorda com o número", async () => {
      render(<EtapasPage />);
      await clicar(within(linha(11)).getByRole("checkbox"));
      await clicar(
         screen.getByRole("button", {
            name: "Marcar SAGEM nas etapas selecionadas",
         })
      );

      await agir(() => m.mutate.mock.calls[0][1].onSuccess({ ok: true }));
      expect(m.push.mock.calls[0][0].message).toBe("SAGEM marcado em 1 etapa.");
   });
});

describe("URL acima do teto da API", () => {
   it("origem, destino e função longos saem da URL e da consulta", () => {
      reiniciar(
         "data_ini=2026-12-01&data_fim=2026-12-28&trip_search=ab&origem=SBBRX&destino=SBGLX&funcao=pilo"
      );
      render(<EtapasPage />);

      const consulta = m.useEtapas.mock.calls.at(-1)![0];
      expect([consulta.origem, consulta.destino, consulta.funcao]).toEqual([
         undefined,
         undefined,
         undefined,
      ]);
      expect(escritas.at(-1)).toBe(
         "?data_ini=2026-12-01&data_fim=2026-12-28&trip_search=ab"
      );
   });
});

describe("filtro `falta`", () => {
   const ultima = () => m.useEtapas.mock.calls.at(-1)![0];
   // Relógio fixo: sem datas na URL, o período é o padrão (sem etiquetas).
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-28T12:00:00Z"));
   });

   it.each([
      ["sagem", "Sem SAGEM"],
      ["parte1", "Sem Parte 1"],
   ])("%s: vai à consulta e vira etiqueta", (falta, rotulo) => {
      reiniciar(`falta=${falta}`);
      render(<EtapasPage />);

      expect(ultima().falta).toBe(falta);
      expect(
         screen.getByRole("button", { name: `Remover filtro ${rotulo}` })
      ).not.toBeNull();
      expect(
         screen.getByRole("button", { name: /^Filtros/ }).textContent
      ).toContain("1");
   });

   it("valor inválido é ignorado e sai da URL", () => {
      reiniciar("falta=x");
      render(<EtapasPage />);

      expect(ultima().falta).toBeUndefined();
      expect(screen.queryByRole("button", { name: /^Remover/ })).toBeNull();
      expect(escritas.at(-1)).not.toContain("falta");
   });
});

describe("período padrão no dia Zulu", () => {
   it("às 22h de Brasília, o dia de amanhã (UTC) já entra", () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-28T22:00:00-03:00"));
      reiniciar();
      render(<EtapasPage />);

      expect(
         Object.fromEntries(new URLSearchParams(escritas[0].slice(1)))
      ).toEqual({ data_ini: "2026-11-29", data_fim: "2026-12-29" });
   });
});

describe("ListFilters com `naLinha`", () => {
   const painel = async () => {
      await clicar(screen.getByRole("button", { name: /^Filtros/ }));
      return screen.getByRole("dialog");
   };

   it("tela larga: datas na linha, seletores só no painel", async () => {
      render(<EtapasPage />);
      expect(document.getElementById("filtro-data-ini")).not.toBeNull();
      expect(screen.queryByRole("combobox", { name: /^Aeronave/ })).toBeNull();

      const j = await painel();
      expect(
         within(j).getByRole("combobox", { name: /^Aeronave/ })
      ).not.toBeNull();
      expect(j.querySelector("#filtro-data-ini")).toBeNull();
      expect(
         within(j).getByRole("button", { name: "Ver 4 etapas" })
      ).not.toBeNull();
   });

   it("abaixo de lg: as datas vão para o painel", async () => {
      m.larga = false;
      render(<EtapasPage />);
      expect(document.getElementById("filtro-data-ini")).toBeNull();

      const j = await painel();
      expect(j.querySelector("#filtro-data-ini")).not.toBeNull();
   });
});
