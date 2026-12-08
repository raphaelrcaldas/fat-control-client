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
// O modal é testado à parte (tripulanteSearch.test.tsx); aqui só importa se
// está aberto e o que ele devolve ao selecionar.
vi.mock(
   "@/app/(home)/estatistica/tripulante/components/TripulanteSearchModal",
   () => ({
      TripulanteSearchModal: ({
         show,
         onSelect,
      }: {
         show: boolean;
         onSelect: (trip: { id: number }) => void;
      }) => (
         <div data-testid="modal">
            {show ? "aberto" : "fechado"}
            <button onClick={() => onSelect({ id: 7 })}>escolher</button>
         </div>
      ),
   })
);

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
   vi.clearAllMocks();
});

describe("parâmetros da URL", () => {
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
      const select = screen.getByLabelText("Ano do relatório");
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
               "Selecione um tripulante para consultar suas horas no ano."
            )
         ).toBeTruthy();
      }
   );

   it("periodo=mensal abre a aba Mensal", () => {
      abrir("periodo=mensal");
      expect(
         screen
            .getByRole("tab", { name: "Mensal" })
            .getAttribute("aria-selected")
      ).toBe("true");
      expect(useMensal).toHaveBeenCalled();
      expect(useAnual).not.toHaveBeenCalled();
   });

   it.each(["anual", "MENSAL", "xyz", ""])(
      "periodo=%j abre a aba Anual",
      (periodo) => {
         abrir(`periodo=${periodo}`);
         expect(
            screen
               .getByRole("tab", { name: "Anual" })
               .getAttribute("aria-selected")
         ).toBe("true");
         expect(screen.queryByLabelText("Mês do relatório")).toBeNull();
      }
   );

   it("ano e mês escolhidos nos selects gravam na URL sem empilhar histórico", () => {
      abrir("periodo=mensal");
      fireEvent.change(screen.getByLabelText("Ano do relatório"), {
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
   const ano = () =>
      screen.getByLabelText("Ano do relatório") as HTMLSelectElement;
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

describe("abas", () => {
   it("a aba ativa tem tabIndex 0 e a outra -1", () => {
      abrir("periodo=mensal");
      expect(screen.getByRole("tab", { name: "Mensal" }).tabIndex).toBe(0);
      expect(screen.getByRole("tab", { name: "Anual" }).tabIndex).toBe(-1);
      cleanup();
      abrir();
      expect(screen.getByRole("tab", { name: "Mensal" }).tabIndex).toBe(-1);
      expect(screen.getByRole("tab", { name: "Anual" }).tabIndex).toBe(0);
   });

   it("trocar para Mensal grava periodo=mensal empilhando no histórico", () => {
      abrir();
      fireEvent.click(screen.getByRole("tab", { name: "Mensal" }));
      expect(setParams).toHaveBeenCalledTimes(1);
      expect(setParams).toHaveBeenCalledWith(
         { periodo: "mensal" },
         { push: true }
      );
   });

   it("trocar para Anual remove o periodo da URL", () => {
      abrir("periodo=mensal");
      fireEvent.click(screen.getByRole("tab", { name: "Anual" }));
      expect(setParams).toHaveBeenCalledTimes(1);
      expect(setParams).toHaveBeenCalledWith(
         { periodo: undefined },
         { push: true }
      );
   });

   it("clicar na aba já ativa não escreve na URL", () => {
      abrir();
      fireEvent.click(screen.getByRole("tab", { name: "Anual" }));
      expect(setParams).not.toHaveBeenCalled();
   });

   describe("teclado", () => {
      function aba(nome: "Mensal" | "Anual") {
         return screen.getByRole("tab", { name: nome });
      }

      it.each([
         ["ArrowLeft", "Anual", "Mensal"],
         ["ArrowRight", "Mensal", "Anual"],
         ["ArrowRight", "Anual", "Mensal"],
         ["ArrowLeft", "Mensal", "Anual"],
         ["Home", "Anual", "Mensal"],
         ["End", "Mensal", "Anual"],
      ] as const)(
         "%s a partir de %s foca %s e a deixa com tabIndex 0",
         (tecla, origem, destino) => {
            abrir(origem === "Mensal" ? "periodo=mensal" : "");
            aba(origem).focus();
            const naoCancelado = fireEvent.keyDown(aba(origem), { key: tecla });
            expect(naoCancelado).toBe(false);
            expect(document.activeElement).toBe(aba(destino));
            expect(aba(destino).tabIndex).toBe(0);
            expect(aba(origem).tabIndex).toBe(-1);
            // Mover o foco não ativa a aba: só o clique grava na URL.
            expect(setParams).not.toHaveBeenCalled();
         }
      );

      it("outra tecla não é interceptada", () => {
         abrir();
         aba("Anual").focus();
         const naoCancelado = fireEvent.keyDown(aba("Anual"), { key: "a" });
         expect(naoCancelado).toBe(true);
         expect(document.activeElement).toBe(aba("Anual"));
      });
   });

   it("trocar o periodo na URL com a página montada reaplica a aba sem escrever na URL", async () => {
      abrir();
      await agir(() => irPara("periodo=mensal"));
      expect(
         screen
            .getByRole("tab", { name: "Mensal" })
            .getAttribute("aria-selected")
      ).toBe("true");
      expect(screen.getByRole("tab", { name: "Mensal" }).tabIndex).toBe(0);
      expect(screen.getByRole("tab", { name: "Anual" }).tabIndex).toBe(-1);
      expect(screen.getByLabelText("Mês do relatório")).toBeTruthy();
      await agir(() => irPara(""));
      expect(
         screen
            .getByRole("tab", { name: "Anual" })
            .getAttribute("aria-selected")
      ).toBe("true");
      expect(screen.getByRole("tab", { name: "Anual" }).tabIndex).toBe(0);
      expect(screen.queryByLabelText("Mês do relatório")).toBeNull();
      expect(setParams).not.toHaveBeenCalled();
   });
});

describe("estados", () => {
   it("sem ops.tripulantes.view mostra o PermDenied", () => {
      hasPerm.mockReturnValue(false);
      abrir("trip_id=7");
      expect(hasPerm).toHaveBeenCalledWith("ops.tripulantes", "view");
      expect(screen.getByText("Acesso Negado")).toBeTruthy();
      expect(screen.queryByRole("tab")).toBeNull();
      expect(useAnual).not.toHaveBeenCalled();
   });

   it.each([
      [
         "anual",
         "",
         "Selecione um tripulante para consultar suas horas no ano.",
      ],
      [
         "mensal",
         "periodo=mensal",
         "Selecione um tripulante para consultar suas etapas no mês.",
      ],
   ])(
      "sem trip_id mostra o estado vazio (%s) com o botão de buscar",
      (_n, q, texto) => {
         abrir(q);
         expect(screen.getByText(texto)).toBeTruthy();
         expect(
            screen.getAllByRole("button", { name: "Buscar tripulante" })
         ).toHaveLength(2);
      }
   );

   it("o botão do cabeçalho vira 'Trocar tripulante' com tripulante", () => {
      abrir("trip_id=7");
      expect(
         document.getElementById("selecionar-tripulante")?.textContent
      ).toBe("Trocar tripulante");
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
      ["anual", "", "Não foi possível carregar o relatório anual."],
      [
         "mensal",
         "periodo=mensal",
         "Não foi possível carregar o relatório mensal.",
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

describe("busca de tripulante", () => {
   it("o botão do cabeçalho abre o modal", () => {
      abrir();
      expect(screen.getByTestId("modal").textContent).toContain("fechado");
      fireEvent.click(
         document.getElementById("selecionar-tripulante") as HTMLElement
      );
      expect(screen.getByTestId("modal").textContent).toContain("aberto");
   });

   it("acionar o botão do estado vazio deixa o foco no botão do cabeçalho e abre o modal", () => {
      abrir();
      const doPainel = screen
         .getAllByRole("button", { name: "Buscar tripulante" })
         .find((b) => b.id !== "selecionar-tripulante") as HTMLElement;
      doPainel.focus();
      expect(document.activeElement).toBe(doPainel);
      fireEvent.click(doPainel);
      expect(document.activeElement).toBe(
         document.getElementById("selecionar-tripulante")
      );
      expect(screen.getByTestId("modal").textContent).toContain("aberto");
   });

   it("selecionar um tripulante grava trip_id empilhando no histórico", () => {
      abrir();
      fireEvent.click(screen.getByText("escolher"));
      expect(setParams).toHaveBeenCalledWith({ trip_id: "7" }, { push: true });
   });
});
