// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { MissionPage } from "@/app/(home)/cegep/missoes/components/MissionPage";
import type { Missao } from "services/routes/cegep/missoes";

let enviando = false;
vi.mock("@/hooks/queries/useMissoes", () => ({
   useCreateUpdateMissao: () => ({
      isPending: enviando,
      mutate: (_: unknown, opts: { onSuccess: (r: object) => void }) =>
         opts.onSuccess({}),
   }),
   useDeleteMissao: () => ({ isPending: false, mutate: vi.fn() }),
   usePostosMissao: () => ({ data: undefined }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn(), remove: vi.fn() }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
}));

// As seções buscam dados próprios; o que está em teste é a saída da página.
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/DescricaoSection",
   () => ({
      DescricaoSection: (p: { desc: string; setDesc: (v: string) => void }) => (
         <input
            aria-label="Descrição"
            value={p.desc}
            onChange={(e) => p.setDesc(e.target.value)}
         />
      ),
   })
);
vi.mock("@/app/(home)/cegep/missoes/components/MissionActionBar", () => ({
   MissionActionBar: (p: { onSave: () => void; onCancelEdit: () => void }) => (
      <>
         <button onClick={p.onSave}>Salvar</button>
         <button onClick={p.onCancelEdit}>Cancelar edição</button>
      </>
   ),
}));
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/EtiquetasSection",
   () => ({
      EtiquetasSection: (p: {
         etiquetasMissao: { id?: number; nome?: string }[];
         setEtiquetas: (e: { id?: number }[]) => void;
      }) => (
         <>
            {p.etiquetasMissao.map((e) => (
               <button
                  key={e.id}
                  onClick={() =>
                     p.setEtiquetas(
                        p.etiquetasMissao.filter((o) => o.id !== e.id)
                     )
                  }
               >
                  Alternar {e.id}
               </button>
            ))}
            <button
               onClick={() => p.setEtiquetas([...p.etiquetasMissao, { id: 1 }])}
            >
               Repor 1
            </button>
         </>
      ),
   })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/DocumentoSection",
   () => ({ DocumentoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/ClassificacaoSection",
   () => ({ ClassificacaoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/PeriodoSection",
   () => ({ PeriodoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/ObservacoesSection",
   () => ({ ObservacoesSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/PernoitesSection",
   () => ({ PernoitesSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/MilitaresSection",
   () => ({ MilitaresSection: () => null })
);

const missao = {
   id: 1,
   tipo_doc: "om",
   n_doc: "10",
   desc: "Original",
   tipo: "tal",
   afast: "2026-03-01T08:00:00",
   regres: "2026-03-02T18:00:00",
   indenizavel: false,
   acrec_desloc: false,
   internacional: true,
   obs: "",
   pernoites: [
      {
         data_ini: "2026-03-01",
         data_fim: "2026-03-02",
         cidade: { codigo: 1, nome: "Recife", uf: "PE" },
         meia_diaria: false,
         obs: "",
      },
   ],
   users: [{ sit: "g" }],
   etiquetas: [],
} as unknown as Missao;

const confirmar = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
   enviando = false;
   confirmar.mockReset().mockReturnValue(false);
   onClose.mockReset();
   vi.stubGlobal("confirm", confirmar);
});
afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

function abrir(dados: Missao | null = missao) {
   render(<MissionPage missao={dados} initialEdit onClose={onClose} />);
}
const voltar = () =>
   fireEvent.click(screen.getByRole("button", { name: /^Voltar/ }));
const alterar = () =>
   fireEvent.change(screen.getByLabelText("Descrição"), {
      target: { value: "Alterada" },
   });
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

describe("saída da edição de missão", () => {
   it.each([
      ["missão gravada", missao],
      ["missão nova", null],
      ["clone", { ...missao, id: undefined, users: [] } as Missao],
   ])("%s sem alteração sai sem perguntar", (_, dados) => {
      abrir(dados);
      expect(fecharAbaBloqueado()).toBe(false);
      voltar();
      expect(confirmar).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalledTimes(1);
   });

   it("com alteração, o voltar pergunta e cancelar permanece", () => {
      abrir();
      alterar();
      voltar();
      expect(confirmar).toHaveBeenCalledWith(
         "Há mudanças não salvas. Sair mesmo assim?"
      );
      expect(onClose).not.toHaveBeenCalled();

      confirmar.mockReturnValue(true);
      voltar();
      expect(onClose).toHaveBeenCalledTimes(1);
   });

   it("com alteração, fechar a aba e clicar em link também perguntam", () => {
      abrir();
      alterar();
      expect(fecharAbaBloqueado()).toBe(true);

      const link = document.body.appendChild(document.createElement("a"));
      link.href = "/outra";
      expect(fireEvent.click(link)).toBe(false);
      expect(confirmar).toHaveBeenCalledTimes(1);
      link.remove();
   });

   it("com o envio em andamento, ainda pergunta", () => {
      enviando = true;
      abrir();
      alterar();
      expect(fecharAbaBloqueado()).toBe(true);
      voltar();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
   });

   it("depois de salvar, não pergunta", () => {
      abrir();
      alterar();
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(fecharAbaBloqueado()).toBe(false);
      voltar();
      expect(confirmar).not.toHaveBeenCalled();
   });

   it("depois de cancelar a edição, não pergunta", () => {
      abrir();
      alterar();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar edição" }));
      voltar();
      expect(confirmar).not.toHaveBeenCalled();
   });
});

describe("recarga da missão com a tela aberta", () => {
   const nova = { ...missao, desc: "Do servidor" } as Missao;
   const campo = () => screen.getByLabelText<HTMLInputElement>("Descrição");
   function montar(initialEdit = true) {
      const tela = (dados: Missao) => (
         <MissionPage
            missao={dados}
            initialEdit={initialEdit}
            onClose={onClose}
         />
      );
      const { rerender } = render(tela(missao));
      return (dados: Missao) => rerender(tela(dados));
   }

   it("com alteração, o digitado fica; cancelar volta aos dados novos", () => {
      const recarregar = montar();
      alterar();
      recarregar(nova);
      expect(campo().value).toBe("Alterada");
      expect(fecharAbaBloqueado()).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: "Cancelar edição" }));
      expect(campo().value).toBe("Do servidor");
   });

   it("sem alteração, os dados novos entram e não há pergunta", () => {
      const recarregar = montar();
      recarregar(nova);
      expect(campo().value).toBe("Do servidor");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("outra missão não herda o que foi digitado", () => {
      const recarregar = montar();
      alterar();
      recarregar({ ...nova, id: 2 });
      expect(campo().value).toBe("Do servidor");
   });

   it("depois de salvar, mostra o que o servidor devolveu", () => {
      const recarregar = montar();
      alterar();
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
      recarregar(nova);
      expect(campo().value).toBe("Do servidor");
   });

   it("tirar e recolocar uma etiqueta não conta como alteração", () => {
      render(
         <MissionPage
            missao={{ ...missao, etiquetas: [{ id: 1 }, { id: 2 }] } as Missao}
            initialEdit
            onClose={onClose}
         />
      );
      fireEvent.click(screen.getByRole("button", { name: "Alternar 1" }));
      expect(fecharAbaBloqueado()).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: "Repor 1" }));
      expect(fecharAbaBloqueado()).toBe(false);
   });
});

describe("envio da missão", () => {
   it.each([false, true])("campos travados (%s)", (estado) => {
      enviando = estado;
      abrir();
      expect(screen.getByLabelText("Descrição").matches(":disabled")).toBe(
         estado
      );
   });
});
