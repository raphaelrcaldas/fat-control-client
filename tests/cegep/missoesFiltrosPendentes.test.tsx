// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

// Resultado estável: um objeto novo a cada render faria o efeito de seleção
// (que depende da lista) disparar em laço.
const pagamentos = vi.hoisted(() => ({
   resultado: {
      data: {
         items: [{ user_mis: { id: 1 }, missao: { valor_total: 0 } }],
         total: 1,
         total_pages: 1,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: () => {},
   },
}));
vi.mock("@/hooks/queries/usePagamentos", () => ({
   usePagamentos: () => pagamentos.resultado,
   usePagamentosTotais: () => ({ data: undefined }),
}));
vi.mock("@/app/(home)/cegep/missoes/pagamentos/components/userRow", () => ({
   UserRow: () => null,
   UserCard: () => null,
}));
vi.mock("@/app/(home)/cegep/components/UserMissionDetailModal", () => ({
   UserMissionDetailModal: () => null,
}));
vi.mock("@/hooks/queries/useEtiquetasMissoes", () => {
   const resultado = {
      data: [
         { id: 1, nome: "Alfa", cor: "#aa0000" },
         { id: 2, nome: "Beta", cor: "#00aa00" },
      ],
      isError: false,
      isFetching: false,
      refetch: () => {},
   };
   return { useEtiquetasMissoes: () => resultado };
});

import {
   defaultFim,
   defaultIni,
   useRegistrosFilters,
} from "@/app/(home)/cegep/missoes/registros/hooks/useRegistrosFilters";
import { usePagamentosFilters } from "@/app/(home)/cegep/missoes/pagamentos/hooks/usePagamentosFilters";
import { FilterPage } from "@/app/(home)/cegep/missoes/pagamentos/filterPage";
import { ActiveFiltersBar as BarraRegistros } from "@/app/(home)/cegep/missoes/registros/components/ActiveFiltersBar";
import { FiltersPanel as PainelRegistros } from "@/app/(home)/cegep/missoes/registros/components/FiltersPanel";
import { ActiveFiltersBar as BarraPagamentos } from "@/app/(home)/cegep/missoes/pagamentos/components/ActiveFiltersBar";
import { FiltersPanel as PainelPagamentos } from "@/app/(home)/cegep/missoes/pagamentos/components/FiltersPanel";

const consulta = (url: string) => new URLSearchParams(url.split("?")[1] ?? "");

beforeEach(() => {
   // O jsdom não implementa `matchMedia`, que `useAbaixoDe` lê: desktop.
   window.matchMedia = (() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   })) as unknown as typeof window.matchMedia;
   // Só os timers do debounce: o `act` assíncrono precisa do resto (microtarefas
   // e agendador do React) vivo.
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   reiniciar();
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe.each([
   ["registros", useRegistrosFilters],
   ["pagamentos", usePagamentosFilters],
] as const)(
   "cegep/missoes %s — rascunho local com a navegação pendente",
   (_nome, useFiltros) => {
      it("o texto digitado depois da gravação sobrevive ao commit atrasado", async () => {
         const { result } = renderHook(() => useFiltros());

         await act(async () => result.current.handleUserSearchChange("abc"));
         await act(async () => {
            vi.advanceTimersByTime(450);
         });
         expect(consulta(escritas.at(-1)!).get("user")).toBe("abc");

         // O operador segue digitando enquanto a navegação de "abc" não comitou.
         await act(async () => result.current.handleUserSearchChange("abcde"));
         await comitarEAguardar();

         expect(result.current.localUserSearch).toBe("abcde");
      });

      it("URL nova por fora (voltar/avançar) realinha o texto", async () => {
         const { result } = renderHook(() => useFiltros());

         await act(async () => result.current.handleUserSearchChange("abc"));
         await act(async () => {
            vi.advanceTimersByTime(450);
         });
         await comitarEAguardar();

         await act(async () => irPara("user=xyz&ini=2026-01-02"));
         expect(result.current.localUserSearch).toBe("xyz");
         expect(result.current.dataInicio).toBe("2026-01-02");
      });

      it("'Limpar todos' durante o debounce não regrava o filtro com o campo vazio", async () => {
         reiniciar("city=zz&user=zz");
         const { result } = renderHook(() => useFiltros());

         await act(async () => result.current.handleUserSearchChange("abc"));
         await act(async () => {
            vi.advanceTimersByTime(150);
         });
         await act(async () => result.current.clearFilters());
         await act(async () => {
            vi.advanceTimersByTime(1000);
         });
         await comitarEAguardar();

         // Nenhuma escrita depois do Limpar traz `user`.
         expect(escritas.length).toBe(1);
         expect(consulta(escritas.at(-1)!).has("user")).toBe(false);
         expect(result.current.localUserSearch).toBe("");
      });

      it("limpar o campo continua valendo com a URL comitando depois", async () => {
         const { result } = renderHook(() => useFiltros());
         await act(async () => irPara("user=abc"));
         expect(result.current.localUserSearch).toBe("abc");

         await act(async () => result.current.removeUserSearch());
         expect(result.current.localUserSearch).toBe("");
         await comitarEAguardar();
         expect(result.current.localUserSearch).toBe("");
      });
   }
);

describe("cegep/missoes pagamentos — registros por página", () => {
   it("mostra a escolha na hora, grava per_page e realinha com a URL por fora", async () => {
      render(<FilterPage />);
      const select = () =>
         screen.getByLabelText("Registros por página") as HTMLSelectElement;
      expect(select().value).toBe("50");
      expect([...select().options].map((o) => o.value)).toEqual([
         "50",
         "100",
         "200",
         "500",
         "1000",
      ]);

      await act(async () => {
         fireEvent.change(select(), { target: { value: "1000" } });
      });
      // Navegação ainda pendente: o select não volta a 50.
      expect(select().value).toBe("1000");
      expect(consulta(escritas.at(-1)!).get("per_page")).toBe("1000");

      await comitarEAguardar();
      expect(select().value).toBe("1000");

      await act(async () => irPara("per_page=200"));
      expect(select().value).toBe("200");

      // Fora da lista (link antigo, acima do teto da API): vale o padrão.
      await act(async () => irPara("per_page=10"));
      expect(select().value).toBe("50");
      await act(async () => irPara("per_page=5000"));
      expect(select().value).toBe("50");
   });
});

describe("cegep/missoes registros — etiquetas com a navegação pendente", () => {
   it("dois toggles antes do commit acumulam, e a escolha aparece na hora", async () => {
      reiniciar();
      const { result } = renderHook(() => useRegistrosFilters());

      await act(async () => result.current.toggleEtiqueta(1));
      expect(result.current.etiquetasExibidas).toEqual([1]);
      await act(async () => result.current.toggleEtiqueta(2));
      expect(result.current.etiquetasExibidas).toEqual([1, 2]);
      expect(consulta(escritas.at(-1)!).get("etiquetas")).toBe("1,2");

      // A consulta ao servidor só segue a URL comitada.
      expect(result.current.selectedEtiquetaIds).toEqual([]);
      await comitarEAguardar();
      expect(result.current.selectedEtiquetaIds).toEqual([1, 2]);
      expect(result.current.etiquetasExibidas).toEqual([1, 2]);
   });
});

// ---------------------------------------------------------------------------
// Chips, painel e datas, montados como na tela (barra + painel sobre o mesmo
// estado). Nada aqui depende de classe CSS.
// ---------------------------------------------------------------------------

/** Painel de tela larga: sem a janela dos filtros. */
const SEM_JANELA = {
   compacto: false,
   aberta: false,
   abrir: () => {},
   fechar: () => {},
   resultado: "",
};

function TelaRegistros() {
   const filters = useRegistrosFilters();
   return (
      <>
         <BarraRegistros
            filters={filters}
            filtersExpanded
            onToggleFilters={() => {}}
         />
         <PainelRegistros filters={filters} show janela={SEM_JANELA} />
      </>
   );
}

function TelaPagamentos() {
   const filters = usePagamentosFilters();
   return (
      <>
         <BarraPagamentos
            filters={filters}
            showFilters
            onToggleFilters={() => {}}
         />
         <PainelPagamentos filters={filters} show janela={SEM_JANELA} />
      </>
   );
}

const clicar = (nome: string) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: nome }));
   });

const campo = (rotulo: string) =>
   screen.getByLabelText(rotulo) as HTMLInputElement;

const PLACEHOLDER = {
   registros: "Nome de guerra",
   pagamentos: "Nome completo ou de guerra",
} as const;

/** Rótulos das duas datas: em Pagamentos, ambas filtram o afastamento. */
const DATAS = {
   registros: ["Afastamento", "Regresso"],
   pagamentos: ["Afastamento de", "Afastamento até"],
} as const;

const telas = [
   ["registros", TelaRegistros],
   ["pagamentos", TelaPagamentos],
] as const;

describe.each(telas)(
   "cegep/missoes %s — chips e 'Limpar todos'",
   (_n, Tela) => {
      const [DE, ATE] = DATAS[_n];
      it("remover dois chips seguidos antes do commit acumula as duas remoções", async () => {
         reiniciar("tipo=tal,adm,opr&tipo_doc=om,os");
         render(<Tela />);

         await clicar("Remover filtro Tipo: TAL");
         await clicar("Remover filtro Tipo: ADM");
         await clicar("Remover filtro Ordem: Missão");

         // Os chips somem na hora, sem esperar a navegação.
         expect(screen.queryByText("Tipo: TAL")).toBeNull();
         expect(screen.queryByText("Tipo: ADM")).toBeNull();
         expect(screen.queryByText("Ordem: Missão")).toBeNull();
         expect(screen.getByText("Tipo: OPR")).toBeTruthy();
         expect(screen.getByText("Ordem: Serviço")).toBeTruthy();

         const q = consulta(escritas.at(-1)!);
         expect(q.get("tipo")).toBe("opr");
         expect(q.get("tipo_doc")).toBe("os");

         await comitarEAguardar();
         expect(screen.queryByText("Tipo: TAL")).toBeNull();
         expect(screen.getByText("Tipo: OPR")).toBeTruthy();
      });

      it("os botões dos chips têm nome acessível e não submetem formulário", async () => {
         reiniciar("tipo=tal&n_doc=12&user=ana&ini=2026-10-01&fim=2026-11-01");
         render(<Tela />);

         for (const nome of [
            "Remover filtro Tipo: TAL",
            "Remover filtro Nº 12",
            "Remover filtro Militar: ana",
            `Remover filtro ${DE}`,
            `Remover filtro ${ATE}`,
         ]) {
            expect(
               screen.getByRole("button", { name: nome }).getAttribute("type")
            ).toBe("button");
         }
      });

      it("'Limpar todos' aparece assim que o campo é digitado e zera tudo numa escrita só", async () => {
         reiniciar("tipo=tal,adm");
         render(<Tela />);
         expect(
            screen.queryByRole("button", { name: "Limpar todos" })
         ).not.toBeNull();

         await comitarEAguardar();
         reiniciar();
         cleanup();
         render(<Tela />);
         expect(
            screen.queryByRole("button", { name: "Limpar todos" })
         ).toBeNull();

         await act(async () => {
            fireEvent.change(campo("Nº da Ordem"), { target: { value: "12" } });
         });
         // Sem esperar o debounce nem o commit.
         expect(escritas).toHaveLength(0);
         expect(
            screen.queryByRole("button", { name: "Limpar todos" })
         ).not.toBeNull();
      });

      it("'Limpar todos' esvazia listas e rascunhos na hora, com uma escrita", async () => {
         reiniciar("tipo=tal,adm&tipo_doc=om&n_doc=7");
         render(<Tela />);

         await clicar("Limpar todos");

         expect(escritas).toHaveLength(1);
         const q = consulta(escritas[0]);
         for (const chave of ["tipo", "tipo_doc", "n_doc", "ini", "fim"]) {
            expect(q.has(chave)).toBe(false);
         }
         // Navegação ainda pendente: a tela já mostra o filtro limpo.
         expect(screen.queryByText("Tipo: TAL")).toBeNull();
         expect(screen.queryByText("Ordem: Missão")).toBeNull();
         expect(campo("Nº da Ordem").value).toBe("");
         expect(
            screen.queryByRole("button", { name: "Limpar todos" })
         ).toBeNull();

         await comitarEAguardar();
         expect(screen.queryByText("Tipo: TAL")).toBeNull();
      });
   }
);

describe.each(telas)(
   "cegep/missoes %s — 'Limpar todos' e chips antes do commit",
   (_n, Tela) => {
      const [DE, ATE] = DATAS[_n];
      const gatilhoDaOrdem = () =>
         screen
            .getAllByRole("button")
            .find(
               (b) => b.getAttribute("aria-haspopup") === "listbox"
            ) as HTMLButtonElement;

      it("com data fora do default, 'Limpar todos' devolve campos e chips ao default na hora, com uma escrita", async () => {
         // Longe do default (hoje − 60 dias até hoje), seja qual for o dia.
         reiniciar("ini=2020-03-01&fim=2020-04-01");
         render(<Tela />);
         expect(campo(DE).value).toBe("2020-03-01");
         expect(screen.getByText(`${DE}: 01/03/2020`)).toBeTruthy();

         await clicar("Limpar todos");

         // A navegação não comitou: nada ainda mostra a data antiga.
         expect(escritas).toHaveLength(1);
         expect(consulta(escritas[0]).has("ini")).toBe(false);
         expect(consulta(escritas[0]).has("fim")).toBe(false);
         expect(campo(DE).value).toBe(defaultIni);
         expect(campo(ATE).value).toBe(defaultFim);
         expect(screen.queryByText(`${DE}: 01/03/2020`)).toBeNull();
         expect(
            screen.queryByRole("button", { name: `Remover filtro ${DE}` })
         ).toBeNull();
         expect(
            screen.queryByRole("button", { name: "Limpar todos" })
         ).toBeNull();

         await comitarEAguardar();
         expect(campo(DE).value).toBe(defaultIni);
         expect(campo(ATE).value).toBe(defaultFim);
      });

      it("o X do chip de data devolve o campo ao default na hora", async () => {
         reiniciar("ini=2020-03-01");
         render(<Tela />);

         await clicar(`Remover filtro ${DE}`);

         expect(campo(DE).value).toBe(defaultIni);
         expect(
            screen.queryByRole("button", { name: `Remover filtro ${DE}` })
         ).toBeNull();
         await comitarEAguardar();
         expect(campo(DE).value).toBe(defaultIni);
      });

      it("o chip de Nº e o de Militar mostram o rascunho, e o X zera o campo na hora", async () => {
         render(<Tela />);

         await act(async () => {
            fireEvent.change(campo("Nº da Ordem"), { target: { value: "12" } });
            fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER[_n]), {
               target: { value: "ana" },
            });
         });
         // Sem esperar o debounce nem o commit: a URL ainda não tem nada.
         expect(escritas).toHaveLength(0);
         expect(
            screen.getByRole("button", { name: "Remover filtro Nº 12" })
         ).toBeTruthy();
         expect(
            screen.getByRole("button", { name: "Remover filtro Militar: ana" })
         ).toBeTruthy();

         await clicar("Remover filtro Militar: ana");
         expect(
            (screen.getByPlaceholderText(PLACEHOLDER[_n]) as HTMLInputElement)
               .value
         ).toBe("");
         expect(
            screen.queryByRole("button", {
               name: "Remover filtro Militar: ana",
            })
         ).toBeNull();

         await act(async () => {
            vi.advanceTimersByTime(1000);
         });
         await comitarEAguardar();
         expect(escritas.some((u) => u.includes("user=ana"))).toBe(false);
      });

      // Parte SEM filtro na URL: o controle só mostra a escolha porque ela está
      // no valor exibido da tela. Um otimista próprio do MultiSelect seguiria
      // mostrando "Missão" até o commit, com chip e botão já sumidos.
      it("Tipo da Ordem escolhido e 'Limpar todos' antes do commit: o gatilho volta ao placeholder na hora e depois", async () => {
         reiniciar();
         render(<Tela />);
         const vazio = gatilhoDaOrdem().textContent;

         await act(async () => fireEvent.click(gatilhoDaOrdem()));
         await act(async () =>
            fireEvent.click(screen.getByRole("option", { name: "Missão" }))
         );
         expect(gatilhoDaOrdem().textContent).toBe("Missão");

         await clicar("Limpar todos");
         expect(gatilhoDaOrdem().textContent).toBe(vazio);

         await comitarEAguardar();
         expect(gatilhoDaOrdem().textContent).toBe(vazio);
      });

      it("Tipo da Ordem escolhido e o X do chip antes do commit: o gatilho volta ao placeholder na hora e depois", async () => {
         reiniciar();
         render(<Tela />);
         const vazio = gatilhoDaOrdem().textContent;

         await act(async () => fireEvent.click(gatilhoDaOrdem()));
         await act(async () =>
            fireEvent.click(screen.getByRole("option", { name: "Missão" }))
         );

         await clicar("Remover filtro Ordem: Missão");
         expect(gatilhoDaOrdem().textContent).toBe(vazio);

         await comitarEAguardar();
         expect(gatilhoDaOrdem().textContent).toBe(vazio);
      });
   }
);

describe("cegep/missoes pagamentos — arrasto da outra data antes do commit", () => {
   it("Afastamento até anterior ao Afastamento de: este acompanha na hora, sem esperar a navegação", async () => {
      reiniciar("ini=2026-10-09&fim=2026-12-08");
      render(<TelaPagamentos />);

      await act(async () => {
         fireEvent.change(campo("Afastamento até"), {
            target: { value: "2026-10-01" },
         });
      });
      await act(async () => {
         vi.advanceTimersByTime(600);
      });

      // Escrita pendente: a URL comitada ainda é a antiga.
      expect(escritas).toHaveLength(1);
      expect(campo("Afastamento de").value).toBe("2026-10-01");
      expect(screen.getByText("Afastamento de: 01/10/2026")).toBeTruthy();

      await comitarEAguardar();
      expect(campo("Afastamento de").value).toBe("2026-10-01");
      expect(campo("Afastamento até").value).toBe("2026-10-01");
   });
});

describe.each(telas)("cegep/missoes %s — datas", (_n, Tela) => {
   const [DE, ATE] = DATAS[_n];
   const URL_PERIODO = "ini=2026-10-09&fim=2026-12-08";

   it("valor intermediário da digitação não grava nem arrasta a outra data", async () => {
      reiniciar(URL_PERIODO);
      render(<Tela />);

      // Mês "1" de 05/12: data válida anterior ao Afastamento.
      await act(async () => {
         fireEvent.change(campo(ATE), {
            target: { value: "2026-01-05" },
         });
      });
      await act(async () => {
         vi.advanceTimersByTime(200);
      });
      await act(async () => {
         fireEvent.change(campo(ATE), {
            target: { value: "2026-12-05" },
         });
      });
      await act(async () => {
         vi.advanceTimersByTime(600);
      });

      expect(escritas).toHaveLength(1);
      const q = consulta(escritas[0]);
      expect(q.get("fim")).toBe("2026-12-05");
      expect(q.get("ini")).toBe("2026-10-09");
      await comitarEAguardar();
      expect(campo(ATE).value).toBe("2026-12-05");
      expect(campo(DE).value).toBe("2026-10-09");
   });

   it("data recusada (ano pela metade) volta ao valor da URL no blur, sem escrever", async () => {
      reiniciar(URL_PERIODO);
      render(<Tela />);

      await act(async () => {
         campo(ATE).focus();
         fireEvent.change(campo(ATE), {
            target: { value: "0026-02-01" },
         });
      });
      await act(async () => {
         vi.advanceTimersByTime(1000);
      });
      await act(async () => {
         fireEvent.blur(campo(ATE));
      });

      expect(escritas).toHaveLength(0);
      expect(campo(ATE).value).toBe("2026-12-08");
   });

   it("voltar/avançar realinha as datas", async () => {
      reiniciar(URL_PERIODO);
      render(<Tela />);

      await act(async () => irPara("ini=2026-09-01&fim=2026-09-30"));
      expect(campo(DE).value).toBe("2026-09-01");
      expect(campo(ATE).value).toBe("2026-09-30");
   });
});

describe("cegep/missoes pagamentos — janela de datas", () => {
   it("min e max do outro campo seguem a URL, não o rascunho", async () => {
      reiniciar("ini=2026-10-09&fim=2026-12-08");
      render(<TelaPagamentos />);

      await act(async () => {
         fireEvent.change(campo("Afastamento de"), {
            target: { value: "2026-11-01" },
         });
      });
      await act(async () => {
         fireEvent.change(campo("Afastamento até"), {
            target: { value: "2026-09-01" },
         });
      });

      expect(campo("Afastamento até").min).toBe("2026-10-09");
      expect(campo("Afastamento de").max).toBe("2026-12-08");
   });

   it("Afastamento até anterior, já completo, arrasta o Afastamento de na mesma escrita", async () => {
      reiniciar("ini=2026-10-09&fim=2026-12-08");
      render(<TelaPagamentos />);

      await act(async () => {
         fireEvent.change(campo("Afastamento até"), {
            target: { value: "2026-10-01" },
         });
      });
      await act(async () => {
         vi.advanceTimersByTime(600);
      });

      expect(escritas).toHaveLength(1);
      const q = consulta(escritas[0]);
      expect(q.get("fim")).toBe("2026-10-01");
      expect(q.get("ini")).toBe("2026-10-01");
   });

   it("Afastamento posterior ao Regresso arrasta o Regresso", async () => {
      reiniciar("ini=2026-10-09&fim=2026-12-08");
      render(<TelaPagamentos />);

      await act(async () => {
         fireEvent.change(campo("Afastamento de"), {
            target: { value: "2026-12-20" },
         });
      });
      await act(async () => {
         vi.advanceTimersByTime(600);
      });

      const q = consulta(escritas[0]);
      expect(q.get("ini")).toBe("2026-12-20");
      expect(q.get("fim")).toBe("2026-12-20");
   });
});

describe("cegep/missoes registros — etiquetas", () => {
   it("o botão da etiqueta informa o estado e não submete formulário", async () => {
      reiniciar();
      render(<TelaRegistros />);

      const alfa = () => screen.getByRole("button", { name: "Alfa" });
      expect(alfa().getAttribute("aria-pressed")).toBe("false");
      expect(alfa().getAttribute("type")).toBe("button");

      await act(async () => {
         fireEvent.click(alfa());
      });
      // Antes do commit.
      expect(alfa().getAttribute("aria-pressed")).toBe("true");
   });

   it("'Limpar todos' esvazia também as etiquetas na hora", async () => {
      reiniciar("etiquetas=1,2");
      render(<TelaRegistros />);
      expect(
         screen
            .getByRole("button", { name: "Alfa" })
            .getAttribute("aria-pressed")
      ).toBe("true");

      await clicar("Limpar todos");

      expect(consulta(escritas.at(-1)!).has("etiquetas")).toBe(false);
      expect(
         screen
            .getByRole("button", { name: "Alfa" })
            .getAttribute("aria-pressed")
      ).toBe("false");
   });
});
