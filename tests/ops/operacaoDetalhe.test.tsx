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
   addPessoal: m.adicionar,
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
   const nomes = () =>
      linhas().map((t) => (t.includes("ana") ? "ana" : "beto"));
   const ordenar = (coluna: string) => clicar(botao(coluna));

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
      expect(tela()).toContain("2 Intermediários");
      expect(tela()).toContain("2 militares em 3 períodos9 dias-militar");
   });

   it("função e situação recortam períodos e o rodapé", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      screen.getByRole("option", { name: "Apoio (1)" });
      expect(screen.queryByRole("option", { name: /^Manutenção/ })).toBeNull();
      escolher("Função", "Apoio");
      expect(linhas()).toHaveLength(1);
      // A única linha do recorte traz o nome, mesmo sendo o segundo vínculo.
      expect(linhas()[0]).not.toContain(", período");
      expect(tela()).toContain("1 militar1 dias-militar");
      escolher("Situação", "c");
      screen.getByText("Nenhum militar neste recorte");
   });

   it("filtro cuja opção some depois de gravar deixa de valer", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      escolher("Função", "Apoio");
      expect(linhas()).toHaveLength(1);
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
      await waitFor(() =>
         expect(screen.queryByRole("option", { name: /^Apoio/ })).toBeNull()
      );
      expect(linhas()).toHaveLength(1);
      semBotao(/Remover filtro/);
      // A linha que abriu a janela sumiu: o foco não pode ir junto.
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("tab", { name: /Efetivo/ })
         )
      );
   });

   it("a busca ignora acento", async () => {
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      const buscar = (nome: string, value: string) =>
         fireEvent.change(screen.getByRole("searchbox", { name: nome }), {
            target: { value },
         });
      buscar("Buscar militar", "ÂNA");
      expect(nomes()).toEqual(["ana", "ana"]);
   });

   it("quem só remove abre em consulta e remove", async () => {
      m.perms = [VER_EFETIVO, "ops.operacoes.militar:delete"];
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      semBotao("Associar militar");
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

   it("sem permissão, não há ação nenhuma", async () => {
      m.perms = [VER_EFETIVO];
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      semBotao(/CP BETO|Associar militar/);
      semBotao("Mais ações");
      semBotao("Editar");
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
      semBotao("Associar militar");
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Editar CP BETO/,
         })
      );
      expect(botao("Salvar")).toBeTruthy();
      semBotao("Remover");
   });
});

describe("associar e editar militar", () => {
   const aberta = () => within(screen.getByRole("dialog"));
   const associar = async () => {
      await abrir("tab=efetivo");
      await clicar(
         await screen.findByRole("button", { name: "Associar militar" })
      );
   };
   const escolherMilitar = async () => {
      const campo = aberta().getByRole("combobox", { name: "Militar" });
      fireEvent.focus(campo);
      fireEvent.mouseDown(campo);
      fireEvent.click(campo);
      fireEvent.input(campo, {
         target: { value: "ro" },
         inputType: "insertText",
      });
      const opcao = await screen.findByRole(
         "option",
         { name: /rômulo/ },
         { timeout: 2000 }
      );
      await waitFor(() =>
         expect(opcao.getAttribute("aria-disabled")).toBeNull()
      );
      await clicar(opcao);
      expect((campo as HTMLInputElement).value).toBe("MJ RÔMULO");
   };
   const radio = (name: string) =>
      aberta().getByRole<HTMLInputElement>("radio", { name });

   it("função e situação nascem sem marca e são obrigatórias", async () => {
      await associar();
      expect(
         aberta()
            .getAllByRole<HTMLInputElement>("radio")
            .some((r) => r.checked)
      ).toBe(false);
      await escolherMilitar();
      await clicar(botao("Associar"));
      await screen.findByText("Selecione a função");
      screen.getByText("Selecione a situação");
      expect(m.adicionar).not.toHaveBeenCalled();

      fireEvent.click(radio("Apoio"));
      fireEvent.click(radio("Grat Rep"));
      await clicar(botao("Associar"));
      await waitFor(() =>
         expect(m.adicionar).toHaveBeenCalledWith(8, {
            user_id: 9,
            func: "Apoio",
            sit: "g",
            data_ingresso: "2026-03-01",
            data_regresso: "2026-03-10",
         })
      );
   });

   it("editar não troca o militar e envia o corpo completo; 409 mantém a janela", async () => {
      m.atualizar.mockResolvedValue(recusa("O militar já tem um período"));
      await abrir("tab=efetivo");
      await screen.findByRole("table");
      await clicar(
         within(screen.getByRole("table")).getByRole("button", {
            name: /Editar CP BETO/,
         })
      );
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

   it("apagado o termo, a lista dele não se escolhe", async () => {
      await associar();
      const campo = aberta().getByRole("combobox", { name: "Militar" });
      const digitar = (value: string) =>
         fireEvent.input(campo, {
            target: { value },
            inputType: "insertText",
         });
      fireEvent.focus(campo);
      fireEvent.click(campo);
      digitar("ro");
      await screen.findByRole("option", { name: /rômulo/ }, { timeout: 2000 });
      digitar("r");
      expect(screen.queryByRole("option")).toBeNull();
      screen.getByText("Digite ao menos 2 letras para buscar");
   });

   it("sem users.view, a busca diz o motivo", async () => {
      m.perms = [VER_EFETIVO, "ops.operacoes.militar:create"];
      await associar();
      const campo = aberta().getByRole("combobox", { name: "Militar" });
      fireEvent.focus(campo);
      fireEvent.click(campo);
      fireEvent.input(campo, {
         target: { value: "ro" },
         inputType: "insertText",
      });
      await screen.findByText("Seu perfil não permite buscar militares");
      expect(m.usuarios).not.toHaveBeenCalled();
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
