// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { ApiError } from "services/Api";
import {
   comitarEAguardar,
   escrever,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";
import { TripulantePage } from "@/app/(home)/estatistica/tripulante/components/TripulantePage";

const { setParams, hasPerm, useMensal, useAnual } = vi.hoisted(() => ({
   setParams: vi.fn(),
   hasPerm: vi.fn(),
   useMensal: vi.fn(),
   useAnual: vi.fn(),
}));
// `searchParams` vem do dublê de navegação (`tests/helpers/navegacaoPendente.ts`),
// que só muda no commit; `setParams` é espião e, onde o teste quer a transição
// pendente, também escreve na URL do dublê.
vi.mock("@/hooks/useSearchParamsState", async () => {
   const { moduloNavegacao } = await import("../helpers/navegacaoPendente");
   const { useSearchParams } = moduloNavegacao("/estatistica/tripulante");
   return {
      useSearchParamsUpdater: () => ({
         searchParams: useSearchParams(),
         setParams,
      }),
   };
});
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm }),
}));
vi.mock("@/hooks/queries/useRelatorioMensal", () => ({
   useRelatorioMensal: useMensal,
}));
vi.mock("@/hooks/queries/useRelatorioAnual", () => ({
   useRelatorioAnual: useAnual,
}));
// A busca é testada à parte (tripulanteSearch.test.tsx); aqui importa o que o
// campo mostra e o que a escolha faz.
vi.mock(
   "@/app/(home)/estatistica/tripulante/components/BuscaTripulante",
   () => ({
      BuscaTripulante: ({
         value,
         onChange,
      }: {
         value: { nome_guerra: string } | null;
         onChange: (trip: object) => void;
      }) => (
         <div>
            <output data-testid="campo">{value?.nome_guerra ?? ""}</output>
            <button
               onClick={() => onChange({ id: 9, nome_guerra: "escolhido" })}
            >
               escolher
            </button>
         </div>
      ),
   })
);
// Os relatórios têm testes próprios; aqui só se vê de quem é o que está em tela.
vi.mock(
   "@/app/(home)/estatistica/tripulante/components/RelatorioConteudo",
   () => ({
      RelatorioConteudo: ({ relatorio }: { relatorio: Relatorio }) => (
         <p>anual de {relatorio.tripulante.nome_guerra}</p>
      ),
   })
);
vi.mock(
   "@/app/(home)/estatistica/tripulante/components/RelatorioMensalConteudo",
   () => ({
      RelatorioMensalConteudo: ({ relatorio }: { relatorio: Relatorio }) => (
         <p>mensal de {relatorio.tripulante.nome_guerra}</p>
      ),
   })
);

type Relatorio = { tripulante: { id: number; nome_guerra: string } };
const carregado = (id: number, nome_guerra: string) => ({
   ...semDados,
   data: { tripulante: { id, nome_guerra } },
});

// "Hoje" fixo: 15/03/2027. PRIMEIRO_ANO é 2026, então a faixa válida é 2026-2027.
const ANO_ATUAL = 2027;
const MES_ATUAL = 3;

const semDados = {
   data: undefined,
   error: null,
   isError: false,
   isLoading: false,
   isFetching: false,
   refetch: vi.fn(),
};

// Query vigente do ponto de vista do teste: o que o `setParams` real compõe.
let corrente = new URLSearchParams();

function abrir(query = "") {
   reiniciar(query);
   corrente = new URLSearchParams(query);
   return render(<TripulantePage />);
}

/** Faz o `setParams` espião escrever na URL do dublê (pendente até `comitar`). */
function escreverNaUrl() {
   setParams.mockImplementation(
      (updates: Record<string, string | undefined>) => {
         for (const [chave, valor] of Object.entries(updates)) {
            if (valor === undefined) corrente.delete(chave);
            else corrente.set(chave, valor);
         }
         escrever(`/estatistica/tripulante?${corrente}`);
      }
   );
}

// `act` assíncrono: com a URL pendente o consumidor suspende e o `act`
// síncrono deixaria o render seguinte para depois.
const agir = (fn: () => void) => act(async () => fn());

const radio = (name: "Mensal" | "Anual") =>
   screen.getByRole<HTMLInputElement>("radio", { name });

function ultimaChamada(mock: ReturnType<typeof vi.fn>) {
   return mock.mock.calls[mock.mock.calls.length - 1];
}

beforeEach(() => {
   vi.useFakeTimers({ toFake: ["Date"] });
   vi.setSystemTime(new Date(2027, 2, 15, 12));
   hasPerm.mockReturnValue(true);
   useMensal.mockReturnValue(semDados);
   useAnual.mockReturnValue(semDados);
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.unstubAllEnvs();
   vi.clearAllMocks();
});

describe("parâmetros da URL", () => {
   it.each([
      ["31/12", "2027-01-01T00:36:00Z", 2027, 1],
      ["31/03", "2027-04-01T00:36:00Z", 2027, 4],
   ])(
      "às 21h36 de %s em Brasília abre no ano e no mês do dia Zulu",
      (_, agora, ano, mes) => {
         vi.stubEnv("TZ", "America/Sao_Paulo");
         vi.setSystemTime(new Date(agora));
         abrir("periodo=mensal");
         expect(ultimaChamada(useMensal).slice(1, 3)).toEqual([ano, mes]);
         const select = screen.getByLabelText("Ano") as HTMLSelectElement;
         expect(select.value).toBe(String(ano));
         expect(select.options[0].value).toBe(String(ano));
      }
   );

   it.each(["abc", "2025", "2028", "2026.5", ""])(
      "ano=%j inválido ou fora de PRIMEIRO_ANO..ano atual cai no ano atual",
      (ano) => {
         abrir(`ano=${ano}`);
         expect(ultimaChamada(useAnual)[1]).toBe(ANO_ATUAL);
      }
   );

   it("ano válido é respeitado", () => {
      abrir("ano=2026");
      expect(ultimaChamada(useAnual)[1]).toBe(2026);
      const select = screen.getByLabelText("Ano");
      expect((select as HTMLSelectElement).value).toBe("2026");
   });

   it.each(["abc", "0", "13", "2.5", ""])(
      "mes=%j inválido cai no mês atual",
      (mes) => {
         abrir(`periodo=mensal&mes=${mes}`);
         expect(ultimaChamada(useMensal)[2]).toBe(MES_ATUAL);
      }
   );

   it("mes válido é respeitado", () => {
      abrir("periodo=mensal&mes=11");
      expect(ultimaChamada(useMensal)[2]).toBe(11);
      expect(
         (screen.getByLabelText("Mês do relatório") as HTMLSelectElement).value
      ).toBe("11");
   });

   it.each([7, 2147483647])(
      "trip_id=%i inteiro positivo até 2_147_483_647 é aceito",
      (id) => {
         abrir(`trip_id=${id}`);
         expect(ultimaChamada(useAnual)[0]).toBe(id);
      }
   );

   it.each(["abc", "1.5", "0", "-3", "2147483648", ""])(
      "trip_id=%j não inteiro, <= 0 ou acima de 2_147_483_647 equivale a sem tripulante",
      (id) => {
         abrir(`trip_id=${id}`);
         expect(ultimaChamada(useAnual)[0]).toBeNull();
         expect(
            screen.getByText(
               "Busque pelo nome ou trigrama para ver as horas do ano."
            )
         ).toBeTruthy();
      }
   );

   it("periodo=mensal abre o Mensal e só consulta o mensal", () => {
      abrir("periodo=mensal&trip_id=7");
      expect(radio("Mensal").checked).toBe(true);
      expect(ultimaChamada(useMensal)[0]).toBe(7);
      expect(ultimaChamada(useAnual)[0]).toBeNull();
   });

   it.each(["anual", "MENSAL", "xyz", ""])(
      "periodo=%j abre o Anual",
      (periodo) => {
         abrir(`periodo=${periodo}&trip_id=7`);
         expect(radio("Anual").checked).toBe(true);
         expect(screen.queryByLabelText("Mês do relatório")).toBeNull();
         expect(ultimaChamada(useAnual)[0]).toBe(7);
         expect(ultimaChamada(useMensal)[0]).toBeNull();
      }
   );

   it("ano e mês escolhidos nos selects gravam na URL sem empilhar histórico", () => {
      abrir("periodo=mensal");
      fireEvent.change(screen.getByLabelText("Ano"), {
         target: { value: "2026" },
      });
      expect(setParams).toHaveBeenCalledTimes(1);
      expect(setParams).toHaveBeenLastCalledWith({ ano: "2026" });
      fireEvent.change(screen.getByLabelText("Mês do relatório"), {
         target: { value: "11" },
      });
      expect(setParams).toHaveBeenCalledTimes(2);
      expect(setParams).toHaveBeenLastCalledWith({ mes: "11" });
   });
});

describe("selects de mês e ano controlados pela URL", () => {
   beforeEach(() => escreverNaUrl());

   function selectMes() {
      return screen.getByLabelText("Mês do relatório") as HTMLSelectElement;
   }
   const ano = () => screen.getByLabelText("Ano") as HTMLSelectElement;
   const mudar = (el: HTMLElement, value: string) =>
      agir(() => fireEvent.change(el, { target: { value } }));

   it("escolher o mês mostra o valor novo na hora, antes da URL comitar", async () => {
      abrir("periodo=mensal&mes=3");
      await mudar(selectMes(), "11");
      expect(setParams).toHaveBeenLastCalledWith({ mes: "11" });
      expect(selectMes().value).toBe("11");
   });

   it("escolhas seguidas partem da última, não do valor da URL", async () => {
      abrir("periodo=mensal&mes=3");
      await mudar(selectMes(), "4");
      await mudar(selectMes(), "5");
      await mudar(selectMes(), "6");
      expect(selectMes().value).toBe("6");
      expect(setParams).toHaveBeenCalledTimes(3);

      await comitarEAguardar();
      expect(selectMes().value).toBe("6");
   });

   it("a URL comitando com o valor escolhido mantém o select", async () => {
      abrir("periodo=mensal&mes=3");
      await mudar(selectMes(), "11");
      await comitarEAguardar();
      expect(selectMes().value).toBe("11");
   });

   it("a URL mudando por fora (voltar/avançar) move o select", async () => {
      abrir("periodo=mensal&mes=3");
      await mudar(selectMes(), "11");
      await agir(() => irPara("periodo=mensal&mes=7"));
      expect(selectMes().value).toBe("7");
      await agir(() => irPara("periodo=mensal&mes=3"));
      expect(selectMes().value).toBe("3");
   });

   it("escolha seguida de uma escrita que devolve a URL ao mês anterior volta ao mês da URL", async () => {
      abrir("periodo=mensal&mes=3");
      await mudar(selectMes(), "11");
      // Voltar no histórico antes do commit: a URL termina como começou.
      await agir(() => irPara("periodo=mensal&mes=3"));
      await comitarEAguardar();
      expect(selectMes().value).toBe("3");
   });

   it("o ano segue o mesmo comportamento", async () => {
      abrir("ano=2027");
      await mudar(ano(), "2026");
      expect(setParams).toHaveBeenLastCalledWith({ ano: "2026" });
      expect(ano().value).toBe("2026");

      await comitarEAguardar();
      expect(ano().value).toBe("2026");
      await agir(() => irPara("ano=2027"));
      expect(ano().value).toBe("2027");
   });
});

describe("seletor de período", () => {
   beforeEach(() => escreverNaUrl());

   it("Mensal grava periodo=mensal empilhando e aparece na hora", async () => {
      abrir();
      await agir(() => fireEvent.click(radio("Mensal")));
      expect(setParams).toHaveBeenCalledTimes(1);
      expect(setParams).toHaveBeenCalledWith(
         { periodo: "mensal" },
         { push: true }
      );
      expect(radio("Mensal").checked).toBe(true);
      expect(screen.getByLabelText("Mês do relatório")).toBeTruthy();
   });

   it("Anual remove o periodo da URL", async () => {
      abrir("periodo=mensal");
      await agir(() => fireEvent.click(radio("Anual")));
      expect(setParams).toHaveBeenCalledWith(
         { periodo: undefined },
         { push: true }
      );
      expect(screen.queryByLabelText("Mês do relatório")).toBeNull();
   });

   it("clicar no período já escolhido não escreve na URL", () => {
      abrir();
      fireEvent.click(radio("Anual"));
      expect(setParams).not.toHaveBeenCalled();
   });

   it("período e mês escolhidos em seguida não se perdem", async () => {
      abrir("trip_id=7");
      await agir(() => fireEvent.click(radio("Mensal")));
      await agir(() =>
         fireEvent.change(screen.getByLabelText("Mês do relatório"), {
            target: { value: "11" },
         })
      );
      expect(radio("Mensal").checked).toBe(true);
      await comitarEAguardar();
      expect(radio("Mensal").checked).toBe(true);
      expect(ultimaChamada(useMensal).slice(0, 3)).toEqual([7, ANO_ATUAL, 11]);
   });

   it("voltar/avançar move o seletor sem escrever na URL", async () => {
      abrir();
      await agir(() => irPara("periodo=mensal"));
      expect(radio("Mensal").checked).toBe(true);
      await agir(() => irPara(""));
      expect(radio("Anual").checked).toBe(true);
      expect(setParams).not.toHaveBeenCalled();
   });
});

describe("tripulante escolhido", () => {
   beforeEach(() => escreverNaUrl());
   const campo = () => screen.getByTestId("campo").textContent;
   const escolher = () =>
      agir(() => fireEvent.click(screen.getByText("escolher")));

   it("escolher grava trip_id empilhando e mantém ano, mês e período", async () => {
      abrir("periodo=mensal&ano=2026&mes=5");
      await escolher();
      expect(setParams).toHaveBeenCalledWith({ trip_id: "9" }, { push: true });
      expect(campo()).toBe("escolhido");
      await comitarEAguardar();
      expect(ultimaChamada(useMensal).slice(0, 3)).toEqual([9, 2026, 5]);
   });

   it("antes da URL comitar, não mostra o relatório de quem saiu", async () => {
      useAnual.mockImplementation((id) =>
         id === 7 ? carregado(7, "sete") : semDados
      );
      abrir("trip_id=7");
      expect(screen.getByText("anual de sete")).toBeTruthy();
      await escolher();
      expect(campo()).toBe("escolhido");
      expect(screen.queryByText("anual de sete")).toBeNull();
      expect(screen.getByText("Carregando relatório")).toBeTruthy();
   });

   it("por link, o nome chega com o relatório e acompanha voltar/avançar", async () => {
      useAnual.mockImplementation((id) =>
         id === 7 ? carregado(7, "sete") : semDados
      );
      abrir("trip_id=7");
      expect(campo()).toBe("sete");
      // Outro id sem dados: nunca o nome de quem saiu.
      await agir(() => irPara("trip_id=8"));
      expect(campo()).toBe("");
      await agir(() => irPara("trip_id=7"));
      expect(campo()).toBe("sete");
      await agir(() => irPara(""));
      expect(campo()).toBe("");
   });

   it("a releitura do relatório atualiza o nome do campo", () => {
      useAnual.mockReturnValue(carregado(9, "antigo"));
      const { rerender } = abrir("trip_id=9");
      expect(screen.getByTestId("campo").textContent).toBe("antigo");
      useAnual.mockReturnValue(carregado(9, "novo"));
      rerender(<TripulantePage />);
      expect(screen.getByTestId("campo").textContent).toBe("novo");
   });

   it("escolher quem já está em tela não escreve na URL", () => {
      useAnual.mockReturnValue(carregado(9, "atual"));
      abrir("trip_id=9");
      fireEvent.click(screen.getByRole("button", { name: "escolher" }));
      expect(setParams).not.toHaveBeenCalled();
   });

   it("trocar de período mantém o nome enquanto o outro relatório carrega", async () => {
      useAnual.mockImplementation((id) =>
         id === 7 ? carregado(7, "sete") : semDados
      );
      abrir("trip_id=7");
      await agir(() => irPara("trip_id=7&periodo=mensal"));
      expect(campo()).toBe("sete");
   });
});

describe("estados", () => {
   it("sem ops.tripulantes.view mostra o PermDenied", () => {
      hasPerm.mockReturnValue(false);
      abrir("trip_id=7");
      expect(hasPerm).toHaveBeenCalledWith("ops.tripulantes", "view");
      expect(screen.getByText("Acesso negado")).toBeTruthy();
      expect(screen.queryByRole("radio")).toBeNull();
      expect(useAnual).not.toHaveBeenCalled();
   });

   it.each([
      ["anual", "", "ano"],
      ["mensal", "periodo=mensal", "mês"],
   ])("sem trip_id mostra o estado vazio (%s)", (_n, q, texto) => {
      abrir(q);
      expect(screen.getByText("Escolha um tripulante")).toBeTruthy();
      expect(
         screen.getByText(
            `Busque pelo nome ou trigrama para ver as horas do ${texto}.`
         )
      ).toBeTruthy();
   });

   it.each([
      ["anual", ""],
      ["mensal", "periodo=mensal"],
   ])("%s carregado: atualização esmaece e marca aria-busy", (nome, q) => {
      const atualizando = { ...carregado(7, "sete"), isFetching: true };
      useAnual.mockReturnValue(nome === "anual" ? atualizando : semDados);
      useMensal.mockReturnValue(nome === "mensal" ? atualizando : semDados);
      abrir(`${q}&trip_id=7`);
      const caixa = screen.getByText(`${nome} de sete`).parentElement!;
      expect(caixa.getAttribute("aria-busy")).toBe("true");
      expect(caixa.className).toContain("opacity-50");
   });

   it("primeira carga mostra o esqueleto", () => {
      useAnual.mockReturnValue({ ...semDados, isLoading: true });
      abrir("trip_id=7");
      expect(screen.getByText("Carregando relatório")).toBeTruthy();
   });

   it("falha ao atualizar avisa e mantém os dados", () => {
      const comErro = {
         ...carregado(7, "sete"),
         isError: true,
         error: new ApiError("falha", null, 500),
      };
      useAnual.mockReturnValue(comErro);
      abrir("trip_id=7");
      expect(
         screen.getByText("Não foi possível atualizar o relatório")
      ).toBeTruthy();
      expect(screen.getByText("anual de sete")).toBeTruthy();
   });

   it.each([
      ["anual", ""],
      ["mensal", "periodo=mensal"],
   ])("404 do relatório %s mostra tripulante não encontrado", (_n, q) => {
      const erro = {
         ...semDados,
         isError: true,
         error: new ApiError("nf", null, 404),
      };
      useAnual.mockReturnValue(erro);
      useMensal.mockReturnValue(erro);
      abrir(`${q}&trip_id=7`);
      expect(screen.getByRole("alert").textContent).toContain(
         "Tripulante não encontrado nesta organização."
      );
      expect(screen.queryByText(/Não foi possível carregar/)).toBeNull();
   });

   it.each([
      ["anual", "", "Não foi possível carregar o relatório anual"],
      [
         "mensal",
         "periodo=mensal",
         "Não foi possível carregar o relatório mensal",
      ],
   ])(
      "erro genérico do relatório %s mostra a mensagem e 'Tentar novamente'",
      (_n, q, texto) => {
         const erro = {
            ...semDados,
            isError: true,
            error: new ApiError("falha", null, 500),
         };
         useAnual.mockReturnValue(erro);
         useMensal.mockReturnValue(erro);
         abrir(`${q}&trip_id=7`);
         expect(screen.getByText(texto)).toBeTruthy();
         expect(screen.queryByText(/não encontrado/)).toBeNull();
         fireEvent.click(
            screen.getByRole("button", { name: "Tentar novamente" })
         );
         expect(erro.refetch).toHaveBeenCalledTimes(1);
      }
   );
});
