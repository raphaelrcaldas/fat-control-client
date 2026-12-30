// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({
   addLinhas: vi.fn(),
   isSaving: false,
   isDirty: true,
   buscas: new Map<number, (v: { remuneracao: number }) => void>(),
}));
vi.mock("next/navigation", () => ({
   useParams: () => ({ id: "1" }),
   useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/hooks/useSearchParamsState", () => ({
   useSearchParamsUpdater: () => ({
      searchParams: new URLSearchParams(),
      setParams: vi.fn(),
   }),
   getStringParam: () => "",
}));
vi.mock("@tanstack/react-query", () => ({
   useQueryClient: () => ({
      fetchQuery: (id: number) =>
         new Promise((resolve) => m.buscas.set(id, resolve)),
   }),
}));
vi.mock("@/hooks/queries", () => ({
   useComissList: () => ({ data: [] }),
   useComissSummary: () => ({}),
}));
vi.mock("@/hooks/queries/useDadosBancarios", () => ({
   remuneracaoQueryOptions: (id: number) => id,
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/(home)/cegep/comiss/propostas/[id]/usePropostaDraft", () => {
   const draft = {
      nome: "P",
      ano_ref: 2026,
      cenarios: [{ localId: "c1", nome: "A", cor: "sky", linhas: [] }],
   };
   return {
      usePropostaDraft: () => ({
         status: "ready",
         draft,
         isDirty: m.isDirty,
         isSaving: m.isSaving,
         dirtyCenarioIds: new Set(),
         actions: { addLinhas: m.addLinhas },
      }),
   };
});
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/CenarioChipsBar",
   () => ({ CenarioChipsBar: () => null })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/PlanoMetricCards",
   () => ({ PlanoMetricCards: () => null })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/LinhasTable",
   () => ({ LinhasTable: () => null })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/EditLinhaModal",
   () => ({ EditLinhaModal: () => null })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/CompararCenariosModal",
   () => ({ CompararCenariosModal: () => null })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/AddMilitaresModal",
   () => ({
      AddMilitaresModal: (p: {
         onToggle: (u: unknown, s: boolean) => void;
         buscandoRemunIds?: ReadonlySet<number>;
      }) => (
         <div>
            {[1, 2].map((id) => (
               <button
                  key={id}
                  aria-busy={!!p.buscandoRemunIds?.has(id)}
                  onClick={() =>
                     p.onToggle({ id, p_g: "cb", nome_guerra: "x" }, true)
                  }
               >
                  militar {id}
               </button>
            ))}
         </div>
      ),
   })
);

import Pagina from "@/app/(home)/cegep/comiss/propostas/[id]/page";

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   m.buscas.clear();
   m.isSaving = false;
   m.isDirty = true;
});

const salvar = () =>
   screen.getByRole<HTMLButtonElement>("button", { name: /Salvar|Salvando/ });
const militar = (id: number) =>
   screen.getByRole("button", { name: `militar ${id}` });
const ocupado = (id: number) => militar(id).getAttribute("aria-busy");
const responder = (id: number) =>
   act(async () => m.buscas.get(id)!({ remuneracao: 10 }));

describe("busca de remuneração na proposta", () => {
   it("Salvar espera a linha entrar", async () => {
      render(<Pagina />);
      expect(salvar().disabled).toBe(false);
      fireEvent.click(militar(1));
      expect(salvar().disabled).toBe(true);
      await responder(1);
      expect(m.addLinhas).toHaveBeenCalledTimes(1);
      expect(salvar().disabled).toBe(false);
   });

   it("a primeira busca que termina não libera a outra", async () => {
      render(<Pagina />);
      fireEvent.click(militar(1));
      fireEvent.click(militar(2));
      expect([ocupado(1), ocupado(2)]).toEqual(["true", "true"]);
      await responder(1);
      expect([ocupado(1), ocupado(2)]).toEqual(["false", "true"]);
      expect(salvar().disabled).toBe(true);
      await responder(2);
      expect(salvar().disabled).toBe(false);
      expect(m.addLinhas).toHaveBeenCalledTimes(2);
   });

   it("sair com busca pendente pergunta, como rascunho alterado", async () => {
      m.isDirty = false;
      render(<Pagina />);
      const bloqueado = () => {
         const e = new Event("beforeunload", { cancelable: true });
         window.dispatchEvent(e);
         return e.defaultPrevented;
      };
      expect(bloqueado()).toBe(false);
      fireEvent.click(militar(1));
      expect(bloqueado()).toBe(true);
      await responder(1);
      expect(bloqueado()).toBe(false);
   });

   it("com o envio em curso não começa linha nova", () => {
      m.isSaving = true;
      render(<Pagina />);
      fireEvent.click(militar(1));
      expect(m.buscas.size).toBe(0);
   });

   it("com o envio em curso o nome da proposta não abre para edição", () => {
      const nome = () =>
         screen.getByRole<HTMLButtonElement>("button", {
            name: /Nome da proposta/,
         });
      const { rerender } = render(<Pagina />);
      expect(nome().disabled).toBe(false);
      m.isSaving = true;
      rerender(<Pagina />);
      expect(nome().disabled).toBe(true);
   });
});
