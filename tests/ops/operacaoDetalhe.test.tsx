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

const m = vi.hoisted(() => ({
   operacao: vi.fn(),
   etapas: vi.fn(),
   pessoal: vi.fn(),
   candidatas: vi.fn(),
   associar: vi.fn(),
   desassociar: vi.fn(),
   adicionar: vi.fn(),
   faltantes: vi.fn(),
   atualizar: vi.fn(),
   remover: vi.fn(),
   excluir: vi.fn(),
   editar: vi.fn(),
   usuarios: vi.fn(),
   toast: vi.fn(),
   perms: null as string[] | null,
   catalogoCarregando: false,
}));

const VER_EFETIVO = "ops.operacoes.militar:view";

vi.mock("next/navigation", async () => ({
   ...(await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/ops/operacoes/8"
   ),
   useParams: () => ({ id: "8" }),
}));
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: m.toast }),
}));
// `null`: tudo liberado; senão, só "recurso:permissão".
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (r: string, p: string) =>
         m.perms === null || m.perms.includes(`${r}:${p}`),
   }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      ordem: (cod: string) => ["pil", "os"].indexOf(cod),
      label: (cod: string) => cod,
      colors: (cod: string) => ({ chip: `cor-${cod}`, text: "" }),
      isLoading: m.catalogoCarregando,
      posicoes: (cod: string) =>
         (cod === "pil" ? ["1P", "2P", "IN", "AL"] : ["OS"]).map((p) => ({
            cod: p,
            nome: p,
         })),
   }),
}));
vi.mock("services/routes/ops/operacoes", async (original) => ({
   ...(await original<object>()),
   getOperacao: m.operacao,
   getOperacaoEtapas: m.etapas,
   getPessoal: m.pessoal,
   getCandidatas: m.candidatas,
   associarEtapas: m.associar,
   desassociarEtapa: m.desassociar,
   addPessoalLote: m.adicionar,
   getPessoalFaltantes: m.faltantes,
   updatePessoal: m.atualizar,
   removePessoal: m.remover,
   deleteOperacao: m.excluir,
   updateOperacao: m.editar,
}));
vi.mock("services/routes/ops/redop", () => ({
   getRedop: () => new Promise(() => {}),
}));
vi.mock("services/routes/users", async (original) => ({
   ...(await original<object>()),
   getUsers: m.usuarios,
}));

import OperacaoDetailPage from "@/app/(home)/ops/operacoes/[id]/page";
import { OperacaoFetchError } from "services/routes/ops/operacoes";

import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const kpis = {
   horas: 180,
   etapas: 2,
   anv: 1,
   pax: 0,
   carga: 500,
   comb: 800,
   lub: 12.5,
   pqd: 0,
   comb_transf: 0,
   heavy_qtd: 1,
   cds_qtd: 2,
   peso_lancado: 1250,
   missoes: 1,
   modelos: 1,
};
const operacao = (extra: object = {}) => ({
   id: 8,
   numero: 6,
   nome: "Operação Teste",
   tipo: "exercicio",
   status: "encerrada",
   documento_referencia: null,
   cidade: { codigo: 1, nome: "Canoas", uf: "RS" },
   data_inicio: "2026-03-01",
   data_fim: "2026-03-10",
   dias: 10,
   obs: null,
   valor_diarias: null,
   redop_referencia: null,
   created_at: "2026-03-01T00:00:00",
   kpis,
   esforco: { rows: [], total_etapas: 0, total_horas: 0 },
   sebo: [
      {
         trip_id: 1,
         p_g: "2s",
         nome_guerra: "bruzzi",
         oper: "op",
         func: "os",
         etapas: 2,
         horas: 180,
      },
      {
         trip_id: 2,
         p_g: "cp",
         nome_guerra: "beto",
         oper: "op",
         func: "pil",
         etapas: 2,
         horas: 120,
      },
      {
         trip_id: 3,
         p_g: "tn",
         nome_guerra: "caio",
         oper: "al",
         func: "pil",
         etapas: 1,
         horas: 60,
      },
   ],
   // Beto, o mais moderno dos pilotos, voou mais; Bruzzi só voou como OS.
   sebo_funcoes: [
      {
         func: "os",
         militares: [
            {
               trip_id: 1,
               p_g: "2s",
               nome_guerra: "bruzzi",
               oper: "op",
               antiguidade: 9,
               etapas: 2,
               horas: 180,
               posicoes: { OS: 180 },
            },
         ],
      },
      {
         func: "pil",
         militares: [
            {
               trip_id: 2,
               p_g: "cp",
               nome_guerra: "beto",
               oper: "op",
               antiguidade: 5,
               etapas: 2,
               horas: 120,
               posicoes: { XX: 30, "2P": 90 },
            },
            {
               trip_id: 3,
               p_g: "tn",
               nome_guerra: "caio",
               oper: "al",
               antiguidade: 2,
               etapas: 1,
               horas: 60,
               posicoes: { AL: 15, "1P": 45 },
            },
         ],
      },
   ],
   ...extra,
});
const etapa = (id: number, origem: string, anv: string, tvoo: number) => ({
   id,
   data: `2026-03-0${id}`,
   origem,
   destino: "SBFL",
   anv,
   esforco: null,
   tvoo,
   dep: "10:00:00",
   arr: "11:00:00",
   pax: null,
   carga: 0,
   comb: null,
   lub: null,
});
const periodo = (
   id: number,
   userId: number,
   nome: string,
   ant: number,
   ingresso: string,
   regresso: string,
   dias: number,
   extra: object = {}
) => ({
   id,
   user: {
      id: userId,
      p_g: "cp",
      nome_guerra: nome,
      posto: { ant, circulo: "of_int" },
      antiguidade: ant * 1000 + userId,
   },
   func: "Tripulante",
   sit: "d",
   data_ingresso: `2026-03-${ingresso}`,
   data_regresso: `2026-03-${regresso}`,
   dias,
   ...extra,
});
const candidata = (id: number, anv: string, bloqueada = false) => ({
   id,
   data: "2026-03-02",
   origem: `OR${id}`,
   destino: "SBFL",
   anv,
   missao_id: 1,
   tvoo: 30,
   dep: "10:00:00",
   arr: "10:30:00",
   bloqueada,
   operacao_atual: bloqueada ? 3 : null,
});
const recusa = (message: string) => ({ ok: false, message });

beforeEach(() => {
   m.perms = null;
   m.catalogoCarregando = false;
   m.operacao.mockReset().mockResolvedValue(operacao());
   m.etapas
      .mockReset()
      .mockResolvedValue([
         etapa(1, "SBGL", "2850", 60),
         etapa(2, "SBBR", "2857", 120),
      ]);
   // Ana (mais antiga) tem dois períodos; o segundo dela é o mais curto e o
   // que um ordenar por período ou dias por vínculo jogaria para longe.
   m.pessoal
      .mockReset()
      .mockResolvedValue([
         periodo(1, 1, "ana", 1, "01", "05", 5),
         periodo(2, 2, "beto", 2, "02", "04", 3, { sit: "c" }),
         periodo(3, 1, "ana", 1, "09", "09", 1, { func: "Apoio", sit: "g" }),
      ]);
   m.candidatas
      .mockReset()
      .mockResolvedValue([
         candidata(11, "2850"),
         candidata(12, "2857"),
         candidata(13, "2850", true),
      ]);
   for (const fn of [
      m.associar,
      m.desassociar,
      m.adicionar,
      m.atualizar,
      m.remover,
      m.excluir,
   ])
      fn.mockReset().mockResolvedValue({ ok: true });
   m.faltantes.mockReset().mockResolvedValue([]);
   m.usuarios.mockReset().mockResolvedValue({
      items: [
         {
            id: 9,
            p_g: "mj",
            nome_guerra: "rômulo",
            unidade: "11gt",
            posto: { short: "mj" },
         },
      ],
   });
   m.toast.mockReset();
});
afterEach(cleanup);

async function abrir(query = "") {
   reiniciar(query);
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
   });
   render(
      <QueryClientProvider client={client}>
         <OperacaoDetailPage />
      </QueryClientProvider>
   );
   await waitFor(() =>
      expect(screen.queryByText("Carregando operação…")).toBeNull()
   );
   return client;
}
const botao = (name: string | RegExp) =>
   screen.getByRole<HTMLButtonElement>("button", { name });
const semBotao = (name: string | RegExp) =>
   expect(screen.queryByRole("button", { name })).toBeNull();
const clicar = (alvo: HTMLElement) =>
   act(async () => {
      fireEvent.click(alvo, { detail: 0 });
   });
const abas = () => screen.getAllByRole("tab").map((t) => t.textContent);
const escolher = (rotulo: string, value: string) =>
   fireEvent.change(screen.getByRole("combobox", { name: rotulo }), {
      target: { value },
   });
/** Linhas da tabela em tela, sem o cabeçalho. */
const linhas = () =>
   within(screen.getByRole("table"))
      .getAllByRole("row")
      .slice(1)
      .map((tr) => tr.textContent);
const tela = () => document.body.textContent;
const irPara = async (nome: RegExp) => {
   await clicar(screen.getByRole("tab", { name: nome }));
   await comitarEAguardar();
};

describe("abas e URL", () => {
   it("Resumo fica fora da URL; as outras entram e voltam por ela", async () => {
      await abrir();
      await waitFor(() => expect(abas()).toContain("Efetivo 2"));
      expect(abas()).toEqual([
         "Resumo",
         "REDOP",
         "Etapas 2",
         "Efetivo 2",
         "Pau de sebo 3",
      ]);
      await irPara(/Efetivo/);
      expect(escritas.at(-1)).toBe("/ops/operacoes/8?tab=efetivo");
      await irPara(/Resumo/);
      expect(escritas.at(-1)).toBe("/ops/operacoes/8");
   });

   it("Ver todos abre o pau de sebo", async () => {
      await abrir();
      await clicar(botao("Ver todos"));
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe("/ops/operacoes/8?tab=sebo");
      screen.getByRole("group", { name: "Operacionalidade" });
   });

   it("sem o dado, a aba não mostra número, e cada uma falha sozinha", async () => {
      m.etapas.mockRejectedValue(new Error("fora"));
      m.pessoal.mockRejectedValue(new Error("fora"));
      await abrir("tab=etapas");
      await screen.findByText("Não foi possível carregar as etapas");
      expect(abas()).toEqual([
         "Resumo",
         "REDOP",
         "Etapas",
         "Efetivo",
         "Pau de sebo 3",
      ]);
      expect(screen.queryByText("Nenhuma etapa associada")).toBeNull();
      await irPara(/Efetivo/);
      screen.getByText("Não foi possível carregar o efetivo");
      expect(screen.queryByText("Nenhum militar registrado")).toBeNull();
      await irPara(/Resumo/);
      screen.getByText("Indisponível");
      screen.getByRole("alert");
   });

   it("atualização que falha mantém o dado e avisa", async () => {
      const client = await abrir("tab=etapas");
      await screen.findAllByText(/SBGL/);
      m.etapas.mockRejectedValue(new Error("fora"));
      await act(() => client.refetchQueries());
      await screen.findByText("Não foi possível atualizar as etapas");
      expect(linhas()).toHaveLength(2);
   });

   it("404 não oferece nova tentativa; falha de rede oferece", async () => {
      m.operacao.mockRejectedValue(new OperacaoFetchError(404));
      await abrir();
      await screen.findByText("Operação não encontrada");
      semBotao("Tentar novamente");
      cleanup();
      m.operacao.mockRejectedValue(new Error("rede"));
      reiniciar();
      render(
         <QueryClientProvider
            client={
               new QueryClient({
                  defaultOptions: { queries: { retryDelay: 0 } },
               })
            }
         >
            <OperacaoDetailPage />
         </QueryClientProvider>
      );
      await screen.findByRole("button", { name: "Tentar novamente" });
   });
});

describe("resumo", () => {
   const indicador = (label: string) =>
      screen.getByText(label, { selector: "dt" }).parentElement.textContent;

   it("zero vira frase, ausente fica como Indisponível", async () => {
      m.operacao.mockResolvedValue(
         operacao({ kpis: { ...kpis, lub: undefined } })
      );
      await abrir();
      await screen.findByText("Efetivo", { selector: "dt" });
      screen.getByText(
         "Sem registro: Pax transportados, PQDs lançados e combustível transferido."
      );
      expect(
         screen.queryByText("PQDs lançados", { selector: "dt" })
      ).toBeNull();
      expect(indicador("Lubrificante consumido")).toContain("Indisponível");
      expect(indicador("Etapas")).toBe("Etapas21 missão");
      expect(indicador("Cargas lançadas")).toContain("31 Heavy / 2 CDS");
      expect(indicador("Carga transportada")).toContain("500 kg");
      await waitFor(() =>
         expect(indicador("Efetivo")).toBe("Efetivo2militares")
      );
   });

   it("sem ver o efetivo, o último indicador fecha a grade", async () => {
      const ultimo = () =>
         screen.getByText("Cargas lançadas", { selector: "dt" }).parentElement
            .className;
      await abrir();
      expect(ultimo()).not.toContain("col-span");
      cleanup();
      m.perms = [];
      await abrir();
      // Sete indicadores: sobra uma célula nas duas larguras.
      expect(ultimo()).toContain("col-span-2 md:col-span-2");
   });

   it("efetivo carregando não é zero nem indisponível", async () => {
      m.pessoal.mockReturnValue(new Promise(() => {}));
      await abrir();
      expect(indicador("Efetivo")).toBe("Efetivo");
      expect(screen.queryByText("Indisponível")).toBeNull();
   });
});

describe("etapas", () => {
   it("mostra a mais recente primeiro, sem confundir nulo com zero", async () => {
      await abrir("tab=etapas");
      await screen.findByRole("table");
      expect(linhas()[0]).toContain("SBBR");
      expect(linhas()[1]).toContain("SBGL");
      expect(
         within(screen.getByRole("table"))
            .getAllByRole("columnheader")
            .slice(0, 5)
            .map((c) => c.textContent)
      ).toEqual(["Data", "Origem", "Destino", "Dep", "Pso"]);
      const [, origem, destino, dep, pso, , , pax, carga] = within(
         within(screen.getByRole("table")).getAllByRole("row")[1]
      ).getAllByRole("cell");
      expect([origem, destino, dep, pso].map((c) => c.textContent)).toEqual([
         "SBBR",
         "SBFL",
         "10:00",
         "11:00",
      ]);
      expect(pax.textContent).toBe("—não informado");
      expect(carga.textContent).toBe("0");
   });

   it("busca e aeronave recortam a lista e o total, e sobrevivem à aba", async () => {
      await abrir("tab=etapas");
      await screen.findByRole("table");
      screen.getByRole("option", { name: "2857 (1)" });
      expect(tela()).toContain("Total 03:00");
      escolher("Aeronave", "2857");
      expect(linhas()).toHaveLength(1);
      expect(tela()).toContain("1 etapaTotal 02:00");
      await irPara(/Efetivo/);
      await irPara(/Etapas/);
      expect(linhas()).toHaveLength(1);
      fireEvent.change(screen.getByRole("searchbox"), {
         target: { value: "sbgl" },
      });
      screen.getByText("Nenhuma etapa neste recorte");
   });

   it("sem a última etapa da aeronave filtrada, volta a mostrar as outras", async () => {
      await abrir("tab=etapas");
      await screen.findByRole("table");
      escolher("Aeronave", "2857");
      m.etapas.mockResolvedValue([etapa(1, "SBGL", "2850", 60)]);
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Desassociar etapa/,
         })
      );
      await clicar(botao("Desassociar"));
      await waitFor(() => expect(linhas()[0]).toContain("SBGL"));
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("tab", { name: /Etapas/ })
         )
      );
   });

   it("desassocia com confirmação, que não fecha durante o envio", async () => {
      let falhar: (erro: Error) => void;
      m.desassociar.mockReturnValue(new Promise((_, r) => (falhar = r)));
      await abrir("tab=etapas");
      await screen.findByRole("table");
      await clicar(
         within(screen.getByRole("table")).getAllByRole("button", {
            name: /Desassociar etapa/,
         })[0]
      );
      expect(m.desassociar).not.toHaveBeenCalled();
      await clicar(botao("Desassociar"));
      await waitFor(() => expect(m.desassociar).toHaveBeenCalledWith(8, 2));
      fireEvent.keyDown(document.body, { key: "Escape" });
      screen.getByRole("dialog");
      await act(async () => falhar(new Error("recusado")));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(m.toast).toHaveBeenCalledWith({
         message: "recusado",
         type: "error",
      });
   });

   it("sem permissão, não há associar nem desassociar", async () => {
      m.perms = [];
      await abrir("tab=etapas");
      await screen.findByRole("table");
      semBotao("Associar etapas");
      semBotao(/Desassociar/);
   });
});

describe("pau de sebo", () => {
   const funcao = (name: string) =>
      screen.getByRole<HTMLInputElement>("radio", { name });

   // Duas tabelas lado a lado: o ranking e as posições a bordo.
   const tabela = (i: number) =>
      within(screen.getAllByRole("table")[i])
         .getAllByRole("row")
         .map((r) => r.textContent);
   const linhas = () => tabela(0).slice(1);

   it("uma função por vez, na ordem do catálogo; a operacionalidade recorta", async () => {
      await abrir("tab=sebo");
      expect(funcao("PIL").checked).toBe(true);
      expect(funcao("PIL").parentElement.className).toContain("cor-pil");
      expect(funcao("OS").parentElement.className).not.toContain("cor-os");
      expect(linhas()).toHaveLength(2);
      expect(linhas()[0]).toBe("cpbetoPO202:00");
      expect(tela()).toContain("2 tripulantesTotal 03:00");

      await clicar(botao("AL"));
      expect(linhas()).toHaveLength(1);
      // O filtro vale para as duas tabelas e para o total.
      expect(tabela(1)).toEqual(["PGNome2PXX", "cpbeto01:3000:30"]);
      expect(tela()).toContain("1 tripulanteTotal 02:00");
      await clicar(botao("PO"));
      screen.getByText("Nenhuma operacionalidade selecionada");

      await clicar(botao("PO"));
      await clicar(funcao("OS"));
      expect(linhas()).toEqual(["2sbruzziOP203:00"]);
      // A sigla de piloto não vale para as outras funções.
      botao("OP");
      semBotao("AL");

      // O recorte sobrevive à troca de função e de aba.
      await irPara(/Resumo/);
      await irPara(/Pau de sebo/);
      expect(funcao("OS").checked).toBe(true);
      await clicar(funcao("PIL"));
      expect(botao("AL").getAttribute("aria-pressed")).toBe("false");
      expect(linhas()).toHaveLength(1);
   });

   it("ao lado, as horas por posição a bordo, do mais antigo ao mais moderno", async () => {
      await abrir("tab=sebo");
      // Só as posições voadas (sem IN), na ordem do catálogo; a que saiu dele
      // fica no fim.
      expect(tabela(1)).toEqual([
         "PGNome1P2PALXX",
         "tncaio00:45–00:15–",
         "cpbeto–01:30–00:30",
      ]);
      await clicar(funcao("OS"));
      expect(tabela(1)).toEqual(["PGNomeOS", "2sbruzzi03:00"]);
   });

   it("a função escolhida some dos dados: volta à primeira", async () => {
      const client = await abrir("tab=sebo");
      await clicar(funcao("OS"));
      const atual = operacao();
      m.operacao.mockResolvedValue({
         ...atual,
         sebo_funcoes: atual.sebo_funcoes.filter((s) => s.func !== "os"),
      });
      await act(() => client.invalidateQueries());
      await waitFor(() => expect(funcao("PIL").checked).toBe(true));
      expect(linhas()).toHaveLength(2);
   });

   it("espera o catálogo para escolher a função", async () => {
      m.catalogoCarregando = true;
      await abrir("tab=sebo");
      screen.getByText("Carregando o pau de sebo…");
      expect(screen.queryByRole("radio")).toBeNull();
   });

   it("no Resumo, as funções se misturam e aparecem na tabela", async () => {
      await abrir();
      const resumo = screen.getAllByRole("table").at(-1);
      expect(
         within(resumo)
            .getAllByRole("row")
            .map((r) => r.textContent)
      ).toEqual([
         "PGNomeFuncEtapasHoras",
         "2sbruzzios203:00",
         "cpbetopil202:00",
         "tncaiopil101:00",
      ]);
   });
});

describe("associar etapas", () => {
   const janela = async () => {
      await abrir("tab=etapas");
      await clicar(
         await screen.findByRole("button", { name: "Associar etapas" })
      );
      await screen.findByRole("dialog");
      await waitFor(() =>
         within(screen.getByRole("dialog")).getByRole("table")
      );
   };
   const tabela = () =>
      within(within(screen.getByRole("dialog")).getByRole("table"));
   const marcada = (i: number) =>
      tabela()
         .getByRole("checkbox", { name: new RegExp(`OR${i} `) })
         .getAttribute("aria-checked");
   const enviar = () => botao(/^Associar( \d)?( etapas?)?$/);

   it("marcar todas pega as visíveis e livres; a seleção sobrevive ao filtro", async () => {
      await janela();
      expect(enviar().disabled).toBe(true);
      tabela().getByText("Outra operação");
      expect(
         tabela()
            .getByRole("checkbox", { name: /OR13 / })
            .hasAttribute("disabled")
      ).toBe(true);
      escolher("Aeronave", "2850");
      await clicar(tabela().getByRole("checkbox", { name: /Marcar todas/ }));
      expect(marcada(11)).toBe("true");
      expect(marcada(13)).toBe("false");
      escolher("Aeronave", "2857");
      await clicar(tabela().getByRole("checkbox", { name: /OR12 / }));
      escolher("Aeronave", "");
      expect(enviar().textContent).toBe("Associar 2 etapas");
   });

   it("releitura tira da conta o que sumiu; recusa mantém a janela", async () => {
      m.associar.mockResolvedValue(recusa("Alguma etapa já foi associada"));
      await janela();
      await clicar(tabela().getByRole("checkbox", { name: /OR11 / }));
      await clicar(tabela().getByRole("checkbox", { name: /OR12 / }));
      m.candidatas.mockResolvedValue([candidata(12, "2857")]);
      await clicar(enviar());
      expect(m.associar).toHaveBeenCalledWith(8, [11, 12]);
      await waitFor(() =>
         expect(enviar().textContent).toBe("Associar 1 etapa")
      );
      expect(m.toast).toHaveBeenCalledWith({
         message: "Alguma etapa já foi associada",
         type: "error",
      });
      await clicar(enviar());
      expect(m.associar).toHaveBeenLastCalledWith(8, [12]);
   });

   it("diz em português o que foi associado e o que ficou bloqueado", async () => {
      m.associar.mockResolvedValue({
         ok: true,
         data: { associadas: 3, bloqueadas: [7] },
         message: "3 etapa(s) associada(s)",
      });
      await janela();
      await clicar(tabela().getByRole("checkbox", { name: /OR11 / }));
      await clicar(enviar());
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(m.toast).toHaveBeenCalledWith({
         message:
            "3 etapas associadas. 1 ficou bloqueada por já ser de outra operação.",
         type: "success",
      });
   });

   it("nenhuma associada é erro, e a janela fica", async () => {
      m.associar.mockResolvedValue({
         ok: true,
         data: { associadas: 0, bloqueadas: [11] },
      });
      await janela();
      await clicar(tabela().getByRole("checkbox", { name: /OR11 / }));
      await clicar(enviar());
      await waitFor(() =>
         expect(m.toast).toHaveBeenCalledWith({
            message:
               "Nenhuma etapa associada. 1 ficou bloqueada por já ser de outra operação.",
            type: "error",
         })
      );
      screen.getByRole("dialog");
   });

   it("dois cliques juntos enviam uma vez; depois da recusa, envia de novo", async () => {
      m.associar.mockResolvedValue(recusa("fora"));
      await janela();
      await clicar(tabela().getByRole("checkbox", { name: /OR11 / }));
      await act(async () => {
         enviar().click();
         enviar().click();
      });
      expect(m.associar).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(enviar().disabled).toBe(false));
      await clicar(enviar());
      expect(m.associar).toHaveBeenCalledTimes(2);
   });

   it("releitura que leva todas da aeronave filtrada volta a mostrar as outras", async () => {
      m.associar.mockResolvedValue(recusa("fora"));
      await janela();
      escolher("Aeronave", "2857");
      await clicar(tabela().getByRole("checkbox", { name: /OR12 / }));
      m.candidatas.mockResolvedValue([candidata(11, "2850")]);
      await clicar(enviar());
      await waitFor(() => tabela().getByRole("checkbox", { name: /OR11 / }));
   });

   it("com seleção, fechar pergunta antes; no envio, não fecha", async () => {
      await janela();
      await clicar(tabela().getByRole("checkbox", { name: /OR11 / }));
      await clicar(botao("Cancelar"));
      screen.getByText("Descartar alterações?");
      await clicar(botao("Continuar editando"));
      m.associar.mockReturnValue(new Promise(() => {}));
      await clicar(enviar());
      await waitFor(() => semBotao("Fechar"));
      fireEvent.keyDown(document.body, { key: "Escape" });
      screen.getByRole("dialog");
      expect(screen.queryByText("Descartar alterações?")).toBeNull();
   });
});

describe("efetivo", () => {
   const nomes = () => linhas().map((t) => (/ana/i.test(t) ? "ana" : "beto"));
   const ordenar = (coluna: string) => clicar(botao(coluna));
   const chip = (name: string) => botao(name);
   const faltante = (
      user_id: number,
      nome: string,
      primeiro = "2026-03-02",
      ultimo = primeiro
   ) => ({
      user_id,
      p_g: "2s",
      nome_guerra: nome,
      primeiro_voo: primeiro,
      ultimo_voo: ultimo,
   });

   it("uma linha por período, sem intercalar os de um militar", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      expect(nomes()).toEqual(["ana", "ana", "beto"]);
      for (const coluna of [
         "Período",
         "Função",
         "Situação",
         "Dias",
         "Militar",
      ]) {
         for (let i = 0; i < 2; i++) {
            await ordenar(coluna);
            expect(nomes().join()).toContain("ana,ana");
         }
      }
      expect(tela()).toContain("2 períodos · 3 dias fora");
      expect(linhas().join()).toContain("5 de 6");
      expect(tela()).toContain("2 Intermediários");
      expect(tela()).toContain("2 militares em 3 períodos9 dias-militar");
      // As datas da operação nas pontas da presença.
      screen.getByRole("columnheader", {
         name: /^01\/03\s*Presença\s*10\/03$/,
      });
   });

   it("os botões trazem o total em períodos e desligam o recorte, que sobrevive à aba", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.queryByRole("combobox")).toBeNull();
      const doGrupo = (name: string) =>
         within(screen.getByRole("group", { name }))
            .getAllByRole("button")
            .map((b) => [b.textContent, b.getAttribute("aria-pressed")]);
      // Só o que há nos dados, tudo ligado.
      expect(doGrupo("Função")).toEqual([
         ["Tripulante 2", "true"],
         ["Apoio 1", "true"],
      ]);
      expect(doGrupo("Situação")).toEqual([
         ["Diária 1", "true"],
         ["Grat Rep 1", "true"],
         ["Comiss 1", "true"],
      ]);

      await clicar(chip("Tripulante 2"));
      expect(linhas()).toHaveLength(1);
      // A única linha do recorte traz o nome, mesmo sendo o segundo vínculo.
      expect(linhas()[0]).not.toContain(", período");
      expect(tela()).toContain("1 Intermediário");
      expect(tela()).toContain("1 militar1 dias-militar");
      // A contagem do botão é do total.
      expect(chip("Tripulante 2").getAttribute("aria-pressed")).toBe("false");

      await irPara(/Resumo/);
      await irPara(/Efetivo/);
      expect(linhas()).toHaveLength(1);

      await clicar(chip("Grat Rep 1"));
      screen.getByText("Nenhum militar neste recorte");
      await clicar(botao("Limpar filtros"));
      expect(linhas()).toHaveLength(3);
   });

   it("remover tira o botão que ficou sem dado e leva o foco à aba", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      await clicar(chip("Tripulante 2"));
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Editar CP ANA/,
         })
      );
      m.pessoal.mockResolvedValue([periodo(1, 1, "ana", 1, "01", "05", 5)]);
      await clicar(botao("Remover"));
      await clicar(
         within(screen.getAllByRole("dialog").at(-1)).getByRole("button", {
            name: "Remover",
         })
      );
      await waitFor(() => semBotao(/^Apoio/));
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("tab", { name: /Efetivo/ })
         )
      );
   });

   it("quem só remove abre em consulta e remove", async () => {
      m.perms = [VER_EFETIVO, "ops.operacoes.militar:delete"];
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      semBotao(/Associar/);
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Abrir CP BETO/,
         })
      );
      semBotao("Salvar");
      await clicar(botao("Remover"));
      expect(m.remover).not.toHaveBeenCalled();
      await clicar(
         within(screen.getAllByRole("dialog").at(-1)).getByRole("button", {
            name: "Remover",
         })
      );
      await waitFor(() => expect(m.remover).toHaveBeenCalledWith(8, 2));
   });

   it("sem permissão, não há ação nenhuma, nem consulta de quem voou", async () => {
      m.perms = [VER_EFETIVO];
      m.faltantes.mockResolvedValue([faltante(20, "davi")]);
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      semBotao(/CP BETO|Associar|Ver quem/i);
      semBotao("Mais ações");
      semBotao("Editar");
      expect(m.faltantes).not.toHaveBeenCalled();
   });

   // No celular, a lista; o CSS esconde uma das duas.
   const cartoes = () => within(screen.getByRole("list"));

   it("no celular, a linha inteira abre a edição", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      const [ana, segundo, beto] = cartoes().getAllByRole("button");
      expect(ana.textContent).toContain("2 períodos · 6 dias · 3 dias fora");
      expect(segundo.textContent).toContain("2º período");
      expect(beto.querySelector("button")).toBeNull();
      await clicar(beto);
      expect(
         within(screen.getByRole("dialog")).getByRole("heading").textContent
      ).toBe("cp beto");
   });

   it("no celular, para quem só vê, a linha não é botão", async () => {
      m.perms = [VER_EFETIVO];
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      expect(cartoes().getAllByRole("listitem")).toHaveLength(3);
      expect(cartoes().queryByRole("button")).toBeNull();
   });

   it.each([
      [1, "1 militar voou e não está no efetivo."],
      [2, "2 militares voaram e não estão no efetivo."],
   ])("avisa quem voou e não está (%i)", async (n, texto) => {
      m.faltantes.mockResolvedValue(
         [faltante(20, "davi"), faltante(21, "eva")].slice(0, n)
      );
      await abrir("tab=efetivo");
      await clicar(await screen.findByRole("button", { name: "Ver quem" }));
      expect(tela()).toContain(texto);
      screen.getByRole("dialog");
   });

   it("ninguém faltando não avisa; consulta com falha avisa e a aba segue", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      semBotao("Ver quem");
      cleanup();
      m.faltantes.mockReset().mockRejectedValue(new Error("fora"));
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      await screen.findByText("Não foi possível conferir quem voou");
      semBotao("Ver quem");
      expect(linhas()).toHaveLength(3);
      botao("Associar");
      m.faltantes.mockResolvedValue([faltante(20, "davi")]);
      await clicar(botao("Tentar novamente"));
      await screen.findByRole("button", { name: "Ver quem" });
      expect(
         screen.queryByText("Não foi possível conferir quem voou")
      ).toBeNull();
   });

   it("quem não associa não vê a falha de quem voou", async () => {
      m.perms = [VER_EFETIVO];
      m.faltantes.mockRejectedValue(new Error("fora"));
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      await act(async () => {});
      expect(
         screen.queryByText("Não foi possível conferir quem voou")
      ).toBeNull();
   });

   it("vazio: sem filtros, com quantos voaram e a ação de associar", async () => {
      m.pessoal.mockResolvedValue([]);
      m.faltantes.mockResolvedValue([faltante(20, "davi")]);
      await abrir("tab=efetivo");
      await screen.findByText("1 militar voou nesta operação.");
      screen.getByText("Nenhum militar registrado");
      expect(screen.queryByRole("group", { name: "Função" })).toBeNull();
      semBotao("Ver quem");
      await clicar(botao("Associar militares"));
      screen.getByRole("dialog");
   });

   it("vazio para quem só vê: só a mensagem", async () => {
      m.perms = [VER_EFETIVO];
      m.pessoal.mockResolvedValue([]);
      await abrir("tab=efetivo");
      await screen.findByText("Nenhum militar registrado");
      semBotao(/Associar/);
   });

   describe("associar militares", () => {
      const aberta = () => within(screen.getByRole("dialog"));
      const caixa = (name: string) => aberta().getByRole("checkbox", { name });
      const marcada = (name: string) =>
         caixa(name).getAttribute("aria-checked");
      const radio = (name: string) =>
         aberta().getByRole<HTMLInputElement>("radio", { name });
      const enviar = () => botao(/^Associar( \d+)?$/);
      const janela = async () => {
         await abrir("tab=efetivo");
         await clicar(await screen.findByRole("button", { name: "Ver quem" }));
         await waitFor(() => caixa("2S DAVI"));
      };
      const digitar = (value: string) => {
         const campo = aberta().getByRole("combobox", { name: "Militares" });
         fireEvent.focus(campo);
         fireEvent.click(campo);
         fireEvent.input(campo, {
            target: { value },
            inputType: "insertText",
         });
         return campo as HTMLInputElement;
      };

      beforeEach(() => {
         m.faltantes.mockResolvedValue([
            faltante(20, "davi", "2026-03-02", "2026-03-05"),
            faltante(21, "eva"),
         ]);
         m.adicionar.mockResolvedValue({
            ok: true,
            data: { adicionados: 2 },
         });
      });

      it("marca todos; função e situação não vêm preenchidas; associa", async () => {
         await janela();
         expect(aberta().getByText("voou 02/03 – 05/03")).toBeTruthy();
         expect(aberta().getByText("voou 02/03")).toBeTruthy();
         expect(
            aberta()
               .getAllByRole<HTMLInputElement>("radio")
               .some((r) => r.checked)
         ).toBe(false);
         screen.getByText("10 dias para cada um");
         await clicar(caixa("Marcar todos os que voaram"));
         expect(enviar().textContent).toBe("Associar 2");
         expect(enviar().disabled).toBe(true);
         fireEvent.click(radio("Apoio"));
         expect(enviar().disabled).toBe(true);
         fireEvent.click(radio("Grat Rep"));
         m.faltantes.mockResolvedValue([]);
         await clicar(enviar());
         await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
         expect(m.adicionar).toHaveBeenCalledWith(8, {
            user_ids: [20, 21],
            func: "Apoio",
            sit: "g",
            data_ingresso: "2026-03-01",
            data_regresso: "2026-03-10",
         });
         expect(m.toast).toHaveBeenCalledWith({
            message: "2 militares associados",
            type: "success",
         });
         await waitFor(() => semBotao("Ver quem"));
         await waitFor(() =>
            expect(document.activeElement).toBe(
               screen.getByRole("tab", { name: /Efetivo/ })
            )
         );
      });

      it("erro da API mantém a janela e as marcas; cliques juntos enviam uma vez", async () => {
         m.adicionar.mockResolvedValue(recusa("2S Eva já tem um período"));
         await janela();
         await clicar(caixa("2S EVA"));
         expect(marcada("Marcar todos os que voaram")).toBe("mixed");
         fireEvent.click(radio("Apoio"));
         fireEvent.click(radio("Diária"));
         await act(async () => {
            enviar().click();
            enviar().click();
         });
         expect(m.adicionar).toHaveBeenCalledTimes(1);
         await waitFor(() =>
            expect(m.toast).toHaveBeenCalledWith({
               message: "2S Eva já tem um período",
               type: "error",
            })
         );
         expect(marcada("2S EVA")).toBe("true");
         expect(radio("Apoio").checked).toBe(true);
         await waitFor(() => expect(enviar().disabled).toBe(false));
         await clicar(enviar());
         expect(m.adicionar).toHaveBeenCalledTimes(2);
      });

      it("a busca inclui outro militar da unidade, já marcado e desmarcável", async () => {
         await janela();
         const campo = digitar("ro");
         const opcao = await screen.findByRole(
            "option",
            { name: /rômulo/ },
            { timeout: 2000 }
         );
         await waitFor(() =>
            expect(opcao.getAttribute("aria-disabled")).toBeNull()
         );
         await clicar(opcao);
         // O campo fica livre para o próximo.
         await waitFor(() => expect(campo.value).toBe(""));
         expect(marcada("MJ RÔMULO")).toBe("true");
         expect(enviar().textContent).toBe("Associar 1");
         await clicar(caixa("MJ RÔMULO"));
         expect(marcada("MJ RÔMULO")).toBe("false");
         expect(enviar().textContent).toBe("Associar");
      });

      it("apagado o termo, a lista dele não se escolhe", async () => {
         await janela();
         digitar("ro");
         await screen.findByRole(
            "option",
            { name: /rômulo/ },
            { timeout: 2000 }
         );
         digitar("r");
         expect(screen.queryByRole("option")).toBeNull();
         screen.getByText("Digite ao menos 2 letras para buscar");
      });

      it("o botão desabilitado diz o que falta", async () => {
         await janela();
         screen.getByText("Marque ao menos um militar");
         await clicar(caixa("2S EVA"));
         screen.getByText("Escolha a função");
         fireEvent.click(radio("Apoio"));
         screen.getByText("Escolha a situação");
         fireEvent.click(radio("Diária"));
         expect(enviar().disabled).toBe(false);
         expect(screen.queryByText("Escolha a situação")).toBeNull();
         fireEvent.change(screen.getByLabelText("Regresso"), {
            target: { value: "" },
         });
         screen.getByText("Corrija o período");
      });

      it("até 200 por vez: com 201 não envia e diz o limite", async () => {
         m.faltantes.mockResolvedValue(
            Array.from({ length: 201 }, (_, i) => faltante(100 + i, `m${i}`))
         );
         await abrir("tab=efetivo");
         await clicar(await screen.findByRole("button", { name: "Ver quem" }));
         await waitFor(() => caixa("2S M0"));
         await clicar(caixa("Marcar todos os que voaram"));
         fireEvent.click(radio("Apoio"));
         fireEvent.click(radio("Diária"));
         expect(enviar().disabled).toBe(true);
         screen.getByText("No máximo 200 por vez");
         await clicar(caixa("2S M0"));
         expect(enviar().textContent).toBe("Associar 200");
         expect(enviar().disabled).toBe(false);
         expect(screen.queryByText("No máximo 200 por vez")).toBeNull();
      }, 30_000);

      it("sem users.view, só os da lista, com o motivo", async () => {
         m.perms = [VER_EFETIVO, "ops.operacoes.militar:create"];
         await janela();
         digitar("ro");
         await screen.findByText("Seu perfil não permite buscar militares");
         expect(m.usuarios).not.toHaveBeenCalled();
      });

      it("período invertido avisa e não deixa enviar", async () => {
         await janela();
         await clicar(caixa("2S EVA"));
         fireEvent.click(radio("Apoio"));
         fireEvent.click(radio("Diária"));
         fireEvent.change(screen.getByLabelText("Regresso"), {
            target: { value: "2026-02-01" },
         });
         const regresso = screen.getByLabelText("Regresso");
         expect(regresso.getAttribute("aria-invalid")).toBe("true");
         expect(
            document.getElementById(regresso.getAttribute("aria-describedby"))
               .textContent
         ).toBe("O regresso deve ser igual ou posterior ao ingresso");
         expect(enviar().disabled).toBe(true);
      });

      it("com marcas, fechar pergunta antes; no envio, não fecha", async () => {
         await janela();
         await clicar(caixa("2S EVA"));
         await clicar(botao("Cancelar"));
         screen.getByText("Descartar alterações?");
         await clicar(botao("Continuar editando"));
         fireEvent.click(radio("Apoio"));
         fireEvent.click(radio("Diária"));
         m.adicionar.mockReturnValue(new Promise(() => {}));
         await clicar(enviar());
         await waitFor(() => expect(botao("Cancelar").disabled).toBe(true));
         fireEvent.keyDown(document.body, { key: "Escape" });
         screen.getByRole("dialog");
         expect(screen.queryByText("Descartar alterações?")).toBeNull();
      });

      it("falha ao carregar quem voou deixa a busca e tenta de novo", async () => {
         m.faltantes.mockReset().mockRejectedValue(new Error("fora"));
         await abrir("tab=efetivo");
         await clicar(await screen.findByRole("button", { name: "Associar" }));
         await screen.findByText("Não foi possível carregar quem voou");
         aberta().getByRole("combobox", { name: "Militares" });
         m.faltantes.mockResolvedValue([faltante(20, "davi")]);
         await clicar(botao("Tentar novamente"));
         await waitFor(() => caixa("2S DAVI"));
      });
   });
});

describe("permissões", () => {
   const abas = () =>
      screen.getAllByRole("tab").map((t) => t.textContent.replace(/ \d+$/, ""));

   it("sem ver efetivo, REDOP nem pau de sebo, as abas e os dados somem", async () => {
      m.perms = [];
      m.operacao.mockResolvedValue({
         ...operacao(),
         sebo: null,
         sebo_funcoes: null,
      });
      await abrir();
      expect(abas()).toEqual(["Resumo", "Etapas"]);
      expect(screen.queryByText("Pau de sebo")).toBeNull();
      expect(screen.queryByText("Efetivo")).toBeNull();
      expect(m.pessoal).not.toHaveBeenCalled();
   });

   it("link para aba sem permissão abre o Resumo", async () => {
      m.perms = [];
      await abrir("tab=efetivo");
      expect(screen.getByRole("tab", { selected: true }).textContent).toBe(
         "Resumo"
      );
   });

   it("editar a operação pede update; criar não basta", async () => {
      m.perms = ["ops.operacoes:create"];
      await abrir();
      semBotao("Editar");
      cleanup();
      m.perms = ["ops.operacoes:update"];
      await abrir();
      expect(botao("Editar")).toBeTruthy();
   });

   it.each([
      ["sem editar a operação, a hora do REDOP não grava", false],
      ["com editar, a hora do REDOP grava", true],
   ])("%s", async (_nome, pode) => {
      m.perms = ["ops.operacoes.redop:view"];
      if (pode) m.perms.push("ops.operacoes:update");
      m.editar.mockReset().mockResolvedValue({ ok: true });
      await abrir("tab=redop");
      const hora = screen.getByLabelText<HTMLInputElement>(
         "Hora de referência, em Zulu"
      );
      fireEvent.change(hora, { target: { value: "12:00" } });
      fireEvent.blur(hora);
      await act(async () => {});
      expect(hora.value).toBe("12:00");
      expect(m.editar).toHaveBeenCalledTimes(pode ? 1 : 0);
   });

   it("leitura antiga em curso durante a gravação não traz a hora velha", async () => {
      const client = await abrir("tab=redop");
      let responder: (op: unknown) => void;
      m.operacao
         .mockReturnValueOnce(new Promise((r) => (responder = r)))
         // A releitura pedida pela gravação não chega a responder.
         .mockReturnValue(new Promise(() => {}));
      act(() => void client.invalidateQueries());
      m.editar.mockReset().mockResolvedValue({ ok: true });
      const hora = () =>
         screen.getByLabelText<HTMLInputElement>("Hora de referência, em Zulu");
      fireEvent.change(hora(), { target: { value: "12:00" } });
      fireEvent.blur(hora());
      await waitFor(() => expect(m.editar).toHaveBeenCalled());
      await act(async () =>
         responder(operacao({ redop_referencia: "08:00:00" }))
      );
      // A aba remontada lê a hora da operação, e não a escolhida na visita.
      await irPara(/Resumo/);
      await irPara(/REDOP/);
      expect(hora().value).toBe("12:00");
   });

   it("valor para diárias: zero é zero, nulo é não informado", async () => {
      const valor = () =>
         screen.getByText("Valor para diárias").parentElement.textContent;
      await abrir();
      expect(valor()).toContain("Não informado");
      cleanup();
      m.operacao.mockResolvedValue({ ...operacao(), valor_diarias: 0 });
      await abrir();
      expect(valor()).toContain("0,00");
      await clicar(botao("Editar"));
      expect(
         screen.getByLabelText<HTMLInputElement>("Valor para diárias").value
      ).toBe("0,00");
   });

   it("quem só edita o período não associa", async () => {
      m.perms = [VER_EFETIVO, "ops.operacoes.militar:update"];
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      semBotao(/Associar/);
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Editar CP BETO/,
         })
      );
      expect(botao("Salvar")).toBeTruthy();
      semBotao("Remover");
   });
});

describe("editar militar", () => {
   const aberta = () => within(screen.getByRole("dialog"));

   it("não troca o militar e envia o corpo completo; 409 mantém a janela", async () => {
      m.atualizar.mockResolvedValue(recusa("O militar já tem um período"));
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Editar CP BETO/,
         })
      );
      const radio = (name: string) =>
         aberta().getByRole<HTMLInputElement>("radio", { name });
      expect(aberta().queryByRole("combobox")).toBeNull();
      screen.getByText("3 dias na operação");
      fireEvent.click(radio("Manutenção"));
      await clicar(botao("Salvar"));
      await waitFor(() =>
         expect(m.atualizar).toHaveBeenCalledWith(8, 2, {
            user_id: 2,
            func: "Manutenção",
            sit: "c",
            data_ingresso: "2026-03-02",
            data_regresso: "2026-03-04",
         })
      );
      await waitFor(() =>
         expect(m.toast).toHaveBeenCalledWith(
            expect.objectContaining({
               message: "O militar já tem um período",
               type: "error",
            })
         )
      );
      expect(radio("Manutenção").checked).toBe(true);
   });
});

describe("excluir operação", () => {
   const pedirExclusao = async () => {
      await abrir();
      await clicar(botao("Mais ações"));
      await clicar(await screen.findByRole("menuitem", { name: "Excluir" }));
      await clicar(
         within(screen.getByRole("dialog")).getByRole("button", {
            name: "Excluir",
         })
      );
   };

   it("confirma, exclui e volta à lista", async () => {
      await pedirExclusao();
      await waitFor(() => expect(escritas.at(-1)).toBe("/ops/operacoes"));
      expect(m.excluir).toHaveBeenCalledWith(8);
      // Relida ainda na página, piscaria "não encontrada".
      expect(m.operacao).toHaveBeenCalledTimes(1);
   });

   it("quem volta a uma operação excluída não a vê do cache", async () => {
      const client = await abrir();
      m.operacao.mockRejectedValue(new OperacaoFetchError(404));
      await act(async () => {
         await client.invalidateQueries();
      });
      await screen.findByText("Operação não encontrada");
   });

   it("recusa fica na página, com o motivo", async () => {
      m.excluir.mockResolvedValue(recusa("Não é possível excluir"));
      await pedirExclusao();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(escritas).toEqual([]);
      expect(m.toast).toHaveBeenCalledWith({
         message: "Não é possível excluir",
         type: "error",
      });
   });
});
