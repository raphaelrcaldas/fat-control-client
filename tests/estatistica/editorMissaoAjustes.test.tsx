// @vitest-environment jsdom

// Ajustes do editor de missão: toque no Pool, anterior/próxima, painel de
// etapas e busca por identidade.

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
import type { DragEndEvent } from "@dnd-kit/core";

const mocks = vi.hoisted(() => ({ getTrips: vi.fn() }));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));
vi.mock("services/routes/trips", async (original) => ({
   ...(await original<object>()),
   getTrips: mocks.getTrips,
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ roles: ["admin"], perms: [] }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => {
   const posicoes: Record<string, { cod: string; tipo: string }[]> = {
      pil: [
         { cod: "1P", tipo: "t" },
         { cod: "2P", tipo: "t" },
      ],
      mc: [{ cod: "MC", tipo: "t" }],
   };
   const catalogo = {
      codigos: ["pil", "mc"],
      byCod: {},
      label: (c: string) => ({ pil: "Piloto", mc: "Mecânico" })[c] ?? c,
      colors: () => ({ badge: "" }),
      posicoes: (c: string) => posicoes[c] ?? [],
      defaultBordo: (c: string) => posicoes[c]?.[0].cod ?? "",
   };
   return { useFuncoes: () => catalogo };
});
vi.mock(
   "@/app/(home)/estatistica/etapas/missao/hooks/useUpdateMissaoDraft",
   () => ({
      useUpdateMissaoDraft: () => ({ mutate: vi.fn(), isPending: false }),
   })
);
vi.mock(
   "@/app/(home)/estatistica/etapas/missao/hooks/useSaveMissaoDraft",
   () => ({ useSaveMissaoDraft: () => ({ mutate: vi.fn(), isPending: false }) })
);
// Só o editor interessa: o formulário puxa dezenas de queries
vi.mock(
   "@/app/(home)/estatistica/etapas/missao/components/EtapaContent",
   () => ({ EtapaContent: () => null })
);

import { MissaoEditor } from "@/app/(home)/estatistica/etapas/missao/components/MissaoEditor";
import { TripulantesSection } from "@/app/(home)/estatistica/etapas/missao/components/TripulantesSection";
import { InlineTripSearch } from "@/components/busca/InlineTripSearch";
import {
   MissaoDraftProvider,
   useMissaoDraft,
} from "@/app/(home)/estatistica/etapas/missao/context/MissaoDraftContext";
import { DEFAULT_ETAPA_FORM } from "@/app/(home)/estatistica/etapas/missao/context/factories";
import type {
   DraftAssignedTrip,
   DraftEtapa,
   MissaoDraft,
} from "@/app/(home)/estatistica/etapas/missao/context/types";
import { useDndContext } from "@/app/(home)/estatistica/etapas/missao/hooks/useDndContext";
import { useEtapaEditor } from "@/app/(home)/estatistica/etapas/missao/hooks/useEtapaEditor";

function militar(
   tripId: number,
   trig: string,
   func: string,
   funcBordo: string
): DraftAssignedTrip {
   return {
      tripId,
      trig,
      nomeGuerra: `nome ${trig}`,
      pGraduacao: "cp",
      func,
      funcBordo,
      antiguidade: tripId,
   };
}

function etapa(
   localId: string,
   assignedTrips: DraftAssignedTrip[] = []
): DraftEtapa {
   return {
      localId,
      serverId: null,
      status: "ok",
      form: { ...DEFAULT_ETAPA_FORM },
      oiItems: [],
      assignedTrips,
      pqd: [],
      revo: [],
      heavyCds: [],
      dirty: false,
   };
}

const draftDe = (etapas: DraftEtapa[], selected: string): MissaoDraft => ({
   serverId: 10,
   titulo: "Teste",
   obs: null,
   is_simulador: false,
   etapas,
   selectedLocalId: selected,
   initialEtapaServerIds: [],
   initialSnapshot: null,
});

let atribuidos: DraftAssignedTrip[] = [];
let soltar: (event: DragEndEvent) => void;
let incluir: ReturnType<typeof useEtapaEditor>["trips"]["addTripToGroup"];

function Pool() {
   const { trips } = useEtapaEditor("a");
   const dnd = useDndContext(trips.addFromPool, trips.moveToFunc);
   atribuidos = useMissaoDraft().etapas[0].assignedTrips;
   soltar = dnd.handleDragEnd;
   incluir = trips.addTripToGroup;
   return <TripulantesSection trips={trips} {...dnd} />;
}

function montar(ui: React.ReactNode, draft: MissaoDraft) {
   return render(
      <QueryClientProvider client={new QueryClient()}>
         <MissaoDraftProvider initialDraft={draft}>{ui}</MissaoDraftProvider>
      </QueryClientProvider>
   );
}

// Na etapa "a" está um piloto em 1P; o pool vem da etapa "b"
const comPool = () =>
   draftDe(
      [
         etapa("a", [militar(1, "AAA", "pil", "1P")]),
         etapa("b", [
            militar(2, "BBB", "pil", "1P"),
            militar(3, "CCC", "mc", "MC"),
            militar(4, "XXX", "extinta", "EX"),
         ]),
      ],
      "a"
   );
const chip = (trig: string) =>
   screen
      .queryAllByRole("button")
      .find((b) => b.textContent === trig) as HTMLButtonElement;

beforeEach(() => {
   Element.prototype.scrollTo = vi.fn();
   Element.prototype.scrollIntoView = vi.fn();
   vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
   }));
});
afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
   mocks.getTrips.mockReset();
});

describe("Pool da Missão", () => {
   it("o toque embarca na última função, com posição livre", () => {
      montar(<Pool />, comPool());
      expect(chip("BBB").title).toContain("toque para embarcar como Piloto");
      fireEvent.click(chip("BBB"), { detail: 1 });
      expect(atribuidos[1]).toMatchObject({
         tripId: 2,
         func: "pil",
         funcBordo: "2P",
      });
      expect(chip("BBB")).toBeUndefined();
   });

   it("o toque grava o mesmo que o arrastar", () => {
      montar(<Pool />, comPool());
      fireEvent.click(chip("BBB"), { detail: 1 });
      const peloToque = atribuidos[1];
      cleanup();

      montar(<Pool />, comPool());
      act(() =>
         soltar({
            active: {
               data: {
                  current: {
                     trip: {
                        ...militar(2, "BBB", "pil", "1P"),
                        lastFunc: "pil",
                        lastFuncBordo: "1P",
                     },
                  },
               },
            },
            over: { data: { current: { targetFunc: "pil" } } },
         } as unknown as DragEndEvent)
      );
      expect(atribuidos[1]).toEqual(peloToque);
      expect(peloToque).toMatchObject({
         antiguidade: 2,
      });
   });

   it("quem entra pela busca leva a posição por antiguidade", () => {
      montar(<Pool />, comPool());
      act(() =>
         incluir(
            {
               id: 9,
               trig: "NOV",
               user: { nome_guerra: "novo", p_g: "cp", antiguidade: 7 },
            },
            "pil"
         )
      );
      expect(atribuidos[1]).toMatchObject({ tripId: 9, antiguidade: 7 });
   });

   it("cada função mostra a tripulação por antiguidade, sem mudar a gravada", () => {
      const etapas = [
         etapa("a", [
            militar(8, "HHH", "pil", "1P"),
            militar(1, "AAA", "mc", "MC"),
            militar(3, "CCC", "pil", "2P"),
         ]),
      ];
      montar(<Pool />, draftDe(etapas, "a"));
      const ordem = () =>
         screen
            .getAllByRole("button", { name: /^Mover/ })
            .map((b) => b.getAttribute("aria-label")?.split(" ")[2]);
      const gravada = () => atribuidos.map((t) => t.tripId);
      // Pilotos e depois o mecânico, mesmo sendo ele o mais antigo.
      expect(ordem()).toEqual(["CCC", "HHH", "AAA"]);
      expect(gravada()).toEqual([8, 1, 3]);

      act(() =>
         incluir(
            {
               id: 9,
               trig: "NOV",
               user: { nome_guerra: "nome nov", p_g: "cp", antiguidade: 5 },
            },
            "pil"
         )
      );
      expect(ordem()).toEqual(["CCC", "nov", "HHH", "AAA"]);
   });

   it("função que a unidade não opera só arrasta", () => {
      montar(<Pool />, comPool());
      expect(chip("XXX").title).toContain("arraste para uma função");
      fireEvent.click(chip("XXX"), { detail: 1 });
      expect(atribuidos).toHaveLength(1);
   });

   it("sem função anterior não embarca", () => {
      const addFromPool = vi.fn();
      montar(
         <TripulantesSection
            trips={{
               poolTrips: [
                  { tripId: 9, trig: "SEM", nomeGuerra: "n", pGraduacao: "cp" },
               ],
               assignedTrips: [],
               assignedIds: new Set(),
               removeAllFromFunc: vi.fn(),
               removeFromGroup: vi.fn(),
               updateFuncBordo: vi.fn(),
               addTripToGroup: vi.fn(),
               addFromPool,
               moveToFunc: vi.fn(),
            }}
            sensors={[]}
            activeTrip={null}
            handleDragStart={vi.fn()}
            handleDragEnd={vi.fn()}
         />,
         comPool()
      );
      expect(chip("SEM").title).toContain("sem função anterior");
      fireEvent.click(chip("SEM"));
      expect(addFromPool).not.toHaveBeenCalled();
   });

   it("pelo teclado, o foco vai ao próximo chip e nunca ao body", () => {
      montar(<Pool />, comPool());
      // Só o espaço pega para arrastar: o Enter cancelado não viraria clique
      const tecla = (code: string) =>
         fireEvent.keyDown(chip("BBB"), { key: code, code });
      expect(tecla("Enter")).toBe(true);

      // Enter num <button> chega como clique com `detail` 0
      chip("BBB").focus();
      fireEvent.click(chip("BBB"), { detail: 0 });
      expect(document.activeElement).toBe(chip("CCC"));
      expect(screen.getByText(/nome BBB embarcado como Piloto/)).toBeTruthy();

      fireEvent.click(chip("CCC"), { detail: 0 });
      expect(document.activeElement).toBe(chip("XXX"));
      cleanup();

      // sem vizinho, a própria seção
      montar(
         <Pool />,
         draftDe(
            [etapa("a"), etapa("b", [militar(2, "BBB", "pil", "1P")])],
            "a"
         )
      );
      chip("BBB").focus();
      fireEvent.click(chip("BBB"), { detail: 0 });
      expect(document.activeElement).toBe(
         screen.getByRole("region", { name: "Tripulantes da etapa" })
      );
   });
});

describe("Arrasto entre funções", () => {
   const arrastar = (trip: DraftAssignedTrip, targetFunc: string) =>
      act(() =>
         soltar({
            active: { data: { current: { trip, naEtapa: true } } },
            over: { data: { current: { targetFunc } } },
         } as unknown as DragEndEvent)
      );

   it("troca a função e assume posição livre na nova", () => {
      const mc = militar(5, "DDD", "mc", "MC");
      montar(
         <Pool />,
         draftDe([etapa("a", [militar(1, "AAA", "pil", "1P"), mc])], "a")
      );
      arrastar(mc, "pil");
      expect(atribuidos).toEqual([
         militar(1, "AAA", "pil", "1P"),
         { ...mc, func: "pil", funcBordo: "2P" },
      ]);
   });

   it("herda a posição da outra etapa, como ao voltar do Pool", () => {
      const mc = militar(5, "DDD", "mc", "MC");
      montar(
         <Pool />,
         draftDe(
            [etapa("a", [mc]), etapa("b", [militar(5, "DDD", "pil", "2P")])],
            "a"
         )
      );
      arrastar(mc, "pil");
      expect(atribuidos).toEqual([{ ...mc, func: "pil", funcBordo: "2P" }]);
   });

   it("soltar na própria função mantém a posição", () => {
      const pil = militar(1, "AAA", "pil", "2P");
      montar(<Pool />, draftDe([etapa("a", [pil])], "a"));
      arrastar(pil, "pil");
      expect(atribuidos).toEqual([pil]);
   });

   // Os de cima fabricam o evento; estes passam pela linha e pelo dnd-kit
   describe("pela linha", () => {
      const alca = () =>
         screen.getByRole("button", {
            name: "Mover nome DDD para outra função",
         });
      const espera = () => act(() => new Promise((r) => setTimeout(r, 20)));

      beforeEach(() => {
         // Cartões lado a lado, de 200px; o jsdom não calcula layout
         vi.spyOn(
            Element.prototype,
            "getBoundingClientRect"
         ).mockImplementation(function (this: Element) {
            const cartoes = [...document.querySelectorAll(".min-h-18")];
            const i = cartoes.indexOf(this.closest(".min-h-18")!);
            return i < 0
               ? new DOMRect(210, 10, 40, 20)
               : new DOMRect(i * 200, 0, 200, 100);
         });
         montar(
            <Pool />,
            draftDe([etapa("a", [militar(5, "DDD", "mc", "MC")])], "a")
         );
      });
      afterEach(async () => {
         vi.restoreAllMocks();
         // O dnd-kit engole cliques no `document` por 50 ms depois de soltar
         await new Promise((r) => setTimeout(r, 60));
      });

      it("a alça move pelo teclado e continua com o foco", async () => {
         alca().focus();
         fireEvent.keyDown(alca(), { key: " ", code: "Space" });
         await espera();
         for (let i = 0; i < 8; i++) {
            fireEvent.keyDown(document, {
               key: "ArrowLeft",
               code: "ArrowLeft",
            });
            await espera();
         }
         fireEvent.keyDown(document, { key: " ", code: "Space" });
         await waitFor(() =>
            expect(atribuidos[0]).toMatchObject({
               func: "pil",
               funcBordo: "1P",
            })
         );
         await waitFor(() => expect(document.activeElement).toBe(alca()));
      });

      it.each([
         ["alça", "mouse", "pil"],
         ["alça", "touch", "pil"],
         ["nome", "mouse", "pil"],
         ["nome", "touch", "mc"],
      ])("pega na %s com %s: fica em %s", async (onde, pointerType, func) => {
         const alvo = onde === "alça" ? alca() : alca().nextElementSibling!;
         const ponteiro = { pointerType, isPrimary: true, button: 0 };
         fireEvent.pointerDown(alvo, {
            ...ponteiro,
            clientX: 300,
            clientY: 50,
         });
         for (const clientX of [280, 100]) {
            fireEvent.pointerMove(document, {
               ...ponteiro,
               clientX,
               clientY: 50,
            });
            await espera();
         }
         fireEvent.pointerUp(document, {
            ...ponteiro,
            clientX: 100,
            clientY: 50,
         });
         await espera();
         expect(atribuidos[0].func).toBe(func);
      });
   });
});

describe("Editor — etapas", () => {
   const editor = () => <MissaoEditor mode="edit" />;
   const titulo = () => screen.getByRole("heading", { level: 1 }).textContent;
   const botao = (nome: string) => screen.queryByRole("button", { name: nome });

   it("anterior e próxima trocam de etapa e travam nas pontas", () => {
      montar(editor(), draftDe([etapa("a"), etapa("b")], "a"));
      const anterior = botao("Etapa anterior")!;
      expect(anterior.getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(anterior);
      expect(titulo()).toContain("Etapa 01");

      const proxima = botao("Próxima etapa")!;
      proxima.focus();
      fireEvent.click(proxima);
      expect(titulo()).toContain("Etapa 02");
      expect(proxima.getAttribute("aria-disabled")).toBe("true");
      expect(document.activeElement).toBe(proxima);
   });

   it("com uma etapa só não há navegação", () => {
      montar(editor(), draftDe([etapa("a")], "a"));
      expect(botao("Próxima etapa")).toBeNull();
   });

   it("o painel abre, seleciona a etapa e fecha", async () => {
      montar(editor(), draftDe([etapa("a"), etapa("b")], "a"));
      fireEvent.click(botao("Abrir painel de etapas")!);
      const painel = await screen.findByRole("dialog", {
         name: "Etapas da missão",
      });
      fireEvent.click(within(painel).getByRole("button", { name: /^02/ }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(titulo()).toContain("Etapa 02");
   });
});

describe("Busca no cartão da função", () => {
   const trip = (id: number, trig: string, id_fab: string | null) => ({
      id,
      trig,
      user: { nome_guerra: `nome ${trig}`, p_g: "cp", id_fab },
   });

   it("mostra a identidade, destaca o trecho e trava quem já está", async () => {
      mocks.getTrips.mockResolvedValue({
         items: [trip(1, "AAA", "123456"), trip(2, "BBB", null)],
      });
      const onAdd = vi.fn();
      montar(
         <InlineTripSearch
            func="pil"
            funcLabel="Piloto"
            trigClass=""
            assignedIds={new Set([1])}
            onAdd={onAdd}
         />,
         comPool()
      );
      fireEvent.click(
         screen.getByRole("button", {
            name: "Adicionar tripulante como Piloto",
         })
      );
      const campo = screen.getByRole("combobox", { name: /identidade/ });
      expect(document.activeElement).toBe(campo);
      // sem `inputType`, o Base UI trata como preenchimento automático
      fireEvent.input(campo, {
         target: { value: "34.5" },
         inputType: "insertText",
      });

      // quem já está vai para o fim: o primeiro da lista é sempre escolhível
      const [livre, jaEsta] = await screen.findAllByRole("option");
      expect(jaEsta.textContent).toContain("123456");
      expect(jaEsta.textContent).toContain("Adicionado");
      expect(jaEsta.getAttribute("aria-disabled")).toBe("true");
      expect(within(jaEsta).getByText("345").className).toContain("font-bold");
      expect(livre.textContent).toBe("BBBcp nome BBB");

      // Enter escolhe o primeiro livre e o foco volta ao "Adicionar"
      fireEvent.keyDown(campo, { key: "Enter" });
      await waitFor(() => expect(onAdd).toHaveBeenCalled());
      expect(onAdd.mock.calls[0][0].trig).toBe("BBB");
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("button", {
               name: "Adicionar tripulante como Piloto",
            })
         )
      );
   });

   it("completar o termo depois da primeira lista não perde o Enter", async () => {
      mocks.getTrips.mockImplementation(({ search }: { search: string }) =>
         Promise.resolve({
            items:
               search === "ab"
                  ? [trip(1, "ABA", null), trip(2, "ABC", null)]
                  : [trip(2, "ABC", null)],
         })
      );
      const onAdd = vi.fn();
      montar(
         <InlineTripSearch
            func="pil"
            funcLabel="Piloto"
            trigClass=""
            assignedIds={new Set()}
            onAdd={onAdd}
         />,
         comPool()
      );
      fireEvent.click(
         screen.getByRole("button", {
            name: "Adicionar tripulante como Piloto",
         })
      );
      const campo = screen.getByRole("combobox");
      for (const [value, total] of [
         ["ab", 2],
         ["abc", 1],
      ] as const) {
         fireEvent.input(campo, { target: { value }, inputType: "insertText" });
         await waitFor(() => {
            const itens = screen.getAllByRole("option");
            expect(itens).toHaveLength(total);
            expect(itens[0].getAttribute("aria-disabled")).not.toBe("true");
         });
      }
      fireEvent.keyDown(campo, { key: "Enter" });
      await waitFor(() => expect(onAdd).toHaveBeenCalled());
      expect(onAdd.mock.calls[0][0].trig).toBe("ABC");
   });

   it("Esc fecha e devolve o foco", async () => {
      montar(
         <InlineTripSearch
            func="pil"
            funcLabel="Piloto"
            trigClass=""
            assignedIds={new Set()}
            onAdd={vi.fn()}
         />,
         comPool()
      );
      const adicionar = () =>
         screen.queryByRole("button", {
            name: "Adicionar tripulante como Piloto",
         });
      fireEvent.click(adicionar()!);
      fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
      await waitFor(() => expect(document.activeElement).toBe(adicionar()));
   });
});
