// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { DeleteComissModal } from "@/app/(home)/cegep/comiss/components/detail/DeleteComissModal";
import type {
   ComissWithMiss,
   DeletePreview,
} from "services/routes/cegep/comiss";

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

const comiss = {
   id: 1,
   user: {
      posto: { mid: "Cap" },
      esp: "Av",
      nome_guerra: "Fulano",
      nome_completo: "fulano de tal",
   },
} as unknown as ComissWithMiss;

function missao(id: number, bloqueada_por: number[]) {
   return {
      id,
      tipo_doc: "NOTAM",
      n_doc: String(id),
      desc: `missao ${id}`,
      afast: "2026-01-01",
      bloqueada_por,
   };
}

function preview(bloqueios: number[][]): DeletePreview {
   return {
      missoes_count: bloqueios.length,
      missoes: bloqueios.map((b, i) => missao(i + 1, b)),
   } as unknown as DeletePreview;
}

function modal(
   deletePreview: DeletePreview | null,
   handlers: {
      onConfirm?: () => void;
      onRecheck?: () => void;
      verifiedAt?: string | null;
   } = {}
) {
   return (
      <DeleteComissModal
         show
         comiss={comiss}
         deletePreview={deletePreview}
         isDeleting={false}
         verifiedAt={handlers.verifiedAt}
         onConfirm={handlers.onConfirm ?? vi.fn()}
         onRecheck={handlers.onRecheck ?? vi.fn()}
         onCancel={vi.fn()}
      />
   );
}

function renderModal(deletePreview: DeletePreview | null, verifiedAt?: string) {
   const onConfirm = vi.fn();
   const onRecheck = vi.fn();
   const utils = render(
      modal(deletePreview, { onConfirm, onRecheck, verifiedAt })
   );
   return { onConfirm, onRecheck, ...utils };
}

describe("DeleteComissModal", () => {
   it("recusada com poucos bloqueadores: links acionáveis, vírgula e sem exclusão", () => {
      const { onRecheck, onConfirm } = renderModal(
         preview([[15, 12], [12], []])
      );

      const alert = screen.getByRole("alert");
      expect(alert.textContent).toContain(
         "Exclusão bloqueada2 missões estão congeladas por comissionamentos fechados."
      );
      expect(alert.textContent).toContain(
         "Reabra nº 12, nº 15 e verifique novamente."
      );

      const l12 = screen.getByRole("link", {
         name: "Comissionamento nº 12 (abre em nova aba)",
      });
      const l15 = screen.getByRole("link", {
         name: "Comissionamento nº 15 (abre em nova aba)",
      });
      expect(l12.getAttribute("href")).toBe("/cegep/comiss/12");
      expect(l15.getAttribute("href")).toBe("/cegep/comiss/15");
      for (const l of [l12, l15]) {
         expect(l.getAttribute("target")).toBe("_blank");
         expect(l.getAttribute("rel")).toBe("noopener noreferrer");
         expect(l.className).toContain("min-h-[24px]");
      }

      fireEvent.click(
         screen.getByRole("button", { name: "Verificar novamente" })
      );
      expect(onRecheck).toHaveBeenCalledTimes(1);
      expect(onConfirm).not.toHaveBeenCalled();

      expect(screen.queryByText(/Confirmar exclusão/)).toBeNull();
      expect(screen.queryByText(/Sim, excluir/)).toBeNull();
      expect(screen.queryByText(/não pode ser desfeita/)).toBeNull();
   });

   it("recusada com um bloqueador: singular", () => {
      renderModal(preview([[7]]));
      expect(screen.getByRole("alert").textContent).toContain(
         "1 missão está congelada por comissionamento fechado. Reabra nº 7 e verifique novamente."
      );
   });

   it("recusada com muitos bloqueadores: só a contagem, sem links", () => {
      const ids = Array.from({ length: 39 }, (_, i) => i + 1);
      renderModal(preview([ids, ids.slice(0, 22)]));

      const alert = screen.getByRole("alert");
      expect(alert.textContent).toContain(
         "2 missões estão congeladas por 39 comissionamentos fechados. Reabra-os e verifique novamente."
      );
      expect(screen.queryAllByRole("link")).toHaveLength(0);
      expect(alert.textContent).not.toContain("nº 1,");
   });

   it("linha da missão: selo Congelada (N) com title dos ids e sem lista visível", () => {
      renderModal(preview([[1, 2, 3], [9], []]));

      const tres = screen.getByText("Congelada (3)").closest("[title]")!;
      expect(tres.getAttribute("title")).toBe(
         "Congelada pelos comissionamentos fechados nº 1, 2, 3"
      );
      const um = screen.getByText("Congelada (1)").closest("[title]")!;
      expect(um.getAttribute("title")).toBe(
         "Congelada pelo comissionamento fechado nº 9"
      );
      expect(tres.textContent).not.toContain("nº");
      expect(screen.getAllByText(/Congelada \(/)).toHaveLength(2);
   });

   it("mostra a verificação feita só enquanto segue recusada", () => {
      const { rerender } = renderModal(preview([[12]]), "14:32");
      expect(
         screen.getByText("Verificado às 14:32 — ainda bloqueada.")
      ).not.toBeNull();

      rerender(modal(preview([[12]]), {}));
      expect(screen.queryByText(/Verificado às/)).toBeNull();

      rerender(modal(preview([[]]), { verifiedAt: "14:32" }));
      expect(screen.queryByText(/Verificado às/)).toBeNull();
   });

   it("Verificar novamente não é o botão primário (vermelho) do tema", () => {
      renderModal(preview([[12]]));
      const btn = screen.getByRole("button", { name: "Verificar novamente" });
      expect(btn.className).not.toMatch(/bg-primary|bg-red/);
   });

   it("liberada: aviso âmbar com a irreversibilidade e confirmação habilitada", () => {
      const { onConfirm } = renderModal(preview([[], []]));

      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByText("Verificar novamente")).toBeNull();
      expect(
         screen.getByText("Esta ação não pode ser desfeita.")
      ).not.toBeNull();

      const btn = screen.getByRole("button", {
         name: "Confirmar exclusão",
      }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
      fireEvent.click(btn);
      expect(onConfirm).toHaveBeenCalledTimes(1);
   });

   it("sem prévia: botão Sim, excluir", () => {
      renderModal(null);
      expect(
         screen.getByRole("button", { name: "Sim, excluir" })
      ).not.toBeNull();
      expect(screen.queryByText("Verificar novamente")).toBeNull();
   });

   it("recusada -> liberada: bloqueia clique imediato, foca Cancelar e libera após 600 ms", () => {
      vi.useFakeTimers();
      const onConfirm = vi.fn();
      const { rerender } = render(modal(preview([[12]]), { onConfirm }));

      rerender(modal(preview([[]]), { onConfirm }));

      const confirmar = screen.getByRole("button", {
         name: "Confirmar exclusão",
      }) as HTMLButtonElement;
      expect(confirmar.disabled).toBe(true);
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: "Cancelar" })
      );

      fireEvent.click(confirmar);
      expect(onConfirm).not.toHaveBeenCalled();

      act(() => {
         vi.advanceTimersByTime(599);
      });
      expect(confirmar.disabled).toBe(true);
      act(() => {
         vi.advanceTimersByTime(1);
      });
      expect(confirmar.disabled).toBe(false);

      fireEvent.click(confirmar);
      expect(onConfirm).toHaveBeenCalledTimes(1);
   });

   it("recusada -> sem prévia (missões sumiram): mesma guarda no Sim, excluir", () => {
      vi.useFakeTimers();
      const onConfirm = vi.fn();
      const { rerender } = render(modal(preview([[12]]), { onConfirm }));

      rerender(modal(null, { onConfirm }));

      const sim = screen.getByRole("button", {
         name: "Sim, excluir",
      }) as HTMLButtonElement;
      expect(sim.disabled).toBe(true);
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: "Cancelar" })
      );
      fireEvent.click(sim);
      expect(onConfirm).not.toHaveBeenCalled();

      act(() => {
         vi.advanceTimersByTime(600);
      });
      expect(sim.disabled).toBe(false);
   });

   it("Sim, excluir -> 1ª prévia liberada: duplo clique não confirma a cascata", () => {
      vi.useFakeTimers();
      const onConfirm = vi.fn();
      const { rerender } = render(modal(null, { onConfirm }));

      // 1º clique do duplo clique: pede a prévia.
      fireEvent.click(screen.getByRole("button", { name: "Sim, excluir" }));
      expect(onConfirm).toHaveBeenCalledTimes(1);

      // A prévia chega antes do 2º clique: o botão já é a cascata.
      rerender(modal(preview([[]]), { onConfirm }));
      const cascata = screen.getByRole("button", {
         name: "Confirmar exclusão",
      }) as HTMLButtonElement;
      expect(cascata.disabled).toBe(true);
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: "Cancelar" })
      );
      fireEvent.click(cascata);
      expect(onConfirm).toHaveBeenCalledTimes(1);

      act(() => {
         vi.advanceTimersByTime(600);
      });
      expect(cascata.disabled).toBe(false);
      fireEvent.click(cascata);
      expect(onConfirm).toHaveBeenCalledTimes(2);
   });

   it("modal aberto já com prévia liberada: sem guarda", () => {
      render(modal(preview([[]])));
      const btn = screen.getByRole("button", {
         name: "Confirmar exclusão",
      }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
   });
});
