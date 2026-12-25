// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({ push: vi.fn(), sujo: false }));
vi.mock("next/navigation", () => ({
   useParams: () => ({ id: "1" }),
   useRouter: () => ({ push: m.push }),
}));
vi.mock("@/hooks/useSearchParamsState", () => ({
   useSearchParamsUpdater: () => ({
      searchParams: new URLSearchParams(),
      setParams: vi.fn(),
   }),
   getStringParam: () => "",
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));
vi.mock("@/hooks/queries", () => ({
   useComissList: () => ({ data: [] }),
   useComissSummary: () => ({}),
}));
vi.mock("@/hooks/queries/useDadosBancarios", () => ({
   remuneracaoQueryOptions: vi.fn(),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/(home)/cegep/comiss/propostas/[id]/usePropostaDraft", () => ({
   usePropostaDraft: () => ({
      status: "loading",
      isDirty: m.sujo,
      actions: {},
   }),
}));
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/SandboxSubheader",
   () => ({
      SandboxSubheader: (p: { onNavigate: (h: string) => void }) => (
         <button onClick={() => p.onNavigate("/cegep/comiss")}>
            Sair daqui
         </button>
      ),
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/CenarioChipsBar",
   () => ({
      CenarioChipsBar: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/PlanoMetricCards",
   () => ({
      PlanoMetricCards: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/LinhasTable",
   () => ({
      LinhasTable: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/AddMilitaresModal",
   () => ({
      AddMilitaresModal: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/EditLinhaModal",
   () => ({
      EditLinhaModal: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/CompararCenariosModal",
   () => ({
      CompararCenariosModal: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/SandboxSkeleton",
   () => ({
      SandboxSkeleton: () => null,
   })
);

import { confirmarSaida } from "@/hooks/useUnsavedChangesGuard";
import Pagina from "@/app/(home)/cegep/comiss/propostas/[id]/page";

const confirmar = vi.fn();
beforeEach(() => {
   confirmar.mockReset().mockReturnValue(false);
   vi.stubGlobal("confirm", confirmar);
});
afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   vi.unstubAllGlobals();
});
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

function clicarNoMenu() {
   const link = document.body.appendChild(document.createElement("a"));
   link.href = "/outra";
   const seguiu = fireEvent.click(link);
   link.remove();
   return seguiu;
}

describe("saída da proposta", () => {
   it("sem alteração não pergunta", () => {
      m.sujo = false;
      render(<Pagina />);
      expect(fecharAbaBloqueado()).toBe(false);
      expect(clicarNoMenu()).toBe(true);
      expect(confirmar).not.toHaveBeenCalled();
   });

   it("com alteração, menu e fechar aba perguntam", () => {
      m.sujo = true;
      render(<Pagina />);
      expect(fecharAbaBloqueado()).toBe(true);
      expect(clicarNoMenu()).toBe(false);
      expect(confirmar).toHaveBeenCalledTimes(1);
   });

   it("a saída da própria tela só abre a janela", () => {
      m.sujo = true;
      render(<Pagina />);
      fireEvent.click(screen.getByRole("button", { name: "Sair daqui" }));
      fireEvent.click(screen.getByRole("button", { name: "Sair sem salvar" }));
      expect(m.push).toHaveBeenCalledWith("/cegep/comiss");
      expect(confirmar).not.toHaveBeenCalled();
   });

   it("troca de organização e Sair também perguntam pela proposta", () => {
      m.sujo = true;
      render(<Pagina />);
      expect(confirmarSaida()).toBe(false);
      expect(confirmar).toHaveBeenCalledTimes(1);
   });
});
