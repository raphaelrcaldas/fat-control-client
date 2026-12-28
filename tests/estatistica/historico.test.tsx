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
import { Suspense } from "react";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/esfaer/historico"
   )
);
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
const getHistorico = vi.hoisted(() => vi.fn());
vi.mock("services/routes/estatistica/esfAer", () => ({
   getEsfAerHistorico: getHistorico,
}));
const domToPng = vi.hoisted(() => vi.fn());
vi.mock("modern-screenshot", () => ({ domToPng }));

import HistoricoPage from "@/app/(home)/estatistica/esfaer/historico/page";
import {
   CORES_ESFORCO,
   marcasDoEixo,
} from "@/app/(home)/estatistica/esfaer/historico/utils";
import type {
   EsfAerHistorico,
   HistPoint,
   HistPrograma,
} from "services/routes/estatistica/esfAer";
import { comitarEAguardar, reiniciar } from "../helpers/navegacaoPendente";

/** Pontos a partir do valor inicial: `[data, minutos]`. */
function linha(inicial: number, pontos: [string, number][]): HistPoint[] {
   let anterior = inicial;
   return pontos.map(([data, alocado]) => {
      const ponto = { data, alocado, delta: alocado - anterior };
      anterior = alocado;
      return ponto;
   });
}

function programa(
   esfaer_id: number,
   nome: string,
   grupo: string,
   timeline: HistPoint[]
): HistPrograma {
   return {
      esfaer_id,
      nome,
      grupo,
      descricao: `${grupo} PROG ${nome}`,
      atual: timeline.at(-1)!.alocado,
      timeline,
   };
}

function historico(ano = 2026): EsfAerHistorico {
   const d = (mesDia: string) => `${ano}-${mesDia}`;
   return {
      ano_ref: ano,
      programas: [
         programa(
            1,
            "AOE",
            "COMAE",
            linha(600, [
               [d("01-01"), 600],
               [d("07-02"), 1200],
            ])
         ),
         programa(2, "FAB", "COMPREP", linha(0, [[d("03-10"), 300]])),
         programa(
            3,
            "ABA",
            "COMAE",
            linha(60, [
               [d("01-01"), 60],
               [d("03-10"), 0],
            ])
         ),
      ],
      total: {
         atual: 1500,
         timeline: linha(660, [
            [d("01-01"), 660],
            [d("03-10"), 900],
            [d("07-02"), 1500],
         ]),
      },
   };
}

function montar(
   client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   })
) {
   return render(
      <QueryClientProvider client={client}>
         <Suspense>
            <HistoricoPage />
         </Suspense>
      </QueryClientProvider>
   );
}

async function abrir(client?: QueryClient) {
   const tela = montar(client);
   await screen.findByRole("slider");
   return tela;
}

const slider = () => screen.getByRole("slider");
const valor = () => slider().getAttribute("aria-valuetext");
const caixa = (nome: string) =>
   screen.getByRole("checkbox", { name: new RegExp(`^${nome}`) });
const marcar = (nome: string) => fireEvent.click(caixa(nome));
const extrato = () => screen.getByRole("region", { name: "Extrato" });
const lista = () => screen.getByRole("region", { name: "Esforços" });
const serie = (chave: string) =>
   document.querySelector(`[data-serie="${chave}"]`);
/** Pares `[x, y]` do caminho da série. */
const pontos = (chave: string) =>
   serie(chave)!
      .getAttribute("d")!
      .slice(1)
      .split("L")
      .map((p) => p.split(" ").map(Number));
const cor = (nome: string) =>
   caixa(nome)
      .closest("label")!
      .querySelector("[data-cor]")!
      .getAttribute("data-cor");

beforeEach(() => {
   reiniciar("ano=2026");
   getHistorico.mockReset();
   getHistorico.mockImplementation(async (ano: number) => historico(ano));
   domToPng.mockReset();
});

afterEach(cleanup);

describe("histórico: gráfico", () => {
   it("liga só o Total, numa linha reta por data de mudança, de 1º/jan a 31/dez", async () => {
      await abrir();

      expect(document.querySelectorAll("[data-serie]")).toHaveLength(1);
      const [a, b, c] = pontos("total");
      expect(a[0]).toBe(0);
      // 10/mar e 2/jul em fração de um ano de 364 intervalos.
      expect(b[0]).toBeCloseTo((68 / 364) * 1000, 0);
      expect(c[0]).toBeCloseTo((182 / 364) * 1000, 0);
      // Do zero: 660 < 900 < 1500 sobem na mesma escala (BASE = 200).
      expect((200 - a[1]) / (200 - c[1])).toBeCloseTo(660 / 1500, 2);
      expect((200 - b[1]) / (200 - c[1])).toBeCloseTo(900 / 1500, 2);
   });

   it("passos redondos a partir de zero", () => {
      expect(marcasDoEixo(1500)).toEqual([0, 300, 600, 900, 1200, 1500]);
      expect(marcasDoEixo(1501)).toEqual([0, 600, 1200, 1800]);
      expect(marcasDoEixo(0)).toEqual([0, 60]);
   });

   it("grupo é a soma tracejada dos esforços dele; a escala segue o que está ligado", async () => {
      await abrir();

      fireEvent.click(screen.getByRole("button", { name: "COMAE" }));
      expect(serie("COMAE")!.getAttribute("stroke-dasharray")).toBe("6 4");
      expect(valor()).toContain("COMAE 20:00");

      // Só o FAB (05:00): o eixo encolhe.
      fireEvent.click(screen.getByRole("button", { name: "COMAE" }));
      fireEvent.click(screen.getByRole("button", { name: "Total" }));
      marcar("FAB");
      const eixo = document.querySelector('[data-eixo="y"]')!;
      expect(eixo.lastElementChild!.textContent).toBe("05:00");
   });

   it("sem série ligada, avisa no lugar do gráfico; Limpar volta ao padrão", async () => {
      await abrir();
      const limpar = () =>
         screen.queryByRole("button", { name: "Limpar seleção" });
      expect(limpar()).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: "Total" }));
      expect(screen.queryByRole("slider")).toBeNull();
      expect(screen.getByText(/Nenhuma série ligada/)).toBeTruthy();

      fireEvent.click(limpar()!);
      expect(serie("total")).toBeTruthy();
      expect(limpar()).toBeNull();
   });

   it("ponto depois do ano estende o eixo até ele", async () => {
      const dados = historico();
      dados.total.timeline.push({
         data: "2027-07-02",
         alocado: 1560,
         delta: 60,
      });
      dados.programas[1].timeline.push({
         data: "2027-07-02",
         alocado: 360,
         delta: 60,
      });
      getHistorico.mockResolvedValue(dados);
      await abrir();

      const xs = pontos("total").map(([x]) => x);
      expect(xs.at(-1)).toBe(1000);
      // 2/jul/2026 fica a um terço do novo eixo (1º/jan/26 a 2/jul/27).
      expect(xs[2]).toBeCloseTo((182 / 547) * 1000, 0);
      expect(valor()).toMatch(/^02\/07\/2027/);
   });
});

describe("histórico: casos de borda do gráfico", () => {
   const meses = () =>
      Array.from(document.querySelectorAll("[data-mes]"), (e) => e.textContent);
   const d = (chave: string) => serie(chave)!.getAttribute("d");

   it("só com o valor inicial, a linha vai reta até o fim, contínua e tracejada", async () => {
      getHistorico.mockResolvedValue({
         ano_ref: 2026,
         programas: [
            programa(1, "AOE", "COMAE", linha(600, [["2026-01-01", 600]])),
         ],
         total: { atual: 600, timeline: linha(600, [["2026-01-01", 600]]) },
      });
      await abrir();
      fireEvent.click(screen.getByRole("button", { name: "COMAE" }));

      expect(d("total")).toMatch(/^M0 [\d.]+H1000$/);
      expect(d("COMAE")).toBe(d("total"));
   });

   it("com duas datas ou mais não há ponto sintético no fim", async () => {
      await abrir();
      expect(pontos("total")).toHaveLength(3);
      expect(d("total")).not.toContain("H");
      expect(meses()).toHaveLength(12);
   });

   it("1º/jan é sempre uma das datas, mesmo sem lançamento nela", async () => {
      getHistorico.mockResolvedValue({
         ano_ref: 2026,
         programas: [
            programa(2, "FAB", "COMPREP", linha(0, [["2026-03-10", 300]])),
         ],
         total: { atual: 300, timeline: linha(0, [["2026-03-10", 300]]) },
      });
      await abrir();
      fireEvent.keyDown(slider(), { key: "Home" });
      expect(valor()).toBe("01/01/2026; Total 00:00");
   });

   it.each([
      ["2027-07-02", ["jan/26", "jan/27"]],
      ["2030-07-02", ["2026", "2027", "2028", "2029", "2030"]],
   ])(
      "mudança em %s troca os meses por viradas de ano",
      async (data, esperado) => {
         const dados = historico();
         dados.programas[1].timeline.push({ data, alocado: 360, delta: 60 });
         getHistorico.mockResolvedValue(dados);
         await abrir();
         expect(meses()).toEqual(esperado);
      }
   );

   it("variação em verde quando sobe e vermelho quando desce", async () => {
      await abrir();
      marcar("ABA");
      fireEvent.keyDown(slider(), { key: "ArrowLeft" });
      const leitura = document.querySelector<HTMLElement>("[data-leitura]")!;
      const classe = (area: HTMLElement, texto: string) =>
         within(area).getByText(texto).className;

      expect(classe(leitura, "+04:00")).toContain("text-green-800");
      expect(classe(leitura, "-01:00")).toContain("text-red-800");
      expect(classe(extrato(), "-01:00")).toContain("text-red-800");
      marcar("FAB");
      expect(classe(extrato(), "+05:00")).toContain("text-green-800");
   });

   it("no toque, a data tocada fica depois de soltar o dedo", async () => {
      await abrir();
      slider().getBoundingClientRect = () =>
         ({ left: 0, width: 364 }) as DOMRect;
      fireEvent(
         slider(),
         new MouseEvent("pointerdown", { bubbles: true, clientX: 68 })
      );
      fireEvent.pointerOut(slider(), { pointerType: "touch" });
      expect(valor()).toMatch(/^10\/03/);
   });

   it("Limpar seleção leva o foco ao Total", async () => {
      await abrir();
      fireEvent.click(screen.getByRole("button", { name: "COMAE" }));
      fireEvent.click(
         within(screen.getByRole("region", { name: "Gráfico" })).getByRole(
            "button",
            { name: "Limpar seleção" }
         )
      );
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: "Total" })
      );
   });
});

describe("histórico: leitura", () => {
   it("sem interação mostra a última data; as setas andam entre as datas", async () => {
      await abrir();
      expect(valor()).toBe("02/07/2026; Total 25:00, variação +10:00");
      expect(document.querySelector("[data-guia]")).toBeNull();

      fireEvent.keyDown(slider(), { key: "ArrowLeft" });
      expect(valor()).toBe("10/03/2026; Total 15:00, variação +04:00");
      expect(document.querySelector("[data-guia]")).toBeTruthy();
      fireEvent.keyDown(slider(), { key: "Home" });
      expect(valor()).toBe("01/01/2026; Total 11:00");
      fireEvent.keyDown(slider(), { key: "ArrowLeft" });
      expect(valor()).toMatch(/^01\/01/);
      fireEvent.keyDown(slider(), { key: "End" });
      expect(valor()).toMatch(/^02\/07/);
      expect(slider().getAttribute("aria-valuenow")).toBe("2");

      fireEvent.keyDown(slider(), { key: "Home" });
      fireEvent.blur(slider());
      expect(valor()).toMatch(/^02\/07/);
   });

   it("mudança lançada em 1º/jan tem variação sobre o valor de antes", async () => {
      const dados = historico();
      dados.total.timeline = linha(600, [["2026-01-01", 660]]);
      getHistorico.mockResolvedValue(dados);
      await abrir();

      fireEvent.keyDown(slider(), { key: "Home" });
      expect(valor()).toBe("01/01/2026; Total 11:00, variação +01:00");
   });

   it("mouse vai à data de mudança mais próxima e, ao sair, volta à última", async () => {
      await abrir();
      slider().getBoundingClientRect = () =>
         ({ left: 100, width: 364 }) as DOMRect;
      const mover = (clientX: number) =>
         fireEvent(
            slider(),
            new MouseEvent("pointermove", { bubbles: true, clientX })
         );

      // Dia 40: mais perto de 10/mar (68) que de 1º/jan (0).
      mover(140);
      expect(valor()).toMatch(/^10\/03/);
      mover(120);
      expect(valor()).toMatch(/^01\/01/);
      fireEvent.pointerOut(slider(), { pointerType: "mouse" });
      expect(valor()).toMatch(/^02\/07/);
   });
});

describe("histórico: lista", () => {
   it("agrupa com o total atual, zerados no fim", async () => {
      await abrir();
      const comae = within(lista()).getByRole("group", { name: "COMAE" });
      expect(within(comae).getByRole("heading").textContent).toBe("COMAE20:00");
      expect(
         within(comae)
            .getAllByRole("checkbox")
            .map((c) => c.closest("label")!.textContent)
      ).toEqual(["AOE20:00", "ABA00:00"]);
      expect(caixa("AOE").closest("label")!.title).toBe("COMAE PROG AOE");
   });

   it("a cor do marcado não muda quando outro é desmarcado", async () => {
      await abrir();
      marcar("AOE");
      marcar("FAB");
      expect([cor("AOE"), cor("FAB")]).toEqual(CORES_ESFORCO.slice(0, 2));

      marcar("AOE");
      expect(cor("FAB")).toBe(CORES_ESFORCO[1]);
      expect(serie("2")!.getAttribute("stroke")).toBe(CORES_ESFORCO[1]);
      // A cor liberada vai para o próximo, sem repetir a do FAB.
      marcar("ABA");
      expect(cor("ABA")).toBe(CORES_ESFORCO[0]);
   });

   it("busca filtra sem desmarcar e avisa quando não acha", async () => {
      await abrir();
      marcar("AOE");
      const campo = screen.getByRole("searchbox", { name: "Buscar esforço" });

      fireEvent.change(campo, { target: { value: "comprep" } });
      expect(within(lista()).getAllByRole("checkbox")).toHaveLength(1);
      // O total do cabeçalho é o do grupo inteiro.
      expect(serie("1")).toBeTruthy();
      expect(extrato().textContent).toContain("(1 esforço, 1 mudança)");

      fireEvent.change(campo, { target: { value: "xyz" } });
      expect(
         screen.getByText("Nenhum esforço encontrado para “xyz”.")
      ).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
      expect(within(lista()).getAllByRole("checkbox")).toHaveLength(3);
      expect(caixa("AOE").getAttribute("aria-checked")).toBe("true");
   });
});

describe("histórico: busca e foco", () => {
   const campo = () =>
      screen.getByRole("searchbox", { name: "Buscar esforço" });
   const buscar = (value: string) =>
      fireEvent.change(campo(), { target: { value } });
   const nomes = () =>
      within(lista())
         .queryAllByRole("checkbox")
         .map((c) => c.closest("label")!.textContent);

   it("ignora acento e acha por descrição; o total do grupo não encolhe", async () => {
      const dados = historico();
      dados.programas[0] = programa(
         1,
         "ÁGATA",
         "COMAE",
         dados.programas[0].timeline
      );
      dados.programas[0].descricao = "COMAE FRONTEIRA ÁGATA";
      getHistorico.mockResolvedValue(dados);
      await abrir();

      buscar("agata");
      expect(nomes()).toEqual(["ÁGATA20:00"]);
      buscar("fronteira");
      expect(nomes()).toEqual(["ÁGATA20:00"]);
      buscar("aba");
      expect(nomes()).toEqual(["ABA00:00"]);
      expect(within(lista()).getByRole("heading").textContent).toBe(
         "COMAE20:00"
      );
   });

   it("Limpar busca e o Limpar do celular levam o foco ao campo", async () => {
      await abrir();
      buscar("xyz");
      fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
      expect(document.activeElement).toBe(campo());
      await comitarEAguardar();

      (document.activeElement as HTMLElement).blur();
      marcar("AOE");
      fireEvent.click(
         within(lista()).getByRole("button", { name: "Limpar seleção" })
      );
      expect(document.activeElement).toBe(campo());
      expect(caixa("AOE").getAttribute("aria-checked")).toBe("false");
   });
});

describe("histórico: extrato", () => {
   const linhas = () =>
      within(extrato())
         .getAllByRole("row")
         .slice(1)
         .map((r) =>
            Array.from(r.children, (c) => c.textContent!.trim()).join("|")
         );

   it("só os marcados, do dia mais recente ao mais antigo", async () => {
      await abrir();
      expect(extrato().textContent).toContain(
         "Marque esforços na lista para ver as mudanças deles."
      );

      marcar("ABA");
      marcar("FAB");
      expect(extrato().textContent).toContain("(2 esforços, 2 mudanças)");
      expect(linhas()).toEqual([
         "10/03/2026 ter",
         "ABAzerado|01:00|00:00|-01:00",
         "FABnovo|00:00|05:00|+05:00",
         "01/01/2026 qui",
         "ABAvalor inicial|–|01:00|–",
      ]);
   });

   it("só o primeiro lançamento é novo: recriado não", async () => {
      getHistorico.mockResolvedValue({
         ano_ref: 2026,
         programas: [
            programa(
               2,
               "FAB",
               "COMPREP",
               linha(0, [
                  ["2026-03-10", 300],
                  ["2026-04-10", 0],
                  ["2026-05-11", 120],
               ])
            ),
         ],
         total: { atual: 120, timeline: linha(0, [["2026-03-10", 300]]) },
      });
      await abrir();
      marcar("FAB");

      expect(linhas()).toEqual([
         "11/05/2026 seg",
         "FAB|00:00|02:00|+02:00",
         "10/04/2026 sex",
         "FABzerado|05:00|00:00|-05:00",
         "10/03/2026 ter",
         "FABnovo|00:00|05:00|+05:00",
      ]);
   });

   it("o botão é só ícone, fica montado com o foco e fora da imagem", async () => {
      let entregar!: (url: string) => void;
      let naImagem: boolean[] = [];
      domToPng.mockImplementation((node: HTMLElement, opcoes) => {
         naImagem = [
            opcoes.filter(node.querySelector("button")),
            opcoes.filter(node.querySelector("h2")),
         ];
         return new Promise((ok) => (entregar = ok));
      });
      const clique = vi
         .spyOn(HTMLAnchorElement.prototype, "click")
         .mockImplementation(() => {});
      await abrir();
      marcar("AOE");
      const botao = screen.getByRole("button", { name: "Baixar imagem" });
      expect(botao.textContent).toBe("");
      botao.focus();

      await act(async () => {
         fireEvent.click(botao);
      });

      expect(botao.isConnected).toBe(true);
      expect(botao.getAttribute("aria-label")).toBe("Gerando imagem");
      expect(botao.getAttribute("aria-busy")).toBe("true");
      expect(document.activeElement).toBe(botao);
      expect(naImagem).toEqual([false, true]);

      await act(async () => entregar("data:,"));
      expect(botao.getAttribute("aria-label")).toBe("Baixar imagem");
      expect(document.activeElement).toBe(botao);
      clique.mockRestore();
   });

   it("baixa o extrato inteiro com título, ano e emissão", async () => {
      let imagem = "";
      domToPng.mockImplementation(async (node: HTMLElement) => {
         imagem = node.textContent!;
         return "data:,";
      });
      const clique = vi
         .spyOn(HTMLAnchorElement.prototype, "click")
         .mockImplementation(function (this: HTMLAnchorElement) {
            expect(this.download).toMatch(
               /^esfaer-extrato-2026-\d{4}-\d{2}-\d{2}\.png$/
            );
         });
      await abrir();
      marcar("AOE");

      await act(async () => {
         fireEvent.click(screen.getByRole("button", { name: "Baixar imagem" }));
      });

      expect(imagem).toContain("Extrato de alocações · 2026");
      expect(imagem).toContain("Emitido em ");
      expect(imagem).toContain("02/07/2026");
      expect(imagem).toContain("valor inicial");
      expect(clique).toHaveBeenCalled();
      expect(extrato().textContent).not.toContain("Emitido em");
      clique.mockRestore();
   });
});

describe("histórico: carga e troca de ano", () => {
   // Parte de 2027 e volta a 2026, que o seletor sempre oferece.
   beforeEach(() => reiniciar("ano=2027"));
   const trocarAno = () =>
      act(async () => {
         fireEvent.change(screen.getByLabelText("Ano"), {
            target: { value: "2026" },
         });
      });

   it("com os dados do ano anterior em tela não se marca; o novo vem sem seleção", async () => {
      await abrir();
      marcar("AOE");
      let entregar!: (dados: EsfAerHistorico) => void;
      getHistorico.mockImplementation(
         () => new Promise((ok) => (entregar = ok))
      );

      await trocarAno();
      await comitarEAguardar();
      expect((caixa("FAB") as HTMLButtonElement).disabled).toBe(true);
      marcar("FAB");
      expect(caixa("FAB").getAttribute("aria-checked")).toBe("false");

      await act(async () => entregar(historico(2026)));
      await waitFor(() => expect(valor()).toMatch(/^02\/07\/2026/));
      expect(caixa("AOE").getAttribute("aria-checked")).toBe("false");
      expect((caixa("AOE") as HTMLButtonElement).disabled).toBe(false);
   });

   it("vazio do ano anterior não se afirma sobre o novo", async () => {
      getHistorico.mockResolvedValue({
         ano_ref: 2027,
         programas: [],
         total: { atual: 0, timeline: [] },
      });
      montar();
      await screen.findByText("Nenhum histórico de esforço aéreo para 2027");

      getHistorico.mockImplementation(() => new Promise(() => {}));
      await trocarAno();
      await comitarEAguardar();
      expect(screen.getByRole("status").textContent).toContain(
         "Carregando o histórico"
      );
      expect(screen.queryByText(/Nenhum histórico/)).toBeNull();
   });

   it("atualização que falha mantém os dados e avisa", async () => {
      reiniciar("ano=2026");
      const client = new QueryClient({
         defaultOptions: { queries: { retry: false } },
      });
      await abrir(client);
      getHistorico.mockRejectedValueOnce(new Error("fora do ar"));
      await act(async () => {
         await client.refetchQueries();
      });

      await screen.findByText("Não foi possível atualizar o histórico");
      expect(slider()).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/ }));
      await waitFor(() =>
         expect(screen.queryByText(/Não foi possível/)).toBeNull()
      );
   });

   it("falha de carga é erro, não vazio, e permite tentar de novo", async () => {
      getHistorico.mockRejectedValueOnce(new Error("fora do ar"));
      montar();
      await screen.findByText("Não foi possível carregar o histórico de 2027");
      expect(screen.queryByText(/Nenhum histórico/)).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/ }));
      await screen.findByRole("slider");
   });
});
