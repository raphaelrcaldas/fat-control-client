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
      "/estatistica/esfaer"
   )
);
const perm = vi.hoisted(() => ({ update: true }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) =>
      perm.update ? children : null,
   usePermBased: () => ({ hasPerm: () => perm.update }),
}));
const push = vi.hoisted(() => vi.fn());
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
const api = vi.hoisted(() => ({
   getEsfAerResumo: vi.fn(),
   updateEsfAer: vi.fn(),
}));
vi.mock("services/routes/estatistica/esfAer", () => api);
// Segura o `useDeferredValue` num texto antigo, para ver a conferência atrasada.
const atraso = vi.hoisted(() => ({ texto: null as string | null }));
vi.mock("react", async (original) => {
   const react = await original<typeof import("react")>();
   const useDeferredValue = (valor: unknown) => {
      const adiado = react.useDeferredValue(valor);
      return typeof valor === "string" && atraso.texto !== null
         ? atraso.texto
         : adiado;
   };
   return { ...react, useDeferredValue };
});

import { ApiError } from "services/Api";
import EsfAerPage from "@/app/(home)/estatistica/esfaer/page";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

const zeros = () => Array<number>(12).fill(0);
const meses = (valores: Record<number, number>) =>
   zeros().map((_, i) => valores[i] ?? 0);

function item(
   id: number,
   descricao: string,
   nome: string,
   alocado: number,
   voados: Record<number, number> = {},
   sagem = voados
) {
   const voado = Object.values(voados).reduce((s, v) => s + v, 0);
   return {
      id,
      descricao,
      nome,
      grupo: descricao.split(" ")[0],
      alocado,
      voado,
      saldo: alocado - voado,
      meses_voados: meses(voados),
      meses_sagem: meses(sagem),
   };
}

function resumo(items: ReturnType<typeof item>[]) {
   const soma = (f: (i: (typeof items)[number]) => number) =>
      items.reduce((s, i) => s + f(i), 0);
   return {
      items,
      total_alocado: soma((i) => i.alocado),
      total_voado: soma((i) => i.voado),
      total_saldo: soma((i) => i.saldo),
      total_meses_voados: zeros().map((_, m) => soma((i) => i.meses_voados[m])),
      total_meses_sagem: zeros().map((_, m) => soma((i) => i.meses_sagem[m])),
   };
}

const PADRAO = () => [
   item(
      1,
      "COMAE PEO SPMAS FAB-TAL",
      "FAB-TAL",
      600,
      { 0: 60, 5: 250 },
      { 0: 60, 5: 120 }
   ),
   item(2, "COMAE PEO SPMAS SAR", "SAR", 120),
   item(3, "COMPREP PRPO SESQAE", "SESQAE", 60, { 1: 90 }),
];

async function abrir(items = PADRAO(), query = "ano=2026") {
   reiniciar(query);
   api.getEsfAerResumo.mockResolvedValue(resumo(items));
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   await act(async () => {
      render(
         <QueryClientProvider client={client}>
            <Suspense fallback={null}>
               <EsfAerPage />
            </Suspense>
         </QueryClientProvider>
      );
   });
   if (items.length) await screen.findByRole("region", { name: /e mês$/ });
   return client;
}

const agir = (fn: () => void) => act(async () => fn());
const clicar = (el: Element) => agir(() => fireEvent.click(el));
const tabela = () =>
   within(screen.getByRole("region", { name: /e mês$/ })).getByRole("table");
/** Texto visível e o do leitor de tela, sem o traço decorativo. */
const lido = (el: Element) => {
   const copia = el.cloneNode(true) as Element;
   copia.querySelectorAll("[aria-hidden]").forEach((n) => n.remove());
   return copia.textContent.trim();
};
const celulas = (linha: HTMLElement) =>
   [...linha.querySelectorAll("td")].map(lido);
const linhaDe = (nome: RegExp) =>
   within(tabela()).getByRole("rowheader", { name: nome }).closest("tr");

beforeEach(() => {
   perm.update = true;
   Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
   atraso.texto = null;
   cleanup();
   vi.clearAllMocks();
});

describe("tabela do esforço aéreo", () => {
   it("agrupa na ordem de aparição, com subtotais derivados dos itens e total da API", async () => {
      await abrir();

      const grupos = [...tabela().querySelectorAll("th[scope=rowgroup]")].map(
         (th) => th.textContent
      );
      expect(grupos).toEqual(["COMAE", "COMPREP"]);
      // Alocado, voado, saldo, jan, fev.
      expect(celulas(linhaDe(/^COMAE$/)).slice(0, 5)).toEqual([
         "12:00",
         "05:10",
         "06:50",
         "01:00",
         "00:00",
      ]);
      expect(celulas(linhaDe(/^Total$/)).slice(0, 3)).toEqual([
         "13:00",
         "06:40",
         "06:20",
      ]);
   });

   it("zero vira traço com 00:00 para o leitor de tela; alocado zero fica em horas", async () => {
      await abrir([item(1, "COMAE PEO SPMAS SAR", "SAR", 0, {})]);

      const linha = linhaDe(/SAR$/);
      const [alocado, voado] = linha.querySelectorAll("td");
      expect(alocado.textContent).toBe("00:00");
      expect(voado.querySelector("[aria-hidden]").textContent).toBe("–");
      expect(voado.querySelector(".sr-only").textContent).toBe("00:00");
   });

   it("separa prefixo e nome; descrição que não termina no nome vai inteira, sem o grupo", async () => {
      await abrir([
         item(1, "COMAE PEO SPMAS FAB-TAL", "FAB-TAL", 60),
         item(2, "COMPREP PMC-EB", "PMC-EB", 60),
         item(3, "DCTA PACTA OPR ZEUS", "OUTRO", 60),
      ]);

      const [fab, pmc, zeus] = [
         ...tabela().querySelectorAll<HTMLElement>("th[scope=row][title]"),
      ];
      expect(fab.title).toBe("COMAE PEO SPMAS FAB-TAL");
      expect(within(fab).getByText("PEO SPMAS")).toBeTruthy();
      expect(within(fab).getByText("FAB-TAL")).toBeTruthy();
      expect(pmc.textContent.trim()).toBe("PMC-EB");
      expect(within(zeus).getByText("PACTA OPR ZEUS")).toBeTruthy();
   });

   it("vazio mantém o simulador à mão", async () => {
      await abrir([]);
      await screen.findByText(
         /Nenhum esforço aéreo alocado ou voado para 2026/
      );
      expect(
         screen.getByRole("checkbox", { name: "Exibir simulador" })
      ).toBeTruthy();
   });

   it("simulador marca na hora e vai para a URL; o ano também", async () => {
      await abrir();
      const caixa = () =>
         screen.getByRole("checkbox", { name: "Exibir simulador" });
      expect(api.getEsfAerResumo).toHaveBeenLastCalledWith(
         2026,
         false,
         expect.anything()
      );

      await clicar(caixa());
      expect(caixa().getAttribute("aria-checked")).toBe("true");
      expect(escritas.at(-1)).toContain("simulador=true");
      await comitarEAguardar();
      expect(api.getEsfAerResumo).toHaveBeenLastCalledWith(
         2026,
         true,
         expect.anything()
      );

      // O seletor começa em 2026: parte-se de um link de outro ano.
      await agir(() => irPara("ano=2025&simulador=true"));
      await agir(() =>
         fireEvent.change(screen.getByLabelText("Ano de referência"), {
            target: { value: "2026" },
         })
      );
      expect(escritas.at(-1)).toContain("ano=2026");
      expect(escritas.at(-1)).toContain("simulador=true");
   });
});

describe("destaque do mouse na tabela", () => {
   const marcadas = () => [...tabela().querySelectorAll("[data-coluna]")];
   const passar = (el: Element, pointerType = "mouse") =>
      fireEvent.pointerOver(el, { pointerType });

   it("marca a coluna inteira (cabeçalho, grupos e total) e limpa ao sair", async () => {
      await abrir();
      // Janeiro da linha do SAR: depois de Alocado, Voado e Saldo.
      passar(linhaDe(/SAR$/).querySelectorAll("td")[3]);

      // Cabeçalho, 2 grupos, 3 esforços e total.
      expect(marcadas()).toHaveLength(7);
      expect(
         marcadas().every((c) => (c as HTMLTableCellElement).cellIndex === 4)
      ).toBe(true);

      fireEvent.pointerLeave(tabela());
      expect(marcadas()).toHaveLength(0);
   });

   it("sobre o nome e no toque não há coluna marcada", async () => {
      await abrir();
      const linha = linhaDe(/SAR$/);
      passar(linha.querySelectorAll("td")[0]);
      passar(linha.querySelector("th"));
      expect(marcadas()).toHaveLength(0);

      passar(linha.querySelectorAll("td")[0], "touch");
      expect(marcadas()).toHaveLength(0);
   });
});

describe("divergências com a SAGEM", () => {
   const botao = () => screen.getByRole("button", { name: /FAB-TAL · JUN/ });
   const balao = () => screen.queryByRole("dialog");
   const celula = () => tabela().querySelector('[data-divergencia="1-5"]');

   it("sem permissão não há faixa nem destaque", async () => {
      perm.update = false;
      await abrir();

      expect(screen.queryByText(/SAGEM$/)).toBeNull();
      expect(celula().className).not.toContain("bg-amber");
      expect(screen.queryByRole("button", { name: "Importar" })).toBeNull();
   });

   it("abre o balão na célula, Esc fecha e devolve o foco, e reabre", async () => {
      await abrir();
      expect(screen.getByText("1 mês não bate com a SAGEM")).toBeTruthy();
      expect(botao().textContent).toBe("FAB-TAL · JUN +02:10");
      // O nome acessível contém o texto visível e desambigua o grupo.
      expect(botao().getAttribute("aria-label")).toBe(
         "COMAE PEO SPMAS FAB-TAL · JUN +02:10"
      );
      expect(celula().className).toContain("bg-amber-100");

      await clicar(botao());
      const dentro = within(balao());
      expect(dentro.getByText("COMAE PEO SPMAS FAB-TAL · JUN")).toBeTruthy();
      expect(dentro.getByText("02:00")).toBeTruthy();
      expect(dentro.getByText("04:10")).toBeTruthy();
      expect(dentro.getByText("+02:10")).toBeTruthy();
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);

      // Pedir de novo refaz a rolagem.
      await clicar(botao());
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(2);
      expect(balao()).toBeTruthy();

      await agir(() => fireEvent.keyDown(balao(), { key: "Escape" }));
      await waitFor(() => expect(balao()).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(botao()));

      await clicar(botao());
      expect(balao()).toBeTruthy();
   });

   it("o pedido some quando o ano muda e não volta sozinho", async () => {
      await abrir();
      await clicar(botao());

      await agir(() => irPara("ano=2025"));
      await waitFor(() => expect(balao()).toBeNull());
      await agir(() => irPara("ano=2026"));
      expect(balao()).toBeNull();
   });

   /** Controle de fora do balão, para levar o foco até ele. */
   const fora = () =>
      screen.getByRole("checkbox", { name: "Exibir simulador" });

   /** Abre e espera o balão receber o foco, como no navegador. */
   async function abrirBalao() {
      await clicar(botao());
      await waitFor(() =>
         expect(balao().contains(document.activeElement)).toBe(true)
      );
   }
   // O Tab para fora do balão cai na sentinela do Base UI, que o fecha por
   // `focus-out`; o jsdom não move o foco sozinho.
   const guarda = () =>
      [...document.querySelectorAll<HTMLElement>("[data-type=inside]")].at(-1);
   const tabParaFora = () => agir(() => guarda().focus());
   const assentar = () => act(() => new Promise((ok) => setTimeout(ok, 30)));

   it("saindo pelo teclado o foco volta ao botão; no clique fora fica", async () => {
      await abrir();
      await abrirBalao();
      await tabParaFora();
      await waitFor(() => expect(balao()).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(botao()));

      await abrirBalao();
      await agir(() => {
         fireEvent.pointerDown(document.body, { pointerType: "mouse" });
         fireEvent.mouseDown(document.body);
         (document.activeElement as HTMLElement).blur();
         fireEvent.click(document.body);
      });
      await waitFor(() => expect(balao()).toBeNull());
      await assentar();
      expect(document.activeElement).toBe(document.body);
   });

   it("foco levado a outro controle não é puxado de volta", async () => {
      await abrir();
      await abrirBalao();
      await agir(() => {
         guarda().focus();
         fora().focus();
      });
      await assentar();
      expect(balao()).toBeNull();
      expect(document.activeElement).toBe(fora());
   });

   it("célula que deixa de divergir no refetch fecha o balão de vez", async () => {
      const client = await abrir();
      await clicar(botao());

      const iguais = PADRAO();
      iguais[0].meses_sagem = iguais[0].meses_voados;
      api.getEsfAerResumo.mockResolvedValue(resumo(iguais));
      await act(() => client.invalidateQueries());
      await waitFor(() => expect(balao()).toBeNull());

      api.getEsfAerResumo.mockResolvedValue(resumo(PADRAO()));
      await act(() => client.invalidateQueries());
      await waitFor(() => expect(botao()).toBeTruthy());
      expect(balao()).toBeNull();
   });

   it("trocar o simulador fecha o balão", async () => {
      await abrir();
      await clicar(botao());

      await agir(() => irPara("ano=2026&simulador=true"));
      await waitFor(() => expect(balao()).toBeNull());
   });

   it("com os dados do ano anterior em tela, o clique não abre nada", async () => {
      await abrir();
      api.getEsfAerResumo.mockReturnValue(new Promise(() => {}));
      await agir(() => irPara("ano=2027"));

      await clicar(botao());
      expect(balao()).toBeNull();
   });

   it("vazio do ano anterior vira esqueleto, sem afirmar nada do novo", async () => {
      await abrir([]);
      await screen.findByText(/para 2026/);
      api.getEsfAerResumo.mockReturnValue(new Promise(() => {}));
      await agir(() => irPara("ano=2027"));

      expect(screen.queryByText(/Nenhum esforço aéreo/)).toBeNull();
      expect(screen.getByText("Carregando o esforço aéreo")).toBeTruthy();
   });

   it("mais de 8: mostra 8 e o resto sob pedido", async () => {
      const voados = Object.fromEntries(
         Array.from({ length: 11 }, (_, i) => [i, 60])
      );
      await abrir([item(1, "COMAE PEO SPMAS SAR", "SAR", 600, voados, {})]);
      expect(screen.getByText("11 meses não batem com a SAGEM")).toBeTruthy();
      const chips = () => screen.getAllByRole("button", { name: /SAR ·/ });
      expect(chips()).toHaveLength(8);

      await clicar(screen.getByRole("button", { name: "Mostrar mais 3" }));
      expect(chips()).toHaveLength(11);
   });
});

describe("gráfico de evolução", () => {
   const eixo = (nome: string) =>
      [...document.querySelector(`[data-eixo="${nome}"]`).children].map(
         (s) => s.textContent
      );
   const serie = (nome: string) =>
      celulas(screen.getByRole("rowheader", { name: nome }).closest("tr"));
   const semNaN = () => expect(document.body.innerHTML).not.toContain("NaN");

   it("marcas redondas, mesmas divisões; acumulado para no último mês voado", async () => {
      await abrir([
         item(1, "COMAE PEO SPMAS SAR", "SAR", 73040, { 0: 2195, 1: 9255 }),
      ]);
      expect(eixo("acumulado")).toEqual([
         "00:00",
         "500:00",
         "1000:00",
         "1500:00",
      ]);
      expect(eixo("mes")).toEqual(["00:00", "150:00", "300:00", "450:00"]);
      expect(serie("Acumulado").slice(0, 3)).toEqual([
         "36:35",
         "190:50",
         "sem voo",
      ]);
   });

   it("sem voo nem alocação: eixos válidos, sem NaN", async () => {
      await abrir([item(1, "COMAE PEO SPMAS SAR", "SAR", 0)]);
      expect(eixo("acumulado")).toEqual(["00:00", "01:00", "02:00", "03:00"]);
      expect(eixo("mes")).toEqual(eixo("acumulado"));
      semNaN();
   });

   it("passo entre 30 e 60 minutos vira uma hora", async () => {
      await abrir([item(1, "COMAE PEO SPMAS SAR", "SAR", 120)]);
      expect(eixo("acumulado")).toEqual(["00:00", "01:00", "02:00", "03:00"]);
   });

   it("voado acima do alocado cabe na escala da esquerda", async () => {
      await abrir([item(1, "COMAE PEO SPMAS SAR", "SAR", 60, { 2: 6000 })]);
      expect(eixo("acumulado").at(-1)).toBe("120:00");
      semNaN();
   });
});

describe("importação", () => {
   const linha = (aplicacao: string, alocado = "10:00") =>
      [
         "REAL",
         "KC-390",
         "COMAE",
         "PEO",
         "SPMAS",
         aplicacao,
         ...Array<string>(12).fill("00:00"),
         alocado,
         "00:00",
         "00:00",
      ].join("\t");
   const campo = () =>
      screen.getByLabelText("Dados copiados da SAGEM") as HTMLTextAreaElement;
   const colar = (texto: string) =>
      agir(() => fireEvent.change(campo(), { target: { value: texto } }));
   const botao = (name: string | RegExp) =>
      screen.getByRole("button", { name });
   const enviar = async () => {
      await clicar(botao(/^Importar \d/));
      const pergunta = screen.getByRole("dialog", {
         name: /^Importar esforço aéreo$/,
      });
      expect(pergunta.textContent).toContain("tem a alocação zerada");
      await act(async () => {
         fireEvent.click(
            within(pergunta).getByRole("button", { name: "Importar" }),
            { detail: 0 }
         );
      });
   };
   async function abrirImportacao() {
      await abrir();
      await clicar(botao("Importar"));
   }

   it("confere sozinha e só habilita o envio sem erro", async () => {
      await abrirImportacao();
      // No cabeçalho, só os ícones; o Histórico é link e leva o ano.
      expect(
         document.querySelector('header [aria-label="Importar"]').textContent
      ).toBe("");
      const historico = document.querySelector(
         'header a[aria-label="Histórico"]'
      );
      expect(historico.textContent).toBe("");
      expect(historico.getAttribute("href")).toBe(
         "/estatistica/esfaer/historico?ano=2026"
      );

      await colar(`${linha("SAR")}\n${linha("TÁPIO")}`);
      expect(screen.getByText("2 linhas prontas para importar")).toBeTruthy();
      expect(botao("Importar 2 linhas").hasAttribute("disabled")).toBe(false);

      await colar(`${linha("SAR", "9:7")}\n${linha("TÁPIO")}`);
      const alerta = screen.getByRole("alert");
      expect(alerta.textContent).toContain("1 problema na colagem");
      expect(alerta.textContent).toContain(
         'Linha 1: Formato de hora inválido: "9:7"'
      );
      expect(screen.queryByText(/prontas? para importar/)).toBeNull();
      expect(screen.queryByRole("button", { name: /^Importar \d/ })).toBeNull();

      await colar("TIPO\tMODELO");
      expect(
         screen.getByText("Nenhuma linha de dados na colagem.")
      ).toBeTruthy();
   });

   it("confirma, envia e mostra o resultado com as variações", async () => {
      api.updateEsfAer.mockResolvedValue({
         ano_ref: 2026,
         rows: [
            {
               descricao: "COMAE PEO SPMAS SAR",
               antes: null,
               depois: 600,
            },
            {
               descricao: "COMAE PEO SPMAS LTN",
               antes: 60,
               depois: null,
            },
         ],
         total_antes: 60,
         total_depois: 600,
      });
      await abrirImportacao();
      await colar(linha("SAR"));
      await enviar();

      expect(api.updateEsfAer).toHaveBeenCalledWith({
         ano_ref: 2026,
         items: [expect.objectContaining({ horas_alocadas: 600 })],
      });
      const janela = await screen.findByRole("dialog", {
         name: "Resultado da importação · 2026",
      });
      expect(janela.textContent).toContain("Verificado em");
      expect(within(janela).getByText("SAR").className).toContain(
         "font-medium"
      );
      expect(within(janela).getByText("novo")).toBeTruthy();
      expect(within(janela).getByText("removido")).toBeTruthy();
      expect(within(janela).getByText("-01:00")).toBeTruthy();
      // Só ícone: o nome vem do rótulo acessível.
      expect(
         within(janela).getByRole("button", { name: "Baixar imagem" })
            .textContent
      ).toBe("");
      expect(screen.queryByLabelText("Dados copiados da SAGEM")).toBeNull();
   });

   it("sem mudança na alocação: mesma janela, sem imagem", async () => {
      api.updateEsfAer.mockResolvedValue({
         ano_ref: 2026,
         rows: [],
         total_antes: 600,
         total_depois: 600,
      });
      await abrirImportacao();
      await colar(linha("SAR"));
      await enviar();

      const janela = await screen.findByRole("dialog", {
         name: "Resultado da importação · 2026",
      });
      expect(janela.textContent).toContain("já estavam atualizadas");
      expect(
         within(janela).queryByRole("button", { name: "Baixar imagem" })
      ).toBeNull();
   });

   it("falha mantém o texto e avisa", async () => {
      api.updateEsfAer.mockRejectedValue(new Error("Recusado"));
      await abrirImportacao();
      await colar(linha("SAR"));
      await enviar();

      await waitFor(() =>
         expect(push).toHaveBeenCalledWith({
            message: "Recusado",
            type: "error",
         })
      );
      expect(campo().value).toBe(linha("SAR"));
      expect(botao("Importar 1 linha")).toBeTruthy();
   });

   const descarte = () => screen.queryByText("Descartar dados colados?");

   it("clique fora não fecha nem pergunta quando há texto", async () => {
      await abrirImportacao();
      await colar("abc");
      const fundo = document.querySelector("[role=dialog]").parentElement;
      await agir(() => {
         fireEvent.pointerDown(fundo, { pointerType: "mouse" });
         fireEvent.mouseDown(fundo);
         fireEvent.pointerUp(fundo, { pointerType: "mouse" });
         fireEvent.mouseUp(fundo);
         fireEvent.click(fundo);
      });
      expect(descarte()).toBeNull();
      expect(campo().value).toBe("abc");
   });

   it("não fecha enquanto envia", async () => {
      api.updateEsfAer.mockReturnValue(new Promise(() => {}));
      await abrirImportacao();
      await colar(linha("SAR"));
      await enviar();

      await agir(() =>
         fireEvent.keyDown(document.activeElement, { key: "Escape" })
      );
      expect(
         screen.queryByRole("button", { name: "Fechar", hidden: true })
      ).toBeNull();
      const cancelar = screen.getAllByRole("button", {
         name: "Cancelar",
         hidden: true,
      });
      expect(cancelar.every((b) => b.hasAttribute("disabled"))).toBe(true);
      expect(campo().value).toBe(linha("SAR"));
      expect(descarte()).toBeNull();
   });

   it("não envia com a conferência atrasada em relação ao texto", async () => {
      await abrirImportacao();
      await colar(linha("SAR"));
      atraso.texto = linha("SAR");
      await colar(`${linha("SAR")}\n${linha("TÁPIO")}`);

      expect(botao("Importar").hasAttribute("disabled")).toBe(true);
   });

   it("recusa linha repetida e mais de 500 linhas", async () => {
      await abrirImportacao();
      await colar(`${linha("SAR")}\n${linha("SAR")}`);
      expect(screen.getByRole("alert").textContent).toContain(
         "Linha 2: Repete a linha 1"
      );

      await colar(
         Array.from({ length: 501 }, (_, i) => linha(`A${i}`)).join("\n")
      );
      expect(screen.getByRole("alert").textContent).toContain(
         "Máximo de 500 linhas de dados por importação; encontradas 501"
      );
      expect(screen.queryByRole("button", { name: /^Importar \d/ })).toBeNull();
   });

   it("erro 422 aponta a linha original da colagem", async () => {
      api.updateEsfAer.mockRejectedValue(
         new ApiError(
            "Dados inválidos",
            { "body.items.1.horas_alocadas": "Field required" },
            422
         )
      );
      await abrirImportacao();
      // Cabeçalho e linha em branco: o 2º item enviado é a 4ª linha.
      await colar(`TIPO\n${linha("SAR")}\n\n${linha("TÁPIO")}`);
      await enviar();

      await waitFor(() => expect(push).toHaveBeenCalled());
      expect(push.mock.calls[0][0].message).toContain("Linha 4");
   });

   it("fechar com texto pergunta antes de descartar", async () => {
      await abrirImportacao();
      await colar("abc");
      await clicar(botao("Cancelar"));
      expect(screen.getByText("Descartar dados colados?")).toBeTruthy();
      await act(async () => {
         fireEvent.click(botao("Descartar"), { detail: 0 });
      });
      await waitFor(() =>
         expect(screen.queryByLabelText("Dados copiados da SAGEM")).toBeNull()
      );

      // Reabre vazio e fecha direto.
      await clicar(botao("Importar"));
      expect(campo().value).toBe("");
      await clicar(botao("Cancelar"));
      expect(screen.queryByText("Descartar dados colados?")).toBeNull();
   });
});
