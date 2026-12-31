// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";

import { ComissSearchInline } from "@/app/(home)/cegep/missoes/calculadora/components/ComissSearchInline";
import { CombinacoesCard } from "@/app/(home)/cegep/missoes/calculadora/components/CombinacoesCard";
import { ImpactoComissPanel } from "@/app/(home)/cegep/missoes/calculadora/components/ImpactoComissPanel";
import { ImpactoComissRow } from "@/app/(home)/cegep/missoes/calculadora/components/ImpactoComissRow";
import { PernoitesCard } from "@/app/(home)/cegep/missoes/calculadora/components/PernoitesCard";
import { ResultadoPanel } from "@/app/(home)/cegep/missoes/calculadora/components/ResultadoPanel";
import type { ImpactoComiss } from "@/app/(home)/cegep/missoes/calculadora/hooks/useImpactoComissoes";
import type { CombinacaoRow } from "@/app/(home)/cegep/missoes/calculadora/hooks/useSimulacao";
import { formatSimulacaoError } from "@/app/(home)/cegep/missoes/calculadora/simulacaoErrors";
import { ApiError } from "services/Api";
import type { ComissList } from "services/routes/cegep/comiss";
import type { SimulacaoResultado } from "services/routes/cegep/missoes";

const abertos = vi.hoisted(() => ({
   data: [] as unknown[],
   isLoading: false,
   isError: false,
   isFetching: false,
   refetch: vi.fn(),
}));
vi.mock("@/hooks/queries/useComiss", async (importOriginal) => ({
   ...(await importOriginal<typeof import("@/hooks/queries/useComiss")>()),
   useComissList: () => abertos,
}));

afterEach(cleanup);

// Tabela e linhas do celular estão as duas no DOM (quem esconde é o CSS).
const primeiro = (nome: string) =>
   screen.getAllByLabelText(nome)[0] as HTMLInputElement;

describe("calculadora — militares", () => {
   function Tela() {
      const [linhas, setLinhas] = useState<CombinacaoRow[]>([
         { _key: "a", p_g: "cp", sit: "d", qtd: 1 },
         { _key: "b", p_g: "1s", sit: "g", qtd: 98 },
      ]);
      return (
         <CombinacoesCard
            combinacoes={linhas}
            setCombinacoes={setLinhas}
            duplicateIdx={new Set()}
         />
      );
   }

   it("cada linha tem controles com o próprio nome", () => {
      render(<Tela />);
      for (const n of [1, 2]) {
         for (const nome of [
            `Posto/graduação do militar ${n}`,
            `Situação do militar ${n}`,
            `Quantidade do militar ${n}`,
            `Diminuir quantidade do militar ${n}`,
            `Aumentar quantidade do militar ${n}`,
            `Remover militar ${n}`,
         ]) {
            // Um na tabela e um na linha do celular.
            expect(screen.getAllByLabelText(nome)).toHaveLength(2);
         }
      }
   });

   it("a quantidade fica entre 1 e 99", () => {
      render(<Tela />);
      const qtd = primeiro("Quantidade do militar 1");
      const digitar = (valor: string) => {
         fireEvent.change(qtd, { target: { value: valor } });
         fireEvent.blur(qtd);
      };

      digitar("500");
      expect(qtd.value).toBe("99");
      expect(
         primeiro("Aumentar quantidade do militar 1").hasAttribute("disabled")
      ).toBe(true);
      digitar("0");
      expect(qtd.value).toBe("1");
      expect(
         primeiro("Diminuir quantidade do militar 1").hasAttribute("disabled")
      ).toBe(true);
      digitar("abc");
      expect(qtd.value).toBe("1");

      fireEvent.click(primeiro("Aumentar quantidade do militar 2"));
      expect(primeiro("Quantidade do militar 2").value).toBe("99");
   });
});

describe("calculadora — pernoites", () => {
   it("todo início e fim tem nome, inclusive o início herdado", () => {
      const pernoite = (chave: string) => ({
         _key: chave,
         data_ini: "2026-11-02",
         data_fim: "2026-11-04",
         cidade_id: 0,
         cidade: undefined,
         meia_diaria: false,
         acrec_desloc: false,
         obs: "",
      });
      render(
         <PernoitesCard
            pnts={[pernoite("a"), pernoite("b")]}
            setPnts={vi.fn()}
            invalidIdx={new Set()}
            regraMeiaDiaria="nao_aplica"
         />,
         {
            // O campo de cidade usa uma consulta.
            wrapper: ({ children }) => (
               <QueryClientProvider client={new QueryClient()}>
                  {children}
               </QueryClientProvider>
            ),
         }
      );
      expect(primeiro("Início do pernoite 2").disabled).toBe(true);
      expect(primeiro("Início do pernoite 1").disabled).toBe(false);
      expect(primeiro("Fim do pernoite 2").value).toBe("2026-11-04");
   });
});

describe("calculadora — datas encadeadas", () => {
   const pernoite = (chave: string, ini: string, fim: string) => ({
      _key: chave,
      data_ini: ini,
      data_fim: fim,
      cidade_id: 0,
      cidade: undefined,
      meia_diaria: false,
      acrec_desloc: false,
      obs: "",
   });

   function Tela() {
      const [pnts, setPnts] = useState([
         pernoite("a", "2026-11-02", "2026-11-04"),
         pernoite("b", "2026-11-04", "2026-11-06"),
         pernoite("c", "2026-11-06", "2026-11-08"),
      ]);
      return (
         <QueryClientProvider client={new QueryClient()}>
            <PernoitesCard
               pnts={pnts}
               setPnts={setPnts}
               invalidIdx={new Set()}
               regraMeiaDiaria="nao_aplica"
            />
         </QueryClientProvider>
      );
   }

   it("o início segue o fim do anterior, ao editar e ao remover", () => {
      render(<Tela />);
      fireEvent.change(primeiro("Fim do pernoite 1"), {
         target: { value: "2026-11-05" },
      });
      expect(primeiro("Início do pernoite 2").value).toBe("2026-11-05");

      fireEvent.click(
         screen.getAllByRole("button", { name: "Remover pernoite 2" })[0]
      );
      expect(primeiro("Início do pernoite 2").value).toBe("2026-11-05");
      expect(primeiro("Fim do pernoite 2").value).toBe("2026-11-08");
   });
});

describe("calculadora — caixas de pernoite", () => {
   it("tabela e cartão dizem de qual pernoite é cada caixa", () => {
      const pernoite = (chave: string) => ({
         _key: chave,
         data_ini: "2026-11-02",
         data_fim: "2026-11-04",
         cidade_id: 0,
         cidade: undefined,
         meia_diaria: false,
         acrec_desloc: false,
         obs: "",
      });
      render(
         <QueryClientProvider client={new QueryClient()}>
            <PernoitesCard
               pnts={[pernoite("a"), pernoite("b")]}
               setPnts={vi.fn()}
               invalidIdx={new Set()}
               regraMeiaDiaria="nao_aplica"
            />
         </QueryClientProvider>
      );
      const caixas = (name: string) =>
         screen.queryAllByRole("checkbox", { name });
      for (const n of [1, 2]) {
         // "½ diária" é o texto do cartão; a tabela diz "Meia diária".
         expect(caixas(`½ diária do pernoite ${n}`)).toHaveLength(1);
         expect(caixas(`Meia diária do pernoite ${n}`)).toHaveLength(1);
         // Mesmo nome nas duas versões.
         expect(
            caixas(`Acréscimo de deslocamento do pernoite ${n}`)
         ).toHaveLength(2);
      }
   });
});

describe("calculadora — resultado", () => {
   const RESULTADO = {
      total_dias: 19,
      total_diarias: 18.5,
      total_geral: 100,
      combinacoes: [],
      pernoites: [],
   } as unknown as SimulacaoResultado;

   const painel = (
      props: Partial<React.ComponentProps<typeof ResultadoPanel>>
   ) =>
      render(
         <ResultadoPanel
            resultado={null}
            calculandoPrimeiro={false}
            atualizando={false}
            erro={null}
            motivoBloqueio={null}
            onTentarNovamente={vi.fn()}
            pnts={[]}
            {...props}
         />
      );

   it("mostra as diárias com vírgula", () => {
      painel({ resultado: RESULTADO });
      expect(screen.getByText("18,5")).toBeTruthy();
      expect(screen.queryByText("18.5")).toBeNull();
   });

   it("sem valor vigente (soldo ou diária) não oferece tentar novamente", () => {
      const erro = formatSimulacaoError(
         new ApiError(
            "Não há valores vigentes para simular:\n- Não há soldo vigente para TB em 02/11/2026"
         )
      );
      painel({ erro });
      expect(screen.getByRole("alert").textContent).toContain("soldo vigente");
      expect(screen.queryByRole("button")).toBeNull();
   });

   it.each([
      ["rede", new TypeError("Não foi possível falar com o servidor.")],
      ["500", new ApiError("Erro 500 — resposta inválida do servidor")],
      ["outra recusa", new ApiError("Corrija os seguintes itens:\n- x")],
   ])("falha de %s mantém o tentar novamente", (_, falha) => {
      const onTentarNovamente = vi.fn();
      painel({ erro: formatSimulacaoError(falha), onTentarNovamente });
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      expect(onTentarNovamente).toHaveBeenCalledOnce();
   });
});

describe("calculadora — busca de comissionamento", () => {
   it("filtra sem acento, acopla o escolhido e limpa o campo", async () => {
      const comiss = (id: number, nome: string) =>
         ({
            id,
            user: { p_g: "1s", nome_guerra: nome },
            completude: 10,
            dias_cumprir: 100,
         }) as unknown as ComissList;
      const onAcoplar = vi.fn();
      render(
         <ComissSearchInline
            disponiveis={[comiss(1, "jônatas"), comiss(2, "pedro")]}
            carregando={false}
            onRecarregar={vi.fn()}
            onAcoplar={onAcoplar}
         />
      );
      const campo = screen.getByRole("combobox", {
         name: "Buscar militar com comissionamento aberto",
      }) as HTMLInputElement;
      fireEvent.mouseDown(campo);
      fireEvent.click(campo);
      fireEvent.input(campo, {
         target: { value: "jona" },
         // Sem `inputType`, o Base UI trata como preenchimento automático.
         inputType: "insertText",
      });

      const opcoes = await screen.findAllByRole("option");
      expect(opcoes).toHaveLength(1);
      fireEvent.click(opcoes[0]);

      expect(onAcoplar).toHaveBeenCalledWith(
         expect.objectContaining({ id: 1 })
      );
      await waitFor(() => expect(campo.value).toBe(""));
      expect(screen.queryByRole("option")).toBeNull();
   });
});

describe("calculadora — falha na lista de comissionamentos", () => {
   function abrirBusca() {
      const campo = screen.getByRole("combobox", {
         name: "Buscar militar com comissionamento aberto",
      });
      fireEvent.mouseDown(campo);
      fireEvent.click(campo);
   }

   function painel(consulta: Partial<typeof abertos>) {
      Object.assign(abertos, {
         data: [
            {
               id: 1,
               user: { p_g: "1s", nome_guerra: "pedro" },
               completude: 10,
            },
         ],
         isError: false,
         isFetching: false,
         refetch: vi.fn(),
         ...consulta,
      });
      render(
         <QueryClientProvider client={new QueryClient()}>
            <ImpactoComissPanel pnts={[]} acrecDesloc={false} />
         </QueryClientProvider>
      );
      abrirBusca();
   }
   const tentar = () =>
      screen.findByRole("button", { name: "Tentar novamente" });

   it("com lista em tela, avisa e refaz a consulta", async () => {
      painel({ isError: true });
      expect(
         await screen.findByText(
            "Não foi possível atualizar os comissionamentos"
         )
      ).toBeTruthy();
      expect(screen.getByRole("option").textContent).toContain("pedro");
      const botao = await tentar();
      expect(botao.getAttribute("aria-disabled")).toBe("false");
      fireEvent.click(botao);
      expect(abertos.refetch).toHaveBeenCalledOnce();
   });

   it("com a nova tentativa em curso, o botão mostra que está tentando", async () => {
      painel({ isError: true, isFetching: true });
      expect((await tentar()).getAttribute("aria-disabled")).toBe("true");
   });

   it("sem lista nenhuma, o erro toma o lugar dela", async () => {
      painel({ data: [], isError: true });
      expect(
         await screen.findByText(
            "Não foi possível carregar os comissionamentos"
         )
      ).toBeTruthy();
      fireEvent.click(await tentar());
      expect(abertos.refetch).toHaveBeenCalledOnce();
   });

   it("atualização de fundo comum não mostra aviso nem 'Procurando…'", async () => {
      // Lista vazia: é nela que uma busca em curso trocaria o texto.
      painel({ data: [], isFetching: true });
      expect(
         await screen.findByText(
            "Todos os comissionamentos abertos já estão na simulação"
         )
      ).toBeTruthy();
      expect(screen.queryByText("Procurando…")).toBeNull();
      expect(
         screen.queryByRole("button", { name: "Tentar novamente" })
      ).toBeNull();
   });
});

describe("calculadora — o ~ do comparativo", () => {
   function abrirDetalhes(isPeriodo: boolean) {
      const comiss = {
         id: 1,
         user: { p_g: "3s", nome_guerra: "fulano" },
         dias_cumprir: isPeriodo ? 100 : null,
         dias_comp: 0,
         vals_comp: 670,
         valor_aj_ab: 3350,
         valor_aj_fc: 0,
         completude: 0,
         modulo: false,
      } as unknown as ComissList;
      const impacto: ImpactoComiss = {
         comiss,
         isPeriodo,
         atual: 0,
         atualBruta: 0,
         projetada: 50,
         projetadaBruta: 50,
         ganho: 50,
         deltaDias: isPeriodo ? 5 : 0,
         deltaValor: isPeriodo ? 0 : 1675,
         fechaModulo: false,
      };
      render(
         <ImpactoComissRow
            comiss={comiss}
            impacto={impacto}
            onRemover={vi.fn()}
         />
      );
      fireEvent.click(screen.getByRole("button", { name: "detalhes" }));
   }

   it("explica que são reais convertidos em diárias", () => {
      abrirDetalhes(false);
      expect(
         screen
            .getByText(/convertidos em diárias de/)
            .textContent?.replace(/\s+/g, " ")
      ).toContain("R$ 335,00");
      // 670 computados, 1675 da missão e 3350 previstos, a 335 por diária.
      const metrica = (rotulo: string) =>
         screen.getByText(rotulo).parentElement?.textContent;
      expect(metrica("Computado")).toBe("Computado~2d");
      expect(metrica("Simulado")).toBe("Simulado~+5d");
      expect(metrica("Restante")).toBe("Restante~3d");
   });

   it("no período, que conta dias de verdade, não há explicação", () => {
      abrirDetalhes(true);
      expect(screen.queryByText(/convertidos em diárias de/)).toBeNull();
   });
});
