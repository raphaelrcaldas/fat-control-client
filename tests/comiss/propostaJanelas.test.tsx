// @vitest-environment jsdom

// Envio e fechamento das janelas de Propostas.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({ criar: vi.fn(), pendente: false }));
vi.mock("@/hooks/queries/usePropostas", () => ({
   useCreateProposta: () => ({
      mutateAsync: m.criar,
      isPending: m.pendente,
   }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));

import { CreatePropostaModal } from "@/app/(home)/cegep/comiss/propostas/components/CreatePropostaModal";
import { CenarioChipsBar } from "@/app/(home)/cegep/comiss/propostas/[id]/components/CenarioChipsBar";
import { EditLinhaModal } from "@/app/(home)/cegep/comiss/propostas/[id]/components/EditLinhaModal";
import type { LinhaDraft } from "@/app/(home)/cegep/comiss/propostas/[id]/draftReducer";

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   m.pendente = false;
});

const clicar = async (nome: string | RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: nome }));
   });
const digitar = (rotulo: string | RegExp, value: string) =>
   fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });

describe("Nova Proposta", () => {
   function montar() {
      const onClose = vi.fn();
      const onCreated = vi.fn();
      render(
         <CreatePropostaModal
            show
            anoInicial={2026}
            sugestaoNome="Proposta 1"
            onClose={onClose}
            onCreated={onCreated}
         />
      );
      return { onClose, onCreated };
   }

   it("envia o nome aparado e o exercício", async () => {
      m.criar.mockResolvedValue({ data: { id: 5 } });
      const { onCreated } = montar();
      digitar("Nome", "  Reforço  ");
      await clicar("Criar proposta");
      expect(m.criar).toHaveBeenCalledWith({ nome: "Reforço", ano_ref: 2026 });
      expect(onCreated).toHaveBeenCalledWith(5);
   });

   it("sem nome não envia e avisa no campo", async () => {
      montar();
      await clicar("Criar proposta");
      screen.getByText("Informe um nome para a proposta.");
      expect(m.criar).not.toHaveBeenCalled();
   });

   it("Cancelar fecha", async () => {
      const { onClose } = montar();
      await clicar("Cancelar");
      expect(onClose).toHaveBeenCalled();
   });

   it("durante o envio não fecha nem reenvia", async () => {
      m.pendente = true;
      const { onClose } = montar();
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
      await act(async () => {
         fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      });
      await clicar(/Criando/);
      await clicar("Cancelar");
      expect(onClose).not.toHaveBeenCalled();
      expect(m.criar).not.toHaveBeenCalled();
   });
});

describe("renomear cenário", () => {
   it("grava o nome aparado e fecha", async () => {
      const onRename = vi.fn();
      render(
         <CenarioChipsBar
            cenarios={[{ localId: "c1", nome: "A", cor: "sky", linhas: [] }]}
            activeId="c1"
            impactos={new Map()}
            dirtyIds={new Set()}
            onSelect={() => {}}
            onAdd={() => {}}
            onRename={onRename}
            onRemove={() => {}}
            onCompare={() => {}}
            podeEditar
         />
      );
      await clicar("Ações do cenário A");
      // O último cenário não sai.
      expect(screen.queryByRole("menuitem", { name: /Remover/ })).toBeNull();
      await act(async () => {
         fireEvent.click(screen.getByRole("menuitem", { name: /Renomear/ }));
      });
      digitar("Nome", "  Mínimo ");
      await clicar("Salvar nome");
      expect(onRename).toHaveBeenCalledWith("c1", "Mínimo");
      expect(screen.queryByRole("dialog")).toBeNull();
   });
});

describe("editar linha", () => {
   const linha = {
      localId: "l1",
      user_id: 1,
      base_ab: 100,
      qtd_ab: 1,
      ano_ab: 2026,
      base_fc: 100,
      qtd_fc: 1,
      ano_fc: 2026,
   } as LinhaDraft;

   function montar() {
      const onClose = vi.fn();
      const onSave = vi.fn();
      render(
         <EditLinhaModal
            linha={linha}
            anoSelecionado={2026}
            anoRef={2026}
            onClose={onClose}
            onSave={onSave}
         />
      );
      return { onClose, onSave };
   }

   it("aplica o que foi digitado", async () => {
      const { onSave } = montar();
      fireEvent.change(screen.getAllByLabelText("Valor-base")[0], {
         target: { value: "25000" },
      });
      fireEvent.click(screen.getAllByRole("radio", { name: "2" })[1]);
      await clicar("Aplicar ao cenário");
      expect(onSave).toHaveBeenCalledWith("l1", {
         base_ab: 250,
         qtd_ab: 1,
         ano_ab: 2026,
         base_fc: 100,
         qtd_fc: 2,
         ano_fc: 2026,
      });
   });

   it("valor esvaziado trava o Aplicar; Cancelar fecha sem gravar", async () => {
      const { onClose, onSave } = montar();
      fireEvent.change(screen.getAllByLabelText("Valor-base")[0], {
         target: { value: "" },
      });
      screen.getByText("O valor-base não pode ficar zerado.");
      expect(
         screen.getByRole<HTMLButtonElement>("button", {
            name: "Aplicar ao cenário",
         }).disabled
      ).toBe(true);
      await clicar("Cancelar");
      expect(onClose).toHaveBeenCalled();
      expect(onSave).not.toHaveBeenCalled();
   });
});
